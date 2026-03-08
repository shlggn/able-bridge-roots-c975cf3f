import * as React from "react"
import { Upload, X } from "lucide-react"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"

interface Props {
  avatarUrl: string
  fullName: string
  onUpload: (file: File) => Promise<string | null>
  onRemove: () => void
}

const MAX_SIZE = 5 * 1024 * 1024
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"]

export function AvatarUpload({ avatarUrl, fullName, onUpload, onRemove }: Props) {
  const [uploading, setUploading] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  const initials = fullName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  const handleFile = async (file: File) => {
    if (!ACCEPTED.includes(file.type)) {
      toast.error("Please upload a JPG, PNG or WEBP image")
      return
    }
    if (file.size > MAX_SIZE) {
      toast.error("Image must be under 5MB")
      return
    }
    setUploading(true)
    await onUpload(file)
    setUploading(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-foreground">Profile photo</label>
      <div className="flex items-center gap-4">
        <Avatar size="2xl">
          {avatarUrl ? (
            <AvatarImage src={avatarUrl} alt={`${fullName} — AbleBridge mentor`} />
          ) : null}
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        <div className="space-y-2">
          <div
            className="border-2 border-dashed border-border rounded-lg p-4 text-center cursor-pointer hover:border-primary transition-colors"
            onClick={() => inputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") inputRef.current?.click() }}
            aria-label="Upload profile photo"
          >
            <Upload className="h-5 w-5 text-muted-foreground mx-auto mb-1" aria-hidden="true" />
            <p className="text-sm text-muted-foreground">
              {uploading ? "Uploading…" : "Click to upload or drag & drop"}
            </p>
            <p className="text-xs text-muted-foreground">JPG, PNG, WEBP · Max 5MB</p>
          </div>
          <input
            ref={inputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) handleFile(f)
              e.target.value = ""
            }}
          />
          {avatarUrl && (
            <Button variant="ghost" size="sm" onClick={onRemove} className="text-destructive">
              <X className="h-4 w-4 mr-1" aria-hidden="true" /> Remove photo
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
