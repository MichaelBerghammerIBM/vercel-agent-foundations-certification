import { AlertCircleIcon, CheckCircle2Icon, InfoIcon } from "lucide-react"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

type ToolStatusProps = {
  state: "running" | "info" | "error" | "success"
  label: string
}

export function ToolStatus({ state, label }: ToolStatusProps) {
  const Icon = state === "error" ? AlertCircleIcon : state === "success" ? CheckCircle2Icon : InfoIcon

  return (
    <div
      role={state === "error" ? "alert" : "status"}
      className={cn("mt-2 flex items-center gap-2 text-sm", state === "error" ? "text-destructive" : "text-muted-foreground")}
    >
      {state === "running" ? (
        <Spinner
          aria-hidden="true"
          role="presentation"
          className="shrink-0"
        />
      ) : (
        <Icon
          aria-hidden="true"
          className="size-4 shrink-0"
        />
      )}
      <span>{label}</span>
    </div>
  )
}
