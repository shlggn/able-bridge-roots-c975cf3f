import { cn } from "@/lib/utils"

type SkeletonVariant = "default" | "text-line" | "card" | "avatar" | "table-row"

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant
}

function Skeleton({ className, variant = "default", ...props }: SkeletonProps) {
  const variantClasses: Record<SkeletonVariant, string> = {
    default: "h-4 w-full",
    "text-line": "h-4 w-3/4",
    card: "h-48 w-full rounded-xl",
    avatar: "h-10 w-10 rounded-full",
    "table-row": "h-12 w-full",
  }

  return (
    <div
      className={cn("animate-pulse rounded-md bg-muted", variantClasses[variant], className)}
      aria-hidden="true"
      {...props}
    />
  )
}

export { Skeleton }
