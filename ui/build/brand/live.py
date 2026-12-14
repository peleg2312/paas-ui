"""Live shared chats (docs/LIVE-SHARE.md), run by brand.py with its edit(): the /paas-live WebSocket the gate pipes a
colleague to (overlay server/modules/paas/live.ts), and two taps so it sees each session's live events and prompts."""

W = "server/modules/websocket/services/"

# the gate's signed handshake instead of a browser token, on /paas-live only
edit(W + "websocket-auth.service.ts",
     ("import type { AuthenticatedWebSocketRequest } from '@/shared/types.js';\n",
      "import type { AuthenticatedWebSocketRequest } from '@/shared/types.js';\n"
      "import { verifyPaasLive } from '@/modules/paas/live.js';\n"),
     ("  console.log('WebSocket connection attempt to:', `${loggedUrl.pathname}${loggedUrl.search}`);\n",
      "  console.log('WebSocket connection attempt to:', `${loggedUrl.pathname}${loggedUrl.search}`);\n"
      "  if (upgradeUrl.pathname === '/paas-live') return verifyPaasLive(request);\n"))

edit(W + "websocket-server.service.ts",
     ("import { handleChatConnection } from '@/modules/websocket/services/chat-websocket.service.js';\n",
      "import { handleChatConnection } from '@/modules/websocket/services/chat-websocket.service.js';\n"
      "import { handlePaasLiveConnection } from '@/modules/paas/live.js';\n"),
     ("    if (pathname === '/ws') {\n",
      "    if (pathname === '/paas-live') {\n"
      "      handlePaasLiveConnection(ws, incomingRequest, dependencies.chat);\n"
      "      return;\n"
      "    }\n\n"
      "    if (pathname === '/ws') {\n"))

# every live event of a run, as the owner's tabs get it
edit(W + "chat-session-writer.service.ts",
     ("  private forward(message: NormalizedMessage): void {\n",
      "  private forward(message: NormalizedMessage): void {\n"
      "    (globalThis as { __paasLiveTap?: (m: NormalizedMessage) => void }).__paasLiveTap?.(message);\n"))

# every prompt that starts a run (the owner's, a colleague's, a scheduled one), and the owner's options for it
edit(W + "chat-websocket.service.ts",
     ("async function dispatchRun(\n", "export async function dispatchRun(\n"),
     ("  const clientOptions = (data.options ?? {}) as AnyRecord;\n  const command = typeof data.content === 'string' ? data.content : '';\n",
      "  const clientOptions = (data.options ?? {}) as AnyRecord;\n  const command = typeof data.content === 'string' ? data.content : '';\n"
      "  (globalThis as { __paasLiveUser?: (s: string, c: string, f: string | null, o?: AnyRecord) => void }).__paasLiveUser?.(\n"
      "    sessionId, command, typeof data.paasLiveFrom === 'string' ? data.paasLiveFrom : null, ws ? clientOptions : undefined);\n"))
