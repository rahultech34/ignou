"use client";

import React from "react";
import { openEnquiryModal } from "@/app/components/EnquiryModal";

interface OpenEnquiryButtonProps {
  course?: string;
  source: string;
  className?: string;
  children: React.ReactNode;
}

/**
 * Client CTA button for Server Component pages to trigger the global enquiry popup modal.
 */
export function OpenEnquiryButton({
  course,
  source,
  className,
  children,
}: OpenEnquiryButtonProps) {
  return (
    <button
      type="button"
      onClick={() => openEnquiryModal({ course, source })}
      className={className}
    >
      {children}
    </button>
  );
}
