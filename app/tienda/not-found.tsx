import Link from "next/link";

export default function NoEncontrado() {
  return (
    <div className="py-20 text-center">
      <h1 className="font-display text-4xl font-bold">Este producto ya no está disponible</h1>
      <Link href="/tienda" className="btn btn-orange mt-6">Ver la tienda</Link>
    </div>
  );
}
