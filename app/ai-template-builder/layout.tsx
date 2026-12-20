import "../ai.css";
import AppShell from "@/app/components/AppShell";

export default function AITemplateBuilderLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
