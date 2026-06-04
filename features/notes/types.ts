export type NoteColor =
  | 'default'
  | 'rose'
  | 'amber'
  | 'emerald'
  | 'sky'
  | 'violet'
  | 'orange';

export interface Note {
  id: string;
  title: string;
  content: string; // Tiptap JSON serialised as string
  color: NoteColor;
  isPinned: boolean;
  isDeleted: boolean;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export type SaveStatus = 'idle' | 'saving' | 'saved';
