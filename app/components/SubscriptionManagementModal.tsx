"use client";

import { X, CreditCard, Calendar, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useUserStore, SubscriptionPlan } from "@/features/user/store";

interface Props {
  onClose: () => void;
}

export default function SubscriptionManagementModal({ onClose }: Props) {
  const { subscriptionPlan, setSubscriptionPlan } = useUserStore();
  const modalRef = useRef<HTMLDivElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        if (!isProcessing) onClose();
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose, isProcessing]);

  const handleCancel = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setSubscriptionPlan("Free");
      setIsProcessing(false);
      onClose();
    }, 1500);
  };

  const nextBillingDate = new Date();
  nextBillingDate.setMonth(nextBillingDate.getMonth() + 1);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
      <div 
        ref={modalRef}
        className="w-full max-w-2xl overflow-hidden rounded-2xl bg-background shadow-2xl ring-1 ring-border"
      >
        <div className="flex items-center justify-between border-b border-border p-6">
          <h2 className="text-xl font-bold text-slate-900">Manage Subscription</h2>
          <button 
            onClick={onClose}
            disabled={isProcessing}
            className="rounded-lg p-2 text-slate-500 hover:bg-secondary hover:text-slate-900 transition disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Current Plan Card */}
          <div className="rounded-xl border border-violet-200 bg-violet-50 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-violet-900">ZSpace {subscriptionPlan}</h3>
                <p className="text-sm text-violet-700">You are currently on the {subscriptionPlan} plan.</p>
              </div>
              <div className="bg-violet-600 text-white px-3 py-1 rounded-full text-sm font-semibold">
                Active
              </div>
            </div>
            <div className="flex items-center gap-6 text-sm text-violet-800 border-t border-violet-200 pt-4">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                <span>Next billing date: {nextBillingDate.toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4" />
                <span>•••• 4242</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-card p-4 hover:border-slate-300 transition cursor-pointer">
              <h4 className="font-semibold text-slate-900 flex items-center justify-between">
                Billing Information
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </h4>
              <p className="text-sm text-slate-500 mt-1">Update your payment method and billing address.</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 hover:border-slate-300 transition cursor-pointer">
              <h4 className="font-semibold text-slate-900 flex items-center justify-between">
                Invoices
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </h4>
              <p className="text-sm text-slate-500 mt-1">View and download your past invoices.</p>
            </div>
          </div>

          <div className="border-t border-border pt-6 mt-6 flex justify-between items-center">
            <button 
              onClick={handleCancel}
              disabled={isProcessing}
              className="text-sm font-medium text-red-600 hover:text-red-700 transition disabled:opacity-50"
            >
              Cancel Subscription
            </button>
            <button 
              onClick={onClose}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
