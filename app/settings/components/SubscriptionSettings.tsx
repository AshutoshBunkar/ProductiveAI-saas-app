import { plan } from "../preferences";

export default function SubscriptionSettings() {
  return <section>
    <h2 className="workspace-heading">Subscription</h2>
    <div className="mt-5 rounded-[20px] border border-border bg-secondary/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold capitalize">{plan.plan} plan</h3>
        <span className="rounded-full bg-card px-3 py-1 text-xs font-semibold capitalize text-accent-foreground">{plan.status}</span>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">ZSpace is free to use. There is no renewal date or recurring charge. Paid upgrades are unavailable.</p>
    </div>
  </section>;
}
