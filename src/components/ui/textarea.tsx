import * as React from "react"
import { AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
  helperText?: string
  showCount?: boolean
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, showCount, maxLength, id: propId, required, ...props }, ref) => {
    const generatedId = React.useId()
    const textareaId = propId || generatedId
    const errorId = `${textareaId}-error`
    const helperId = `${textareaId}-helper`
    const [charCount, setCharCount] = React.useState(0)
    const internalRef = React.useRef<HTMLTextAreaElement | null>(null)

    const setRefs = React.useCallback(
      (node: HTMLTextAreaElement | null) => {
        internalRef.current = node
        if (typeof ref === "function") ref(node)
        else if (ref) ref.current = node
      },
      [ref]
    )

    const autoResize = () => {
      const el = internalRef.current
      if (el) {
        el.style.height = "auto"
        el.style.height = `${el.scrollHeight}px`
      }
    }

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      setCharCount(e.target.value.length)
      autoResize()
      props.onChange?.(e)
    }

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={textareaId} className="block text-sm font-medium text-foreground">
            {label}
            {required && <span className="text-destructive ml-0.5" aria-hidden="true">*</span>}
          </label>
        )}
        <textarea
          id={textareaId}
          className={cn(
            "flex min-h-[80px] w-full rounded-lg border bg-background px-3 py-2 text-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 resize-none overflow-hidden",
            error ? "border-destructive" : "border-input",
            className
          )}
          ref={setRefs}
          maxLength={maxLength}
          aria-required={required || undefined}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          onChange={handleChange}
          {...props}
        />
        <div className="flex justify-between">
          <div>
            {error && (
              <p id={errorId} role="alert" className="text-sm text-destructive flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {error}
              </p>
            )}
            {!error && helperText && (
              <p id={helperId} className="text-sm text-muted-foreground">{helperText}</p>
            )}
          </div>
          {showCount && maxLength && (
            <span className="text-xs text-muted-foreground">{charCount}/{maxLength}</span>
          )}
        </div>
      </div>
    )
  }
)
Textarea.displayName = "Textarea"

export { Textarea }
