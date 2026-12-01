import { StaticGuideRoute } from "@/components/public/StaticGuideRoute";
import { COURSE_GUIDE_PAGES } from "@/lib/course-guide-pages";
import { buildGuideMetadata } from "@/lib/guide-metadata";

const pageData = COURSE_GUIDE_PAGES["/distance-mjmc-from-ignou"];

export const metadata = buildGuideMetadata(pageData);

export default function DistanceMjmcFromIgnouPage() {
  return <StaticGuideRoute page={pageData} />;
}
