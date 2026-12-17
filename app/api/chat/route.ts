import { createModelCallToUIChunkTransform } from "@ai-sdk/workflow"
import { createUIMessageStreamResponse, validateUIMessages } from "ai"
import { start } from "workflow/api"
import { z } from "zod"
import { shoppingTools } from "@/lib/agent"
import { chatFlow } from "@/lib/workflows/chat-flow"

export const maxDuration = 60

const MAX_TEXT_LENGTH = 2000

const chatRequest = z.object({
  messages: z.array(z.unknown()).min(1).max(40),
})

const userTextPart = z.object({
  type: z.literal("text"),
  text: z.string().max(MAX_TEXT_LENGTH),
})

const invalid = () => Response.json({ error: "Invalid request." }, { status: 400 })

// reject user messages with oversized text
function hasOversizedUserText(messages: unknown[]) {
  return messages.some((m) => {
    if (typeof m !== "object" || m === null) return false
    const { role, parts } = m as { role?: unknown; parts?: unknown }
    if (role !== "user" || !Array.isArray(parts)) return false
    return parts.some((p) => p?.type === "text" && !userTextPart.safeParse(p).success)
  })
}

export async function POST(req: Request) {
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return invalid()
  }

  const parsed = chatRequest.safeParse(body)
  if (!parsed.success || hasOversizedUserText(parsed.data.messages)) {
    return invalid()
  }

  let messages
  try {
    messages = await validateUIMessages({ messages: parsed.data.messages, tools: shoppingTools })
  } catch {
    return invalid()
  }

  try {
    const run = await start(chatFlow, [messages])
    return createUIMessageStreamResponse({
      stream: run.readable.pipeThrough(createModelCallToUIChunkTransform()),
      headers: { "x-workflow-run-id": run.runId },
    })
  } catch (error) {
    console.error("Chat request error:", error)
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 })
  }
}
