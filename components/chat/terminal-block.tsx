import { Spinner } from "@/components/ui/spinner"

type TerminalBlockProps = {
  command?: string
  running?: boolean
  stdout?: string
  stderr?: string
  exitCode?: number
  truncated?: boolean
  failure?: string
}

export function TerminalBlock({ command, running, stdout, stderr, exitCode, truncated, failure }: TerminalBlockProps) {
  const failed = Boolean(failure) || (exitCode !== undefined && exitCode !== 0)
  return (
    <div className="mt-2 w-full overflow-hidden rounded-lg border border-border bg-zinc-950 text-zinc-100">
      <pre
        aria-label="Command output"
        className="overflow-x-auto p-3 font-mono text-xs leading-relaxed"
      >
        <code>
          {command !== undefined && (
            <span className="text-emerald-400">
              $ {command}
              {"\n"}
            </span>
          )}
          {stdout}
          {stderr && <span className="text-red-400">{stderr}</span>}
          {truncated && <span className="text-zinc-400">{"\n"}[output truncated to the last 8000 characters]</span>}
        </code>
      </pre>
      <div
        role={failed ? "alert" : "status"}
        className="flex items-center gap-2 border-t border-zinc-800 px-3 py-1.5 text-xs text-zinc-300"
      >
        {running ? (
          <>
            <Spinner
              aria-hidden="true"
              role="presentation"
              className="size-3"
            />
            <span>Running…</span>
          </>
        ) : failed ? (
          <span className="text-red-400">{failure ?? `Failed with exit code ${exitCode}`}</span>
        ) : (
          <span>Exited with code 0</span>
        )}
      </div>
    </div>
  )
}
