"use client";

import { useClerk, useSessionList } from "@clerk/nextjs";
import Link from "next/link";
import { useState } from "react";
import LogoutConfirmationModal from "./LogoutConfirmationModal";

const links = [
  ["Profile and security", "/settings"],
  ["Preferences", "/settings?tab=other"],
  ["Notifications", "/settings?tab=notifications"],
  ["Subscription", "/settings?tab=subscription"],
  ["Workspace settings", "/workspace-settings"],
];

export default function UserProfileDropdown({onClose}: {onClose: ()=>void}) {
  const {openSignIn,setActive} = useClerk();
  const {sessions} = useSessionList();
  const [logout,setLogout] = useState(false);
  const item = "block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-secondary";
  return <>
    <div className="max-h-[65vh] overflow-y-auto">
      {links.map(([label,href])=><Link key={href} className={item} href={href} onClick={onClose}>{label}</Link>)}
      <hr className="my-1 border-border"/>
      {sessions?.filter(s=>s.status==="active").map(s=>
        <button key={s.id} className={item+" truncate"} onClick={()=>void setActive({session:s.id}).then(()=>window.location.reload())}>
          {s.user?.primaryEmailAddress?.emailAddress || "Switch account"}
        </button>)}
      <button className={item} onClick={()=>{openSignIn();onClose();}}>Add another account</button>
      <button className={item+" text-red-600 dark:text-red-400"} onClick={()=>setLogout(true)}>Sign out</button>
    </div>
    {logout && <LogoutConfirmationModal onClose={()=>setLogout(false)}/>}
  </>;
}
