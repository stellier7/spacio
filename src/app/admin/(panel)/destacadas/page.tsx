import { redirect } from "next/navigation";
import { toggleFeatured } from "@/app/actions/properties";
import { AdminNotice } from "@/components/admin/AdminNotice";
import { oneParam } from "@/domain/search";
import { requireSession } from "@/server/session";
import { readStore } from "@/server/store";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function FeaturedPage({ searchParams }: Props) {
  const user = await requireSession();
  if (user.role !== "admin") redirect("/admin");
  const notice = oneParam((await searchParams).aviso);
  const store = await readStore();
  const properties = store.properties.filter((property) => property.status === "published");
  return (
    <div>
      <p className="kicker">Portada</p>
      <h1 className="display mt-3 text-4xl text-forest">Destacadas</h1>
      <div className="mt-4"><AdminNotice code={notice} /></div>
      <ul className="sheet mt-8 divide-y divide-line overflow-hidden px-4">
        {properties.map((property) => (
          <li key={property.id} className="flex items-center justify-between gap-4 py-4">
            <div>
              <p>{property.title}</p>
              <p className="text-sm text-charcoal/70">{property.featured ? "Destacada" : "En catálogo"}</p>
            </div>
            <form action={toggleFeatured}>
              <input type="hidden" name="id" value={property.id} />
              <button className="btn-line" type="submit">{property.featured ? "Quitar" : "Destacar"}</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
