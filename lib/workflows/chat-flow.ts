import { type ModelCallStreamPart, WorkflowAgent } from "@ai-sdk/workflow"
import { convertToModelMessages, isStepCount, type UIMessage } from "ai"
import { getWritable } from "workflow"
import { SHOPPING_INSTRUCTIONS, SHOPPING_MODEL, shoppingTools } from "@/lib/agent"

export async function chatFlow(messages: UIMessage[]) {
  "use workflow"

  const agent = new WorkflowAgent({
    model: SHOPPING_MODEL,
    instructions: SHOPPING_INSTRUCTIONS,
    tools: shoppingTools,
    stopWhen: isStepCount(6),
  })

  await agent.stream({
    messages: await convertToModelMessages(messages),
    writable: getWritable<ModelCallStreamPart>(),
  })
}
