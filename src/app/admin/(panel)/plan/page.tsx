import Link from "next/link";
import { redirect } from "next/navigation";
import { selectPlan } from "@/app/actions/records";
import { AdminNotice } from "@/components/admin/AdminNotice";
import { companyKindLabel, subscriptionStatusLabel } from "@/domain/labels";
import { effectiveStatus, planById, planPriceLabel, plans } from "@/domain/plans";
import { activeSeatCount, featuredCount, publishedCount } from "@/domain/quotas";
import { oneParam } from "@/domain/search";
import type { Agency } from "@/domain/types";
import { requireSession } from "@/server/session";
import { readStore } from "@/server/store";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function periodLabel(agency: Agency, now: Date): string {
  if (agency.subscription.planId === "gratis" && effectiveStatus(agency.subscription, now) === "active") {
    return "Sin vencimiento";
  }
  return new Intl.DateTimeFormat("es-HN", { dateStyle: "medium", timeZone: "America/Tegucigalpa" }).format(
    new Date(agency.subscription.currentPeriodEnd),
  );
}

function Usage({ agency, properties, seats }: { agency: Agency; properties: { id: string; agencyId: string; status: string; featured: boolean }[]; seats: number }) {
  const plan = planById(agency.subscription.planId);
  const rows = [
    ["Publicaciones", publishedCount(properties, agency.id), plan.listings],
    ["Destacadas", featuredCount(properties, agency.id), plan.featured],
    ["Accesos", seats, plan.seats],
  ] as const;
  return (
    <ul className="mt-4 grid gap-2 text-sm">
      {rows.map(([label, used, limit]) => (
        <li key={label}>{label}: {used} de {limit}</li>
      ))}
    </ul>
  );
}

export default async function PlanPage({ searchParams }: Props) {
  const user = await requireSession();
  if (user.role === "agent") redirect("/admin");
  const notice = oneParam((await searchParams).aviso);
  const store = await readStore();
  const now = new Date();

  if (user.role === "agency") {
    const agency = store.agencies.find((item) => item.id === user.agencyId);
    if (!agency) redirect("/admin");
    const plan = planById(agency.subscription.planId);
    const status = effectiveStatus(agency.subscription, now);
    return (
      <div className="grid max-w-3xl gap-10">
        <div>
          <p className="kicker">Suscripción</p>
          <h1 className="display mt-3 text-4xl text-forest">{plan.name}</h1>
          <p className="mt-3 text-sm leading-6">
            {companyKindLabel(agency.kind)} · {subscriptionStatusLabel(status)} · {planPriceLabel(plan)} · renovación {periodLabel(agency, now)}.
          </p>
          <div className="mt-4"><AdminNotice code={notice} /></div>
          <Usage
            agency={agency}
            properties={store.properties}
            seats={activeSeatCount(store.users, agency.id)}
          />
          <p className="mt-4 text-sm leading-6">
            Gratis incluye una publicación activa, en venta o en alquiler, y no vence. Un plan de pago queda activo 30 días en este registro.
          </p>
        </div>
        <form action={selectPlan} className="grid max-w-xl gap-4">
          <h2 className="display text-3xl text-forest">Cambiar plan</h2>
          <label className="grid gap-2 text-sm">
            <span className="kicker">Plan</span>
            <select name="planId" className="field" defaultValue={agency.subscription.planId}>
              {plans.map((item) => (
                <option key={item.id} value={item.id}>{item.name} · {planPriceLabel(item)}</option>
              ))}
            </select>
          </label>
          <button className="btn w-fit" type="submit">Guardar plan</button>
        </form>
      </div>
    );
  }

  return (
    <div className="grid gap-8">
      <div>
        <p className="kicker">Suscripciones</p>
        <h1 className="display mt-3 text-4xl text-forest">Planes de las empresas</h1>
        <p className="mt-3 max-w-xl text-sm leading-6">
          El cambio de plan, el estado y el tipo de empresa se guardan en Empresas. Aquí se ve el cupo usado.
        </p>
        <div className="mt-4"><AdminNotice code={notice} /></div>
      </div>
      <ul className="grid gap-4">
        {store.agencies.map((agency) => {
          const plan = planById(agency.subscription.planId);
          const status = effectiveStatus(agency.subscription, now);
          return (
            <li key={agency.id} className="sheet p-4 text-sm">
              <p className="text-lg">{agency.tradeName}</p>
              <p className="mt-1">
                {companyKindLabel(agency.kind)} · {plan.name} · {subscriptionStatusLabel(status)} · {periodLabel(agency, now)}
              </p>
              <Usage agency={agency} properties={store.properties} seats={activeSeatCount(store.users, agency.id)} />
            </li>
          );
        })}
      </ul>
      <p><Link className="text-sm underline" href="/admin/inmobiliarias">Administrar empresas</Link></p>
    </div>
  );
}
