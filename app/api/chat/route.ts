import { createAgentUIStreamResponse } from "ai"
import { shoppingAgent } from "@/lib/agent"

export const maxDuration = 60

export async function POST(req: Request) {
  const { messages } = await req.json()
  return createAgentUIStreamResponse({ agent: shoppingAgent, uiMessages: messages })
}
