import { StaticGuideRoute } from "@/components/public/StaticGuideRoute";
import { STUDENT_ZONE_PAGES } from "@/lib/student-zone-pages";
import { buildGuideMetadata } from "@/lib/guide-metadata";

const pageData = STUDENT_ZONE_PAGES["/ignou-regional-center"];

export const metadata = buildGuideMetadata(pageData);

export default function IgnouRegionalCenterPage() {
  return <StaticGuideRoute page={pageData} />;
}
