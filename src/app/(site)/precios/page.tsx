import type { Metadata } from "next";
import { InquiryForm } from "@/components/forms/InquiryForm";
import { planPriceLabel, plans } from "@/domain/plans";

export const metadata: Metadata = {
  title: "Precios",
  description: "Gratis incluye una publicación activa, en venta o en alquiler. Los planes de pago amplían el cupo de fichas, destacados y accesos.",
};

export default function PricingPage() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <p className="kicker">Planes</p>
      <h1 className="enter display mt-3 text-5xl text-forest">Publicar en Spacio</h1>
      <p className="mt-4 max-w-2xl text-sm leading-6">
        Buscar y consultar es gratis. Cada cuenta puede mantener una propiedad activa sin costo, en venta o en alquiler. Un plan de pago sube el cupo de publicaciones, destacados y personas con acceso al panel. El estado del plan se guarda en Spacio; todavía no se cobra con tarjeta.
      </p>
      <ul className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((plan) => (
          <li key={plan.id} className="sheet flex flex-col p-6">
            <p className="kicker">{plan.priceUsd === 0 ? "Para empezar" : "Mensual"}</p>
            <h2 className="display mt-3 text-3xl text-forest">{plan.name}</h2>
            <p className="mt-3 text-lg">{planPriceLabel(plan)}</p>
            <p className="mt-3 text-sm leading-6">{plan.summary}</p>
            <ul className="mt-4 grid gap-2 text-sm">
              <li>{plan.listings} {plan.listings === 1 ? "publicación activa" : "publicaciones activas"}</li>
              <li>{plan.featured} {plan.featured === 1 ? "destacada" : "destacadas"}</li>
              <li>{plan.seats} {plan.seats === 1 ? "acceso al panel" : "accesos al panel"}</li>
            </ul>
          </li>
        ))}
      </ul>
      <section className="mt-16 grid gap-8 lg:grid-cols-[0.8fr_1fr]">
        <div>
          <h2 className="display text-4xl text-forest">Solicitar acceso</h2>
          <p className="mt-4 text-sm leading-6">
            El alta la confirma un administrador. Indique la empresa y el plan. Gratis queda activo sin vencimiento; un plan de pago queda activo por 30 días en el registro, hasta que exista un cobro real.
          </p>
        </div>
        <InquiryForm source="partner" askPlan submitLabel="Solicitar acceso" />
      </section>
    </div>
  );
}
