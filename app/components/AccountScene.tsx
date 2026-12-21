import type { ReactNode } from "react";
import { Glass } from "./Glass";

export default function AccountScene({ children }: { children: ReactNode }) {
  return (
    <div data-scene="account" className="account-scene">
      <div className="account-frame glass-host">
        <Glass />
        <div className="mb-4 flex items-center justify-center gap-2 font-semibold tracking-tight">
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-primary text-primary-foreground">Z</span>
          <span className="text-xl">ZSpace</span>
        </div>
        {children}
      </div>
    </div>
  );
}
