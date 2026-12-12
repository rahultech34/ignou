"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CmsPageListPage } from "@/components/admin/CmsPageListPage";

function DistanceCoursesContent() {
  const searchParams = useSearchParams();
  const levelParam = searchParams.get("level");
  const initialSubFilter =
    levelParam === "ug" || levelParam === "pg" ? levelParam : "all";

  return (
    <CmsPageListPage
      key={initialSubFilter}
      sectionMode="distance"
      initialSubFilter={initialSubFilter}
      secondaryLink={{
        href: "/admin/ug-programs",
        label: "Course Cards Catalog (UG/PG)",
      }}
    />
  );
}

export default function AdminDistanceCoursesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Loading...</div>}>
      <DistanceCoursesContent />
    </Suspense>
  );
}
