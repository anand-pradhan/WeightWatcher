import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { Navigation } from "@/components/Navigation";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "WeightWatcher — Daily Tracking",
  description: "Track your weight and food intake with beautiful charts.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          {/*
            Auth pages (login / signup) use their own centered layout via the
            (auth) route group. The root layout wraps everything with the
            bottom Navigation; Navigation itself hides itself on auth routes.
          */}
          <div className="min-h-screen bg-background">
            {children}
            <Navigation />
          </div>
        </Providers>
      </body>
    </html>
  );
}
