import { permanentRedirect } from "next/navigation";
import { getCanonicalMbaRoute } from "@/lib/mba-specializations-static";

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function LegacyMbaSpecializationRedirect({ params }: Props) {
  const { slug } = await params;
  permanentRedirect(getCanonicalMbaRoute(slug));
}
