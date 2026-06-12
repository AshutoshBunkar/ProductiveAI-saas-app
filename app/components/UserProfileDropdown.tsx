"use client";

import { useClerk, useUser, useSessionList } from "@clerk/nextjs";
import { useState } from "react";
import { 
  User, Edit, Mail, Key, Shield, Smartphone,
  Repeat, Plus, UserPlus, CreditCard, Settings,
  TrendingUp, Palette, Bell, Languages, LogOut
} from "lucide-react";
import UserProfileModal from "./UserProfileModal";
import LogoutConfirmationModal from "./LogoutConfirmationModal";
import UpgradeModal from "./UpgradeModal";

interface DropdownProps {
  onClose: () => void;
}

export default function UserProfileDropdown({ onClose }: DropdownProps) {
  const { user } = useUser();
  const { openUserProfile, openSignIn, setActive } = useClerk();
  const { sessions } = useSessionList();
  
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);

  if (!user) return null;

  const MenuItem = ({ icon: Icon, label, onClick, className = "" }: { icon: any, label: string, onClick?: () => void, className?: string }) => (
    <button 
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-sm font-medium transition-colors hover:bg-slate-200/50 hover:text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${className}`}
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );

  const SectionTitle = ({ children }: { children: React.ReactNode }) => (
    <div className="px-2 pb-1 pt-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
      {children}
    </div>
  );

  return (
    <>
      <div className="flex flex-col gap-0.5 overflow-y-auto max-h-[60vh] custom-scrollbar text-slate-600">
        
        {/* User Info Header */}
        <div className="flex items-center gap-3 px-2 py-2 mb-1">
          <div className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden rounded bg-slate-900 text-sm font-semibold text-white">
            {user.imageUrl ? (
              <img src={user.imageUrl} alt={user.fullName || "User"} className="h-full w-full object-cover" />
            ) : (
              user.firstName?.charAt(0) || "U"
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
            <p className="truncate text-xs font-medium text-slate-500">{user.primaryEmailAddress?.emailAddress}</p>
          </div>
        </div>

        <hr className="my-1 border-border mx-2" />

        {/* PROFILE */}
        <SectionTitle>Profile</SectionTitle>
        <MenuItem icon={User} label="View Profile" onClick={() => { setIsProfileModalOpen(true); onClose(); }} />
        <MenuItem icon={Edit} label="Edit Profile" onClick={() => { openUserProfile(); onClose(); }} />

        {/* ACCOUNT */}
        <SectionTitle>Account</SectionTitle>
        <MenuItem icon={Mail} label="Change Email" onClick={() => { openUserProfile(); onClose(); }} />
        <MenuItem icon={Key} label="Change Password" onClick={() => { openUserProfile(); onClose(); }} />
        <MenuItem icon={Shield} label="Security Settings" onClick={() => { openUserProfile(); onClose(); }} />
        <MenuItem icon={Smartphone} label="Two Factor Auth" onClick={() => { openUserProfile(); onClose(); }} />

        {/* WORKSPACES */}
        <SectionTitle>Workspaces</SectionTitle>
        <MenuItem icon={Repeat} label="Switch Workspace" />
        <MenuItem icon={Plus} label="Create Workspace" />
        <MenuItem icon={UserPlus} label="Join Workspace" />

        {/* BILLING */}
        <SectionTitle>Billing</SectionTitle>
        <MenuItem icon={CreditCard} label="Current Plan" />
        <MenuItem icon={Settings} label="Billing Settings" />
        <MenuItem icon={TrendingUp} label="Upgrade Plan" onClick={() => { setIsUpgradeModalOpen(true); onClose(); }} />

        {/* PREFERENCES */}
        <SectionTitle>Preferences</SectionTitle>
        <MenuItem icon={Palette} label="Theme" />
        <MenuItem icon={Bell} label="Notifications" />
        <MenuItem icon={Languages} label="Language" />

        <hr className="my-2 border-border mx-2" />

        {/* MULTI ACCOUNT */}
        <SectionTitle>Accounts</SectionTitle>
        {sessions?.map((session) => (
          <MenuItem 
            key={session.id} 
            icon={User} 
            label={session.user?.fullName || session.user?.primaryEmailAddress?.emailAddress || "Account"} 
            onClick={() => setActive({ session: session.id })} 
            className={session.id === user.primaryEmailAddress?.linkedTo?.[0]?.id ? "bg-slate-100" : ""}
          />
        ))}
        <MenuItem icon={UserPlus} label="Add another account" onClick={() => { openSignIn({ appearance: { layout: { showOptionalFields: false } } }); onClose(); }} />

        <hr className="my-2 border-border mx-2" />

        {/* SESSION */}
        <MenuItem 
          icon={LogOut} 
          label="Logout" 
          onClick={() => setIsLogoutModalOpen(true)} 
          className="text-red-600 hover:text-red-700 hover:bg-red-50/50 mb-1" 
        />
      </div>

      {isProfileModalOpen && (
        <UserProfileModal onClose={() => setIsProfileModalOpen(false)} />
      )}
      {isLogoutModalOpen && (
        <LogoutConfirmationModal onClose={() => setIsLogoutModalOpen(false)} />
      )}
      {isUpgradeModalOpen && (
        <UpgradeModal onClose={() => setIsUpgradeModalOpen(false)} />
      )}
    </>
  );
}
