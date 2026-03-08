import * as React from "react"

interface AccessibilitySettings {
  fontScale: number
  highContrast: boolean
  dyslexiaFont: boolean
  reducedMotion: boolean
}

const STORAGE_KEY = "ab_accessibility"

const defaultSettings: AccessibilitySettings = {
  fontScale: 1,
  highContrast: false,
  dyslexiaFont: false,
  reducedMotion: false,
}

function loadSettings(): AccessibilitySettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return { ...defaultSettings, ...JSON.parse(raw) }
  } catch {
    // ignore
  }
  return defaultSettings
}

function applySettings(s: AccessibilitySettings) {
  const html = document.documentElement
  html.style.setProperty("--font-scale", String(s.fontScale))

  if (s.highContrast) html.setAttribute("data-theme", "high-contrast")
  else html.removeAttribute("data-theme")

  if (s.dyslexiaFont) html.setAttribute("data-font", "dyslexic")
  else html.removeAttribute("data-font")

  if (s.reducedMotion) html.setAttribute("data-motion", "reduced")
  else html.removeAttribute("data-motion")
}

const fontScaleOptions = [
  { label: "Small", value: 0.875 },
  { label: "Default", value: 1 },
  { label: "Large", value: 1.125 },
  { label: "X-Large", value: 1.25 },
]

export function AccessibilityWidget() {
  const [open, setOpen] = React.useState(false)
  const [settings, setSettings] = React.useState<AccessibilitySettings>(loadSettings)
  const panelRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)

  React.useEffect(() => {
    applySettings(settings)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  }, [settings])

  // Close on Escape
  React.useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener("keydown", handler)
    return () => document.removeEventListener("keydown", handler)
  }, [open])

  // Close on outside click
  React.useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (
        panelRef.current &&
        !panelRef.current.contains(e.target as Node) &&
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node)
      ) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  const update = (patch: Partial<AccessibilitySettings>) =>
    setSettings((prev) => ({ ...prev, ...patch }))

  return (
    <>
      <button
        ref={triggerRef}
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 left-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-brand-dark transition-colors"
        aria-label="Open accessibility settings"
        aria-expanded={open}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="16" cy="4" r="1" />
          <path d="m18 19 1-7-6 1" />
          <path d="m5 8 3-3 5.5 3-2.36 3.5" />
          <path d="m4.24 14.5a5 5 0 0 0 6.88 6" />
          <path d="M13.76 17.5a5 5 0 0 0-6.88-6" />
        </svg>
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Display Settings"
          className="fixed bottom-20 left-4 z-50 w-80 rounded-xl border bg-card p-5 shadow-xl"
        >
          <h2 className="text-base font-semibold text-foreground mb-4">Display Settings</h2>

          {/* Text Size */}
          <fieldset className="mb-5">
            <legend className="text-sm font-medium text-foreground mb-2">Text Size</legend>
            <div className="flex gap-1">
              {fontScaleOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update({ fontScale: opt.value })}
                  className={`flex-1 rounded-lg px-2 py-2 text-xs font-medium min-h-[44px] transition-colors ${
                    settings.fontScale === opt.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  }`}
                  aria-pressed={settings.fontScale === opt.value}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* Toggles */}
          <div className="space-y-3">
            <ToggleRow
              label="High contrast mode"
              checked={settings.highContrast}
              onChange={(v) => update({ highContrast: v })}
            />
            <ToggleRow
              label="Dyslexia-friendly font (OpenDyslexic)"
              checked={settings.dyslexiaFont}
              onChange={(v) => update({ dyslexiaFont: v })}
            />
            <ToggleRow
              label="Reduce motion"
              checked={settings.reducedMotion}
              onChange={(v) => update({ reducedMotion: v })}
            />
          </div>
        </div>
      )}
    </>
  )
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  const id = React.useId()
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm text-foreground cursor-pointer">
        {label}
      </label>
      <button
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors min-h-[44px] min-w-[44px] items-center ${
          checked ? "bg-primary" : "bg-muted"
        }`}
      >
        <span
          className={`block h-5 w-5 rounded-full bg-background shadow-sm transition-transform ${
            checked ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  )
}
