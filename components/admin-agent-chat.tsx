"use client"

import { useChat } from "@ai-sdk/react"
import { WorkflowChatTransport } from "@ai-sdk/workflow/client"
import { useState } from "react"
import { AdminToolPart } from "@/components/chat/admin-tool-part"
import { isWaitingForOutput } from "@/components/chat/is-waiting"
import { ToolStatus } from "@/components/chat/tool-status"
import type { AdminAgentUIMessage } from "@/lib/admin-agent"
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
import { Suggestion, Suggestions } from "@/components/ai-elements/suggestion"

const SUGGESTIONS = ["Show me low-stock items", "What were yesterday's top sellers?", "Summarize this week's revenue"]

const transport = new WorkflowChatTransport<AdminAgentUIMessage>({
  api: "/api/admin/chat",
})

export function AdminAgentChat() {
  const [input, setInput] = useState("")
  const { messages, sendMessage, status, stop, error } = useChat<AdminAgentUIMessage>({
    transport,
  })

  const isBusy = status === "submitted" || status === "streaming"
  const waiting = isWaitingForOutput(messages, status)

  const send = (text: string) => {
    if (isBusy || !text.trim()) return
    sendMessage({ text })
    setInput("")
  }

  const handleSubmit = (message: PromptInputMessage) => send(message.text ?? "")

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
                    <AdminToolPart
                      key={i}
                      part={part}
                    />
                  ),
                )}
              </MessageContent>
            </Message>
          ))}
          {waiting && (
            <ToolStatus
              state="running"
              label="Thinking…"
            />
          )}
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

      <div className="flex flex-col gap-3 border-t p-3">
        <Suggestions>
          {SUGGESTIONS.map((s) => (
            <Suggestion
              key={s}
              suggestion={s}
              disabled={isBusy}
              onClick={send}
            />
          ))}
        </Suggestions>
        <PromptInput onSubmit={handleSubmit}>
          <PromptInputBody>
            <PromptInputTextarea
              value={input}
              onChange={(e) => setInput(e.currentTarget.value)}
              placeholder="Ask the admin agent…"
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
