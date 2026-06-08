"use client";

import { CheckCircle2, Zap } from "lucide-react";

export default function SubscriptionSettings({ settings }: { settings: any }) {
  const isPro = settings?.subscriptionPlan === "pro";

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h2 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100 mb-1">Subscription</h2>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Manage your billing and subscription plan.</p>
      </div>

      <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-lg font-medium text-zinc-900 dark:text-zinc-100">
              Current Plan: {isPro ? "Pro" : "Free"}
            </h3>
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${isPro ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300' : 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'}`}>
              {settings?.subscriptionStatus === "active" ? "Active" : "Inactive"}
            </span>
          </div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 max-w-md">
            {isPro 
              ? "You are currently on the Pro plan with access to premium features, higher limits, and advanced AI models."
              : "You are currently on the Free plan. Upgrade to unlock premium AI models, advanced templates, and more."}
          </p>
        </div>
        
        <button className="flex-shrink-0 flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2">
          {isPro ? "Manage Subscription" : "Upgrade to Pro"}
          {!isPro && <Zap className="w-4 h-4" />}
        </button>
      </div>

      {!isPro && (
        <div className="bg-zinc-50 dark:bg-zinc-950/50 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          <h4 className="text-sm font-medium text-zinc-900 dark:text-zinc-100 mb-4">Pro Plan Features</h4>
          <ul className="space-y-3">
            {[
              "Unlimited AI Requests",
              "Access to Gemini Pro and GPT-4",
              "Advanced Template Builder",
              "Priority Support",
              "Custom Integrations"
            ].map((feature, i) => (
              <li key={i} className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                {feature}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
