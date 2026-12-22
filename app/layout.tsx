import { auth } from "@clerk/nextjs/server";
import { getUserSettings } from "./settings/actions";
import { ThemeBootstrap, ThemeProvider } from "./components/ThemeProvider";
import { ClerkProvider } from '@clerk/nextjs';
import "./globals.css";
import "./tokens.css";
import "./liquid.css";
import "./editors.css";
import "./account.css";
import "./scenes.css";
import "./loading.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ZSpace - Productivity Workspace",
  description:
    "A modern workspace for notes, tasks, whiteboards, and AI-powered planning.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { userId } = await auth();
  // Resolve explicit preferences in the HTML, even on a new device.
  const preference = userId ? await getUserSettings().then(s => s.theme).catch(() => null) : "system";
  const cacheKey = userId ? "zspace:theme:" + userId : null;
  return (
    <html lang="en" data-theme={preference ?? undefined} suppressHydrationWarning>
      <body style={{ margin: 0, padding: 0 }}>
        <ThemeBootstrap cacheKey={cacheKey} />
        <ClerkProvider appearance={{
          variables: {
            colorPrimary: "hsl(var(--primary))",
            colorPrimaryForeground: "hsl(var(--primary-foreground))",
            colorInput: "hsl(var(--card))",
            colorInputForeground: "hsl(var(--foreground))",
            colorNeutral: "hsl(var(--foreground))",
            colorBackground: "hsl(var(--card))",
            colorForeground: "hsl(var(--foreground))",
            colorMutedForeground: "hsl(var(--muted-foreground))",
            colorRing: "hsl(var(--ring))",
            fontFamily: "var(--font-ui)",
            borderRadius: "1rem",
          },
          elements: {
            formButtonPrimary: { borderRadius: "999px", minHeight: "44px" },
            socialButtonsBlockButton: { borderRadius: "999px", minHeight: "44px" },
            formFieldInput: { minHeight: "44px", borderRadius: "16px" },
            cardBox: { borderRadius: "24px", boxShadow: "0 4px 18px #13252912" },
          },
        }}>
          <ThemeProvider initial={preference} cacheKey={cacheKey}>{children}</ThemeProvider>
        </ClerkProvider>
      </body>
    </html>
  );
}
