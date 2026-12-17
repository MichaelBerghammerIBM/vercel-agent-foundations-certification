import { TerminalBlock } from "@/components/chat/terminal-block"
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
  "tool-exportToSandbox": "Exporting data to the sandbox…",
  "tool-saveMemory": "Saving to memory…",
} as const

// The model summarizes data results in text, so only progress and failures need UI; bash shows a terminal.
export function AdminToolPart({ part }: { part: Part }) {
  if (part.type === "tool-bash") {
    const command = part.input?.command
    switch (part.state) {
      case "input-streaming":
      case "input-available":
        return (
          <TerminalBlock
            command={command}
            running
          />
        )
      case "output-error":
        return (
          <TerminalBlock
            command={command}
            failure={GENERIC_FAILURE}
          />
        )
      case "output-available":
        return part.output.status === "ok" ? (
          <TerminalBlock
            command={part.output.command}
            stdout={part.output.stdout}
            stderr={part.output.stderr}
            exitCode={part.output.exitCode}
            truncated={part.output.truncated}
          />
        ) : (
          <TerminalBlock
            command={command}
            failure={part.output.message}
          />
        )
      default:
        return null
    }
  }

  if (!(part.type in RUNNING_LABELS)) return null
  const toolPart = part as Extract<Part, { type: keyof typeof RUNNING_LABELS }>

  switch (toolPart.state) {
    case "input-streaming":
    case "input-available":
      return (
        <ToolStatus
          state="running"
          label={RUNNING_LABELS[toolPart.type]}
        />
      )
    case "output-error":
      return (
        <ToolStatus
          state="error"
          label={GENERIC_FAILURE}
        />
      )
    case "output-available":
      if (toolPart.type === "tool-saveMemory") {
        const out = toolPart.output
        if (out.status === "ok")
          return (
            <ToolStatus
              state="success"
              label={`Saved to memory: ${out.saved}`}
            />
          )
        if (out.status === "rejected")
          return (
            <ToolStatus
              state="info"
              label={`Not saved: ${out.reason}`}
            />
          )
      }
      if (toolPart.type === "tool-exportToSandbox" && toolPart.output.status === "ok") {
        return (
          <ToolStatus
            state="success"
            label={`Exported ${toolPart.output.rowCount} ${toolPart.output.dataset} rows to the sandbox.`}
          />
        )
      }
      return toolPart.output.status === "error" ? (
        <ToolStatus
          state="error"
          label={toolPart.output.message}
        />
      ) : null
    default:
      return null
  }
}
