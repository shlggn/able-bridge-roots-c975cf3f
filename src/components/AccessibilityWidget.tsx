import * as React from "react"

interface AccessibilitySettings {
  fontScale: number
  highContrast: boolean
  dyslexiaFont: boolean
  reducedMotion: boolean
  lineSpacing: "default" | "relaxed" | "loose"
  letterSpacing: "default" | "wide" | "wider"
  highlightLinks: boolean
  largeCursor: boolean
  readingGuide: boolean
  hideImages: boolean
}

const STORAGE_KEY = "ab_accessibility"

const defaultSettings: AccessibilitySettings = {
  fontScale: 1,
  highContrast: false,
  dyslexiaFont: false,
  reducedMotion: false,
  lineSpacing: "default",
  letterSpacing: "default",
  highlightLinks: false,
  largeCursor: false,
  readingGuide: false,
  hideImages: false,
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

  if (s.lineSpacing !== "default") html.setAttribute("data-line-spacing", s.lineSpacing)
  else html.removeAttribute("data-line-spacing")

  if (s.letterSpacing !== "default") html.setAttribute("data-letter-spacing", s.letterSpacing)
  else html.removeAttribute("data-letter-spacing")

  if (s.highlightLinks) html.setAttribute("data-highlight-links", "true")
  else html.removeAttribute("data-highlight-links")

  if (s.largeCursor) html.setAttribute("data-large-cursor", "true")
  else html.removeAttribute("data-large-cursor")

  if (s.readingGuide) html.setAttribute("data-reading-guide", "true")
  else html.removeAttribute("data-reading-guide")

  if (s.hideImages) html.setAttribute("data-hide-images", "true")
  else html.removeAttribute("data-hide-images")
}

const fontScaleOptions = [
  { label: "S", value: 0.875 },
  { label: "M", value: 1 },
  { label: "L", value: 1.125 },
  { label: "XL", value: 1.25 },
]

const lineSpacingOptions = [
  { label: "Default", value: "default" as const },
  { label: "Relaxed", value: "relaxed" as const },
  { label: "Loose", value: "loose" as const },
]

const letterSpacingOptions = [
  { label: "Default", value: "default" as const },
  { label: "Wide", value: "wide" as const },
  { label: "Wider", value: "wider" as const },
]

export function AccessibilityWidget() {
  const [open, setOpen] = React.useState(false)
  const [settings, setSettings] = React.useState<AccessibilitySettings>(loadSettings)
  const panelRef = React.useRef<HTMLDivElement>(null)
  const triggerRef = React.useRef<HTMLButtonElement>(null)
  const guideRef = React.useRef<HTMLDivElement | null>(null)

  React.useEffect(() => {
    applySettings(settings)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  }, [settings])

  // Reading guide mouse follow
  React.useEffect(() => {
    if (!settings.readingGuide) {
      guideRef.current?.remove()
      guideRef.current = null
      return
    }
    const guide = document.createElement("div")
    guide.style.cssText = `
      position: fixed; left: 0; right: 0; height: 40px;
      border-top: 2px solid hsl(238 29% 50% / 0.4);
      border-bottom: 2px solid hsl(238 29% 50% / 0.4);
      background: hsl(238 29% 50% / 0.06);
      pointer-events: none; z-index: 9998; transition: top 0.05s linear;
    `
    document.body.appendChild(guide)
    guideRef.current = guide
    const onMove = (e: MouseEvent) => { guide.style.top = `${e.clientY - 20}px` }
    document.addEventListener("mousemove", onMove)
    return () => {
      document.removeEventListener("mousemove", onMove)
      guide.remove()
      guideRef.current = null
    }
  }, [settings.readingGuide])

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
        panelRef.current && !panelRef.current.contains(e.target as Node) &&
        triggerRef.current && !triggerRef.current.contains(e.target as Node)
      ) setOpen(false)
    }
    document.addEventListener("mousedown", handler)
    return () => document.removeEventListener("mousedown", handler)
  }, [open])

  const update = (patch: Partial<AccessibilitySettings>) =>
    setSettings((prev) => ({ ...prev, ...patch }))

  const isModified = JSON.stringify(settings) !== JSON.stringify(defaultSettings)

  const resetAll = () => setSettings({ ...defaultSettings })

  // Count active adjustments for badge
  const activeCount = [
    settings.fontScale !== 1,
    settings.highContrast,
    settings.dyslexiaFont,
    settings.reducedMotion,
    settings.lineSpacing !== "default",
    settings.letterSpacing !== "default",
    settings.highlightLinks,
    settings.largeCursor,
    settings.readingGuide,
    settings.hideImages,
  ].filter(Boolean).length

  return (
    <>
      <button
        ref={triggerRef}
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 left-4 z-50 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg hover:bg-brand-dark transition-colors"
        aria-label={`Open accessibility settings${activeCount > 0 ? `, ${activeCount} active` : ""}`}
        aria-expanded={open}
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="16" cy="4" r="1" />
          <path d="m18 19 1-7-6 1" />
          <path d="m5 8 3-3 5.5 3-2.36 3.5" />
          <path d="m4.24 14.5a5 5 0 0 0 6.88 6" />
          <path d="M13.76 17.5a5 5 0 0 0-6.88-6" />
        </svg>
        {activeCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold">
            {activeCount}
          </span>
        )}
      </button>

      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Accessibility Settings"
          className="fixed bottom-20 left-4 z-50 w-80 max-h-[80vh] overflow-y-auto rounded-xl border bg-card p-5 shadow-xl"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-foreground">Accessibility</h2>
            {isModified && (
              <button
                onClick={resetAll}
                className="text-xs text-primary hover:underline min-h-[44px] px-2 flex items-center"
              >
                Reset all
              </button>
            )}
          </div>

          {/* ── Text Size ── */}
          <fieldset className="mb-5">
            <legend className="text-sm font-medium text-foreground mb-2">Text size</legend>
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

          {/* ── Line Spacing ── */}
          <fieldset className="mb-5">
            <legend className="text-sm font-medium text-foreground mb-2">Line spacing</legend>
            <div className="flex gap-1">
              {lineSpacingOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update({ lineSpacing: opt.value })}
                  className={`flex-1 rounded-lg px-2 py-2 text-xs font-medium min-h-[44px] transition-colors ${
                    settings.lineSpacing === opt.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  }`}
                  aria-pressed={settings.lineSpacing === opt.value}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* ── Letter Spacing ── */}
          <fieldset className="mb-5">
            <legend className="text-sm font-medium text-foreground mb-2">Letter spacing</legend>
            <div className="flex gap-1">
              {letterSpacingOptions.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => update({ letterSpacing: opt.value })}
                  className={`flex-1 rounded-lg px-2 py-2 text-xs font-medium min-h-[44px] transition-colors ${
                    settings.letterSpacing === opt.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                  }`}
                  aria-pressed={settings.letterSpacing === opt.value}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          {/* ── Toggles ── */}
          <div className="space-y-3">
            <ToggleRow
              label="High contrast"
              description="Increase colour contrast for better visibility"
              checked={settings.highContrast}
              onChange={(v) => update({ highContrast: v })}
            />
            <ToggleRow
              label="Dyslexia-friendly font"
              description="Switch to OpenDyslexic typeface"
              checked={settings.dyslexiaFont}
              onChange={(v) => update({ dyslexiaFont: v })}
            />
            <ToggleRow
              label="Reduce motion"
              description="Stop animations and transitions"
              checked={settings.reducedMotion}
              onChange={(v) => update({ reducedMotion: v })}
            />
            <ToggleRow
              label="Highlight links"
              description="Underline all links for easier identification"
              checked={settings.highlightLinks}
              onChange={(v) => update({ highlightLinks: v })}
            />
            <ToggleRow
              label="Large cursor"
              description="Use a bigger mouse pointer"
              checked={settings.largeCursor}
              onChange={(v) => update({ largeCursor: v })}
            />
            <ToggleRow
              label="Reading guide"
              description="Show a line that follows your cursor"
              checked={settings.readingGuide}
              onChange={(v) => update({ readingGuide: v })}
            />
            <ToggleRow
              label="Dim images"
              description="Reduce image brightness to lower distraction"
              checked={settings.hideImages}
              onChange={(v) => update({ hideImages: v })}
            />
          </div>
        </div>
      )}
    </>
  )
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description?: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  const id = React.useId()
  const descId = React.useId()
  return (
    <div className="flex items-start justify-between gap-3 py-1">
      <div className="flex-1">
        <label htmlFor={id} className="text-sm font-medium text-foreground cursor-pointer leading-tight">
          {label}
        </label>
        {description && (
          <p id={descId} className="text-xs text-muted-foreground mt-0.5">{description}</p>
        )}
      </div>
      <button
        id={id}
        role="switch"
        aria-checked={checked}
        aria-describedby={description ? descId : undefined}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 transition-colors min-h-[44px] min-w-[44px] items-center ${
          checked ? "bg-primary border-primary" : "bg-muted-foreground/20 border-muted-foreground/40"
        }`}
      >
        <span
          className={`block h-5 w-5 rounded-full shadow-md transition-transform ${
            checked ? "translate-x-[22px] bg-primary-foreground" : "translate-x-0.5 bg-foreground/70"
          }`}
        />
      </button>
    </div>
  )
}
