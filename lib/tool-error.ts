import { ApiRequestError } from "@/lib/api"

export function toolError(error: unknown, action: string) {
  console.error(`Tool failed while ${action}:`, error instanceof ApiRequestError ? `${error.status} ${error.code}` : error)
  return {
    status: "error" as const,
    message: `Something went wrong while ${action}. Please try again later.`,
  }
}
