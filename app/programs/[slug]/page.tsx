import {
  generateProgramMetadata,
  ProgramDetailRoute,
} from "@/components/public/ProgramDetailRoute";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return generateProgramMetadata({ params });
}

export default function ProgramSlugDetailRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return ProgramDetailRoute({ params });
}
