"use client";

import { useRef, useState, useTransition } from "react";
import { Falta } from "../tienda/Falta";
import { LEGAL, SITE } from "../site";
import { registrarReclamo, type Hoja } from "./registrar";

type Campo = keyof Hoja;
type Avisos = Partial<Record<Campo, string>>;
type Hecho = { numero: string; fecha: string; vence: string; hoja: Hoja };

const VACIA: Hoja = {
  tipo: "", nombre: "", tipo_doc: "DNI", num_doc: "", domicilio: "", telefono: "", email: "", menor: false,
  apoderado: "", bien: "", monto: "", descripcion: "", pedido_web: "", detalle: "", pedido: "",
};

const digitos = (s: string) => s.replace(/\D/g, "");
const limpio = (s: string) => s.trim().replace(/\s+/g, " ");

/** Lo mismo que revisa el sistema, para avisar al lado de cada campo antes de enviar. */
function revisar(h: Hoja): Avisos {
  const a: Avisos = {};
  if (limpio(h.nombre).length < 3) a.nombre = "Escribe tu nombre completo.";
  const doc = h.num_doc.replace(/[\s.-]/g, "").toUpperCase();
  if (h.tipo_doc === "DNI" ? !/^\d{8}$/.test(doc) : !/^[A-Z0-9]{6,12}$/.test(doc))
    a.num_doc = h.tipo_doc === "DNI" ? "El DNI tiene 8 números." : "Revisa el número de tu documento.";
  if (limpio(h.domicilio).length < 5) a.domicilio = "Escribe tu domicilio.";
  let tel = digitos(h.telefono);
  if (tel.length === 11 && tel.startsWith("51")) tel = tel.slice(2);
  if (tel.length < 6 || tel.length > 12) a.telefono = "Revisa tu número de teléfono.";
  if (h.email.trim() && !/^[^@\s]{1,64}@[^@\s]+\.[A-Za-z]{2,}$/.test(h.email.trim())) a.email = "Revisa tu correo.";
  if (h.menor && limpio(h.apoderado).length < 3) a.apoderado = "Escribe el nombre de tu padre, madre o apoderado.";
  if (!h.bien) a.bien = "Elige si es un producto o un servicio.";
  if (h.monto.trim()) {
    const m = Number(h.monto.replace(",", "."));
    if (!Number.isFinite(m) || m < 0 || m > 100000) a.monto = "Escribe solo el monto, por ejemplo 45.90.";
  }
  if (limpio(h.descripcion).length < 3) a.descripcion = "Dinos qué producto o servicio fue.";
  if (!h.tipo) a.tipo = "Elige si es un reclamo o una queja.";
  if (h.detalle.trim().length < 10) a.detalle = "Cuéntanos qué pasó.";
  if (h.pedido.trim().length < 5) a.pedido = "Escribe qué solución pides.";
  return a;
}

const ORDEN: Campo[] = [
  "nombre", "num_doc", "domicilio", "telefono", "email", "apoderado",
  "bien", "monto", "descripcion", "tipo", "detalle", "pedido",
];

const fechaHora = (iso: string) =>
  new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeStyle: "short", timeZone: "America/Lima" }).format(new Date(iso));
const soloFecha = (ymd: string) =>
  new Intl.DateTimeFormat("es-PE", { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${ymd}T00:00:00Z`));

export function HojaReclamacion() {
  const [h, setH] = useState<Hoja>(VACIA);
  const [avisos, setAvisos] = useState<Avisos>({});
  const [error, setError] = useState("");
  const [hecho, setHecho] = useState<Hecho | null>(null);
  const [enviando, iniciar] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  const poner = <K extends Campo>(campo: K, valor: Hoja[K]) => {
    setH((x) => ({ ...x, [campo]: valor }));
    if (avisos[campo]) setAvisos((a) => ({ ...a, [campo]: undefined }));
  };
  const ayuda = (c: Campo) => (avisos[c] ? { "aria-invalid": true as const, "aria-describedby": `falta-${c}` } : {});

  const enviar = (ev: React.FormEvent) => {
    ev.preventDefault();
    setError("");
    const a = revisar(h);
    setAvisos(a);
    const primero = ORDEN.find((c) => a[c]);
    if (primero) {
      const el = form.current?.querySelector<HTMLElement>(`[name="${primero}"]`);
      el?.focus();
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    iniciar(async () => {
      const r = await registrarReclamo(h);
      if (r.ok) {
        setHecho({ numero: r.numero, fecha: r.fecha, vence: r.vence, hoja: h });
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else setError(r.error);
    });
  };

  if (hecho) return <Constancia {...hecho} />;

  const texto = (campo: Campo, titulo: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm font-semibold">
      {titulo}
      <input
        name={campo}
        className="campo"
        value={h[campo] as string}
        onChange={(e) => poner(campo, e.target.value)}
        {...ayuda(campo)}
        {...props}
      />
      <Falta campo={campo} texto={avisos[campo]} />
    </label>
  );
  const area = (campo: "detalle" | "pedido", titulo: string, ayudaTexto: string, max: number) => (
    <label className="block text-sm font-semibold">
      {titulo}
      <span className="block font-normal text-k-ink/60">{ayudaTexto}</span>
      <textarea
        name={campo}
        rows={5}
        maxLength={max}
        className="campo resize-y"
        value={h[campo]}
        onChange={(e) => poner(campo, e.target.value)}
        {...ayuda(campo)}
      />
      <Falta campo={campo} texto={avisos[campo]} />
    </label>
  );
  const opcion = <K extends "bien" | "tipo">(campo: K, valor: Hoja[K], titulo: string, detalle: string) => (
    <label className={`entrega-opcion ${h[campo] === valor ? "elegida" : ""}`}>
      <input
        type="radio"
        name={campo}
        value={valor}
        checked={h[campo] === valor}
        onChange={() => poner(campo, valor)}
        className="sr-only"
        aria-describedby={avisos[campo] ? `falta-${campo}` : undefined}
      />
      <span className="font-bold">{titulo}</span>
      <span className="text-xs text-k-ink/65">{detalle}</span>
    </label>
  );

  const seccion = "rounded-3xl bg-white/70 p-5 sm:p-6";
  const tituloSeccion = "font-display text-xl font-bold";

  return (
    <form ref={form} onSubmit={enviar} noValidate className="space-y-6">
      <fieldset className={seccion}>
        <legend className={`${tituloSeccion} float-left mb-2 w-full`}>1. Tus datos</legend>
        <div className="clear-both space-y-4">
        {texto("nombre", "Nombre y apellidos", { autoComplete: "name", maxLength: 120 })}
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <label className="block text-sm font-semibold">
            Documento
            <select
              name="tipo_doc"
              className="campo"
              value={h.tipo_doc}
              onChange={(e) => poner("tipo_doc", e.target.value as Hoja["tipo_doc"])}
            >
              <option value="DNI">DNI</option>
              <option value="CE">Carné de extranjería</option>
              <option value="Pasaporte">Pasaporte</option>
            </select>
          </label>
          {texto("num_doc", "Número de documento", {
            inputMode: h.tipo_doc === "DNI" ? "numeric" : "text",
            maxLength: 14,
          })}
        </div>
        {texto("domicilio", "Domicilio", { autoComplete: "street-address", maxLength: 200 })}
        <div className="grid gap-4 sm:grid-cols-2">
          {texto("telefono", "Celular o teléfono", { type: "tel", autoComplete: "tel", inputMode: "tel", maxLength: 20 })}
          {texto("email", "Correo (opcional)", { type: "email", autoComplete: "email", maxLength: 120 })}
        </div>
        <label className="flex items-center gap-3 text-sm font-semibold">
          <input
            type="checkbox"
            name="menor"
            checked={h.menor}
            onChange={(e) => poner("menor", e.target.checked)}
            className="h-5 w-5 accent-[var(--k-orange)]"
          />
          Soy menor de edad
        </label>
        {h.menor && texto("apoderado", "Nombre de tu padre, madre o apoderado", { maxLength: 120 })}
        </div>
      </fieldset>

      <fieldset className={seccion}>
        <legend className={`${tituloSeccion} float-left mb-2 w-full`}>2. Qué compraste o contrataste</legend>
        <div className="clear-both space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {opcion("bien", "producto", "Producto", "Algo que compraste")}
          {opcion("bien", "servicio", "Servicio", "Envío, atención, etc.")}
        </div>
        <Falta campo="bien" texto={avisos.bien} />
        {texto("descripcion", "¿Qué producto o servicio?", { maxLength: 300, placeholder: "Ej.: taza kawaii rosada" })}
        <div className="grid gap-4 sm:grid-cols-2">
          {texto("monto", "Monto que reclamas en S/ (opcional)", { inputMode: "decimal", maxLength: 10, placeholder: "Ej.: 45.90" })}
          {texto("pedido_web", "N.º de pedido (opcional)", { maxLength: 12, placeholder: "Ej.: K-0153" })}
        </div>
        <p className="text-xs text-k-ink/60">No hace falta haber comprado para usar el Libro de Reclamaciones.</p>
        </div>
      </fieldset>

      <fieldset className={seccion}>
        <legend className={`${tituloSeccion} float-left mb-2 w-full`}>3. Tu reclamo o queja</legend>
        <div className="clear-both space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {opcion("tipo", "reclamo", "Reclamo", "No estás conforme con el producto o servicio")}
          {opcion("tipo", "queja", "Queja", "No estás conforme con cómo te atendimos")}
        </div>
        <Falta campo="tipo" texto={avisos.tipo} />
        {area("detalle", "¿Qué pasó?", "Cuéntanos con detalle.", 2000)}
        {area("pedido", "¿Qué solución pides?", "Por ejemplo: cambio, devolución del dinero, una disculpa.", 1000)}
        </div>
      </fieldset>

      <p className="text-sm text-k-ink/70">
        Usamos estos datos solo para atender tu reclamo o queja y los guardamos 2 años, como manda la ley. Más
        detalles en nuestra{" "}
        <a href="/privacidad" className="font-semibold text-k-orange underline underline-offset-4">
          política de privacidad
        </a>
        .
      </p>

      {error && (
        <p role="alert" className="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}

      <button type="submit" disabled={enviando} className="btn btn-orange w-full justify-center sm:w-auto">
        {enviando ? "Enviando…" : "Enviar hoja de reclamación"}
      </button>
    </form>
  );
}

function Constancia({ numero, fecha, vence, hoja: h }: Hecho) {
  const fila = (titulo: string, valor: string | null | undefined) =>
    valor ? (
      <div className="grid gap-0.5 border-b border-k-ink/10 py-2 sm:grid-cols-[13rem_1fr] sm:gap-4">
        <dt className="text-sm text-k-ink/60">{titulo}</dt>
        <dd className="whitespace-pre-line font-medium">{valor}</dd>
      </div>
    ) : null;
  const doc = { DNI: "DNI", CE: "Carné de extranjería", Pasaporte: "Pasaporte" }[h.tipo_doc];
  const wa = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(
    `Hola, registré mi ${h.tipo} en el Libro de Reclamaciones de la web: ${numero}.`,
  )}`;

  return (
    <section aria-labelledby="constancia" className="space-y-6">
      <div role="status" className="rounded-3xl bg-k-green p-5 text-white sm:p-6 print:bg-transparent print:p-0 print:text-k-ink">
        <p className="text-sm font-semibold uppercase tracking-wide opacity-80">Hoja registrada</p>
        <h2 id="constancia" className="font-display text-3xl font-bold">
          {numero}
        </h2>
        <p className="mt-2">
          Te responderemos a más tardar el <strong>{soloFecha(vence)}</strong>
          {h.email ? " por correo o WhatsApp." : " por WhatsApp o llamada."}
        </p>
      </div>

      <div className="flex flex-wrap gap-3 print:hidden">
        <button type="button" onClick={() => window.print()} className="btn btn-orange">
          Guardar o imprimir constancia
        </button>
        <a href={wa} target="_blank" rel="noopener noreferrer" className="btn border-2 border-k-ink/15 bg-white">
          Avisar por WhatsApp
        </a>
      </div>

      <div className="rounded-3xl bg-white/70 p-5 sm:p-6">
        <h3 className="font-display text-xl font-bold">Hoja de reclamación {numero}</h3>
        <dl className="mt-3">
          {fila("Fecha", fechaHora(fecha))}
          {fila("Proveedor", `${LEGAL.razonSocial} (${LEGAL.nombreComercial}) · RUC ${LEGAL.ruc}`)}
          {fila("Domicilio del proveedor", LEGAL.domicilio)}
          {fila("Consumidor", h.nombre)}
          {fila("Documento", `${doc} ${h.num_doc}`)}
          {fila("Domicilio", h.domicilio)}
          {fila("Teléfono", h.telefono)}
          {fila("Correo", h.email)}
          {h.menor && fila("Padre, madre o apoderado", h.apoderado)}
          {fila("Bien", h.bien === "producto" ? "Producto" : "Servicio")}
          {fila("Descripción", h.descripcion)}
          {fila("Monto reclamado", h.monto ? `S/ ${h.monto}` : null)}
          {fila("N.º de pedido", h.pedido_web)}
          {fila("Tipo", h.tipo === "reclamo" ? "Reclamo" : "Queja")}
          {fila("Detalle", h.detalle)}
          {fila("Pedido del consumidor", h.pedido)}
          {fila("Plazo de respuesta", `Hasta el ${soloFecha(vence)} (15 días hábiles)`)}
        </dl>
      </div>
    </section>
  );
}
