export type PlanId = "gratis" | "estudio" | "profesional" | "desarrollador";

export type SubscriptionStatus = "trial" | "active" | "past_due" | "canceled";

export type CompanyKind = "agency" | "developer";

export type Subscription = {
  planId: PlanId;
  status: SubscriptionStatus;
  currentPeriodEnd: string;
};

export type Plan = {
  id: PlanId;
  name: string;
  priceUsd: number;
  listings: number;
  featured: number;
  seats: number;
  summary: string;
};

export const plans: readonly Plan[] = [
  {
    id: "gratis",
    name: "Gratis",
    priceUsd: 0,
    listings: 1,
    featured: 0,
    seats: 1,
    summary: "Una publicación activa por cuenta, en venta o en alquiler.",
  },
  {
    id: "estudio",
    name: "Estudio",
    priceUsd: 49,
    listings: 8,
    featured: 0,
    seats: 2,
    summary: "Para quien empieza a comercializar un inventario pequeño.",
  },
  {
    id: "profesional",
    name: "Profesional",
    priceUsd: 149,
    listings: 40,
    featured: 3,
    seats: 8,
    summary: "Para una inmobiliaria con equipo y fichas destacadas.",
  },
  {
    id: "desarrollador",
    name: "Desarrollador",
    priceUsd: 399,
    listings: 150,
    featured: 10,
    seats: 25,
    summary: "Para desarrolladoras e inmobiliarias con mucho inventario.",
  },
];

const planIds: readonly PlanId[] = plans.map((plan) => plan.id);
const statuses: readonly SubscriptionStatus[] = ["trial", "active", "past_due", "canceled"];

const freePeriodEnd = "2099-12-31T00:00:00.000Z";

export function isPlanId(value: unknown): value is PlanId {
  return typeof value === "string" && planIds.some((id) => id === value);
}

export function isSubscriptionStatus(value: unknown): value is SubscriptionStatus {
  return typeof value === "string" && statuses.some((status) => status === value);
}

function indexPlans(list: readonly Plan[]): Record<PlanId, Plan> {
  const indexed = {} as Record<PlanId, Plan>;
  for (const plan of list) indexed[plan.id] = plan;
  return indexed;
}

const planIndex = indexPlans(plans);

export function planById(id: PlanId): Plan {
  switch (id) {
    case "gratis":
    case "estudio":
    case "profesional":
    case "desarrollador":
      return planIndex[id];
    default: {
      const exhausted: never = id;
      return exhausted;
    }
  }
}

export function planPriceLabel(plan: Plan): string {
  if (plan.priceUsd === 0) return "Gratis";
  return `$${plan.priceUsd} / mes`;
}

function addDays(from: Date, days: number): string {
  const next = new Date(from.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString();
}

export function freeSubscription(): Subscription {
  return { planId: "gratis", status: "active", currentPeriodEnd: freePeriodEnd };
}

export function seedSubscription(now: Date): Subscription {
  return { planId: "desarrollador", status: "active", currentPeriodEnd: addDays(now, 365) };
}

export function subscriptionForChoice(
  planId: PlanId,
  status: SubscriptionStatus,
  now: Date,
  previous?: Subscription,
): Subscription {
  if (planId === "gratis") {
    if (status === "past_due" || status === "canceled") {
      return { planId, status, currentPeriodEnd: previous?.currentPeriodEnd ?? freePeriodEnd };
    }
    return freeSubscription();
  }
  if (status === "past_due" || status === "canceled") {
    return { planId, status, currentPeriodEnd: previous?.currentPeriodEnd ?? now.toISOString() };
  }
  const days = status === "trial" ? 14 : 30;
  return { planId, status, currentPeriodEnd: addDays(now, days) };
}

export function effectiveStatus(subscription: Subscription, now: Date): SubscriptionStatus {
  if (subscription.status === "canceled" || subscription.status === "past_due") return subscription.status;
  if (subscription.planId === "gratis") return subscription.status === "trial" ? "active" : subscription.status;
  if (Date.parse(subscription.currentPeriodEnd) <= now.getTime()) return "past_due";
  return subscription.status;
}

export function isGoodStanding(subscription: Subscription, now: Date): boolean {
  const status = effectiveStatus(subscription, now);
  return status === "active" || status === "trial";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function coerceSubscription(value: unknown, now: Date): Subscription {
  if (!isRecord(value)) return seedSubscription(now);
  const { planId, status, currentPeriodEnd } = value;
  if (!isPlanId(planId) || !isSubscriptionStatus(status) || typeof currentPeriodEnd !== "string") {
    return seedSubscription(now);
  }
  if (Number.isNaN(Date.parse(currentPeriodEnd))) return seedSubscription(now);
  return { planId, status, currentPeriodEnd };
}

export function coerceCompanyKind(value: unknown): CompanyKind {
  return value === "developer" ? "developer" : "agency";
}
