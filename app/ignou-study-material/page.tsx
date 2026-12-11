import { StaticGuideRoute } from "@/components/public/StaticGuideRoute";
import { STUDENT_ZONE_PAGES } from "@/lib/student-zone-pages";
import { buildGuideMetadata } from "@/lib/guide-metadata";

const pageData = STUDENT_ZONE_PAGES["/ignou-study-material"];

export const metadata = buildGuideMetadata(pageData);

export default function IgnouStudyMaterialPage() {
  return <StaticGuideRoute page={pageData} />;
}
