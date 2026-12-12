import { StaticGuideRoute } from "@/components/public/StaticGuideRoute";
import { STUDENT_ZONE_PAGES } from "@/lib/student-zone-pages";
import { buildGuideMetadata } from "@/lib/guide-metadata";

const pageData = STUDENT_ZONE_PAGES["/ignou-admission-status"];

export const metadata = buildGuideMetadata(pageData);

export default function IgnouAdmissionStatusPage() {
  return <StaticGuideRoute page={pageData} />;
}
