import { createModelCallToUIChunkTransform } from "@ai-sdk/workflow"
import { createUIMessageStreamResponse } from "ai"
import { cookies } from "next/headers"
import { start } from "workflow/api"
import { adminTools } from "@/lib/admin-agent"
import { ADMIN_COOKIE_NAME, ADMIN_PASSWORD } from "@/lib/admin-auth"
import { parseChatRequest } from "@/lib/chat-request"
import { adminChatFlow } from "@/lib/workflows/admin-chat-flow"

export const maxDuration = 60

export async function POST(req: Request) {
  const cookie = (await cookies()).get(ADMIN_COOKIE_NAME)?.value
  if (cookie !== ADMIN_PASSWORD) {
    return Response.json({ error: "Unauthorized." }, { status: 401 })
  }

  const parsed = await parseChatRequest(req, adminTools)
  if (parsed.response) return parsed.response

  try {
    const run = await start(adminChatFlow, [parsed.messages, new Date().toISOString().slice(0, 10)])
    return createUIMessageStreamResponse({
      stream: run.readable.pipeThrough(createModelCallToUIChunkTransform()),
      headers: { "x-workflow-run-id": run.runId },
    })
  } catch (error) {
    console.error("Admin chat request error:", error)
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 })
  }
}
