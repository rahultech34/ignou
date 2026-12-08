"use client";

import React, { useEffect, useState, use, Suspense } from "react";
import { AdminLayoutWrapper } from "@/components/admin/AdminLayoutWrapper";
import { NewsForm } from "@/components/admin/NewsForm";
import { NewsArticle } from "@/lib/types";

function EditNewsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [news, setNews] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/admin/news/${id}`)
      .then((res) => res.json())
      .then((data) => {
        setNews(data.news || null);
        setLoading(false);
      })
      .catch((e) => {
        console.error(e);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <AdminLayoutWrapper
        title="Loading News..."
        subtitle="Retrieving content and metadata"
      >
        <div className="p-12 text-center flex flex-col items-center justify-center gap-3">
          <span className="w-8 h-8 border-3 border-[#009FE3]/20 border-t-[#009FE3] rounded-full animate-spin" />
          <p className="text-xs text-slate-500 font-medium">Loading details...</p>
        </div>
      </AdminLayoutWrapper>
    );
  }

  if (!news) {
    return (
      <AdminLayoutWrapper
        title="News Not Found"
        subtitle="Could not find the requested news post"
      >
        <div className="p-12 text-center">
          <p className="text-slate-500 text-sm">The requested news item does not exist.</p>
        </div>
      </AdminLayoutWrapper>
    );
  }

  return (
    <AdminLayoutWrapper
      title={`Edit: ${news.title}`}
      subtitle="Update news content, metadata, featured image, and tags."
    >
      <NewsForm initialData={news} isEdit={true} />
    </AdminLayoutWrapper>
  );
}

export default function EditNewsPage(props: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8">
          <div className="flex flex-col items-center gap-3">
            <span className="w-8 h-8 border-3 border-[#009FE3]/20 border-t-[#009FE3] rounded-full animate-spin" />
            <p className="text-xs text-slate-500 font-medium">Loading news editor...</p>
          </div>
        </div>
      }
    >
      <EditNewsContent params={props.params} />
    </Suspense>
  );
}
