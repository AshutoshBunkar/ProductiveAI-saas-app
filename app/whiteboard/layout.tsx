import { EditorTheme } from "@/app/components/EditorTheme";
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Whiteboard – ZSpace',
  description: 'Sketch on this device, design structures, add sticky notes, and generate AI diagrams.',
};

export default function WhiteboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <EditorTheme scene="whiteboard">{children}</EditorTheme>;
}
