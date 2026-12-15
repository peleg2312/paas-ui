# Chats tab

`ui/tabs/paas-chats/`: search over your own chats (the idea comes from LibreChat), and sharing a chat with colleagues as
a read-only page or as a copy they can continue (the idea comes from Open WebUI and LibreChat). It needs no root daemon.
Each person's own tab server reads their files, and a shared drop folder carries the shares.

| File | What |
|---|---|
| `index.js` | the tab: Search (and the chat list), My shares, Open a shared link, the share dialog, the shared-chat page |
| `server.js` | the tab's backend (Node). It checks `PAAS_PLUGIN_KEY`, runs one index update at a time in the background and passes each request to `chats.py` |
| `chats.py` | the work (Python 3.9+ stdlib): the index, search, preview and sanitizing, share, open, copy, revoke |
| `test_chats.sh`, `test_ui.cjs`, `test_gen_chats.py` | tests (not installed). Also `tests/test_paas_chats.py` |

## Search

- **Source.** Every `~/.claude/projects/<folder>/<session>.jsonl`. The text indexed is:
  - your prompts and Claude's text replies,
  - tool calls and tool outputs of 2,000 characters or less, which are found only with "Tool steps too".

  These are not indexed: attachments (system prompt snapshots, skill listings), `isMeta` lines, sidechains, compact
  summaries and thinking.
- **Index.** SQLite FTS5 at `~/.cache/paas-chats/index.sqlite` (folder 0700, WAL). It has three tables:
  - `files`: path, size, mtime, inode, the byte offset read so far, the session id, cwd, the first and last time, and
    the title fields,
  - `rows`: one row per message (file, time, role),
  - `msg`: the FTS5 text with the same rowid. A changed chat's rows are deleted by rowid, so no full scan is needed.
- **Incremental.** A file whose size and mtime did not change is skipped. A file that grew is read from the stored
  offset, and only complete lines are read, so a line still being written is read the next time. A file that is
  shorter or has a new inode is indexed again. A file that is gone is removed from the index. Newest files are indexed
  first, with a commit every second, so a first index of a long history can be searched while it is built. The server
  updates the index when it starts, and at most every 15 s when someone searches. A search waits for an update for at
  most 1.5 s.
- **Query.** Your words become an FTS5 query. Each word matches as a prefix, `"quotes"` make a phrase and all words
  must match. FTS operators typed in the box are only text. Results are grouped per chat and ranked by bm25. Each chat
  shows up to 3 snippets with the words highlighted. You can filter by folder (the chat's cwd) and by date range.
- **Titles.** The same titles as the Chat sidebar. A rename in the web UI (`custom_name` in `~/.cloudcli/auth.db`,
  read-only) comes first. Then, as `claude-session-synchronizer` does: `custom-title` (`/rename`), then `ai-title`,
  then `last-prompt`, then the first prompt cut at 60 characters.
- **No FTS5.** If an sqlite is built without FTS5, search scans the files line by line instead (`"mode": "scan"`) and
  the tab says it is slower. RHEL 9 python3.9 / sqlite 3.34 has FTS5. `PAAS_CHATS_NO_FTS=1` forces the scan.
- **Measured** on 2,001 generated chats, 763 MB of jsonl:

  | Step | Time |
  |---|---|
  | First index | 3.3 s (index 20 MB) |
  | Update with nothing changed | 0.07 s |
  | Update after one appended line | 0.07 s |
  | Search, rare word | 0.05 s end to end |
  | Search, common word or prefix ("e", "deplo") | 0.10–0.11 s (45–58 ms in sqlite) |
  | Search with folder and date filters | 0.07 s |
  | Chat list | 0.09 s |
  | Scan fallback | 1.8 s |

## Sharing

**Share** (on a chat in the list or a search result) opens a dialog with these choices:

- the title,
- **Read it** (a read-only page) or **Copy it** (they can copy it to their chats and continue it),
- how long the link works: until you remove it, 1, 7 or 30 days,
- whether tool steps are included.

The dialog shows a preview of the messages. Untick a message to leave it out. Before the share is written, the chat is
sanitized:

- Text and tool steps: API keys (`sk-ant-`, `sk-`, GitHub and GitLab tokens, AWS keys, Slack tokens), JWTs, bearer
  tokens, `password=`, `token:` and similar values, `user:pass@` in URLs, and PEM private keys become `[redacted]`.
- A tool step whose input or output touches private files (`~/.claude/.credentials`, `.claude.json`, `/etc/paas`,
  `api-key`, `.git-credentials`, `.ssh/`, `.netrc`, `.aws/credentials`, `.pgpass`, `.env`, `id_rsa`) is replaced by a
  note.
- A tool input is cut at 2,000 characters.
- A tool output over 4 KB is left out. The share says how big it was.
- Images and thinking are left out.
- The dialog says how many things it hid.

The share is a JSON file `/opt/paas/shared-chats/<id>.json`:

- `<id>` is 128 random bits in hex. The link is `https://<server>/#share=<id>`.
- It holds the title, the sharer, the time it was made, the expiry, the mode, the folder name, the model, the Claude
  Code version and the sanitized messages. Its limit is 8 MB.

**Who can do what.** The drop folder is `root:paas-users`, mode `3730`:

- setgid, so every file belongs to the group,
- sticky, so only the file's owner (and root) can delete or rename it,
- group `-wx`, so people can create files and open a name they know, but cannot list the folder,
- others nothing.

A share file is `0640`, owned by the sharer, group `paas-users`. It is written with `O_EXCL`, so an existing file is
never overwritten. In practice:

- Anyone in the group who has the link can read the share through their own tab server.
- Nobody can list the shares, change another person's share or delete it.
- The viewer sees who shared it from the file's owner (`getpwuid`), not from what the file says.
- **My shares** lists your own shares from `~/.cache/paas-chats/shares.json`, because the folder cannot be listed.
  Remove deletes the file. Your expired shares are deleted when you open My shares.
- A viewer gets a plain message when a link was removed (404), has expired (410), or when they are not in a group that
  can read shares (403).

"Read-only" is about what the tab offers. Anyone who can open the link can read the file, and the tab offers **Copy to
my chats** only for "Copy it" shares (the server refuses a copy of a read-only share).

**Copy to my chats** writes a new chat `~/.claude/projects/-home-<user>-chats/<new uuid>.jsonl` (0600, cwd `~/chats`):

- It has fresh session and message ids, and a `parentUuid` chain.
- Turns alternate user and assistant. Tool steps become text in the assistant turns. The first prompt says where the
  copy came from. If needed, a closing assistant line is added.
- A `custom-title` "<title> (from <sharer>)" is the last line.
- The tab then opens `/session/<id>` in Chat. `claude --resume <id>` continues it.

## What install.sh must add (not done here)

```sh
install -d -m 3730 -o root -g paas-users /opt/paas/shared-chats
setfacl -m d:u::rw,d:g::r,d:o::-,d:m::r /opt/paas/shared-chats     # new files 0640 whatever a person's umask is
# AD sign-in groups (their members are in no local group): the same rights by ACL, as for the API key
for g in <each group of /etc/paas/allowed-groups but paas-users>; do
  setfacl -m g:$g:wx,d:g:$g:r /opt/paas/shared-chats
done
```

`chmod -R a+rX "$P/ui-tabs"` already makes `chats.py` readable. The tab needs no other registration:

- `install.sh` copies `ui/tabs/*` without the `test_*` files.
- `paas user provision` copies each tab to every person.
- Tabs are enabled by default and sorted by name.

Shares nobody removed: `paas-cleanup.timer` (installed by `install.sh`, daily, root) deletes a share once its `expires`
has passed, and any share older than `SHARED_CHAT_DAYS` (180 by default) in `/etc/paas/cleanup.env`
(`server/paas-cleanup`; `paas-cleanup --dry-run` lists what it would delete).

**A link opens the Chats tab only if the app is told to.** The app opens the tab it last showed (`localStorage
activeTab`). A small boot line in the brand overlay makes a link land in this tab:
`if (/[#&]share=[0-9a-f]{32}/.test(location.hash)) localStorage.setItem('activeTab', 'plugin:paas-chats')`.
Until that is added, people paste the link under **Open a shared link**. A link opened while the Chats tab is showing
works as it is (`hashchange`).

## Tests

- `python3 tests/test_paas_chats.py`: one account, no root. It checks:
  - the index: append, a half-written line, rename, rewrite, delete,
  - search, filters, odd input and titles,
  - sanitizing,
  - share, open, copy and revoke,
  - the scan fallback.
- `sh ui/tabs/paas-chats/test_chats.sh` (root; `CLAUDE=/path/to/claude` to run the resume check). It makes four
  accounts and the drop folder as above, starts each person's `server.js` with `runuser`, and drives it over HTTP. It
  checks:
  - search and share as alice,
  - bob and dave open her share; dave is in an ACL group, as an AD group would be,
  - eve, who is in no group, cannot open it,
  - bob cannot list the folder, delete, overwrite or replace her share, or revoke it through his tab,
  - a read-only share cannot be copied,
  - expiry and revoke,
  - the copied chat is valid JSONL, and `claude -p --resume <id>` against a mock API loads its history and appends
    to it.
- `node ui/tabs/paas-chats/test_ui.cjs` (playwright): the tab in Chromium against its real server. It checks search
  highlighting, the share dialog, the link, the shared page, copy then Chat, and My shares with Remove.
