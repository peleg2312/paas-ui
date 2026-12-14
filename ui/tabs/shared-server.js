// >>> paas server shared (ui/tabs/shared-server.js; edit there, then python3 ui/tabs/sync-shared.py)
// A failed command's output as one plain sentence with a next step, instead of a traceback or git's own words.
// The full output goes to the log (journalctl -u paas-ui@<user>); the page gets {error, detail} and, for the front
// ends that show `out`, the sentence first and the last lines after "Details:". Output no rule knows stays as it was.
const cap = (t) => t.replace(/^the /, 'The ');   // 'the Marketplace' starts a sentence; a command name stays as it is
const FAILURES = [
  [/could not read Username|could not read Password|Authentication failed|terminal prompts disabled|\b403\b|Permission denied \(publickey/i,
    (tool, git) => `${cap(git)} refused the sign-in. Ask your admin to check the git token.`],
  [/Could not resolve host|Connection refused|Connection timed out|timed out|Network is unreachable|Failed to connect/i,
    (tool, git) => `Could not reach ${git}. Try again later, or ask your admin.`],
  [/Repository not found|does not appear to be a git repository|\b404\b/i,
    () => 'That git repository was not found. Check the url, or ask your admin for access.'],
  [/Traceback \(most recent call last\)/, (tool) => `Something went wrong in ${tool}. Ask your admin; details are in the log.`],
  [/Permission denied|EACCES|Operation not permitted/i, (tool) => `${cap(tool)} was not allowed to do that (permission denied). Ask your admin.`],
];
function explainFailure(err, stdout, stderr, tool = 'the tool', git = "the brain's git server") {
  const out = `${stdout || ''}${stderr || ''}`.trim();
  if (!err) return { ok: true, out };
  const lines = out.split('\n').map((l) => l.trim()).filter(Boolean);
  let error = null;
  if (err.code === 'ENOENT') error = `${cap(tool)} is not installed on this VM. Ask your admin to run the installer again.`;
  else if (err.killed || err.signal) error = `${cap(tool)} took too long and was stopped. Try again; if it keeps happening, ask your admin.`;
  else for (const [re, say] of FAILURES) if (re.test(out)) { error = say(tool, git); break; }
  if (!error) return { ok: false, out };
  console.error(`[${tool}] failed (${err.code ?? err.signal ?? 'error'}):\n${out || err.message}`);
  // a traceback's last line names the error; otherwise the last 3 lines
  const detail = (error.startsWith('Something went wrong') ? lines.slice(-1) : lines.slice(-3)).join(' / ');
  return { ok: false, error, detail, out: detail ? `${error}\nDetails: ${detail}` : error };
}
// <<< paas server shared
