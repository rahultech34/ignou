import { StaticGuideRoute } from "@/components/public/StaticGuideRoute";
import { COURSE_GUIDE_PAGES } from "@/lib/course-guide-pages";
import { buildGuideMetadata } from "@/lib/guide-metadata";

const pageData = COURSE_GUIDE_PAGES["/distance-mcom-from-ignou"];

export const metadata = buildGuideMetadata(pageData);

export default function DistanceMcomFromIgnouPage() {
  return <StaticGuideRoute page={pageData} />;
}
