// All visible copy lives here so the English UI (`/en`, Phase 2) is a fill-in,
// not a rewrite (spec §10: the UI language is part of the route).
export type Lang = "bn" | "en";

const bn = {
  siteName: "পত্রিকা",
  tagline: "৫০-র বেশি পত্রিকার খবর, বিজ্ঞাপন ছাড়া পড়ার নিশ্চয়তা",
  banglaEdition: "বাংলা সংস্করণ",
  adFree: "বিজ্ঞাপন-মুক্ত সংস্করণ",
  fetchedAt: "সংবাদ সংগৃহীত",
  refreshTitle: "এখনই সর্বশেষ খবর আনো",
  refreshDone: "চেক করা হয়েছে — এটাই সর্বশেষ সংস্করণ",
  stale: "স্ন্যাপশট কিছুটা পুরোনো — রিফ্রেশ চাপুন",
  navLead: "প্রধান খবর",
  navFav: "প্রিয় পত্রিকা",
  navLatest: "সর্বশেষ",
  navWorld: "বিশ্ব",
  navEnglish: "English",
  navPapers: "সব পত্রিকা",
  kickerLead: "আজকের প্রধান খবর",
  kickerFav: "প্রিয় পত্রিকার খবর",
  kickerLatest: "সর্বশেষ",
  kickerWorld: "বিশ্ব",
  kickerEnglish: "English",
  kickerPapers: "সব পত্রিকা",
  kickerRelated: "এই খবরের সাথে সম্পর্কিত",
  storyHint: "ট্যাপ করলে ফুল-স্ক্রিন স্টোরি — ডান দিকে ট্যাপ করলে পরের খবর, বাঁ দিকে আগেরটা · Esc দিয়ে বন্ধ",
  storyRead: "পুরো খবর পড়ুন →",
  closeStory: "বন্ধ করুন",
  badgeRead: "পড়া যাবে",
  badgeHeadline: "শুধু শিরোনাম",
  badgeExternal: "বাইরে ↗",
  shelfOnly: "শুধু লিংক",
  dupLabel: "একই খবর:",
  favPanelTitle: "আপনার প্রিয় তালিকা",
  favPanelNote: "ডিফল্ট ৪টা পত্রিকা রাখা আছে — তারা-চিহ্ন বদলালে এই অংশ আর হোমপেজের সাজানো বদলে যাবে।",
  addAllPapers: "সব পত্রিকা থেকে যোগ করুন",
  starAdd: "প্রিয় করুন",
  starRemove: "প্রিয় থেকে বাদ",
  chipAll: "সব",
  topicNational: "জাতীয়",
  topicEconomy: "অর্থনীতি",
  topicSports: "খেলা",
  topicWorld: "বিশ্ব",
  topicTech: "প্রযুক্তি",
  topicGeneral: "সাধারণ",
  showingCount: "টি খবর দেখানো হচ্ছে",
  readFull: "পুরো খবর পড়ুন",
  original: "মূল পত্রিকায় পড়ুন ↗",
  prevLabel: "আগের খবর",
  nextLabel: "পরের খবর — পড়ার ধারা চালু রাখুন",
  related: "এই খবরের সাথে সম্পর্কিত",
  readerNote:
    "এই লেখার স্বত্ব মূল পত্রিকার। পত্রিকা। শুধু পড়ার সুবিধার জন্য বিজ্ঞাপন-সরানো সংস্করণ দেখায়, কোনো লেখা বদলায় না; প্রতিটা পাঠের সাথে মূল প্রতিবেদনের লিংক থাকে।",
  searchPlaceholder: "পত্রিকার নাম লিখুন — বাংলা বা English",
  searchHint: "যেমন: প্রথম আলো · Daily Star · জাগো",
  officialSite: "অফিসিয়াল সাইট ↗",
  allPapers: "সব পত্রিকা",
  footerDisclaimer:
    "প্রতিটি সংবাদের স্বত্ব সংশ্লিষ্ট পত্রিকার · লোগো তাদের মালিকদের · প্রকাশক চাইলে তালিকা থেকে বাদ দেওয়া হবে",
  howItWorks: "কীভাবে কাজ করে",
  github: "GitHub",
  aboutTitle: "কীভাবে কাজ করে",
  themeGroupLabel: "থিম নির্বাচন",
  themeModeLight: "লাইট মোড",
  themeModeDark: "ডার্ক মোড",
  themeModeSystem: "সিস্টেম অনুযায়ী",
};

export type StringKey = keyof typeof bn;

// English strings land in Phase 2 (`/en`); until then the key set is the
// contract, and every language must expose every key.
const en: Record<StringKey, string> = { ...bn };

export const UI: Record<Lang, Record<StringKey, string>> = { bn, en };
