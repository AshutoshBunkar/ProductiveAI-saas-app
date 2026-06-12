import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { users, tasks, pages, conversations, generatedApps, boards, userSettings, spaces, workspaceMembers } from "@/db/schema";
import { eq, desc, and, or, gte, sql } from "drizzle-orm";
import { DashboardClient, type DashboardData } from "./components/DashboardClient";

export default async function HomePage() {
  const { userId: clerkId } = await auth();

  if (!clerkId) {
    redirect("/sign-in");
  }

  const dbUser = await db.query.users.findFirst({
    where: eq(users.clerkId, clerkId),
  });

  if (!dbUser) {
    // If the user hasn't been synced to the database yet
    redirect("/sync-user");
  }

  const dbUserSettings = await db.query.userSettings.findFirst({
    where: eq(userSettings.userId, dbUser.id),
  });

  // Active Workspace
  let activeWorkspaceId = dbUserSettings?.activeWorkspaceId;
  const userWorkspaces = await db
    .select({ workspaceId: workspaceMembers.workspaceId })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.userId, dbUser.id));
  
  if (!activeWorkspaceId && userWorkspaces.length > 0) {
    activeWorkspaceId = userWorkspaces[0].workspaceId;
  }

  // Fetch Tasks metrics
  const userTasks = await db.select().from(tasks).where(
    and(
      eq(tasks.userId, dbUser.id),
      activeWorkspaceId ? eq(tasks.workspaceId, activeWorkspaceId) : undefined
    )
  );
  
  const totalTasks = userTasks.length;
  const completedTasks = userTasks.filter((t) => t.status === "completed").length;
  const pendingTasks = userTasks.filter((t) => t.status !== "completed" && t.status !== "cancelled").length;
  
  const now = new Date();
  const overdueTasks = userTasks.filter((t) => {
    if (t.status === "completed" || t.status === "cancelled") return false;
    if (t.dueDate) {
      const dueDate = new Date(t.dueDate);
      return dueDate < now;
    }
    return false;
  }).length;

  const tasksProgress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  // Fetch Notes and Whiteboards
  const userPages = await db.select().from(pages).where(
    and(
      eq(pages.userId, dbUser.id),
      activeWorkspaceId ? eq(pages.workspaceId, activeWorkspaceId) : undefined
    )
  ).orderBy(desc(pages.updatedAt));
  const notesList = userPages.filter((p) => p.type === "Note" || p.type === "Blank Page");
  const whiteboardList = userPages.filter((p) => p.type === "Whiteboard");

  const recentNotes = notesList.slice(0, 5).map((n) => ({
    id: n.id,
    title: n.title,
    updatedAt: n.updatedAt,
  }));

  const recentWhiteboards = whiteboardList.slice(0, 5).map((w) => ({
    id: w.id,
    title: w.title,
    updatedAt: w.updatedAt,
  }));

  const userBoards = await db.select().from(boards).where(
    and(
      eq(boards.userId, dbUser.id),
      activeWorkspaceId ? eq(boards.workspaceId, activeWorkspaceId) : undefined
    )
  );
  
  const userSpaces = await db.select().from(spaces).where(
    and(
      eq(spaces.userId, dbUser.id),
      activeWorkspaceId ? eq(spaces.workspaceId, activeWorkspaceId) : undefined
    )
  );

  // Upcoming Calendar Items
  const upcomingCalendarItems: DashboardData["upcomingCalendar"] = [];
  
  userTasks.forEach((t) => {
    if (t.status === "completed" || t.status === "cancelled") return;
    
    if (t.scheduledDate) {
      const sDate = new Date(t.scheduledDate);
      if (sDate >= new Date(new Date().setHours(0,0,0,0))) {
        upcomingCalendarItems.push({
          id: t.id,
          title: t.title,
          date: sDate,
          type: "task",
          color: t.color === "default" || !t.color ? "#3b82f6" : t.color,
        });
      }
    }
    if (t.reminderDate) {
      const rDate = new Date(t.reminderDate);
      // add time if available
      if (t.reminderTime) {
        const [hours, minutes] = t.reminderTime.split(":");
        rDate.setHours(parseInt(hours), parseInt(minutes));
      }
      if (rDate >= now) {
        upcomingCalendarItems.push({
          id: t.id + 100000, // pseudo unique id
          title: t.title,
          date: rDate,
          type: "reminder",
          color: "#f59e0b", // amber
        });
      }
    }
  });

  upcomingCalendarItems.sort((a, b) => a.date.getTime() - b.date.getTime());
  const upcomingCalendar = upcomingCalendarItems.slice(0, 5);

  // Recent Activity Timeline
  const activityTimeline: DashboardData["recentActivity"] = [];

  // 1. Recent Notes Activity
  recentNotes.slice(0, 3).forEach((n) => {
    activityTimeline.push({
      id: `note-${n.id}`,
      title: `Updated note: ${n.title}`,
      meta: `Modified on ${new Date(n.updatedAt).toLocaleDateString()}`,
      iconType: "note",
      date: n.updatedAt,
    });
  });

  // 2. Recent Whiteboards Activity
  recentWhiteboards.slice(0, 2).forEach((w) => {
    activityTimeline.push({
      id: `wb-${w.id}`,
      title: `Edited whiteboard: ${w.title}`,
      meta: `Modified on ${new Date(w.updatedAt).toLocaleDateString()}`,
      iconType: "whiteboard",
      date: w.updatedAt,
    });
  });

  // 3. Recent Tasks Activity
  const recentTasks = [...userTasks].sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 3);
  recentTasks.forEach((t) => {
    activityTimeline.push({
      id: `task-${t.id}`,
      title: t.status === "completed" ? `Completed task: ${t.title}` : `Updated task: ${t.title}`,
      meta: t.priority + " priority",
      iconType: "task",
      date: t.updatedAt,
    });
  });

  // 4. Recent AI Apps Activity
  const aiApps = await db.select().from(generatedApps).where(eq(generatedApps.userId, dbUser.id)).orderBy(desc(generatedApps.updatedAt)).limit(2);
  aiApps.forEach((a) => {
    activityTimeline.push({
      id: `ai-${a.id}`,
      title: `Generated AI Template: ${a.appName}`,
      meta: "Template builder",
      iconType: "ai",
      date: a.updatedAt,
    });
  });

  // Sort by date desc
  activityTimeline.sort((a, b) => b.date.getTime() - a.date.getTime());
  const recentActivity = activityTimeline.slice(0, 5);

  // AI Insights Generation
  const aiInsights: string[] = [];
  
  if (overdueTasks > 0) {
    aiInsights.push(`You have ${overdueTasks} overdue task${overdueTasks > 1 ? 's' : ''}. Consider rescheduling them.`);
  }
  if (upcomingCalendar.length > 0) {
    const todayItems = upcomingCalendar.filter((i) => i.date.toDateString() === now.toDateString()).length;
    if (todayItems > 0) {
      aiInsights.push(`You have ${todayItems} upcoming reminder${todayItems > 1 ? 's' : ''} or task${todayItems > 1 ? 's' : ''} today.`);
    }
  }
  if (tasksProgress > 0) {
    aiInsights.push(`Great job! You've completed ${tasksProgress}% of your tasks.`);
  } else if (pendingTasks > 0) {
    aiInsights.push(`Suggested focus: Tackle a few high-priority tasks to build momentum.`);
  }

  if (notesList.length > whiteboardList.length && notesList.length > 0) {
    aiInsights.push(`Your most active workspace recently is Notes (${notesList.length} pages).`);
  } else if (whiteboardList.length > 0) {
    aiInsights.push(`Your most active workspace recently is Whiteboards (${whiteboardList.length} boards).`);
  }

  if (aiInsights.length === 0) {
    aiInsights.push("Welcome to your dashboard! Start by creating a task or note.");
  }

  const dashboardData: DashboardData = {
    user: {
      name: dbUser.name,
      email: dbUser.email,
      imageUrl: dbUser.imageUrl,
      plan: dbUserSettings?.subscriptionPlan || "free",
      workspaceName: dbUser.name ? `${dbUser.name.split(' ')[0]}'s Workspace` : "My Workspace",
    },
    tasks: {
      total: totalTasks,
      completed: completedTasks,
      pending: pendingTasks,
      overdue: overdueTasks,
      progress: tasksProgress,
    },
    notes: {
      total: notesList.length,
      recent: recentNotes,
    },
    spaces: {
      total: userSpaces.length,
    },
    aiUsage: {
      used: 0, // Mock usage
      max: 1000,
    },
    whiteboards: {
      total: whiteboardList.length + userBoards.length,
      activeSessions: userBoards.length, // Simplified assumption
      recent: recentWhiteboards,
    },
    upcomingCalendar,
    recentActivity,
    aiInsights: aiInsights.slice(0, 3), // max 3 insights
  };

  return <DashboardClient data={dashboardData} />;
}
