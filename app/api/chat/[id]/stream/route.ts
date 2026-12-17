import { createModelCallToUIChunkTransform, type ModelCallStreamPart } from "@ai-sdk/workflow"
import { createUIMessageStreamResponse } from "ai"
import { getRun } from "workflow/api"
import { chatFlow } from "@/lib/workflows/chat-flow"

const SHOPPING_WORKFLOW_ID = (chatFlow as unknown as { workflowId?: string }).workflowId
const RUN_ID_PATTERN = /^wrun_[A-Za-z0-9]+$/

const notFound = () => Response.json({ error: "Run not found." }, { status: 404 })

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!RUN_ID_PATTERN.test(id)) return notFound()

  const startIndexParam = Number(new URL(req.url).searchParams.get("startIndex") ?? 0)
  const uiStartIndex = Number.isSafeInteger(startIndexParam) && startIndexParam > 0 ? startIndexParam : 0

  try {
    const run = getRun(id)
    if (!(await run.exists)) return notFound()
    if ((await run.workflowName) !== SHOPPING_WORKFLOW_ID) return notFound()

    // Replays what the workflow already wrote; no model call happens here.
    // The transform drops the first `uiStartIndex` UI chunks the client already has.
    const stream = run.getReadable<ModelCallStreamPart>().pipeThrough(createModelCallToUIChunkTransform({ uiStartIndex }))
    return createUIMessageStreamResponse({ stream })
  } catch (error) {
    console.error("Chat resume error:", error)
    return notFound()
  }
}
