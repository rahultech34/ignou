import {
  generateProgramMetadata,
  ProgramDetailRoute,
} from "@/components/public/ProgramDetailRoute";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return generateProgramMetadata({ params }, "ug");
}

export default function UgProgramDetailRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return ProgramDetailRoute({ params }, "ug");
}
