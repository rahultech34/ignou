import React from "react";
import { AdminLayoutWrapper } from "@/components/admin/AdminLayoutWrapper";
import { NewsForm } from "@/components/admin/NewsForm";
import { getCurrentAdmin } from "@/lib/auth";
import { getDatabaseStatus } from "@/lib/admin-data";

export default async function NewNewsPage() {
  const [admin, database] = await Promise.all([
    getCurrentAdmin(),
    getDatabaseStatus(),
  ]);

  return (
    <AdminLayoutWrapper
      title="Write New News"
      subtitle="Publish admission alerts, term-end exam schedules, and IGNOU news updates."
      adminEmail={admin?.email}
      adminName={admin?.name}
      storageStatus={{
        connected: database.connected,
        provider: database.provider,
      }}
    >
      <NewsForm />
    </AdminLayoutWrapper>
  );
}
