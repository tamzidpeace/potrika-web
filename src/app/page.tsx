import { HomepageView } from "@/components/HomepageView";
import { loadSnapshot } from "@/lib/page-data";

export const revalidate = false; // fully static; rebuilt by the hourly deploy

export default async function Home() {
  const snapshot = await loadSnapshot();
  return <HomepageView snapshot={snapshot} now={new Date()} />;
}
