import type { Metadata } from "next";
import { Inter } from "next/font/google";
import NextTopLoader from "nextjs-toploader";

import { appUrl } from "@/lib/app-url";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: appUrl,
  title: "Crewledger",
  description: "Expense tracking for charter yacht crews.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <NextTopLoader color="var(--teal)" showSpinner={false} shadow={false} />
        {children}
      </body>
    </html>
  );
}
