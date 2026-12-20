"use client";

import { Glass } from "@/app/components/Glass";

import React, { useState, useEffect, useLayoutEffect, useRef } from "react";
import { MoreHorizontal, MoreVertical } from "lucide-react";

export type ActionMenuItem = {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  danger?: boolean;
};

interface Props {
  items: ActionMenuItem[];
  vertical?: boolean;
}

export function ActionMenu({ items, vertical = true }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const panel = useRef<HTMLDivElement>(null);

  // Table rows scroll inside their own panel. Keep the menu in the viewport.
  useLayoutEffect(() => {
    const anchor = menuRef.current;
    const menu = panel.current;
    if (!isOpen || !anchor || !menu) return;
    const position = () => {
      const rect = anchor.getBoundingClientRect();
      const { offsetHeight: height, offsetWidth: width } = menu;
      const below = rect.bottom + 4;
      const top = below + height <= window.innerHeight - 8 ? below : rect.top - height - 4;
      menu.style.top = Math.max(8, top) + "px";
      menu.style.left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)) + "px";
    };
    position();
    window.addEventListener("scroll", position, true);
    window.addEventListener("resize", position);
    return () => {
      window.removeEventListener("scroll", position, true);
      window.removeEventListener("resize", position);
    };
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleEscape);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const toggleOpen = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsOpen(!isOpen);
  };

  return (
    <div className="relative" ref={menuRef} onClick={(e) => e.stopPropagation()}>
      <button
        aria-label="More actions" aria-expanded={isOpen}
        onClick={toggleOpen}
        className="grid size-11 place-items-center text-muted-foreground hover:text-foreground hover:bg-secondary rounded-full transition-colors"
      >
        {vertical ? <MoreVertical size={18} /> : <MoreHorizontal size={18} />}
      </button>

      {isOpen && (
        <div ref={panel} className="glass-host glass-menu fixed z-50 max-h-[calc(100dvh-16px)] w-56 overflow-y-auto p-2">
          <Glass />
          {items.map((item, idx) => (
            <button
              key={idx}
              onClick={() => {
                setIsOpen(false);
                item.onClick();
              }}
              className={`w-full flex items-center gap-3 px-4 py-2 text-sm text-left transition-colors ${
                item.danger
                  ? "text-red-600 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-950"
                  : "text-foreground hover:bg-secondary"
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
