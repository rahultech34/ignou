"use client";

import React, { useEffect, useState, use, Suspense } from "react";
import { AdminLayoutWrapper } from "@/components/admin/AdminLayoutWrapper";
import { CmsPageForm } from "@/components/admin/CmsPageForm";
import { CmsPage } from "@/lib/types";

function EditCmsPageContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [page, setPage] = useState<CmsPage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/admin/pages/${encodeURIComponent(id)}`)
      .then((res) => res.json())
      .then((data) => {
        setPage(data.page || null);
        setLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <AdminLayoutWrapper
        title="Loading Page..."
        subtitle="Retrieving page sections, images, and metadata"
      >
        <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
          <span className="w-8 h-8 border-3 border-[#009FE3]/20 border-t-[#009FE3] rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading page editor...</p>
        </div>
      </AdminLayoutWrapper>
    );
  }

  if (!page) {
    return (
      <AdminLayoutWrapper
        title="Page Not Found"
        subtitle="Could not locate the requested page"
      >
        <div className="p-12 text-center text-sm text-slate-500">
          The requested CMS page was not found.
        </div>
      </AdminLayoutWrapper>
    );
  }

  return (
    <AdminLayoutWrapper
      title={`Edit: ${page.navLabel || page.title}`}
      subtitle={`Manage sections, images, FAQs, and publish state for ${page.route}`}
    >
      <CmsPageForm initialData={page} isEdit />
    </AdminLayoutWrapper>
  );
}

export default function EditCmsPageRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AdminLayoutWrapper
          title="Loading Page..."
          subtitle="Retrieving editor..."
        >
          <div className="p-12 text-center text-xs text-slate-500">Loading...</div>
        </AdminLayoutWrapper>
      }
    >
      <EditCmsPageContent params={params} />
    </Suspense>
  );
}
