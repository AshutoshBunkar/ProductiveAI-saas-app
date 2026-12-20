import { ClerkProvider } from '@clerk/nextjs';
import "./globals.css";
import "./liquid.css";
import "./editors.css";
import "./account.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ZSpace - Productivity Workspace",
  description:
    "A modern workspace for notes, tasks, whiteboards, and AI-powered planning.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider appearance={{
      variables: {
        colorPrimary: "#25414a",
        colorBackground: "#fcfcfa",
        colorForeground: "#202929",
        colorMutedForeground: "#526463",
        colorRing: "#557b79",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif",
        borderRadius: "1rem",
      },
      elements: {
        formButtonPrimary: { borderRadius: "999px", minHeight: "44px" },
        socialButtonsBlockButton: { borderRadius: "999px", minHeight: "44px" },
        formFieldInput: { minHeight: "44px", borderRadius: "16px" },
        cardBox: { borderRadius: "24px", boxShadow: "0 4px 18px #13252912" },
      },
    }}>
      <html lang="en">
        <body style={{ margin: 0, padding: 0 }}>
          {children}
        </body>
      </html>
    </ClerkProvider>
  );
}
