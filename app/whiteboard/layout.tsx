import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Whiteboard – ZSpace',
  description: 'Collaborate visually, design structures, add sticky notes, and generate AI diagrams.',
};

export default function WhiteboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
