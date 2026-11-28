import type { Metadata } from "next";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { UI } from "@/lib/ui-strings";

export const metadata: Metadata = {
  title: UI.bn.aboutTitle,
  description: "পত্রিকা কীভাবে কাজ করে, ডেটা কোথা থেকে আসে, প্রকাশকের অপশন",
};

export default function AboutPage() {
  return (
    <div className="wrap">
      <Masthead compact />
      <main className="section rise d3" style={{ maxWidth: 720 }}>
        <div className="kicker">{UI.bn.aboutTitle}</div>
        <div style={{ fontSize: 16, lineHeight: 1.9, color: "var(--ink-soft)" }}>
          <p style={{ marginBottom: 18 }}>
            পত্রিকা প্রতি ঘণ্টায় নির্বাচিত বাংলাদেশি ও আন্তর্জাতিক পত্রিকার ফিড থেকে
            সর্বশেষ খবর সংগ্রহ করে এক পাতায় দেখায়। কোনো খবর আমরা নিজে লিখি না —
            প্রতিটি সংবাদের স্বত্ব ও লোগো সংশ্লিষ্ট পত্রিকার।
          </p>
          <h2 style={{ fontFamily: "var(--serif)", fontSize: 21, color: "var(--ink)", margin: "24px 0 10px" }}>
            বিজ্ঞাপন-মুক্ত পড়া
          </h2>
          <p style={{ marginBottom: 18 }}>
            যেসব পত্রিকা সার্ভার থেকে পড়তে দেয়, সেগুলোর প্রতিবেদন আমাদের পেজেই
            দেখানো হয় — বিজ্ঞাপন-ট্র্যাকার কিছুই লোড হয় না। যেসব পত্রিকা দেয় না,
            সেগুলোর শিরোনাম দেখিয়ে সরাসরি তাদের সাইটে পাঠাই। কোনো লেখা বদলানো হয় না,
            প্রতিটি পাঠের সাথে মূল প্রতিবেদনের লিংক থাকে।
          </p>
          <h2 style={{ fontFamily: "var(--serif)", fontSize: 21, color: "var(--ink)", margin: "24px 0 10px" }}>
            প্রকাশক হিসেবে অপশন
          </h2>
          <p style={{ marginBottom: 18 }}>
            আপনি কোনো পত্রিকার প্রকাশক হয়ে এই তালিকা থেকে বাদ যেতে চাইলে বা কোনো
            প্রতিবেদন সরাতে চাইলে <a href="mailto:opt-out@potrika.example" style={{ color: "var(--red)" }}>opt-out@potrika.example</a>-এ
            লিখুন — এক লাইনের বদলেই পত্রিকাটি বাদ যাবে।
          </p>
          <h2 style={{ fontFamily: "var(--serif)", fontSize: 21, color: "var(--ink)", margin: "24px 0 10px" }}>
            ওপেন সোর্স
          </h2>
          <p>
            পুরো প্রজেক্ট <a href="https://github.com/tamzidpeace/potrika-web" style={{ color: "var(--red)" }}>{UI.bn.github}</a>-এ,
            MIT লাইসেন্সে। আপনার ডেটা আমরা রাখি না — কুকি নেই, অ্যানালিটিক্স নেই; একমাত্র
            ব্রাউজারে থাকে আপনার প্রিয় পত্রিকার তালিকা।
          </p>
        </div>
      </main>
      <footer className="footer rise d4">
        <div className="row">
          <span>{UI.bn.footerDisclaimer}</span>
          <span><Link href="/">{UI.bn.navLead}</Link> · <Link href="/papers">{UI.bn.allPapers}</Link></span>
        </div>
      </footer>
    </div>
  );
}
