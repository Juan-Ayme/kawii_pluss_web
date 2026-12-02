"use client";

export default function ErrorPagina({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="grid min-h-[100svh] place-items-center px-4 text-center">
      <div>
        <h1 className="font-display text-4xl font-bold">No pudimos cargar esta página</h1>
        <p className="mt-3 text-k-ink/70">Vuelve a intentarlo en un momento.</p>
        <button type="button" className="btn btn-orange mt-6" onClick={() => retry()}>Intentar de nuevo</button>
      </div>
    </main>
  );
}
