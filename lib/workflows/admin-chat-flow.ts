import { type ModelCallStreamPart, WorkflowAgent } from "@ai-sdk/workflow"
import { convertToModelMessages, isStepCount, type UIMessage } from "ai"
import { getWritable } from "workflow"
import { ADMIN_MODEL, adminInstructions, adminTools } from "@/lib/admin-agent"

export async function adminChatFlow(messages: UIMessage[], today: string) {
  "use workflow"

  const agent = new WorkflowAgent({
    model: ADMIN_MODEL,
    instructions: adminInstructions(today),
    tools: adminTools,
    stopWhen: isStepCount(8),
  })

  await agent.stream({
    messages: await convertToModelMessages(messages),
    writable: getWritable<ModelCallStreamPart>(),
  })
}
