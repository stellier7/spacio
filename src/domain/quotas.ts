import { isGoodStanding, planById, type Subscription } from "./plans";

export type QuotaReason = "standing" | "listings" | "featured" | "seats" | "unpublished";

export type QuotaDecision = { ok: true } | { ok: false; reason: QuotaReason };

type CountedProperty = {
  id: string;
  agencyId: string;
  status: string;
  featured?: boolean;
};

type CountedUser = {
  agencyId: string | null;
  role: string;
  active: boolean;
};

export function publishedCount(properties: CountedProperty[], agencyId: string, exceptId?: string): number {
  return properties.filter(
    (property) => property.agencyId === agencyId && property.status === "published" && property.id !== exceptId,
  ).length;
}

export function featuredCount(properties: CountedProperty[], agencyId: string, exceptId?: string): number {
  return properties.filter(
    (property) =>
      property.agencyId === agencyId &&
      property.status === "published" &&
      property.featured === true &&
      property.id !== exceptId,
  ).length;
}

export function activeSeatCount(users: CountedUser[], agencyId: string): number {
  return users.filter(
    (user) => user.active && user.agencyId === agencyId && (user.role === "agency" || user.role === "agent"),
  ).length;
}

export function canPublish(input: {
  subscription: Subscription;
  now: Date;
  publishedCount: number;
  alreadyPublished: boolean;
}): QuotaDecision {
  if (input.alreadyPublished) return { ok: true };
  if (!isGoodStanding(input.subscription, input.now)) return { ok: false, reason: "standing" };
  if (input.publishedCount >= planById(input.subscription.planId).listings) return { ok: false, reason: "listings" };
  return { ok: true };
}

export function canMarkFeatured(input: {
  subscription: Subscription;
  now: Date;
  featuredCount: number;
  alreadyFeatured: boolean;
  published: boolean;
}): QuotaDecision {
  if (input.alreadyFeatured) return { ok: true };
  if (!input.published) return { ok: false, reason: "unpublished" };
  if (!isGoodStanding(input.subscription, input.now)) return { ok: false, reason: "standing" };
  if (input.featuredCount >= planById(input.subscription.planId).featured) return { ok: false, reason: "featured" };
  return { ok: true };
}

export function canAddSeat(input: {
  subscription: Subscription;
  now: Date;
  activeSeats: number;
}): QuotaDecision {
  if (!isGoodStanding(input.subscription, input.now)) return { ok: false, reason: "standing" };
  if (input.activeSeats >= planById(input.subscription.planId).seats) return { ok: false, reason: "seats" };
  return { ok: true };
}

export function quotaMessage(reason: QuotaReason): string {
  switch (reason) {
    case "standing":
      return "El plan no está activo. Renueve o elija un plan antes de continuar.";
    case "listings":
      return "Este plan no admite otra publicación activa. Gratis incluye una, en venta o en alquiler.";
    case "featured":
      return "Este plan no admite otra propiedad destacada.";
    case "seats":
      return "Este plan no admite otro acceso al panel.";
    case "unpublished":
      return "Solo una propiedad publicada puede destacarse.";
    default: {
      const exhausted: never = reason;
      return exhausted;
    }
  }
}

export function quotaNotice(reason: QuotaReason): string {
  switch (reason) {
    case "standing":
      return "plan-inactivo";
    case "listings":
      return "cupo-publicaciones";
    case "featured":
      return "cupo-destacados";
    case "seats":
      return "cupo-accesos";
    case "unpublished":
      return "sin-permiso";
    default: {
      const exhausted: never = reason;
      return exhausted;
    }
  }
}
