/** Aviso bajo un campo que falta, con el estilo de la tienda (en vez del globo del navegador). */
export function Falta({ campo, texto }: { campo: string; texto?: string }) {
  if (!texto) return null;
  return (
    <span id={`falta-${campo}`} role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-red-700">
      <span aria-hidden="true" className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-red-600 text-xs font-bold text-white">!</span>
      {texto}
    </span>
  );
}
