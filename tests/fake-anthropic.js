// A fake Anthropic Messages API for the live-share end-to-end test: streams a short answer; "run ls" asks for Bash.
const http = require('http');
const log = (...a) => console.log(new Date().toISOString(), ...a);
http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => { body += c; });
  req.on('end', () => {
    let j = {}; try { j = JSON.parse(body || '{}'); } catch {}
    if (!req.url.startsWith('/v1/messages') || req.url.includes('count_tokens')) {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ input_tokens: 10 }));
    }
    const msgs = j.messages || [];
    const last = msgs[msgs.length - 1] || {};
    const parts = Array.isArray(last.content) ? last.content : [{ type: 'text', text: String(last.content || '') }];
    const lastText = parts.filter((p) => p.type === 'text').map((p) => p.text).join(' ');
    const toolResult = parts.some((p) => p.type === 'tool_result');
    log('req', j.model, 'stream', !!j.stream, 'tools', (j.tools || []).length, JSON.stringify(lastText.slice(-120)), toolResult ? '[tool_result]' : '');
    const wantsTool = /run ls/i.test(lastText) && !toolResult && (j.tools || []).length > 0;
    const text = toolResult ? 'The command ran. Done.' : `Answer to: ${lastText.replace(/\s+/g, ' ').slice(-80)}. One, two, three, four, five.`;
    const msg = { id: 'msg_' + Date.now(), type: 'message', role: 'assistant', model: j.model || 'fake', stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 }, content: [] };
    if (!j.stream) {
      res.writeHead(200, { 'content-type': 'application/json' });
      return res.end(JSON.stringify({ ...msg, stop_reason: 'end_turn', content: [{ type: 'text', text: 'Fake title' }] }));
    }
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
    const ev = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
    ev('message_start', { message: msg });
    const steps = [];
    if (wantsTool) {
      steps.push(() => ev('content_block_start', { index: 0, content_block: { type: 'tool_use', id: 'toolu_' + Date.now(), name: 'Bash', input: {} } }));
      steps.push(() => ev('content_block_delta', { index: 0, delta: { type: 'input_json_delta', partial_json: JSON.stringify({ command: 'ls /tmp/e2e', description: 'List files' }) } }));
      steps.push(() => ev('content_block_stop', { index: 0 }));
      steps.push(() => ev('message_delta', { delta: { stop_reason: 'tool_use', stop_sequence: null }, usage: { output_tokens: 20 } }));
    } else {
      steps.push(() => ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }));
      for (const w of text.split(/(?<= )/)) steps.push(() => ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: w } }));
      steps.push(() => ev('content_block_stop', { index: 0 }));
      steps.push(() => ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 20 } }));
    }
    steps.push(() => { ev('message_stop', {}); res.end(); });
    let i = 0;
    const tick = () => { if (i < steps.length) { steps[i++](); setTimeout(tick, 150); } };
    tick();
  });
}).listen(4999, '127.0.0.1', () => log('fake anthropic on 4999'));
