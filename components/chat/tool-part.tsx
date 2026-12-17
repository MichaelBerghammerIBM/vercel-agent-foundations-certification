import { ProductDetailCard } from "@/components/chat/product-detail-card"
import { ProductResults } from "@/components/chat/product-results"
import { ToolStatus } from "@/components/chat/tool-status"
import type { ShoppingAgentUIMessage } from "@/lib/agent"

type Part = ShoppingAgentUIMessage["parts"][number]

const GENERIC_FAILURE = "Something went wrong. Please try again."

const RUNNING_LABELS = {
  "tool-searchProducts": "Searching products…",
  "tool-getAllCategories": "Loading categories…",
  "tool-getProductDetails": "Loading product…",
  "tool-returnOrder": "Filing your return…",
} as const

export function ToolPart({ part }: { part: Part }) {
  if (!(part.type in RUNNING_LABELS)) return null
  const toolPart = part as Extract<Part, { type: keyof typeof RUNNING_LABELS }>

  if (toolPart.state === "input-streaming" || toolPart.state === "input-available") {
    return (
      <ToolStatus
        state="running"
        label={RUNNING_LABELS[toolPart.type]}
      />
    )
  }
  if (toolPart.state === "output-error") {
    return (
      <ToolStatus
        state="error"
        label={GENERIC_FAILURE}
      />
    )
  }
  if (toolPart.state !== "output-available") return null

  switch (toolPart.type) {
    case "tool-searchProducts": {
      const out = toolPart.output
      if (out.status === "ok") return <ProductResults products={out.products} />
      return (
        <ToolStatus
          state={out.status === "error" ? "error" : "info"}
          label={out.message}
        />
      )
    }
    case "tool-getProductDetails": {
      const out = toolPart.output
      if (out.status === "ok") return <ProductDetailCard product={out.product} />
      return (
        <ToolStatus
          state={out.status === "error" ? "error" : "info"}
          label={out.message}
        />
      )
    }
    case "tool-getAllCategories":
      // The model lists categories in text, so only failures need UI.
      return toolPart.output.status === "error" ? (
        <ToolStatus
          state="error"
          label={toolPart.output.message}
        />
      ) : null
    case "tool-returnOrder": {
      const out = toolPart.output
      if (out.status === "ok") {
        return (
          <ToolStatus
            state="success"
            label={`Return request received for order ${out.orderId}. We'll email you with updates.`}
          />
        )
      }
      return (
        <ToolStatus
          state={out.status === "error" ? "error" : "info"}
          label={out.message}
        />
      )
    }
  }
}
