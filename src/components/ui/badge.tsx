import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        brand: "bg-primary/10 text-primary",
        success: "bg-[hsl(var(--color-success)/0.1)] text-[hsl(var(--color-success))]",
        warning: "bg-[hsl(var(--color-warning)/0.1)] text-[hsl(var(--color-warning))]",
        error: "bg-destructive/10 text-destructive",
        neutral: "bg-muted text-muted-foreground",
        outline: "border border-border text-foreground",
        secondary: "bg-secondary text-secondary-foreground",
        destructive: "bg-destructive text-destructive-foreground",
      },
      size: {
        sm: "text-xs px-2 py-0.5",
        md: "text-sm px-2.5 py-0.5",
      },
    },
    defaultVariants: {
      variant: "brand",
      size: "sm",
    },
  }
)

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, size, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant, size }), className)} {...props} />
}

export { Badge, badgeVariants }
