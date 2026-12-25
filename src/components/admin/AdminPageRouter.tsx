"use client";

import { useSearchParams } from "next/navigation";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { AdminProducts } from "@/components/admin/AdminProducts";
import { AdminColors } from "@/components/admin/AdminColors";
import { AdminOrders } from "@/components/admin/AdminOrders";
import { AdminTickets } from "@/components/admin/AdminTickets";
import { AdminReviews } from "@/components/admin/AdminReviews";
import { AdminContent } from "@/components/admin/AdminContent";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { AdminAudit } from "@/components/admin/AdminAudit";

export function AdminPageRouter() {
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") || "dashboard";

  return (
    <AdminLayout>
      {activeTab === "dashboard" && <AdminDashboard />}
      {activeTab === "products" && <AdminProducts />}
      {activeTab === "colors" && <AdminColors />}
      {activeTab === "orders" && <AdminOrders />}
      {activeTab === "tickets" && <AdminTickets />}
      {activeTab === "reviews" && <AdminReviews />}
      {activeTab === "content" && <AdminContent />}
      {activeTab === "settings" && <AdminSettings />}
      {activeTab === "audit" && <AdminAudit />}
    </AdminLayout>
  );
}
