import * as React from "react"
import { Search, X } from "lucide-react"

interface Props {
  value: string
  onChange: (value: string) => void
}

export function SearchBar({ value, onChange }: Props) {
  const inputRef = React.useRef<HTMLInputElement>(null)

  return (
    <div className="relative" role="search" aria-label="Search mentors">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" aria-hidden="true" />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search by name, skill, job title, or company..."
        className="flex h-12 w-full rounded-xl border border-input bg-background pl-10 pr-10 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:border-primary transition-colors min-h-[44px]"
        aria-label="Search mentors"
      />
      {value && (
        <button
          onClick={() => { onChange(""); inputRef.current?.focus() }}
          className="absolute right-3 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full hover:bg-secondary min-h-[28px] min-w-[28px]"
          aria-label="Clear search"
        >
          <X className="h-4 w-4 text-muted-foreground" />
        </button>
      )}
    </div>
  )
}
