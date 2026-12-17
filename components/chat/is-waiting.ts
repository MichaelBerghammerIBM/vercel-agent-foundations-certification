import type { ChatStatus, UIMessage } from "ai"

export function isWaitingForOutput(messages: UIMessage[], status: ChatStatus) {
  if (status === "submitted") return true
  if (status !== "streaming") return false

  const last = messages.at(-1)
  if (!last || last.role !== "assistant") return true

  const visible = last.parts.filter((p) => p.type === "text" || p.type.startsWith("tool-"))
  const current = visible.at(-1)
  if (!current) return true
  if (current.type === "text") return current.text.length === 0
  if ("state" in current) return current.state === "output-available" || current.state === "output-error"
  return false
}
