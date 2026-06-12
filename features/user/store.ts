import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type SubscriptionPlan = 'Free' | 'Pro' | 'Team';

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  notifications: boolean;
  language: string;
}

export interface WorkspaceStats {
  totalPages: number;
  totalSpaces: number;
  totalTasks: number;
  completedTasks: number;
  notesCreated: number;
  aiUsageCredits: number;
  aiUsageMax: number;
}

interface UserState {
  subscriptionPlan: SubscriptionPlan;
  preferences: UserPreferences;
  workspaceStats: WorkspaceStats;
  setSubscriptionPlan: (plan: SubscriptionPlan) => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  updateWorkspaceStats: (stats: Partial<WorkspaceStats>) => void;
  incrementAiUsage: () => void;
}

export const useUserStore = create<UserState>()(
  persist(
    (set) => ({
      subscriptionPlan: 'Free',
      preferences: {
        theme: 'system',
        notifications: true,
        language: 'en',
      },
      workspaceStats: {
        totalPages: 12,
        totalSpaces: 3,
        totalTasks: 45,
        completedTasks: 32,
        notesCreated: 28,
        aiUsageCredits: 45,
        aiUsageMax: 100, // For free plan
      },
      setSubscriptionPlan: (plan) => 
        set((state) => ({ 
          subscriptionPlan: plan,
          workspaceStats: {
            ...state.workspaceStats,
            aiUsageMax: plan === 'Free' ? 100 : plan === 'Pro' ? 1000 : 5000
          }
        })),
      updatePreferences: (prefs) => 
        set((state) => ({ preferences: { ...state.preferences, ...prefs } })),
      updateWorkspaceStats: (stats) =>
        set((state) => ({ workspaceStats: { ...state.workspaceStats, ...stats } })),
      incrementAiUsage: () =>
        set((state) => ({
          workspaceStats: {
            ...state.workspaceStats,
            aiUsageCredits: state.workspaceStats.aiUsageCredits + 1
          }
        }))
    }),
    {
      name: 'zspace-user-storage',
    }
  )
);
