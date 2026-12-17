import { Sandbox } from "@vercel/sandbox"

export const SANDBOX_NAME = "admin-agent-sandbox"

export const SANDBOX_HOME = "/vercel"

export const MEMORY_PATH = `${SANDBOX_HOME}/memory/MEMORY.md`

const TEN_MINUTES_MS = 10 * 60 * 1000
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

export function getAdminSandbox() {
  return Sandbox.getOrCreate({
    name: SANDBOX_NAME,
    persistent: true,
    timeout: TEN_MINUTES_MS,
    snapshotExpiration: THIRTY_DAYS_MS,
  })
}
