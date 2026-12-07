import assert from "node:assert/strict";
import test from "node:test";
import {
  coerceSubscription,
  effectiveStatus,
  freeSubscription,
  isGoodStanding,
  planById,
  plans,
  seedSubscription,
  subscriptionForChoice,
} from "./plans";
import { activeSeatCount, canAddSeat, canMarkFeatured, canPublish, featuredCount, publishedCount } from "./quotas";

const now = new Date("2026-12-07T18:00:00.000Z");

test("plans start with a free listing and then the paid quotas", () => {
  assert.deepEqual(
    plans.map((plan) => [plan.id, plan.priceUsd, plan.listings, plan.featured, plan.seats]),
    [
      ["gratis", 0, 1, 0, 1],
      ["estudio", 49, 8, 0, 2],
      ["profesional", 149, 40, 3, 8],
      ["desarrollador", 399, 150, 10, 25],
    ],
  );
  assert.equal(planById("gratis").summary.includes("venta o en alquiler"), true);
});

test("the free plan allows one active listing, for sale or for rent, and does not expire", () => {
  const subscription = freeSubscription();
  const rent = { id: "rent-1", agencyId: "co", status: "published", operation: "rent" };
  const sale = { id: "sale-1", agencyId: "co", status: "published", operation: "sale" };
  const pending = { id: "draft-1", agencyId: "co", status: "pending", operation: "sale" };

  assert.equal(publishedCount([rent, pending], "co"), 1);
  assert.equal(publishedCount([sale], "other"), 0);
  assert.deepEqual(canPublish({ subscription, now, publishedCount: 0, alreadyPublished: false }), { ok: true });
  assert.deepEqual(
    canPublish({ subscription, now, publishedCount: publishedCount([rent], "co"), alreadyPublished: false }),
    { ok: false, reason: "listings" },
  );
  assert.deepEqual(
    canPublish({ subscription, now, publishedCount: publishedCount([rent], "co", "rent-1"), alreadyPublished: true }),
    { ok: true },
  );
  assert.equal(isGoodStanding(subscription, new Date("2080-01-01T00:00:00.000Z")), true);
  assert.equal(effectiveStatus(subscription, new Date("2080-01-01T00:00:00.000Z")), "active");
});

test("a canceled free plan and an expired paid plan cannot publish, feature, or add seats", () => {
  const canceled = subscriptionForChoice("gratis", "canceled", now);
  const expired = { ...subscriptionForChoice("estudio", "active", now), currentPeriodEnd: "2026-01-01T00:00:00.000Z" };
  assert.equal(effectiveStatus(expired, now), "past_due");
  assert.deepEqual(canPublish({ subscription: canceled, now, publishedCount: 0, alreadyPublished: false }), {
    ok: false,
    reason: "standing",
  });
  assert.deepEqual(canPublish({ subscription: expired, now, publishedCount: 0, alreadyPublished: false }), {
    ok: false,
    reason: "standing",
  });
  assert.deepEqual(
    canMarkFeatured({ subscription: expired, now, featuredCount: 0, alreadyFeatured: false, published: true }),
    { ok: false, reason: "standing" },
  );
  assert.deepEqual(canAddSeat({ subscription: canceled, now, activeSeats: 0 }), { ok: false, reason: "standing" });
});

test("featured marks and seats follow the plan, and unfeaturing stays allowed", () => {
  const profesional = subscriptionForChoice("profesional", "active", now);
  assert.deepEqual(
    canMarkFeatured({ subscription: profesional, now, featuredCount: 3, alreadyFeatured: false, published: true }),
    { ok: false, reason: "featured" },
  );
  assert.deepEqual(
    canMarkFeatured({ subscription: profesional, now, featuredCount: 3, alreadyFeatured: true, published: true }),
    { ok: true },
  );
  assert.deepEqual(
    canMarkFeatured({ subscription: profesional, now, featuredCount: 0, alreadyFeatured: false, published: false }),
    { ok: false, reason: "unpublished" },
  );
  assert.deepEqual(
    canMarkFeatured({ subscription: freeSubscription(), now, featuredCount: 0, alreadyFeatured: false, published: true }),
    { ok: false, reason: "featured" },
  );

  const listings = [
    { id: "a", agencyId: "co", status: "published", featured: true },
    { id: "b", agencyId: "co", status: "published", featured: false },
    { id: "c", agencyId: "co", status: "paused", featured: true },
  ];
  assert.equal(featuredCount(listings, "co"), 1);
  assert.equal(featuredCount(listings, "co", "a"), 0);

  const users = [
    { agencyId: "co", role: "agency", active: true },
    { agencyId: "co", role: "agent", active: true },
    { agencyId: "co", role: "agent", active: false },
    { agencyId: "co", role: "admin", active: true },
    { agencyId: "other", role: "agent", active: true },
  ];
  assert.equal(activeSeatCount(users, "co"), 2);
  assert.deepEqual(canAddSeat({ subscription: profesional, now, activeSeats: 8 }), { ok: false, reason: "seats" });
  assert.deepEqual(canAddSeat({ subscription: profesional, now, activeSeats: 7 }), { ok: true });
  assert.deepEqual(canAddSeat({ subscription: freeSubscription(), now, activeSeats: 1 }), { ok: false, reason: "seats" });
});

test("a paid choice lasts 30 days, a trial lasts 14, and missing data keeps the demo plan", () => {
  const paid = subscriptionForChoice("estudio", "active", now);
  const trial = subscriptionForChoice("profesional", "trial", now);
  assert.equal(paid.currentPeriodEnd, "2027-01-06T18:00:00.000Z");
  assert.equal(trial.currentPeriodEnd, "2026-12-21T18:00:00.000Z");
  assert.equal(seedSubscription(now).planId, "desarrollador");
  assert.equal(coerceSubscription({ planId: "gratis", status: "active", currentPeriodEnd: "2099-12-31T00:00:00.000Z" }, now).planId, "gratis");
  assert.equal(coerceSubscription({ planId: "nope" }, now).planId, "desarrollador");
});
