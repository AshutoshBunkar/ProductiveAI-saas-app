import "../ai.css";
import AppShell from "@/app/components/AppShell";

export default function AIAppsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
