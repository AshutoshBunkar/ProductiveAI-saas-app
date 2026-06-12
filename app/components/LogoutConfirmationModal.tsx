"use client";

import { useClerk } from "@clerk/nextjs";
import { LogOut, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Props {
  onClose: () => void;
}

export default function LogoutConfirmationModal({ onClose }: Props) {
  const { signOut } = useClerk();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        if (!isLoggingOut) onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose, isLoggingOut]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await signOut({ redirectUrl: '/sign-in' });
    } catch (error) {
      console.error("Failed to logout:", error);
      setIsLoggingOut(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
      <div 
        ref={modalRef}
        className="w-full max-w-sm overflow-hidden rounded-2xl bg-background shadow-2xl ring-1 ring-border p-6"
      >
        <div className="flex flex-col items-center text-center">
          <div className="h-12 w-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mb-4">
            <LogOut className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Log out of ZSpace?</h2>
          <p className="text-sm text-slate-500 mb-6">
            You will be returned to the login screen.
          </p>
          <div className="flex w-full gap-3">
            <button 
              onClick={onClose}
              disabled={isLoggingOut}
              className="flex-1 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-secondary disabled:opacity-50"
            >
              Cancel
            </button>
            <button 
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex-1 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-50"
            >
              {isLoggingOut ? "Logging out..." : "Log out"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
