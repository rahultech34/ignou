import {
  generateProgramMetadata,
  ProgramDetailRoute,
} from "@/components/public/ProgramDetailRoute";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return generateProgramMetadata({ params }, "pg");
}

export default function PgProgramDetailRoute({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return ProgramDetailRoute({ params }, "pg");
}
