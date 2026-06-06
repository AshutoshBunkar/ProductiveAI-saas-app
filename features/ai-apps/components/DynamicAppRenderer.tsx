"use client";

import { 
  StatsBlock, 
  TableBlock, 
  ChecklistBlock, 
  FormBlock, 
  NotesBlock, 
  CardGridBlock, 
  PlaceholderBlock 
} from "./BlockRenderers";
import { Button } from "./ui-mock";

interface Section {
  id: string;
  type: string;
  title?: string;
  columns?: string[];
  rows?: any[];
}

interface Action {
  label: string;
  type: string;
}

interface DynamicAppRendererProps {
  config: {
    appName: string;
    description: string;
    icon: string;
    color: string;
    layout: string;
    sections: Section[];
    actions: Action[];
  };
}

export default function DynamicAppRenderer({ config }: DynamicAppRendererProps) {
  if (!config) return null;

  return (
    <div className="mx-auto max-w-5xl space-y-8 p-4 md:p-8">
      {/* Header */}
      <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" style={{ color: config.color || "inherit" }}>
            {config.appName}
          </h1>
          <p className="text-muted-foreground mt-1">{config.description}</p>
        </div>
        
        {config.actions && config.actions.length > 0 && (
          <div className="flex gap-2">
            {config.actions.map((action, i) => (
              <Button key={i} style={{ backgroundColor: action.type === "primary" ? config.color : undefined }}>
                {action.label}
              </Button>
            ))}
          </div>
        )}
      </header>

      {/* Sections rendering */}
      <main className="space-y-8">
        {/* We can group stats at the top if there are multiple */}
        {config.sections && config.sections.length > 0 ? (
          <div className="grid gap-6">
            {config.sections.map((section, idx) => {
              switch (section.type) {
                case "stats":
                  return <StatsBlock key={idx} title={section.title} />;
                case "table":
                  return <TableBlock key={idx} title={section.title} columns={section.columns} rows={section.rows} />;
                case "checklist":
                  return <ChecklistBlock key={idx} title={section.title} />;
                case "form":
                  return <FormBlock key={idx} title={section.title} />;
                case "notes":
                  return <NotesBlock key={idx} title={section.title} />;
                case "card-grid":
                  return <CardGridBlock key={idx} title={section.title} />;
                case "calendar-placeholder":
                case "charts-placeholder":
                case "kanban-placeholder":
                  return <PlaceholderBlock key={idx} type={section.type} title={section.title} />;
                default:
                  return (
                    <div key={idx} className="p-4 border border-red-200 bg-red-50 text-red-600 rounded-md">
                      Unsupported block type: {section.type}
                    </div>
                  );
              }
            })}
          </div>
        ) : (
          <div className="py-12 text-center text-muted-foreground">
            No sections found in configuration.
          </div>
        )}
      </main>
    </div>
  );
}
