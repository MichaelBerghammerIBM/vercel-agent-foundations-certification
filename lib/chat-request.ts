import { validateUIMessages } from "ai"
import { z } from "zod"

const MAX_TEXT_LENGTH = 2000

// 40 messages is ~20 exchanges: plenty for a chat, while bounding the
// tokens resent with every request.
const chatRequest = z.object({
  messages: z.array(z.unknown()).min(1).max(40),
})

const userTextPart = z.object({
  type: z.literal("text"),
  text: z.string().max(MAX_TEXT_LENGTH),
})

export const invalidRequest = () => Response.json({ error: "Invalid request." }, { status: 400 })

// Rejects user messages with an oversized text part.
function hasOversizedUserText(messages: unknown[]) {
  return messages.some((m) => {
    if (typeof m !== "object" || m === null) return false
    const { role, parts } = m as { role?: unknown; parts?: unknown }
    if (role !== "user" || !Array.isArray(parts)) return false
    return parts.some((p) => p?.type === "text" && !userTextPart.safeParse(p).success)
  })
}

/**
 * Parses and validates a chat POST body. Returns the validated UI messages,
 * or a ready-made 400 response when the request is invalid.
 */
export async function parseChatRequest(req: Request, tools: Parameters<typeof validateUIMessages>[0]["tools"]) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return { response: invalidRequest() }
  }

  const parsed = chatRequest.safeParse(body)
  if (!parsed.success || hasOversizedUserText(parsed.data.messages)) {
    return { response: invalidRequest() }
  }

  try {
    const messages = await validateUIMessages({ messages: parsed.data.messages, tools })
    return { messages }
  } catch {
    return { response: invalidRequest() }
  }
}
