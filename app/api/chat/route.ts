import { createModelCallToUIChunkTransform } from "@ai-sdk/workflow"
import { createUIMessageStreamResponse } from "ai"
import { start } from "workflow/api"
import { shoppingTools } from "@/lib/agent"
import { parseChatRequest } from "@/lib/chat-request"
import { chatFlow } from "@/lib/workflows/chat-flow"

export const maxDuration = 60

export async function POST(req: Request) {
  const parsed = await parseChatRequest(req, shoppingTools)
  if (parsed.response) return parsed.response

  try {
    const run = await start(chatFlow, [parsed.messages])
    return createUIMessageStreamResponse({
      stream: run.readable.pipeThrough(createModelCallToUIChunkTransform()),
      headers: { "x-workflow-run-id": run.runId },
    })
  } catch (error) {
    console.error("Chat request error:", error)
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 })
  }
}
