import { redirect } from "next/navigation";
import { saveAgency, updateCompanyPlan } from "@/app/actions/records";
import { AdminNotice } from "@/components/admin/AdminNotice";
import { companyKindLabel, subscriptionStatusLabel } from "@/domain/labels";
import { effectiveStatus, planById, planPriceLabel, plans, type SubscriptionStatus } from "@/domain/plans";
import { activeSeatCount, featuredCount, publishedCount } from "@/domain/quotas";
import { oneParam } from "@/domain/search";
import { requireSession } from "@/server/session";
import { readStore } from "@/server/store";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const statuses: SubscriptionStatus[] = ["trial", "active", "past_due", "canceled"];

export default async function AgenciesAdminPage({ searchParams }: Props) {
  const user = await requireSession();
  if (user.role !== "admin") redirect("/admin");
  const notice = oneParam((await searchParams).aviso);
  const store = await readStore();
  const now = new Date();
  return (
    <div className="grid gap-10">
      <div>
        <p className="kicker">Socios</p>
        <h1 className="display mt-3 text-4xl text-forest">Empresas</h1>
        <div className="mt-4"><AdminNotice code={notice} /></div>
      </div>
      <ul className="grid gap-4">
        {store.agencies.map((agency) => {
          const plan = planById(agency.subscription.planId);
          const status = effectiveStatus(agency.subscription, now);
          return (
            <li key={agency.id} className="sheet grid gap-4 p-4 text-sm">
              <div>
                <p className="text-lg">{agency.tradeName}</p>
                <p className="mt-1">
                  {companyKindLabel(agency.kind)} · {plan.name} · {subscriptionStatusLabel(status)} · {agency.authorized ? "Autorizada" : "Sin autorización"} · {agency.demo ? "prueba" : "real"}
                </p>
                <p className="mt-1">
                  {publishedCount(store.properties, agency.id)} publicaciones · {featuredCount(store.properties, agency.id)} destacadas · {activeSeatCount(store.users, agency.id)} accesos
                </p>
              </div>
              <form action={updateCompanyPlan} className="grid gap-3 md:grid-cols-4">
                <input type="hidden" name="id" value={agency.id} />
                <label className="grid gap-2">
                  <span className="kicker">Tipo</span>
                  <select name="kind" className="field" defaultValue={agency.kind}>
                    <option value="agency">Inmobiliaria</option>
                    <option value="developer">Desarrolladora</option>
                  </select>
                </label>
                <label className="grid gap-2">
                  <span className="kicker">Plan</span>
                  <select name="planId" className="field" defaultValue={agency.subscription.planId}>
                    {plans.map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </select>
                </label>
                <label className="grid gap-2">
                  <span className="kicker">Estado</span>
                  <select name="status" className="field" defaultValue={agency.subscription.status}>
                    {statuses.map((item) => (
                      <option key={item} value={item}>{subscriptionStatusLabel(item)}</option>
                    ))}
                  </select>
                </label>
                <button className="btn self-end" type="submit">Actualizar plan</button>
              </form>
            </li>
          );
        })}
      </ul>
      <form action={saveAgency} className="grid max-w-xl gap-4">
        <h2 className="display text-3xl text-forest">Nueva empresa</h2>
        <p className="text-sm leading-6">Si no elige otro plan, empieza en Gratis: una publicación activa, en venta o en alquiler.</p>
        <input name="tradeName" className="field" placeholder="Nombre comercial" required />
        <input name="location" className="field" placeholder="Ciudad" required />
        <textarea name="description" className="field" rows={4} placeholder="Descripción" required />
        <input name="email" className="field" placeholder="Correo, si ya es oficial" />
        <input name="phone" className="field" placeholder="Teléfono, si ya es oficial" />
        <input name="whatsappE164" className="field" placeholder="WhatsApp en dígitos, si ya es oficial" />
        <label className="grid gap-2 text-sm">
          <span className="kicker">Tipo</span>
          <select name="kind" className="field" defaultValue="agency">
            <option value="agency">Inmobiliaria</option>
            <option value="developer">Desarrolladora</option>
          </select>
        </label>
        <label className="grid gap-2 text-sm">
          <span className="kicker">Plan</span>
          <select name="planId" className="field" defaultValue="gratis">
            {plans.map((item) => (
              <option key={item.id} value={item.id}>{item.name} · {planPriceLabel(item)}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" name="authorized" /> Autorizar para publicar</label>
        <button className="btn w-fit" type="submit">Guardar empresa</button>
      </form>
    </div>
  );
}
