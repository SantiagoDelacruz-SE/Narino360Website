import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, sessionIdentity } from "@/lib/auth";
import { listImpactReports } from "@/lib/impacts";
import { listActivities } from "@/lib/db";
import { publicationCatalog } from "@/lib/media";
import Observatory from "@/components/observatory";
export const runtime = "nodejs";
export default async function Home() {
  const user = sessionIdentity((await cookies()).get(COOKIE)?.value);
  if (!user) redirect("/acceso");
  const catalog = publicationCatalog(user.role);
  return (
    <Observatory
      user={user}
      initialImpactReports={listImpactReports()}
      initialActivities={listActivities()}
      initialAssets={catalog.assets}
      initialSections={catalog.sections}
    />
  );
}
