import { EditorTheme } from "@/app/components/EditorTheme";
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Notes – ZSpace',
  description: 'Write, organise, and refine your notes with AI assistance.',
};

export default function NotesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EditorTheme scene="notes">{children}</EditorTheme>;
}
