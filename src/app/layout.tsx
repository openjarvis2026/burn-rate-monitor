import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Burn Rate Monitor",
  description: "Real-time salary & income burn rate tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
