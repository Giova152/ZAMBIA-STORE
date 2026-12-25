import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <div className="card-surface p-10">
        <p className="text-xs font-extrabold uppercase tracking-widest text-copper-600">
          Erreur 404
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase text-zinc-950">
          Page introuvable
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          La page demandée n&apos;existe pas ou a été déplacée.
        </p>
        <Link href="/" className="btn-primary mt-6">
          Retour à l&apos;accueil
        </Link>
      </div>
    </div>
  );
}
