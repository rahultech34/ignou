import React from "react";
import { PORTAL_DISCLAIMER } from "@/lib/disclaimer";

export default function DisclaimerBroll() {
  return (
    <div
      role="region"
      aria-label="Portal Disclaimer"
      className="w-full pt-1.5 bg-white"
    >
      <div className="w-full bg-[#0b2545] border-y border-slate-800/90 py-2 overflow-hidden">
        <div className="animate-marquee-left items-center text-xs sm:text-[13px] font-medium text-slate-100">
          <span className="shrink-0 whitespace-nowrap motion-reduce:whitespace-normal px-6">
            {PORTAL_DISCLAIMER}
          </span>
          <span
            aria-hidden="true"
            className="shrink-0 whitespace-nowrap text-amber-300/90"
          >
            •
          </span>
          <span
            aria-hidden="true"
            className="shrink-0 whitespace-nowrap px-6"
          >
            {PORTAL_DISCLAIMER}
          </span>
          <span
            aria-hidden="true"
            className="shrink-0 whitespace-nowrap text-amber-300/90"
          >
            •
          </span>
        </div>
      </div>
    </div>
  );
}

