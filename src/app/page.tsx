import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE, sessionIdentity } from "@/lib/auth";
import { listImpactReports } from "@/lib/impacts";
import { listActivities } from "@/lib/db";
import { readCatalog } from "@/lib/media";
import Observatory from "@/components/observatory";
export const runtime = "nodejs";
export default async function Home() {
  const user = sessionIdentity((await cookies()).get(COOKIE)?.value);
  if (!user) redirect("/acceso");
  const catalog = readCatalog();
  return (
    <Observatory
      user={user}
      initialImpactComponents={[
        ...new Set(listImpactReports().map((r) => r.component)),
      ]}
      initialActivities={listActivities()}
      initialAssets={catalog.assets}
      initialSections={catalog.sections}
    />
  );
}
