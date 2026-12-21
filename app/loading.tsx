"use client";

import { usePathname } from "next/navigation";
import { LiquidLoader } from "./components/Loading";
import { routeTitle } from "./components/routeTitles";

export default function Loading() {
  const pathname = usePathname();
  return (
    <div className="route-loading" data-scene={pathname.split("/")[1] || "dashboard"}>
      <LiquidLoader label={`Opening ${routeTitle(pathname)}`} />
    </div>
  );
}
