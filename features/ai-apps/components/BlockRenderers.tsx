"use client";

import { Card, CardContent, CardHeader, CardTitle, Table, TableBody, TableCell, TableHead, TableHeader, TableRow, Checkbox, Input, Button, Badge, Progress, Textarea } from "./ui-mock";

export function StatsBlock({ title }: { title?: string }) {
  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{title || "Stat"}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">0</div>
      </CardContent>
    </Card>
  );
}

export function TableBlock({ title, columns, rows }: { title?: string, columns?: string[], rows?: any[] }) {
  return (
    <Card className="shadow-sm">
      {title && (
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent>
        <div className="rounded-md border">
          <Table>
            {columns && (
              <TableHeader>
                <TableRow>
                  {columns.map((col, i) => (
                    <TableHead key={i}>{col}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
            )}
            <TableBody>
              {rows && rows.length > 0 ? (
                rows.map((row, i) => (
                  <TableRow key={i}>
                    {columns?.map((col, j) => (
                      <TableCell key={j}>{row[col]}</TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={columns?.length || 1} className="text-center text-muted-foreground py-6">
                    No data available.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

export function ChecklistBlock({ title }: { title?: string }) {
  return (
    <Card className="shadow-sm">
      {title && (
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="flex items-center space-x-2">
            <Checkbox id={`check-${i}`} />
            <label htmlFor={`check-${i}`} className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
              Sample item {i}
            </label>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function FormBlock({ title }: { title?: string }) {
  return (
    <Card className="shadow-sm">
      {title && (
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">Input Field</label>
          <Input placeholder="Enter value..." />
        </div>
        <Button>Submit</Button>
      </CardContent>
    </Card>
  );
}

export function NotesBlock({ title }: { title?: string }) {
  return (
    <Card className="shadow-sm">
      {title && (
        <CardHeader>
          <CardTitle className="text-lg">{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent>
        <Textarea placeholder="Type your notes here..." className="min-h-[120px]" />
      </CardContent>
    </Card>
  );
}

export function CardGridBlock({ title }: { title?: string }) {
  return (
    <div className="space-y-4">
      {title && <h3 className="text-lg font-semibold">{title}</h3>}
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((i) => (
           <Card key={i} className="shadow-sm">
             <CardHeader>
               <CardTitle className="text-base">Card {i}</CardTitle>
             </CardHeader>
             <CardContent>
               <p className="text-sm text-muted-foreground">Sample content for this card block.</p>
             </CardContent>
           </Card>
        ))}
      </div>
    </div>
  );
}

export function PlaceholderBlock({ type, title }: { type: string, title?: string }) {
  return (
    <Card className="border-dashed shadow-none bg-muted/30">
      <CardContent className="flex flex-col items-center justify-center p-10 text-center">
        <p className="text-sm font-medium text-muted-foreground mb-1">{title || type}</p>
        <p className="text-xs text-muted-foreground">({type} block placeholder)</p>
      </CardContent>
    </Card>
  );
}
