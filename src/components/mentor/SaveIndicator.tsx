import { Check, Loader2, AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"

interface Props {
  status: "idle" | "saving" | "saved" | "error"
  onRetrySave?: () => void
}

export function SaveIndicator({ status, onRetrySave }: Props) {
  if (status === "idle") return null

  return (
    <div className="flex items-center gap-2 text-sm" aria-live="polite">
      {status === "saving" && (
        <>
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
          <span className="text-muted-foreground">Saving…</span>
        </>
      )}
      {status === "saved" && (
        <>
          <Check className="h-4 w-4 text-success" aria-hidden="true" />
          <span className="text-success">Saved ✓</span>
        </>
      )}
      {status === "error" && (
        <>
          <AlertCircle className="h-4 w-4 text-destructive" aria-hidden="true" />
          <span className="text-destructive">Couldn't save</span>
          {onRetrySave && (
            <Button variant="ghost" size="sm" onClick={onRetrySave}>
              Retry
            </Button>
          )}
        </>
      )}
    </div>
  )
}
