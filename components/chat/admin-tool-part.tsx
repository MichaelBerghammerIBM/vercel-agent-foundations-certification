import { ToolStatus } from "@/components/chat/tool-status"
import type { AdminAgentUIMessage } from "@/lib/admin-agent"

type Part = AdminAgentUIMessage["parts"][number]

const GENERIC_FAILURE = "Something went wrong. Please try again."

const RUNNING_LABELS = {
  "tool-getSupportTickets": "Loading support tickets…",
  "tool-getReturnsHistory": "Loading returns…",
  "tool-getInventoryStock": "Checking inventory…",
  "tool-getSalesAnalytics": "Loading sales…",
  "tool-searchProducts": "Searching products…",
  "tool-getAllCategories": "Loading categories…",
} as const

// The model summarizes the data in text, so only progress and failures need UI.
export function AdminToolPart({ part }: { part: Part }) {
  if (!(part.type in RUNNING_LABELS)) return null
  const toolPart = part as Extract<Part, { type: keyof typeof RUNNING_LABELS }>

  switch (toolPart.state) {
    case "input-streaming":
    case "input-available":
      return <ToolStatus state="running" label={RUNNING_LABELS[toolPart.type]} />
    case "output-error":
      return <ToolStatus state="error" label={GENERIC_FAILURE} />
    case "output-available":
      return toolPart.output.status === "error" ? <ToolStatus state="error" label={toolPart.output.message} /> : null
    default:
      return null
  }
}
