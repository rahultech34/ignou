import React, { Suspense } from "react";
import { AdminLayoutWrapper } from "@/components/admin/AdminLayoutWrapper";
import { CmsPageForm } from "@/components/admin/CmsPageForm";

export default function AdminNewPageRoute() {
  return (
    <AdminLayoutWrapper
      title="Create New Course / Page"
      subtitle="Build a new Distance/Online course or custom landing page."
    >
      <Suspense
        fallback={
          <div className="p-12 text-center text-xs text-slate-500">
            Loading editor...
          </div>
        }
      >
        <CmsPageForm />
      </Suspense>
    </AdminLayoutWrapper>
  );
}
