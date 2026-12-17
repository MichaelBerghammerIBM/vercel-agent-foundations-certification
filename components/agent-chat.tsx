"use client"

import { useChat } from "@ai-sdk/react"
import { WorkflowChatTransport } from "@ai-sdk/workflow/client"
import { useState } from "react"
import { ToolPart } from "@/components/chat/tool-part"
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

const ACTIVE_RUN_KEY = "active-workflow-run-id"

export function AgentChat() {
  const [input, setInput] = useState("")

  const [activeRunId] = useState(() => (typeof window === "undefined" ? null : localStorage.getItem(ACTIVE_RUN_KEY)))

  const [transport] = useState(
    () =>
      new WorkflowChatTransport<ShoppingAgentUIMessage>({
        api: "/api/chat",
        onChatSendMessage: (response) => {
          const runId = response.headers.get("x-workflow-run-id")
          if (runId) localStorage.setItem(ACTIVE_RUN_KEY, runId)
        },
        onChatEnd: () => localStorage.removeItem(ACTIVE_RUN_KEY),
        prepareReconnectToStreamRequest: ({ api, ...rest }) => {
          const runId = localStorage.getItem(ACTIVE_RUN_KEY)
          if (!runId) throw new Error("No active run to resume")
          return {
            ...rest,
            api: `/api/chat/${encodeURIComponent(runId)}/stream`,
          }
        },
      }),
  )

  const { messages, sendMessage, status, stop, error } = useChat<ShoppingAgentUIMessage>({
    transport,
    resume: Boolean(activeRunId),
    onError: () => {
      localStorage.removeItem(ACTIVE_RUN_KEY)
    },
  })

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
                {message.parts.map((part, i) =>
                  part.type === "text" ? (
                    <MessageResponse key={i}>{part.text}</MessageResponse>
                  ) : (
                    <ToolPart
                      key={i}
                      part={part}
                    />
                  ),
                )}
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
