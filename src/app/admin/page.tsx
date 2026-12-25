import { Suspense } from "react";
import { AdminPageRouter } from "@/components/admin/AdminPageRouter";

export default function AdminPage() {
  return (
    <Suspense fallback={
      <div className="font-admin flex h-screen items-center justify-center bg-zinc-50">
        <p className="text-sm text-zinc-600">Chargement du back-office…</p>
      </div>
    }>
      <AdminPageRouter />
    </Suspense>
  );
}
