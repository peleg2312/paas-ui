'use strict';
// node precompress.js <dir>: every .js .css .svg .json .html of 1 KB or more gets a .br and a .gz beside it (best
// compression: done once at install, then the sign-in gate sends those files as they are). Skips files already done.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const dir = process.argv[2];
if (!dir) { console.error('usage: node precompress.js <dir>'); process.exit(2); }
let made = 0; let before = 0; let after = 0;
for (const name of fs.readdirSync(dir)) {
  if (!/\.(js|css|svg|json|html)$/.test(name)) continue;
  const file = path.join(dir, name);
  const st = fs.statSync(file);
  if (!st.isFile() || st.size < 1024) continue;
  const data = fs.readFileSync(file);
  before += data.length;
  for (const [ext, make] of [
    ['.br', () => zlib.brotliCompressSync(data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: data.length } })],
    ['.gz', () => zlib.gzipSync(data, { level: 9 })]]) {
    const out = file + ext;
    let o = null;
    try { o = fs.statSync(out); } catch { /* not made yet */ }
    if (o && Math.floor(o.mtimeMs / 1000) >= Math.floor(st.mtimeMs / 1000)) { if (ext === '.br') after += o.size; continue; }
    const z = make();
    fs.writeFileSync(`${out}.tmp`, z);
    fs.utimesSync(`${out}.tmp`, st.atime, st.mtime);
    fs.renameSync(`${out}.tmp`, out);
    if (ext === '.br') after += z.length;
    made += 1;
  }
}
console.log(`ui: compressed copies of the web files: ${made} made, ${(before / 1048576).toFixed(1)} MB -> ${(after / 1048576).toFixed(1)} MB with brotli`);
