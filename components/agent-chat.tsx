"use client"

import { useChat } from "@ai-sdk/react"
import { useState } from "react"
import { ProductDetailCard } from "@/components/chat/product-detail-card"
import { ProductResults } from "@/components/chat/product-results"
import type { ShoppingAgentUIMessage } from "@/lib/agent"
import { Conversation, ConversationContent, ConversationScrollButton } from "@/components/ai-elements/conversation"
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message"
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components/ai-elements/prompt-input"

export function AgentChat() {
  const [input, setInput] = useState("")

  const { messages, sendMessage, status, stop, error } = useChat<ShoppingAgentUIMessage>()

  const isBusy = status === "submitted" || status === "streaming"

  const handleSubmit = (message: PromptInputMessage) => {
    if (isBusy || !message.text?.trim()) return
    sendMessage({ text: message.text })
    setInput("")
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Conversation className="flex-1">
        <ConversationContent>
          {messages.map((message) => (
            <Message
              from={message.role}
              key={message.id}
            >
              <MessageContent>
                {message.parts.map((part, i) => {
                  switch (part.type) {
                    case "text":
                      return <MessageResponse key={i}>{part.text}</MessageResponse>
                    case "tool-searchProducts":
                      if (part.state === "output-available" && part.output.status === "ok") {
                        return (
                          <ProductResults
                            key={i}
                            products={part.output.products}
                          />
                        )
                      }
                      return null
                    case "tool-getProductDetails":
                      if (part.state === "output-available" && part.output.status === "ok") {
                        return (
                          <ProductDetailCard
                            key={i}
                            product={part.output.product}
                          />
                        )
                      }
                      return null
                    default:
                      return null
                  }
                })}
              </MessageContent>
            </Message>
          ))}
          {error && (
            <p
              role="alert"
              className="text-sm text-destructive"
            >
              Something went wrong. Please try again.
            </p>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t p-3">
        <PromptInput onSubmit={handleSubmit}>
          <PromptInputBody>
            <PromptInputTextarea
              value={input}
              onChange={(e) => setInput(e.currentTarget.value)}
              placeholder="Ask the agent"
            />
          </PromptInputBody>
          <PromptInputFooter>
            <PromptInputTools />
            <PromptInputSubmit
              status={status}
              onStop={stop}
              disabled={!isBusy && !input.trim()}
            />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  )
}
