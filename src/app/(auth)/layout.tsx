import Link from "next/link";

import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="theme-landing flex flex-1 flex-col bg-background text-foreground">
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-4 py-10">
        <Link href="/" aria-label="Crewledger home" className="self-center">
          <Logo className="text-xl" />
        </Link>
        {children}
      </main>
    </div>
  );
}
