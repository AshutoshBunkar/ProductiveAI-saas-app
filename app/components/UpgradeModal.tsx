"use client";

import { X, Check, Minus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useUserStore } from "@/features/user/store";
import { useRouter } from "next/navigation";

interface Props {
  onClose: () => void;
}

const PRICING_PLANS = [
  {
    id: "free",
    name: "Free",
    description: "Essential features for individuals.",
    monthlyPrice: 0,
    yearlyPrice: 0,
    features: ["Limited AI Usage (100 credits)", "Basic Notes & Tasks", "Limited Storage (1GB)", "Community Support"],
  },
  {
    id: "pro",
    name: "Pro",
    description: "Advanced tools for power users.",
    monthlyPrice: 15,
    yearlyPrice: 12,
    features: ["Unlimited AI Assistant (1000 credits)", "Advanced AI Templates", "Unlimited Pages & Spaces", "Larger Storage (100GB)", "Priority Support"],
  },
  {
    id: "team",
    name: "Team",
    description: "Collaboration features for teams.",
    monthlyPrice: 30,
    yearlyPrice: 24,
    features: ["Everything in Pro", "Team Workspaces", "Member Permissions", "Shared AI Credits (5000)", "Team Analytics"],
  }
];

const COMPARISON_FEATURES = [
  { name: "AI Credits", free: "100/mo", pro: "1000/mo", team: "5000/mo (Shared)" },
  { name: "Storage", free: "1 GB", pro: "100 GB", team: "1 TB" },
  { name: "Workspaces", free: "1", pro: "Unlimited", team: "Unlimited (Shared)" },
  { name: "Version History", free: "7 days", pro: "30 days", team: "Unlimited" },
  { name: "Support", free: "Community", pro: "Priority", team: "24/7 Dedicated" },
  { name: "Custom Domain", free: false, pro: true, team: true },
  { name: "Advanced Analytics", free: false, pro: false, team: true },
];

export default function UpgradeModal({ onClose }: Props) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("yearly");
  const { setSubscriptionPlan } = useUserStore();
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentPlan, setCurrentPlan] = useState("free");
  const modalRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    // Fetch current plan
    const fetchPlan = async () => {
      try {
        const res = await fetch("/api/billing");
        if (res.ok) {
          const data = await res.json();
          setCurrentPlan(data.plan.toLowerCase());
        }
      } catch (e) {
        console.error(e);
      }
    };
    fetchPlan();
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        if (!isProcessing) onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose, isProcessing]);

  const handlePlanAction = async (planId: string) => {
    if (planId === currentPlan) {
      if (planId !== "free") {
        onClose();
        router.push("/settings");
      }
      return;
    }
    
    setIsProcessing(true);
    try {
      const res = await fetch("/api/billing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId, cycle: billingCycle }),
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentPlan(data.plan.toLowerCase());
        setSubscriptionPlan(data.plan as any);
        // We can close or let the user see the updated badge
        setTimeout(() => onClose(), 1500);
      }
    } catch (error) {
      console.error("Failed to update billing", error);
    } finally {
      setIsProcessing(false);
    }
  };

  const getButtonProps = (planId: string) => {
    if (currentPlan === planId) {
      if (planId !== "free") {
        return { text: "Manage Subscription", disabled: false, className: "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50" };
      }
      return { text: "Current Plan", disabled: true, className: "bg-slate-100 text-slate-500" };
    }
    
    const planOrder = { "free": 1, "pro": 2, "team": 3 };
    const currentIndex = planOrder[currentPlan as keyof typeof planOrder] || 1;
    const targetIndex = planOrder[planId as keyof typeof planOrder] || 1;

    if (targetIndex > currentIndex) {
      return { 
        text: "Upgrade", 
        disabled: false, 
        className: planId === "pro" ? "bg-violet-600 text-white hover:bg-violet-700" : "bg-slate-900 text-white hover:bg-slate-800" 
      };
    } else {
      return { 
        text: "Downgrade", 
        disabled: false, 
        className: "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50" 
      };
    }
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 md:p-4 overflow-y-auto">
      <div 
        ref={modalRef}
        className="w-full min-h-screen md:min-h-0 md:max-w-6xl bg-background md:rounded-2xl shadow-2xl ring-1 ring-border my-0 md:my-8 flex flex-col relative"
      >
        <div className="flex items-center justify-between border-b border-border p-4 md:p-6 sticky top-0 bg-background/95 backdrop-blur z-20 md:rounded-t-2xl">
          <h2 className="text-xl md:text-2xl font-bold text-slate-900">Upgrade your ZSpace Experience</h2>
          <button 
            onClick={onClose}
            disabled={isProcessing}
            className="rounded-lg p-2 text-slate-500 hover:bg-secondary hover:text-slate-900 transition disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-4 md:p-8 overflow-y-auto custom-scrollbar flex-1">
          {/* Toggle */}
          <div className="flex justify-center mb-10">
            <div className="flex items-center gap-1 md:gap-2 rounded-full border border-border bg-card p-1">
              <button
                onClick={() => setBillingCycle("monthly")}
                className={`rounded-full px-3 md:px-6 py-2 text-xs md:text-sm font-semibold transition ${billingCycle === "monthly" ? "bg-slate-900 text-white shadow" : "text-slate-600 hover:text-slate-900"}`}
              >
                Monthly billing
              </button>
              <button
                onClick={() => setBillingCycle("yearly")}
                className={`rounded-full px-3 md:px-6 py-2 text-xs md:text-sm font-semibold transition ${billingCycle === "yearly" ? "bg-slate-900 text-white shadow" : "text-slate-600 hover:text-slate-900"}`}
              >
                Annual billing (Save 20%)
              </button>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {PRICING_PLANS.map((plan) => {
              const btnProps = getButtonProps(plan.id);
              const isPopular = plan.id === "pro";
              const price = billingCycle === "monthly" ? plan.monthlyPrice : plan.yearlyPrice;
              const isCurrent = currentPlan === plan.id;

              return (
                <div key={plan.id} className={`rounded-2xl border ${isPopular ? 'border-2 border-violet-500 shadow-md md:-translate-y-4 relative' : 'border-border shadow-sm'} bg-card p-6 flex flex-col`}>
                  {isPopular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-violet-500 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                      Most Popular
                    </div>
                  )}
                  {isCurrent && !isPopular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-slate-800 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">
                      Current Plan
                    </div>
                  )}
                  {isCurrent && isPopular && (
                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-violet-500 text-white px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex items-center gap-1">
                      <Check className="w-3 h-3"/> Current Plan
                    </div>
                  )}
                  
                  <h3 className="text-xl font-bold text-slate-900 mb-2">{plan.name}</h3>
                  <p className="text-sm text-slate-500 mb-4 h-10">{plan.description}</p>
                  
                  <div className="mb-6">
                    <span className="text-4xl font-bold text-slate-900">${price}</span>
                    {plan.id !== "free" && <span className="text-slate-500">/user/mo</span>}
                    {plan.id === "free" && <span className="text-slate-500">/mo</span>}
                  </div>
                  
                  <ul className="space-y-3 mb-8 flex-1 text-sm text-slate-700">
                    {plan.features.map((feat, i) => (
                      <FeatureItem key={i} text={feat} />
                    ))}
                  </ul>
                  
                  <button 
                    onClick={() => handlePlanAction(plan.id)}
                    disabled={btnProps.disabled || isProcessing}
                    className={`w-full rounded-xl py-3 text-sm font-semibold transition disabled:opacity-50 flex justify-center items-center ${btnProps.className}`}
                  >
                    {isProcessing && currentPlan !== plan.id ? <span className="animate-pulse">Processing...</span> : btnProps.text}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Comparison Table */}
          <div className="mt-12 overflow-x-auto pb-4">
            <h3 className="text-2xl font-bold text-slate-900 mb-8 text-center">Compare Features</h3>
            <div className="min-w-[600px]">
              <div className="grid grid-cols-4 gap-4 py-4 border-b border-slate-200 font-semibold text-slate-900">
                <div className="col-span-1 pl-4">Features</div>
                <div className="text-center">Free</div>
                <div className="text-center text-violet-600">Pro</div>
                <div className="text-center">Team</div>
              </div>
              
              {COMPARISON_FEATURES.map((feature, idx) => (
                <div key={idx} className="grid grid-cols-4 gap-4 py-4 border-b border-slate-100 text-sm hover:bg-slate-50 transition">
                  <div className="col-span-1 pl-4 font-medium text-slate-700">{feature.name}</div>
                  <div className="text-center text-slate-600 flex justify-center items-center">
                    {typeof feature.free === 'boolean' ? (feature.free ? <Check className="w-4 h-4 text-emerald-500"/> : <Minus className="w-4 h-4 text-slate-300"/>) : feature.free}
                  </div>
                  <div className="text-center text-slate-900 font-medium flex justify-center items-center">
                    {typeof feature.pro === 'boolean' ? (feature.pro ? <Check className="w-4 h-4 text-violet-500"/> : <Minus className="w-4 h-4 text-slate-300"/>) : feature.pro}
                  </div>
                  <div className="text-center text-slate-600 flex justify-center items-center">
                    {typeof feature.team === 'boolean' ? (feature.team ? <Check className="w-4 h-4 text-emerald-500"/> : <Minus className="w-4 h-4 text-slate-300"/>) : feature.team}
                  </div>
                </div>
              ))}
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
