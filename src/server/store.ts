import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createSeedStore } from "@/data/seed";
import { coerceCompanyKind, coerceSubscription } from "@/domain/plans";
import type { Agency, AuditEvent, StoreData } from "@/domain/types";

const filePath = path.join(process.cwd(), "data", "store.json");

function cloneSeed(): StoreData {
  return structuredClone(createSeedStore());
}

function normalizeAgency(value: unknown, now: Date): Agency | null {
  if (typeof value !== "object" || value === null) return null;
  const agency = value as Agency;
  if (typeof agency.id !== "string" || typeof agency.tradeName !== "string") return null;
  return {
    ...agency,
    kind: coerceCompanyKind(agency.kind),
    subscription: coerceSubscription(agency.subscription, now),
  };
}

export function normalizeStore(parsed: unknown, now = new Date()): StoreData | null {
  if (typeof parsed !== "object" || parsed === null) return null;
  const store = parsed as {
    version?: number;
    agencies?: unknown;
    agents?: StoreData["agents"];
    properties?: StoreData["properties"];
    leads?: StoreData["leads"];
    captures?: StoreData["captures"];
    users?: StoreData["users"];
    audit?: StoreData["audit"];
  };
  if ((store.version !== 1 && store.version !== 2) || !Array.isArray(store.properties) || !Array.isArray(store.users)) {
    return null;
  }
  const agencies = (Array.isArray(store.agencies) ? store.agencies : [])
    .map((agency) => normalizeAgency(agency, now))
    .filter((agency): agency is Agency => agency !== null);
  return {
    version: 2,
    agencies,
    agents: Array.isArray(store.agents) ? store.agents : [],
    properties: store.properties,
    leads: Array.isArray(store.leads) ? store.leads : [],
    captures: Array.isArray(store.captures) ? store.captures : [],
    users: store.users,
    audit: Array.isArray(store.audit) ? store.audit : [],
  };
}

export async function readStore(): Promise<StoreData> {
  try {
    const raw = await readFile(filePath, "utf8");
    const normalized = normalizeStore(JSON.parse(raw));
    if (normalized) return normalized;
  } catch {
    return cloneSeed();
  }
  return cloneSeed();
}

let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export function updateStore(mutate: (store: StoreData) => void | Promise<void>): Promise<StoreData> {
  return enqueue(async () => {
    const store = await readStore();
    await mutate(store);
    await mkdir(path.dirname(filePath), { recursive: true });
    const temporary = `${filePath}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(store, null, 2));
    await rename(temporary, filePath);
    return store;
  });
}

export function pushAudit(
  store: StoreData,
  event: Omit<AuditEvent, "id" | "at"> & { at?: string },
): void {
  store.audit.unshift({
    id: randomUUID(),
    at: event.at ?? new Date().toISOString(),
    actor: event.actor,
    action: event.action,
    entityType: event.entityType,
    entityId: event.entityId,
    summary: event.summary,
  });
  store.audit = store.audit.slice(0, 400);
}

