import { LandingNav } from "@/components/landing/LandingNav"
import { LandingFooter } from "@/components/landing/LandingFooter"

export default function Terms() {
  return (
    <div className="flex min-h-screen flex-col">
      <LandingNav />
      <main className="flex-1 pt-16">
        <div className="mx-auto max-w-3xl px-4 py-16">
          <h1 className="text-3xl font-extrabold text-foreground mb-8">Terms of Service</h1>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Community Guidelines</h2>
            <p className="text-muted-foreground leading-relaxed">
              AbleBridge is a safe, inclusive space for people with disabilities and their allies. All users must treat each other with respect, dignity, and professionalism. Discrimination, harassment, or exploitation of any kind will result in immediate account suspension.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Mentor Conduct Standards</h2>
            <p className="text-muted-foreground leading-relaxed">
              Mentors must deliver services as described, maintain professional boundaries, and respect mentees' privacy and accessibility needs. Mentors are responsible for providing accurate information about their qualifications and experience.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Refund Policy</h2>
            <p className="text-muted-foreground leading-relaxed">
              Mentees may request a refund within 48 hours of a session if the service was not delivered as described. Refund requests are reviewed by our team and processed within 5 business days. Free sessions are not eligible for refunds.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Disability Data Handling</h2>
            <p className="text-muted-foreground leading-relaxed">
              Any disability-related information shared on AbleBridge is treated with the highest level of care. Users control the visibility of their disability data. Misuse of disability information shared in confidence is a serious violation of these terms.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">Platform Fees</h2>
            <p className="text-muted-foreground leading-relaxed">
              AbleBridge charges a platform commission on paid services. The current rate is displayed to mentors during service setup. Free services incur no fees. Browsing and account creation are always free.
            </p>
          </section>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}
