"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { Tag } from "lucide-react";
import type { Preferences } from "@/app/settings/preferences";
import { TASK_CATEGORIES } from "../constants/categories";
import type { TaskCategory } from "../types/task";
import { useCalendarStore } from "../store/calendarStore";

type Category = TaskCategory & {color?: string};
const Context = createContext<{categories: Category[]; priority: Preferences["defaultTaskPriority"]}>({
  categories: TASK_CATEGORIES, priority: "medium",
});
export const useCalendarPreferences = () => useContext(Context);

export function CalendarPreferences({children, view, priority, custom}: {
  children: ReactNode;
  view: Preferences["defaultCalendarView"];
  priority: Preferences["defaultTaskPriority"];
  custom: {name:string; slug:string; color:string}[];
}) {
  const setView = useCalendarStore(s=>s.setView);
  useEffect(()=>{setView(view);},[setView,view]);
  const categories: Category[] = [...TASK_CATEGORIES];
  for (const {slug,name,color} of custom) {
    if (categories.some(c=>c.slug===slug)) continue;
    categories.push({
      slug,name,color,icon:Tag,bgClass:"bg-secondary",textClass:"text-foreground",
      borderClass:"border-border",dotClass:"bg-primary",
    });
  }
  return <Context.Provider value={{priority,categories}}>{children}</Context.Provider>;
}
