"use client";

import { AdminLayout, useAdminSession } from "@/components/admin/AdminLayout";
import { AdminDashboard } from "@/components/admin/AdminDashboard";
import { AdminProducts } from "@/components/admin/AdminProducts";
import { AdminColors } from "@/components/admin/AdminColors";
import { AdminOrders } from "@/components/admin/AdminOrders";
import { AdminTickets } from "@/components/admin/AdminTickets";
import { AdminReviews } from "@/components/admin/AdminReviews";
import { AdminContent } from "@/components/admin/AdminContent";
import { AdminSettings } from "@/components/admin/AdminSettings";
import { AdminAudit } from "@/components/admin/AdminAudit";

function AdminTabs() {
  const session = useAdminSession();
  if (!session) return null;

  switch (session.activeTab) {
    case "products":
      return <AdminProducts />;
    case "colors":
      return <AdminColors />;
    case "orders":
      return <AdminOrders />;
    case "tickets":
      return <AdminTickets />;
    case "reviews":
      return <AdminReviews />;
    case "content":
      return <AdminContent />;
    case "settings":
      return <AdminSettings />;
    case "audit":
      return <AdminAudit />;
    case "dashboard":
    default:
      return <AdminDashboard />;
  }
}

export function AdminPageRouter() {
  return (
    <AdminLayout>
      <AdminTabs />
    </AdminLayout>
  );
}
