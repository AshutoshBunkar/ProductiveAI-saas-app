"use client";

import { X, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useUserStore, SubscriptionPlan } from "@/features/user/store";

interface Props {
  onClose: () => void;
}

export default function UpgradeModal({ onClose }: Props) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");
  const { setSubscriptionPlan } = useUserStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        if (!isProcessing) onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose, isProcessing]);

  const handleUpgrade = (plan: SubscriptionPlan) => {
    setIsProcessing(true);
    // Mock processing delay
    setTimeout(() => {
      setSubscriptionPlan(plan);
      setIsProcessing(false);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div 
        ref={modalRef}
        className="w-full max-w-5xl rounded-2xl bg-background shadow-2xl ring-1 ring-border my-8"
      >
        <div className="flex items-center justify-between border-b border-border p-6 sticky top-0 bg-background/95 backdrop-blur z-10 rounded-t-2xl">
          <h2 className="text-2xl font-bold text-slate-900">Upgrade your ZSpace Experience</h2>
          <button 
            onClick={onClose}
            disabled={isProcessing}
            className="rounded-lg p-2 text-slate-500 hover:bg-secondary hover:text-slate-900 transition disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 md:p-8">
          <div className="flex justify-center mb-10">
            <div className="flex items-center gap-2 rounded-full border border-border bg-card p-1">
              <button
                onClick={() => setBillingCycle("monthly")}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${billingCycle === "monthly" ? "bg-slate-900 text-white shadow" : "text-slate-600 hover:text-slate-900"}`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle("yearly")}
                className={`rounded-full px-4 py-2 text-sm font-semibold transition ${billingCycle === "yearly" ? "bg-slate-900 text-white shadow" : "text-slate-600 hover:text-slate-900"}`}
              >
                Yearly (Save 20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Free Plan */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm flex flex-col">
              <h3 className="text-xl font-bold text-slate-900 mb-2">Free</h3>
              <p className="text-sm text-slate-500 mb-4 h-10">Essential features for individuals.</p>
              <div className="mb-6">
                <span className="text-4xl font-bold text-slate-900">$0</span>
                <span className="text-slate-500">/mo</span>
              </div>
              <ul className="space-y-3 mb-8 flex-1 text-sm text-slate-700">
                <FeatureItem text="Limited AI Usage (100 credits)" />
                <FeatureItem text="Basic Notes & Tasks" />
                <FeatureItem text="Limited Storage (1GB)" />
                <FeatureItem text="Community Support" />
              </ul>
              <button 
                disabled
                className="w-full rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-500"
              >
                Current Plan
              </button>
            </div>

            {/* Pro Plan */}
            <div className="rounded-2xl border-2 border-violet-500 bg-card p-6 shadow-md relative flex flex-col transform md:-translate-y-4">
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-violet-500 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                Most Popular
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Pro</h3>
              <p className="text-sm text-slate-500 mb-4 h-10">Advanced tools for power users.</p>
              <div className="mb-6">
                <span className="text-4xl font-bold text-slate-900">${billingCycle === "monthly" ? "15" : "12"}</span>
                <span className="text-slate-500">/mo</span>
              </div>
              <ul className="space-y-3 mb-8 flex-1 text-sm text-slate-700">
                <FeatureItem text="Unlimited AI Assistant (1000 credits)" />
                <FeatureItem text="Advanced AI Templates" />
                <FeatureItem text="Unlimited Pages & Spaces" />
                <FeatureItem text="Larger Storage (100GB)" />
                <FeatureItem text="Priority Support" />
              </ul>
              <button 
                onClick={() => handleUpgrade("Pro")}
                disabled={isProcessing}
                className="w-full rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-700 transition disabled:opacity-50 flex justify-center items-center"
              >
                {isProcessing ? <span className="animate-pulse">Processing...</span> : "Upgrade to Pro"}
              </button>
            </div>

            {/* Team Plan */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm flex flex-col">
              <h3 className="text-xl font-bold text-slate-900 mb-2">Team</h3>
              <p className="text-sm text-slate-500 mb-4 h-10">Collaboration features for teams.</p>
              <div className="mb-6">
                <span className="text-4xl font-bold text-slate-900">${billingCycle === "monthly" ? "30" : "24"}</span>
                <span className="text-slate-500">/user/mo</span>
              </div>
              <ul className="space-y-3 mb-8 flex-1 text-sm text-slate-700">
                <FeatureItem text="Everything in Pro" />
                <FeatureItem text="Team Workspaces" />
                <FeatureItem text="Member Permissions" />
                <FeatureItem text="Shared AI Credits (5000)" />
                <FeatureItem text="Team Analytics" />
              </ul>
              <button 
                onClick={() => handleUpgrade("Team")}
                disabled={isProcessing}
                className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 transition disabled:opacity-50 flex justify-center items-center"
              >
                {isProcessing ? <span className="animate-pulse">Processing...</span> : "Upgrade to Team"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureItem({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-3">
      <Check className="h-5 w-5 text-emerald-500 shrink-0" />
      <span>{text}</span>
    </li>
  );
}
