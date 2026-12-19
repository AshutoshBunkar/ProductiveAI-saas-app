const sections: Record<string, string[]> = {
  "Blank Page": [],
  "Project Plan": ["Goal", "Milestones", "Owners and deadlines", "Risks"],
  "Meeting Notes": ["Attendees", "Agenda", "Decisions", "Action items"],
  PRD: ["Problem", "User needs", "Requirements", "Success criteria"],
  "Research Notes": ["Question", "Sources", "Findings", "Open questions"],
  "Task Plan": ["Objective", "Next actions", "Dependencies", "Definition of done"],
};

export const TEMPLATES = Object.keys(sections);

export function pageTemplate(type: string) {
  if (!TEMPLATES.includes(type)) throw new Error("Unknown page template");
  const content = sections[type].flatMap(text => [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] },
    { type: "paragraph" },
  ]);
  return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
}
