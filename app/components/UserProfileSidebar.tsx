"use client";

import { useUser } from "@clerk/nextjs";
import { useState, useRef, useEffect } from "react";
import { ArrowUpRight, ChevronsUpDown } from "lucide-react";
import { useUserStore } from "@/features/user/store";
import UserProfileDropdown from "./UserProfileDropdown";
import UpgradeModal from "./UpgradeModal";
import SubscriptionManagementModal from "./SubscriptionManagementModal";

export default function UserProfileSidebar({ isCollapsed }: { isCollapsed: boolean }) {
  const { user } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const [isUpgradeOpen, setIsUpgradeOpen] = useState(false);
  const { subscriptionPlan } = useUserStore();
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
    <div className="relative mt-auto p-3" ref={dropdownRef}>
      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute bottom-[calc(100%+8px)] left-3 z-50 w-[240px] rounded-xl border border-border bg-card p-1 shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <UserProfileDropdown onClose={() => setIsOpen(false)} />
        </div>
      )}

      {/* User Card */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={[
          "group relative flex w-full items-center gap-3 rounded-lg p-1.5 transition hover:bg-slate-200/60 outline-none focus-visible:ring-2 focus-visible:ring-slate-400",
          isCollapsed ? "justify-center" : "",
        ].join(" ")}
        aria-label="User profile menu"
      >
        <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded bg-slate-900 text-xs font-semibold text-white shadow-sm">
          {user.imageUrl ? (
            <img src={user.imageUrl} alt={user.fullName || "User"} className="h-full w-full object-cover" />
          ) : (
            user.firstName?.charAt(0) || "U"
          )}
        </div>
        
        {!isCollapsed && (
          <>
            <div className="min-w-0 flex-1 text-left">
              <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
              <p className="truncate text-xs font-medium text-slate-500">{user.primaryEmailAddress?.emailAddress}</p>
            </div>
            <ChevronsUpDown className="h-4 w-4 shrink-0 text-slate-400" />
          </>
        )}
      </button>

      {/* Modals */}
      {isUpgradeOpen && subscriptionPlan === "Free" && (
        <UpgradeModal onClose={() => setIsUpgradeOpen(false)} />
      )}
      {isUpgradeOpen && subscriptionPlan !== "Free" && (
        <SubscriptionManagementModal onClose={() => setIsUpgradeOpen(false)} />
      )}
    </div>
  );
}
