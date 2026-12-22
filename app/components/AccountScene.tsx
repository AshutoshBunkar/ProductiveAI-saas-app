import type { ReactNode } from "react";
import { Glass } from "./Glass";

export default function AccountScene({ children }: { children: ReactNode }) {
  return (
    <div data-scene="account" className="account-scene">
      <div className="account-frame glass-host">
        <Glass />
        <div className="account-brand">
          <span aria-hidden="true" className="account-mark">Z</span>
          <span className="text-xl">ZSpace</span>
        </div>
        {children}
      </div>
    </div>
  );
}
