import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import zlib from 'node:zlib';

/**
 * Peleg As A Service: which file a reference in the chat means, and how it is sent (download.routes.ts).
 * Node built-ins only, so tests/test_download_path.mjs runs it as is (node strips the types).
 *
 * A reference is what Claude wrote: an absolute path, ~ or ~user, a path relative to the chat's project folder or
 * its working folder, maybe quoted, file://, %-encoded, with a line suffix (app.py:12, app.py#L12) or a full stop
 * after it. The UI runs as the signed-in account, so the operating system decides what it may read; only the
 * places that hold this server's secrets are refused even when readable (BLOCKED below).
 */

export type Found = { ok: true; path: string; real: string; name: string; kind: 'file' | 'dir'; size: number };
export type RefusalCode = 'invalid' | 'missing' | 'unreadable' | 'blocked' | 'special';
export type Refused = { ok: false; status: number; code: RefusalCode; message: string; path?: string };
export type Resolution = Found | Refused;
export type ResolveOptions = {
  home: string;
  /** folders a relative reference is tried in, in order (project folder, chat working folder, home...) */
  bases?: Array<string | null | undefined>;
  /** paths never served, nor put into a folder's zip (defaultBlocked) */
  blocked?: string[];
};

/** This server's secrets: the UI's sign-in database (it holds the token key), the process environment (/proc), the
 *  install's own secrets, Claude's sign-in. Readable by the account, still never a download. */
export function defaultBlocked(home: string, databasePath?: string | null): string[] {
  const db = databasePath || path.join(home, '.cloudcli', 'auth.db');
  return ['/etc/paas', '/proc', '/sys', '/dev', db, `${db}-wal`, `${db}-shm`, `${db}-journal`,
    path.join(home, '.claude', '.credentials.json')];
}

export const isUnder = (p: string, root: string): boolean =>
  p === root || p.startsWith(root.endsWith(path.sep) ? root : root + path.sep);

const blockedBy = (p: string, blocked: string[]): boolean => blocked.some((b) => isUnder(p, b));

/** The spellings of one reference worth trying, most literal first. */
export function referenceVariants(raw: string): string[] {
  const out: string[] = [];
  const add = (v: string) => { if (v && !out.includes(v)) out.push(v); };
  let s = String(raw ?? '').replace(/[\r\n]+/g, '').trim();
  s = s.replace(/^(['"`])(.*)\1$/s, '$2').replace(/^<(.*)>$/s, '$1').trim();
  if (/^file:\/\//i.test(s)) {
    try { s = decodeURIComponent(new URL(s).pathname); } catch { s = s.replace(/^file:\/\/[^/]*/i, ''); }
  }
  add(s);
  if (/%[0-9a-f]{2}/i.test(s)) { try { add(decodeURIComponent(s)); } catch { /* not %-encoded after all */ } }
  for (const v of [...out]) {
    const noLine = v.replace(/(?::\d+(?:[:-]\d+)?|#L\d+(?:-L?\d+)?)$/, '');
    add(noLine);
    add(noLine.replace(/[.,;:!?)\]]+$/, ''));
  }
  return out;
}

/** ~ and ~user (from /etc/passwd, else a sibling of this home folder). */
export function expandHome(p: string, home: string): string {
  if (p === '~' || p.startsWith('~/')) return path.join(home, p.slice(1));
  const m = /^~([a-z_][\w.-]*)(\/.*)?$/i.exec(p);
  if (!m) return p;
  let dir = path.join(path.dirname(home), m[1]);
  try {
    const line = fs.readFileSync('/etc/passwd', 'utf8').split('\n').find((l) => l.split(':')[0] === m[1]);
    if (line) dir = line.split(':')[5] || dir;
  } catch { /* no passwd file: the sibling guess */ }
  return path.join(dir, m[2] || '');
}

/** Absolute paths to look at for one spelling: itself when absolute, else under each base. */
export function candidatePaths(variant: string, home: string, bases: Array<string | null | undefined>): string[] {
  const p = expandHome(variant, home);
  if (path.isAbsolute(p)) return [path.resolve(p)];
  const seen: string[] = [];
  for (const b of bases) {
    if (!b || !path.isAbsolute(b)) continue;
    const c = path.resolve(b, p);
    if (!seen.includes(c)) seen.push(c);
  }
  return seen;
}

/** The file or folder a reference means, or why it cannot be downloaded (status + code + a plain sentence). */
export function resolveReference(raw: string, opts: ResolveOptions): Resolution {
  const blocked = (opts.blocked ?? defaultBlocked(opts.home)).map((b) => path.resolve(b));
  const bases = opts.bases?.length ? opts.bases : [opts.home];
  const variants = referenceVariants(raw);
  if (!variants.length || variants.every((v) => v.includes('\0'))) {
    return { ok: false, status: 400, code: 'invalid', message: 'No file was named.' };
  }
  let unreadable: string | null = null;
  let first: string | null = null;
  for (const v of variants) {
    if (v.includes('\0')) continue;
    for (const c of candidatePaths(v, opts.home, bases)) {
      first ??= c;
      let st: fs.Stats;
      try { st = fs.statSync(c); } catch (e) {
        const code = (e as NodeJS.ErrnoException).code;
        if (code === 'EACCES' || code === 'EPERM') unreadable ??= c;
        else if (code === 'ELOOP') unreadable ??= c;
        continue;
      }
      let real = c;
      try { real = fs.realpathSync(c); } catch { /* stat worked: keep the plain path */ }
      if (blockedBy(c, blocked) || blockedBy(real, blocked)) {
        return { ok: false, status: 403, code: 'blocked', path: c,
          message: `${c} is part of this server's private settings or sign-in data, so it is never downloaded.` };
      }
      const kind = st.isFile() ? 'file' : st.isDirectory() ? 'dir' : null;
      if (!kind) {
        return { ok: false, status: 400, code: 'special', path: c, message: `${c} is not a regular file or folder (a device, pipe or socket).` };
      }
      try { fs.accessSync(real, kind === 'dir' ? fs.constants.R_OK | fs.constants.X_OK : fs.constants.R_OK); } catch {
        unreadable ??= c;
        continue;
      }
      const name = path.basename(c) || 'download';
      return { ok: true, path: c, real, name: kind === 'dir' ? `${name}.zip` : name, kind, size: kind === 'file' ? st.size : 0 };
    }
  }
  if (unreadable) {
    return { ok: false, status: 403, code: 'unreadable', path: unreadable, message: `Your account is not allowed to read ${unreadable}.` };
  }
  const shown = first ?? variants[0];
  return { ok: false, status: 404, code: 'missing', path: shown,
    message: `Nothing is at ${shown}. It may have been moved, renamed or deleted.` };
}

/** Content-Disposition with the real name for every browser: an ASCII fallback plus RFC 5987 filename*. */
export function contentDisposition(name: string): string {
  const clean = name.replace(/[\u0000-\u001f\u007f]/g, '').replace(/[/\\]/g, '_') || 'download';
  const ascii = clean.normalize('NFKD').replace(/[^\x20-\x7e]/g, '_').replace(/["%]/g, '_');
  const encoded = encodeURIComponent(clean).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`);
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

/** One "bytes=a-b" range against a file of `size` bytes; null = the whole file, 'bad' = 416. */
export function parseRange(header: string | undefined, size: number): { start: number; end: number } | null | 'bad' {
  if (!header) return null;
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m || (!m[1] && !m[2])) return null;      // several ranges or garbage: send it all
  let start: number; let end: number;
  if (!m[1]) { start = Math.max(0, size - Number(m[2])); end = size - 1; } else {
    start = Number(m[1]); end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  }
  if (start > end || start >= size) return 'bad';
  return { start, end };
}

// ---- folders: a zip written while it is read (no temp file, nothing held in memory but one chunk) ----

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; }
  return t;
})();
const crc32 = (buf: Buffer, prev = 0): number => {
  const native = (zlib as unknown as { crc32?: (b: Buffer, v?: number) => number }).crc32;
  if (native) return native(buf, prev);
  let c = ~prev;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
};
// already compressed: stored as they are (deflating them again only costs time)
const STORED = /\.(zip|gz|tgz|bz2|xz|zst|7z|rar|jar|whl|xlsx|xlsm|docx|pptx|odt|ods|png|jpe?g|gif|webp|avif|mp4|mov|mkv|webm|mp3|m4a|ogg|pdf)$/i;
const MAX32 = 0xffffffff;

function dosTime(d: Date): { time: number; date: number } {
  const y = Math.min(Math.max(d.getFullYear(), 1980), 2107);
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    date: ((y - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}
const u64 = (n: number): Buffer => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };

type Entry = { name: Buffer; method: number; time: number; date: number; crc: number; csize: number; usize: number;
  offset: number; dir: boolean; mode: number; zip64: boolean };

/** Files and folders under `root`, depth first, sorted; symlinked folders are not followed (loops). */
async function* walk(root: string, blocked: string[], skipped: string[]): AsyncGenerator<{ abs: string; rel: string; st: fs.Stats }> {
  const stack: string[] = [''];
  while (stack.length) {
    const rel = stack.pop() as string;
    let names: string[];
    try { names = (await fs.promises.readdir(path.join(root, rel))).sort(); } catch { skipped.push(rel || '.'); continue; }
    const dirs: string[] = [];
    for (const n of names) {
      const r = rel ? `${rel}/${n}` : n;
      const abs = path.join(root, r);
      if (blockedBy(abs, blocked)) { skipped.push(r); continue; }
      let st: fs.Stats;
      try {
        const l = await fs.promises.lstat(abs);
        if (l.isSymbolicLink()) {
          st = await fs.promises.stat(abs);
          if (st.isDirectory()) { skipped.push(`${r} (link to a folder)`); continue; }
          if (blockedBy(await fs.promises.realpath(abs), blocked)) { skipped.push(r); continue; }
        } else st = l;
      } catch { skipped.push(r); continue; }
      if (st.isDirectory()) { dirs.push(r); yield { abs, rel: `${r}/`, st }; } else if (st.isFile()) yield { abs, rel: r, st };
    }
    for (const d of dirs.reverse()) stack.push(d);
  }
}

/**
 * The folder as a zip stream, entries under "<folder name>/". Deflated (fast level) except files that are compressed
 * already; Zip64 where a file or the archive passes 4 GB. Unreadable entries are left out and listed in
 * "<folder>/NOT-INCLUDED.txt".
 */
export function zipDirectory(root: string, opts: { blocked?: string[]; prefix?: string } = {}): Readable {
  const blocked = (opts.blocked ?? []).map((b) => path.resolve(b));
  const prefix = (opts.prefix ?? path.basename(root)).replace(/[/\\]/g, '_');
  async function* gen(): AsyncGenerator<Buffer> {
    const entries: Entry[] = [];
    const skipped: string[] = [];
    let offset = 0;
    const emit = (b: Buffer) => { offset += b.length; return b; };
    function local(e: Entry, extra: Buffer): Buffer {
      const h = Buffer.alloc(30);
      h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(e.zip64 ? 45 : 20, 4); h.writeUInt16LE(e.dir ? 0x0800 : 0x0808, 6);
      h.writeUInt16LE(e.method, 8); h.writeUInt16LE(e.time, 10); h.writeUInt16LE(e.date, 12);
      h.writeUInt32LE(0, 14); h.writeUInt32LE(e.zip64 ? MAX32 : 0, 18); h.writeUInt32LE(e.zip64 ? MAX32 : 0, 22);
      h.writeUInt16LE(e.name.length, 26); h.writeUInt16LE(extra.length, 28);
      return Buffer.concat([h, e.name, extra]);
    }
    async function* file(abs: string, rel: string, st: fs.Stats): AsyncGenerator<Buffer> {
      let fh: fs.promises.FileHandle;
      try { fh = await fs.promises.open(abs, 'r'); } catch { skipped.push(rel); return; }
      try {
        const { time, date } = dosTime(st.mtime);
        const e: Entry = { name: Buffer.from(`${prefix}/${rel}`, 'utf8'), method: STORED.test(rel) || st.size === 0 ? 0 : 8, time, date,
          crc: 0, csize: 0, usize: 0, offset, dir: false, mode: st.mode & 0o777, zip64: st.size >= 0xf0000000 };
        yield emit(local(e, e.zip64 ? Buffer.concat([Buffer.from([1, 0, 16, 0]), u64(0), u64(0)]) : Buffer.alloc(0)));
        const src = fh.createReadStream({ start: 0, end: Math.max(0, st.size - 1), autoClose: false });
        if (st.size === 0) src.destroy();
        else if (e.method === 0) {
          for await (const chunk of src) { const b = chunk as Buffer; e.crc = crc32(b, e.crc); e.usize += b.length; e.csize += b.length; yield emit(b); }
        } else {
          const def = zlib.createDeflateRaw({ level: 1 });
          src.on('data', (c: string | Buffer) => { const b = typeof c === 'string' ? Buffer.from(c) : c; e.crc = crc32(b, e.crc); e.usize += b.length; });
          src.on('error', (err) => def.destroy(err));
          src.pipe(def);
          for await (const out of def) { e.csize += (out as Buffer).length; yield emit(out as Buffer); }
        }
        if (e.usize >= MAX32 || e.csize >= MAX32) e.zip64 = true;
        const dd = Buffer.alloc(e.zip64 ? 24 : 16);
        dd.writeUInt32LE(0x08074b50, 0); dd.writeUInt32LE(e.crc >>> 0, 4);
        if (e.zip64) { dd.writeBigUInt64LE(BigInt(e.csize), 8); dd.writeBigUInt64LE(BigInt(e.usize), 16); }
        else { dd.writeUInt32LE(e.csize, 8); dd.writeUInt32LE(e.usize, 12); }
        yield emit(dd);
        entries.push(e);
      } finally { await fh.close().catch(() => undefined); }
    }
    const top = dosTime(new Date());
    const rootEntry: Entry = { name: Buffer.from(`${prefix}/`, 'utf8'), method: 0, ...top, crc: 0, csize: 0, usize: 0, offset, dir: true, mode: 0o755, zip64: false };
    yield emit(local(rootEntry, Buffer.alloc(0)));
    entries.push(rootEntry);
    for await (const it of walk(root, blocked, skipped)) {
      if (it.rel.endsWith('/')) {
        const { time, date } = dosTime(it.st.mtime);
        const e: Entry = { name: Buffer.from(`${prefix}/${it.rel}`, 'utf8'), method: 0, time, date, crc: 0, csize: 0, usize: 0, offset, dir: true, mode: it.st.mode & 0o777, zip64: false };
        yield emit(local(e, Buffer.alloc(0)));
        entries.push(e);
      } else yield* file(it.abs, it.rel, it.st);
    }
    if (skipped.length) {
      const text = Buffer.from(`These were not included (no permission to read them, links to folders, or this server's secrets):\n${skipped.map((s) => `  ${s}`).join('\n')}\n`, 'utf8');
      const { time, date } = dosTime(new Date());
      const e: Entry = { name: Buffer.from(`${prefix}/NOT-INCLUDED.txt`, 'utf8'), method: 0, time, date, crc: crc32(text), csize: text.length, usize: text.length, offset, dir: false, mode: 0o644, zip64: false };
      yield emit(local(e, Buffer.alloc(0)));
      yield emit(text);
      const dd = Buffer.alloc(16); dd.writeUInt32LE(0x08074b50, 0); dd.writeUInt32LE(e.crc >>> 0, 4); dd.writeUInt32LE(text.length, 8); dd.writeUInt32LE(text.length, 12);
      yield emit(dd);
      entries.push(e);
    }
    const cdStart = offset;
    for (const e of entries) {
      const big = e.zip64 || e.offset >= MAX32;
      const extra = big ? Buffer.concat([Buffer.from([1, 0, 24, 0]), u64(e.usize), u64(e.csize), u64(e.offset)]) : Buffer.alloc(0);
      const h = Buffer.alloc(46);
      h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE((3 << 8) | 45, 4); h.writeUInt16LE(big ? 45 : 20, 6);
      h.writeUInt16LE(e.dir ? 0x0800 : 0x0808, 8); h.writeUInt16LE(e.method, 10); h.writeUInt16LE(e.time, 12); h.writeUInt16LE(e.date, 14);
      h.writeUInt32LE(e.crc >>> 0, 16); h.writeUInt32LE(big ? MAX32 : e.csize, 20); h.writeUInt32LE(big ? MAX32 : e.usize, 24);
      h.writeUInt16LE(e.name.length, 28); h.writeUInt16LE(extra.length, 30); h.writeUInt16LE(0, 32); h.writeUInt16LE(0, 34); h.writeUInt16LE(0, 36);
      h.writeUInt32LE((((e.dir ? 0o040000 : 0o100000) | e.mode) << 16 | (e.dir ? 0x10 : 0)) >>> 0, 38);
      h.writeUInt32LE(big ? MAX32 : e.offset, 42);
      yield emit(Buffer.concat([h, e.name, extra]));
    }
    const cdSize = offset - cdStart;
    const many = entries.length >= 0xffff || cdStart >= MAX32 || cdSize >= MAX32;
    if (many) {
      const z64At = offset;
      const r = Buffer.alloc(56);
      r.writeUInt32LE(0x06064b50, 0); r.writeBigUInt64LE(44n, 4); r.writeUInt16LE((3 << 8) | 45, 12); r.writeUInt16LE(45, 14);
      r.writeUInt32LE(0, 16); r.writeUInt32LE(0, 20); r.writeBigUInt64LE(BigInt(entries.length), 24); r.writeBigUInt64LE(BigInt(entries.length), 32);
      r.writeBigUInt64LE(BigInt(cdSize), 40); r.writeBigUInt64LE(BigInt(cdStart), 48);
      const loc = Buffer.alloc(20);
      loc.writeUInt32LE(0x07064b50, 0); loc.writeUInt32LE(0, 4); loc.writeBigUInt64LE(BigInt(z64At), 8); loc.writeUInt32LE(1, 16);
      yield emit(Buffer.concat([r, loc]));
    }
    const end = Buffer.alloc(22);
    end.writeUInt32LE(0x06054b50, 0);
    end.writeUInt16LE(many ? 0xffff : entries.length, 8); end.writeUInt16LE(many ? 0xffff : entries.length, 10);
    end.writeUInt32LE(many ? MAX32 : cdSize, 12); end.writeUInt32LE(many ? MAX32 : cdStart, 16);
    yield emit(end);
  }
  return Readable.from(gen(), { objectMode: false });
}
