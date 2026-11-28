import type { Metadata } from "next";
import { Masthead } from "@/components/Masthead";
import { SectionNav } from "@/components/SectionNav";
import { Footer } from "@/components/Footer";
import { ShelfView } from "@/components/ShelfFilters";
import { SHELF_GROUPS } from "@/lib/sources";
import { UI } from "@/lib/ui-strings";

export const metadata: Metadata = {
  title: UI.bn.navPapers,
  description: "৮৫-র বেশি পত্রিকা — ক্যাটাগরি ধরে সাজানো, খোঁজা যায় দুই নামেই",
};

export default function PapersPage() {
  return (
    <div className="wrap">
      <Masthead compact />
      <div className="dateline rise d2">
        <span>{UI.bn.navPapers}, ক্যাটাগরি ধরে সাজানো</span>
        <span className="update">{UI.bn.searchHint}</span>
      </div>
      <SectionNav />
      <main className="section rise d3">
        <ShelfView groups={SHELF_GROUPS} />
      </main>
      <Footer />
    </div>
  );
}
