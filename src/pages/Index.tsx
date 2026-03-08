import { PageLayout } from "@/components/PageLayout"
import { Button } from "@/components/ui/button"
import { Users, Target, Lightbulb, Heart } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const features = [
  {
    icon: Users,
    title: "Peer Mentorship",
    description: "Connect with mentors who understand your journey through shared lived experience.",
  },
  {
    icon: Target,
    title: "Career Growth",
    description: "Get guidance on job search, interviews, workplace accommodations, and advancement.",
  },
  {
    icon: Lightbulb,
    title: "Skill Building",
    description: "Learn new skills with mentors who adapt their teaching to your needs.",
  },
  {
    icon: Heart,
    title: "Community Support",
    description: "Join a welcoming community built on understanding, respect, and empowerment.",
  },
]

const Index = () => {
  return (
    <PageLayout>
      {/* Hero */}
      <section className="py-16 md:py-24 text-center" aria-labelledby="hero-heading">
        <Badge variant="brand" size="md" className="mb-4">Built for the disability community</Badge>
        <h1 id="hero-heading" className="text-4xl md:text-6xl font-extrabold text-foreground mb-6 leading-tight max-w-3xl mx-auto">
          Find Your Mentor.{" "}
          <span className="text-primary">Build Your Future.</span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
          AbleBridge connects people with disabilities to mentors for career growth,
          skill building, and lived-experience support. Because everyone deserves
          guidance that truly understands.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button variant="primary" size="lg">
            Find a Mentor
          </Button>
          <Button variant="secondary" size="lg">
            Become a Mentor
          </Button>
        </div>
      </section>

      {/* Features */}
      <section className="py-16" aria-labelledby="features-heading">
        <h2 id="features-heading" className="text-2xl font-bold text-foreground text-center mb-10">
          Why AbleBridge?
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => (
            <Card key={f.title} className="text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary mx-auto mb-4">
                <f.icon className="h-6 w-6 text-primary" aria-hidden="true" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.description}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 text-center rounded-2xl bg-secondary px-6" aria-labelledby="cta-heading">
        <h2 id="cta-heading" className="text-2xl font-bold text-secondary-foreground mb-4">
          Ready to get started?
        </h2>
        <p className="text-muted-foreground mb-6 max-w-lg mx-auto">
          Join hundreds of mentors and mentees who are building careers and confidence together.
        </p>
        <Button variant="primary" size="lg">
          Join AbleBridge — It's Free
        </Button>
      </section>
    </PageLayout>
  )
}

export default Index
