import { type ModelCallStreamPart, WorkflowAgent } from "@ai-sdk/workflow"
import { convertToModelMessages, isStepCount, type UIMessage } from "ai"
import { getWritable } from "workflow"
import { ADMIN_INSTRUCTIONS, ADMIN_MODEL, adminTools } from "@/lib/admin-agent"

export async function adminChatFlow(messages: UIMessage[]) {
  "use workflow"

  const agent = new WorkflowAgent({
    model: ADMIN_MODEL,
    instructions: ADMIN_INSTRUCTIONS,
    tools: adminTools,
    stopWhen: isStepCount(8),
  })

  await agent.stream({
    messages: await convertToModelMessages(messages),
    writable: getWritable<ModelCallStreamPart>(),
  })
}
