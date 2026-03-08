import * as React from "react"
import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import { EmptyState } from "@/components/EmptyState"
import { TagInput } from "@/components/TagInput"
import { Search, Info } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mb-16" aria-labelledby={title.toLowerCase().replace(/\s/g, "-")}>
      <h2 id={title.toLowerCase().replace(/\s/g, "-")} className="text-2xl font-bold text-foreground mb-6 pb-3 border-b">
        {title}
      </h2>
      {children}
    </section>
  )
}

export default function DesignSystem() {
  const [tags, setTags] = React.useState<string[]>(["Accessibility", "Career"])
  const { toast } = useToast()

  return (
    <PageLayout>
      <div className="py-8">
        <h1 className="text-3xl font-extrabold text-foreground mb-2">Design System</h1>
        <p className="text-muted-foreground mb-12">AbleBridge component library — every component in every state.</p>

        {/* Colors */}
        <Section title="Colors">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
            {[
              { name: "Brand", cls: "bg-primary" },
              { name: "Brand Dark", cls: "bg-brand-dark" },
              { name: "Brand Light", cls: "bg-brand-light" },
              { name: "Brand Mid", cls: "bg-brand-mid" },
              { name: "Dark", cls: "bg-foreground" },
              { name: "Mid", cls: "bg-muted-foreground" },
              { name: "Success", cls: "bg-[hsl(var(--color-success))]" },
              { name: "Warning", cls: "bg-[hsl(var(--color-warning))]" },
              { name: "Error", cls: "bg-destructive" },
              { name: "Surface", cls: "bg-background border" },
              { name: "Surface Alt", cls: "bg-muted" },
              { name: "Border", cls: "bg-border" },
            ].map((c) => (
              <div key={c.name} className="text-center">
                <div className={`h-16 rounded-lg ${c.cls} mb-2`} />
                <span className="text-xs text-muted-foreground">{c.name}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Typography */}
        <Section title="Typography">
          <div className="space-y-3">
            <h1 className="text-4xl font-extrabold text-foreground">Heading 1 — Extrabold</h1>
            <h2 className="text-3xl font-bold text-foreground">Heading 2 — Bold</h2>
            <h3 className="text-2xl font-semibold text-foreground">Heading 3 — Semibold</h3>
            <h4 className="text-xl font-medium text-foreground">Heading 4 — Medium</h4>
            <p className="text-base text-foreground">Body text — Regular. AbleBridge connects people with disabilities to mentors.</p>
            <p className="text-sm text-muted-foreground">Small / muted text — Used for helper text and descriptions.</p>
          </div>
        </Section>

        {/* Buttons */}
        <Section title="Buttons">
          <div className="space-y-6">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Variants</h3>
              <div className="flex flex-wrap gap-3">
                <Button variant="primary">Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
                <Button variant="link">Link</Button>
                <Button variant="outline">Outline</Button>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Sizes</h3>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button size="md">Medium</Button>
                <Button size="lg">Large</Button>
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-muted-foreground mb-3">States</h3>
              <div className="flex flex-wrap gap-3">
                <Button>Default</Button>
                <Button disabled>Disabled</Button>
                <Button loading>Loading</Button>
              </div>
            </div>
          </div>
        </Section>

        {/* Inputs */}
        <Section title="Inputs">
          <div className="max-w-md space-y-6">
            <Input label="Full Name" placeholder="Enter your name" required />
            <Input label="Email" type="email" placeholder="you@example.com" helperText="We'll never share your email." />
            <Input label="Username" placeholder="Choose a username" error="Username is already taken" />
            <Input label="Bio snippet" placeholder="Brief intro…" maxLength={100} showCount />
            <Input label="Disabled" placeholder="Can't edit this" disabled />
          </div>
        </Section>

        {/* Textarea */}
        <Section title="Textarea">
          <div className="max-w-md space-y-6">
            <Textarea label="About You" placeholder="Tell us about yourself…" required />
            <Textarea label="With counter" placeholder="Type here…" maxLength={200} showCount />
            <Textarea label="Error state" error="This field is required" />
          </div>
        </Section>

        {/* Cards */}
        <Section title="Cards">
          <div className="grid sm:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Default Card</CardTitle>
                <CardDescription>A basic card component</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Card content goes here.</p>
              </CardContent>
            </Card>
            <Card variant="interactive">
              <CardHeader>
                <CardTitle>Interactive Card</CardTitle>
                <CardDescription>Click or focus me</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Has hover shadow and focus ring.</p>
              </CardContent>
            </Card>
            <Card variant="selected">
              <CardHeader>
                <CardTitle>Selected Card</CardTitle>
                <CardDescription>Currently selected</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">Brand border indicates selection.</p>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* Badges */}
        <Section title="Badges">
          <div className="flex flex-wrap gap-3">
            <Badge variant="brand">Brand</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="error">Error</Badge>
            <Badge variant="neutral">Neutral</Badge>
            <Badge variant="outline">Outline</Badge>
          </div>
          <div className="flex flex-wrap gap-3 mt-4">
            <Badge variant="brand" size="md">Free</Badge>
            <Badge variant="success" size="md">Verified</Badge>
            <Badge variant="neutral" size="md">Visual Impairment</Badge>
          </div>
        </Section>

        {/* Avatars */}
        <Section title="Avatars">
          <div className="flex flex-wrap items-end gap-4">
            {(["xs", "sm", "md", "lg", "xl", "2xl"] as const).map((size) => (
              <Avatar key={size} size={size}>
                <AvatarFallback>AB</AvatarFallback>
              </Avatar>
            ))}
          </div>
          <div className="flex items-center gap-4 mt-6">
            <Avatar size="lg" showOnline>
              <AvatarFallback>JD</AvatarFallback>
            </Avatar>
            <Avatar size="lg">
              <AvatarImage src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&h=80&fit=crop&crop=face" alt="Example avatar" />
              <AvatarFallback>AV</AvatarFallback>
            </Avatar>
          </div>
        </Section>

        {/* Progress */}
        <Section title="Progress Bar">
          <div className="max-w-md space-y-6">
            <Progress value={25} label="Profile completion" showPercent />
            <Progress value={68} label="Onboarding" showPercent />
            <Progress value={100} label="Complete" showPercent />
          </div>
        </Section>

        {/* Skeletons */}
        <Section title="Skeletons">
          <div className="space-y-4 max-w-md">
            <div className="flex items-center gap-3">
              <Skeleton variant="avatar" />
              <div className="space-y-2 flex-1">
                <Skeleton variant="text-line" />
                <Skeleton className="w-1/2" />
              </div>
            </div>
            <Skeleton variant="card" />
            <Skeleton variant="table-row" />
            <Skeleton variant="table-row" />
          </div>
        </Section>

        {/* Empty State */}
        <Section title="Empty State">
          <Card>
            <EmptyState
              icon={Search}
              heading="No mentors found"
              description="Try adjusting your search filters or browse all available mentors."
              actionLabel="Browse All Mentors"
              onAction={() => {}}
            />
          </Card>
        </Section>

        {/* Tag Input */}
        <Section title="Tag Input">
          <div className="max-w-md">
            <TagInput
              label="Skills & Interests"
              tags={tags}
              onChange={setTags}
              suggestions={["Accessibility", "Career Coaching", "Resume Review", "Interview Prep", "Web Development", "Design"]}
              maxTags={5}
            />
          </div>
        </Section>

        {/* Toasts */}
        <Section title="Toasts">
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" onClick={() => toast({ title: "Success!", description: "Your profile was updated." })}>
              Show Toast
            </Button>
            <Button variant="danger" onClick={() => toast({ title: "Error", description: "Something went wrong.", variant: "destructive" })}>
              Show Error Toast
            </Button>
          </div>
        </Section>

        {/* Accessibility Widget */}
        <Section title="Accessibility Widget">
          <Card>
            <CardContent className="pt-5">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-primary mt-0.5 shrink-0" aria-hidden="true" />
                <p className="text-sm text-muted-foreground">
                  The accessibility widget is the floating button in the bottom-left corner.
                  Click it to adjust text size, enable high contrast mode, switch to the
                  OpenDyslexic font, or reduce motion. Settings persist across sessions.
                </p>
              </div>
            </CardContent>
          </Card>
        </Section>
      </div>
    </PageLayout>
  )
}
