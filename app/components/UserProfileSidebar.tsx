"use client";

import { Glass } from "./Glass";
import Image from "next/image";
import { useUser } from "@clerk/nextjs";
import { useState, useRef, useEffect } from "react";
import { ChevronsUpDown } from "lucide-react";
import UserProfileDropdown from "./UserProfileDropdown";

export default function UserProfileSidebar({ isCollapsed }: { isCollapsed: boolean }) {
  const { user } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  if (!user) return null;

  return (
    <div className="relative p-3" ref={dropdownRef}>
      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute bottom-[calc(100%+8px)] left-3 z-50 glass-host glass-menu w-[min(240px,80vw)] p-2 animate-in fade-in slide-in-from-bottom-2 duration-200">
          <Glass />
          <UserProfileDropdown onClose={() => setIsOpen(false)} />
        </div>
      )}

      {/* User Card */}
      <button
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className={[
          "group relative flex w-full items-center gap-3 rounded-full p-1.5 transition hover:bg-secondary outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
          isCollapsed ? "justify-center" : "",
        ].join(" ")}
        aria-label="User profile menu"
      >
        <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-[#25414a] text-xs font-semibold text-white shadow-sm">
          {user.imageUrl ? (
            <Image unoptimized width={32} height={32} src={user.imageUrl} alt={user.fullName || "User"} className="h-full w-full object-cover" />
          ) : (
            user.firstName?.charAt(0) || "U"
          )}
        </div>
        
        {!isCollapsed && (
          <>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-semibold text-foreground">{user.fullName}</p>
              <p className="truncate text-xs font-medium text-muted-foreground">{user.primaryEmailAddress?.emailAddress}</p>
            </div>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </>
        )}
      </button>

    </div>
  );
}
