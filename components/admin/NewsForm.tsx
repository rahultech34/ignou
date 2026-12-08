"use client";

import React from "react";
import { BlogForm } from "./BlogForm";
import { NewsArticle } from "@/lib/types";

interface NewsFormProps {
  initialData?: NewsArticle | null;
  isEdit?: boolean;
}

export function NewsForm({ initialData, isEdit = false }: NewsFormProps) {
  return <BlogForm initialData={initialData} isEdit={isEdit} mode="news" />;
}
