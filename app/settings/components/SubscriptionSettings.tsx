import { plan } from "../preferences";

export default function SubscriptionSettings() {
  return <section>
    <h2 className="text-xl font-semibold">Subscription</h2>
    <div className="mt-5 rounded-xl border border-border bg-background p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold capitalize">{plan.plan} plan</h3>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold capitalize text-accent-foreground">{plan.status}</span>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">ZSpace is free to use. There is no renewal date or recurring charge. Paid upgrades are unavailable.</p>
    </div>
  </section>;
}
