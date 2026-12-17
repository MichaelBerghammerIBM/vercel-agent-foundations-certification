import { type ModelCallStreamPart, WorkflowAgent } from "@ai-sdk/workflow"
import { convertToModelMessages, isStepCount, type UIMessage } from "ai"
import { getWritable } from "workflow"
import { ADMIN_MODEL, adminInstructions, adminTools } from "@/lib/admin-agent"
import { getAdminSandbox, MEMORY_PATH } from "@/lib/sandbox"

async function loadMemoryStep(): Promise<string | null> {
  "use step"
  try {
    const sandbox = await getAdminSandbox()
    const buffer = await sandbox.readFileToBuffer({ path: MEMORY_PATH })
    return buffer ? buffer.toString("utf8") : null
  } catch (error) {
    console.error("Failed to load admin memory:", error instanceof Error ? error.message : error)
    return null
  }
}

export async function adminChatFlow(messages: UIMessage[], today: string) {
  "use workflow"

  const memory = await loadMemoryStep()

  const agent = new WorkflowAgent({
    model: ADMIN_MODEL,
    instructions: adminInstructions(today, memory),
    tools: adminTools,
    stopWhen: isStepCount(8),
  })

  await agent.stream({
    messages: await convertToModelMessages(messages),
    writable: getWritable<ModelCallStreamPart>(),
  })
}
