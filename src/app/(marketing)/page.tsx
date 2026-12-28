import {
  ArrowRight,
  Calculator,
  Camera,
  CheckCircle2,
  Clock,
  Coins,
  FileDown,
  FileX2,
  Smartphone,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import {
  ApproveScreen,
  ExportScreen,
  HeroMock,
  SnapScreen,
  SpendChart,
} from "@/components/landing/mocks";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const title = "Crewledger — Charter accounts done before the last night";
const description =
  "Crew snap every receipt as they pay. Crewledger converts the currency, the captain approves, and your APA balance is always live.";
const appUrl = process.env.NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  // Set NEXT_PUBLIC_APP_URL in production, or the canonical and og:url stay relative.
  metadataBase: appUrl ? new URL(appUrl) : undefined,
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url: "/",
    siteName: "Crewledger",
    type: "website",
  },
  twitter: { card: "summary_large_image", title, description },
};

const navLinks = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Pricing", href: "#start" },
];

const problems = [
  {
    icon: FileX2,
    title: "Paper receipts get lost",
    text: "A week of provisioning runs, tenders and taxis leaves slips in pockets, drawers and the bilge.",
  },
  {
    icon: Clock,
    title: "Reconciling takes hours on the last night",
    text: "While guests enjoy their final dinner, the captain is still matching receipts to a spreadsheet.",
  },
  {
    icon: Calculator,
    title: "Currency conversions by hand",
    text: "Euros in Antibes, francs in Geneva, dollars online. Every line needs a rate looked up and typed in.",
  },
];

const steps = [
  {
    title: "Snap the receipt",
    text: "Crew photograph the receipt the moment they pay and add the amount, category and charter.",
    mock: <SnapScreen />,
  },
  {
    title: "Captain approves",
    text: "Each expense lands with the captain, already converted, ready to approve or query.",
    mock: <ApproveScreen />,
  },
  {
    title: "Export the report",
    text: "At the end of the charter, send the full account with every receipt attached.",
    mock: <ExportScreen />,
  },
];

const apaFeature = {
  icon: Wallet,
  title: "APA budget tracking",
  text: "A live balance of what is spent and what is left of the APA.",
};

const smallFeatures = [
  { icon: Camera, title: "Receipt photos", text: "Every expense carries its receipt, so nothing is argued later." },
  { icon: Coins, title: "Multi-currency", text: "Log in EUR, USD, GBP or CHF and see it in the charter currency." },
  { icon: CheckCircle2, title: "Approvals", text: "The captain signs off each expense before it reaches the report." },
  { icon: FileDown, title: "CSV reports", text: "Export a clean file for the broker, owner or management company." },
  { icon: Smartphone, title: "Works on any phone", text: "Opens in the browser on the phone your crew already carry." },
];

const sectionHeading = "text-3xl font-semibold tracking-tight text-balance sm:text-4xl";

export default function LandingPage() {
  return (
    <div className="theme-landing min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <Link href="/" aria-label="Crewledger home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            {navLinks.map((l) => (
              <a key={l.label} href={l.href} className="transition-colors hover:text-foreground">
                {l.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium hover:text-primary">
              Log in
            </Link>
            <Button asChild className="h-9 rounded-lg border-0 px-4 shadow hover:bg-primary/90">
              <Link href="/signup">Start free</Link>
            </Button>
          </div>
        </div>
      </header>

      <main>
        <section>
          <div className="mx-auto grid max-w-6xl gap-12 px-5 pt-12 pb-16 lg:grid-cols-2 lg:items-center lg:gap-16 lg:pt-24 lg:pb-24">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <span className="size-1.5 rounded-full bg-gold" aria-hidden="true" />
                For charter captains and crew
              </p>
              <h1 className="mt-6 text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl lg:text-[3.5rem]">
                Charter accounts done before the last night.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                {description}
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="h-12 gap-2 rounded-lg border-0 px-6 text-base shadow hover:bg-primary/90">
                  <Link href="/signup">
                    Start free <ArrowRight />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="h-12 rounded-lg bg-card px-6 text-base shadow-sm">
                  <a href="#how-it-works">See how it works</a>
                </Button>
              </div>
            </div>

            <HeroMock />
          </div>
        </section>

        <section className="border-y">
          <p className="mx-auto max-w-6xl px-5 py-4 text-center text-sm text-muted-foreground">
            Built for captains, chief stews and pursers
          </p>
        </section>

        <section>
          <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
            <h2 className={cn(sectionHeading, "max-w-2xl")}>
              The last night should not be spent on a spreadsheet.
            </h2>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {problems.map((p) => (
                <article key={p.title} className="rounded-lg border bg-card p-6">
                  <p.icon className="size-5 text-primary" aria-hidden="true" />
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">{p.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-16 border-t">
          <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
            <h2 className={sectionHeading}>How it works</h2>
            <ol className="mt-10 grid gap-10 md:grid-cols-3 md:gap-6">
              {steps.map((s, i) => (
                <li key={s.title}>
                  {s.mock}
                  <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                    <span className="flex size-7 items-center justify-center rounded-full border bg-card text-sm font-semibold text-primary">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold tracking-tight">{s.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{s.text}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="product" className="scroll-mt-16 border-t">
          <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
            <h2 className={sectionHeading}>Everything the charter account needs</h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <article className="rounded-lg border bg-card p-6 sm:col-span-2 lg:row-span-2">
                <apaFeature.icon className="size-5 text-primary" aria-hidden="true" />
                <h3 className="mt-4 text-xl font-semibold tracking-tight">{apaFeature.title}</h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">{apaFeature.text}</p>
                <SpendChart />
              </article>
              {smallFeatures.map((f) => (
                <article key={f.title} className="rounded-lg border bg-card p-6">
                  <f.icon className="size-5 text-primary" aria-hidden="true" />
                  <h3 className="mt-4 font-semibold tracking-tight">{f.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="start" className="scroll-mt-16 bg-primary text-primary-foreground">
          <div className="mx-auto max-w-3xl px-5 py-20 text-center md:py-28">
            <h2 className={sectionHeading}>Hand over the accounts with the keys.</h2>
            <p className="mt-4 text-primary-foreground/80">
              Log your first expense in under a minute. No card needed.
            </p>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="mt-8 h-12 gap-2 rounded-lg border-gold bg-transparent px-6 text-base text-primary-foreground shadow-sm hover:bg-gold hover:text-foreground"
            >
              <Link href="/signup">
                Start free <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>
      </main>

      <footer>
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <Logo className="text-foreground" />
          <p>© 2026 Crewledger. Built for life on board.</p>
        </div>
      </footer>
    </div>
  );
}
