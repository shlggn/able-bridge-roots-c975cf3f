import { LandingNav } from "@/components/landing/LandingNav"
import { LandingFooter } from "@/components/landing/LandingFooter"

export default function Accessibility() {
  return (
    <div className="flex min-h-screen flex-col">
      <LandingNav />
      <main className="flex-1 pt-16">
        <div className="mx-auto max-w-3xl px-4 py-16">
          <h1 className="text-3xl font-extrabold text-foreground mb-8">Accessibility Statement</h1>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Our Commitment</h2>
            <p className="text-muted-foreground leading-relaxed">
              AbleBridge is built by and for the disability community. Accessibility is not an afterthought — it is the foundation of everything we build. We are committed to ensuring that every user, regardless of ability, can fully participate in our platform.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Standards We Meet</h2>
            <p className="text-muted-foreground leading-relaxed">
              We aim to meet WCAG 2.1 Level AA standards across all pages and interactions. Our development process includes accessibility audits, keyboard navigation testing, and screen reader compatibility checks with NVDA, JAWS, VoiceOver, and TalkBack.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Features We've Built</h2>
            <ul className="list-disc list-inside text-muted-foreground space-y-2">
              <li>Adjustable font size scaling (75%–150%)</li>
              <li>High-contrast mode for users with low vision</li>
              <li>OpenDyslexic font option</li>
              <li>Reduced motion preference support</li>
              <li>Full keyboard navigation across all interactions</li>
              <li>Screen reader optimised labels and announcements</li>
              <li>Minimum 44px touch targets throughout</li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">Known Limitations</h2>
            <p className="text-muted-foreground leading-relaxed">
              We are continuously improving. Some third-party integrations (e.g., video calling providers) may not meet our accessibility standards. We are working with providers to improve this and clearly communicate any limitations before sessions.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-3">How to Report an Issue</h2>
            <p className="text-muted-foreground leading-relaxed">
              If you encounter any accessibility barriers, we want to know. Please contact us at{" "}
              <a href="mailto:accessibility@ablebridge.com" className="text-primary underline">accessibility@ablebridge.com</a>.
              We aim to respond within 2 business days and resolve issues as quickly as possible.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-foreground mb-3">Contact Information</h2>
            <p className="text-muted-foreground leading-relaxed">
              Email: <a href="mailto:accessibility@ablebridge.com" className="text-primary underline">accessibility@ablebridge.com</a>
            </p>
          </section>
        </div>
      </main>
      <LandingFooter />
    </div>
  )
}
