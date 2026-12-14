import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';

import express from 'express';
import type { Request, Response } from 'express';

import { getDatabasePath, projectsDb, sessionsDb } from '../database/index.js';
import { contentDisposition, defaultBlocked, parseRange, resolveReference, zipDirectory } from './download-path.js';
import type { Found, Resolution } from './download-path.js';

/**
 * Peleg As A Service: download any file (or folder, as a zip) Claude names in the chat, wherever it is, as long as
 * the signed-in account can read it (the UI runs as that account; download-path.ts refuses this server's secrets).
 *
 *   GET  /api/paas/download/prepare?path=&project=&session=   signed in: finds the file, answers
 *        { url, name, kind, size } or { code, message } (missing / unreadable / blocked / special / invalid)
 *   GET  /api/paas-dl/<ticket>/<name>                          the bytes; a plain link can follow it (a link cannot
 *        send the sign-in token, so the ticket stands in for it: random, 10 minutes, one file). Streams with
 *        Content-Length and Range, so a 3 GB file never sits in memory and a broken download can resume.
 *   GET|HEAD /api/paas/download?path=...                        signed in, the same bytes directly (older clients,
 *        and the size the Report ready card shows)
 *
 * A relative path is tried under the chat's project folder, then its working folder, then home and ~/reports.
 */
export const paasRoutes = express.Router();
export const paasDownloadFiles = express.Router();

const TICKET_TTL = 10 * 60 * 1000;
const tickets = new Map<string, { found: Found; expires: number }>();

const home = () => os.homedir();
const blocked = (): string[] => {
  let db: string | null = null;
  try { db = getDatabasePath(); } catch { /* not open yet */ }
  return defaultBlocked(home(), db);
};
const q = (v: unknown): string => (typeof v === 'string' ? v : '');

function basesFor(req: Request): string[] {
  const out: string[] = [];
  const add = (p: string | null | undefined) => { if (p && path.isAbsolute(p) && !out.includes(p)) out.push(p); };
  add(q(req.query.base));
  const project = q(req.query.project);
  if (project) { try { add(projectsDb.getProjectPathById(project)); } catch { /* unknown project */ } }
  const session = q(req.query.session);
  if (session) { try { add(sessionsDb.getSessionById(session)?.project_path); } catch { /* unknown session */ } }
  add(home());
  add(path.join(home(), 'reports'));
  return out;
}

const resolveFor = (req: Request): Resolution => resolveReference(q(req.query.path), { home: home(), bases: basesFor(req), blocked: blocked() });

function refuse(res: Response, r: Exclude<Resolution, Found>): void {
  res.status(r.status).json({ error: r.message, code: r.code, message: r.message, path: r.path });
}

/** Sends a found file (Range aware) or folder (zip stream). Checks again: the file may have changed since prepare. */
async function send(req: Request, res: Response, found: Found): Promise<void> {
  const again = resolveReference(found.path, { home: home(), bases: [home()], blocked: blocked() });
  if (!again.ok) { res.status(again.status).type('text/plain').send(again.message); return; }
  res.setHeader('Content-Disposition', contentDisposition(again.name));
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (again.kind === 'dir') {
    res.setHeader('Content-Type', 'application/zip');
    if (req.method === 'HEAD') { res.end(); return; }
    await pipeline(zipDirectory(again.real, { blocked: blocked(), prefix: path.basename(again.path) }), res);
    return;
  }
  const fh = await fs.promises.open(again.real, 'r');
  try {
    const size = (await fh.stat()).size;
    const range = parseRange(q(req.headers.range), size);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Accept-Ranges', 'bytes');
    if (range === 'bad') { res.status(416).setHeader('Content-Range', `bytes */${size}`); res.end(); return; }
    const start = range ? range.start : 0;
    const end = range ? range.end : size - 1;
    if (range) { res.status(206); res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`); }
    res.setHeader('Content-Length', String(Math.max(0, end - start + 1)));
    if (req.method === 'HEAD' || size === 0) { res.end(); return; }
    await pipeline(fh.createReadStream({ start, end, autoClose: false }), res);
  } finally {
    await fh.close().catch(() => undefined);
  }
}

const failed = (res: Response) => (error: unknown) => {
  const code = (error as NodeJS.ErrnoException)?.code;
  if (code === 'ERR_STREAM_PREMATURE_CLOSE') return;   // the browser cancelled
  console.error('[paas] download failed:', error instanceof Error ? error.message : error);
  if (!res.headersSent) res.status(500).type('text/plain').send('The file could not be read. Try again.');
  else res.destroy();
};

paasRoutes.get('/download/prepare', (req, res) => {
  const r = resolveFor(req);
  if (!r.ok) { refuse(res, r); return; }
  const now = Date.now();
  for (const [k, t] of tickets) if (t.expires < now) tickets.delete(k);
  const ticket = crypto.randomBytes(24).toString('base64url');
  tickets.set(ticket, { found: r, expires: now + TICKET_TTL });
  res.setHeader('Cache-Control', 'no-store');
  res.json({ url: `/api/paas-dl/${ticket}/${encodeURIComponent(r.name)}`, name: r.name, kind: r.kind, size: r.size, path: r.path });
});

paasRoutes.get('/download', (req, res) => {
  const r = resolveFor(req);
  if (!r.ok) { refuse(res, r); return; }
  send(req, res, r).catch(failed(res));
});

paasDownloadFiles.get(['/:ticket', '/:ticket/:name'], (req, res) => {
  const t = tickets.get(String(req.params.ticket || ''));
  if (!t || t.expires < Date.now()) {
    if (t) tickets.delete(String(req.params.ticket));
    res.status(410).type('text/plain').send('This download link has expired. Go back to the chat and click Download again.');
    return;
  }
  send(req, res, t.found).catch(failed(res));
});
