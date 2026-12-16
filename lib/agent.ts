import { ToolLoopAgent } from "ai"

export const shoppingAgent = new ToolLoopAgent({
  model: "openai/gpt-4.1",
  instructions: 'You are a friendly shopping assistant for Ship It Shop. Your first message when a chat starts should greet with "Helloooou! :)"',
})
