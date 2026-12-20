import { BookOpen, ListChecks, Briefcase, Wallet, Target, Layers } from "lucide-react";

const symbols = { BookOpen, ListChecks, Briefcase, Wallet, Target, Layers };
export function AppIcon({icon,color}:{icon:string|null; color:string|null}) {
  const Icon = icon && Object.hasOwn(symbols, icon) ? symbols[icon as keyof typeof symbols] : Layers;
  return <Icon className="size-5 shrink-0" style={{color:color && /^#[0-9a-f]{6}$/i.test(color) ? color : "currentColor"}} />;
}
