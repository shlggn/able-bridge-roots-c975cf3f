import * as React from "react"
import { Eye, EyeOff, Check, X } from "lucide-react"
import { cn } from "@/lib/utils"

interface PasswordInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  showStrength?: boolean
}

const rules = [
  { label: "At least 8 characters", test: (v: string) => v.length >= 8 },
  { label: "At least one uppercase letter", test: (v: string) => /[A-Z]/.test(v) },
  { label: "At least one number", test: (v: string) => /\d/.test(v) },
]

export function PasswordInput({ label, error, showStrength = false, id: propId, required, value, ...props }: PasswordInputProps) {
  const generatedId = React.useId()
  const inputId = propId || generatedId
  const errorId = `${inputId}-error`
  const [visible, setVisible] = React.useState(false)
  const strVal = typeof value === "string" ? value : ""

  return (
    <div className="w-full space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-medium text-foreground">
        {label}
        {required && <span className="text-destructive ml-0.5" aria-hidden="true">*</span>}
      </label>
      <div className="relative">
        <input
          type={visible ? "text" : "password"}
          id={inputId}
          className={cn(
            "flex h-11 w-full rounded-lg border bg-background px-3 py-2 pr-11 text-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 min-h-[44px]",
            error ? "border-destructive" : "border-input"
          )}
          aria-required={required || undefined}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? errorId : undefined}
          value={value}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {error && <p id={errorId} role="alert" className="text-sm text-destructive">{error}</p>}
      {showStrength && strVal.length > 0 && (
        <ul className="space-y-1 mt-2" aria-live="polite" aria-label="Password requirements">
          {rules.map((rule) => {
            const met = rule.test(strVal)
            return (
              <li key={rule.label} className={cn("flex items-center gap-2 text-xs", met ? "text-[hsl(var(--color-success))]" : "text-muted-foreground")}>
                {met ? <Check className="h-3 w-3" aria-hidden="true" /> : <X className="h-3 w-3" aria-hidden="true" />}
                {rule.label}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

export function isPasswordStrong(password: string): boolean {
  return rules.every((r) => r.test(password))
}
