"use client";

import { useClerk } from "@clerk/nextjs";
import { LogOut } from "lucide-react";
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
        role="dialog" aria-modal="true" aria-label="Log out of ZSpace"
        className="account-dialog w-full max-w-sm p-6"
      >
        <div className="flex flex-col items-center text-center">
          <div className="h-12 w-12 rounded-full bg-secondary text-primary flex items-center justify-center mb-4">
            <LogOut className="h-6 w-6" />
          </div>
          <h2 className="workspace-heading mb-2">Log out of ZSpace?</h2>
          <p className="text-sm text-muted-foreground mb-6">
            You will be returned to the login screen.
          </p>
          <div className="flex w-full gap-3">
            <button 
              onClick={onClose}
              disabled={isLoggingOut}
              className="account-secondary flex-1"
            >
              Cancel
            </button>
            <button 
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="account-danger flex-1"
            >
              {isLoggingOut ? "Logging out..." : "Log out"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
