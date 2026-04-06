import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Resume.Tailor — AI-powered LaTeX Resume Customizer",
  description: "Tailor your LaTeX resume to any job using Claude AI. Paste your Overleaf resume, add job details, get a perfectly targeted version.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Syne:wght@400;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ fontFamily: "'IBM Plex Mono', monospace", margin: 0, padding: 0 }}>
        {children}
      </body>
    </html>
  );
}
