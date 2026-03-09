import { LandingNav } from "@/components/landing/LandingNav"
import { LandingFooter } from "@/components/landing/LandingFooter"

export default function Privacy() {
  return (
    <div className="flex min-h-screen flex-col">
      <LandingNav />
      <main className="flex-1 pt-16">
        <div className="mx-auto max-w-3xl px-4 py-16">
          <h1 className="text-3xl font-extrabold text-foreground mb-4">Privacy Policy</h1>

          <div className="bg-secondary rounded-xl p-4 mb-8 border border-border">
            <p className="text-sm font-medium text-secondary-foreground">
              ⚠️ AbleBridge handles disability data with the highest level of care. This data is optional, never sold, and you can delete it at any time.
            </p>
          </div>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">What We Collect</h2>
            <p className="text-muted-foreground leading-relaxed">
              We collect information you provide during registration, onboarding, and while using the platform — including name, email, profile details, and optionally, disability-related information to improve your mentorship experience.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">How We Use Your Data</h2>
            <p className="text-muted-foreground leading-relaxed">
              Your data is used to match you with mentors, personalise your experience, process payments, and improve the platform. We never sell your personal data to third parties.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Disability Data</h2>
            <p className="text-muted-foreground leading-relaxed">
              Disability-related data you share is treated as sensitive information. It is stored securely, only accessible by you and (where you choose) visible in limited form to mentors. You control the visibility of this data at all times, and can delete it permanently from your settings.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Your Rights (GDPR / PIPEDA)</h2>
            <p className="text-muted-foreground leading-relaxed">
              You have the right to access, correct, export, or delete your personal data at any time. Contact us at{" "}
              <a href="mailto:privacy@ablebridge.com" className="text-primary underline">privacy@ablebridge.com</a> for any data requests.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">Contact</h2>
            <p className="text-muted-foreground leading-relaxed">
              For privacy-related questions: <a href="mailto:privacy@ablebridge.com" className="text-primary underline">privacy@ablebridge.com</a>
            </p>
          </section>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}
