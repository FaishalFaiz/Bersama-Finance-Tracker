import { BenefitsSection } from "@/components/landing/benefits";
import { ComparisonSection } from "@/components/landing/comparison";
import { CtaSection } from "@/components/landing/cta";
import { LandingFooter } from "@/components/landing/footer";
import { LandingHeader } from "@/components/landing/header";
import { LandingHero } from "@/components/landing/hero";
import { HowItWorksSection } from "@/components/landing/how-it-works";
import { ProblemSection } from "@/components/landing/problem-section";

export default function HomePage() {
  const botHandle = process.env.TELEGRAM_BOT_USERNAME ?? "BersamaFinanceBot";
  const telegramUrl = `https://t.me/${botHandle}`;

  return (
    <div className="bg-background font-body-md text-body-md text-on-background min-h-dvh">
      <LandingHeader />
      <main>
        <LandingHero telegramUrl={telegramUrl} botHandle={botHandle} />
        <ProblemSection />
        <HowItWorksSection />
        <BenefitsSection botHandle={botHandle} />
        <ComparisonSection />
        <CtaSection telegramUrl={telegramUrl} />
      </main>
      <LandingFooter />
    </div>
  );
}
