const messages: Record<string, string> = {
  guardada: "Los cambios se guardaron.",
  estado: "El estado se actualizó.",
  "sin-autorizacion": "No se publicó porque la inmobiliaria o el agente no están autorizados.",
  eliminada: "La propiedad se eliminó.",
  "sin-permiso": "No tiene permiso para esa acción.",
  foto: "Las fotografías se actualizaron.",
  "foto-invalida": "Use una imagen JPG, PNG o WebP de menos de 3 MB.",
  "sin-foto": "Seleccione una fotografía.",
  incompleta: "Complete los campos obligatorios.",
  creado: "El acceso se creó. Entregue la contraseña por un canal seguro; no queda visible en el panel.",
  "estado-invalido": "Ese estado no existe.",
  "cupo-publicaciones": "Este plan no admite otra publicación activa. Gratis incluye una, en venta o en alquiler.",
  "cupo-destacados": "Este plan no admite otra propiedad destacada.",
  "cupo-accesos": "Este plan no admite otro acceso al panel.",
  "plan-inactivo": "El plan no está activo. Elija un plan o pida al administrador que lo renueve.",
  plan: "El plan se actualizó.",
};

export function AdminNotice({ code }: { code?: string }) {
  if (!code || !messages[code]) return null;
  return <p role="status" className="rounded-[1.25rem] border border-gold bg-white px-4 py-3 text-sm">{messages[code]}</p>;
}
