// Build-time category tagging (spec §10.1, U21): a deterministic keyword
// lexicon per language — no classifier. International sources and the Bangla
// services of international broadcasters are always "world".
import type { Source, Topic } from "./types";

const INTL_SERVICE_IDS = new Set(["bbc-bangla", "dw-bangla", "voa-bangla"]);

type LexTopic = Exclude<Topic, "world" | "general">;

export const TOPIC_LEXICON: Record<LexTopic, { bn: string[]; en: string[] }> = {
  economy: {
    bn: [
      "অর্থনীতি", "ডলার", "রেমিট্যান্স", "শেয়ারবাজার", "শেয়ার বাজার", "রপ্তানি",
      "আমদানি", "বাজেট", "মূল্যস্ফীতি", "বিনিয়োগ", "রাজস্ব", "ভ্যাট", "ব্যাংক",
      "লেনদেন", "মুদ্রা",
    ],
    en: [
      "economy", "remittance", "export", "import", "budget", "inflation",
      "stock market", "bank", "trade", "gdp", "revenue", "tariff",
    ],
  },
  sports: {
    bn: [
      "ক্রিকেট", "ফুটবল", "টি-টোয়েন্টি", "টেস্ট ম্যাচ", "ওয়ানডে", "সিরিজ",
      "ম্যাচ", "বিসিবি", "বিশ্বকাপ", "গোল", "ফিফা", "লিগ",
    ],
    en: [
      "cricket", "football", "match", "series", "world cup", "tournament",
      "fifa", "icc", "wicket", "league", "squad",
    ],
  },
  tech: {
    bn: [
      "প্রযুক্তি", "মোবাইল", "স্মার্টফোন", "ইন্টারনেট", "এআই",
      "কৃত্রিম বুদ্ধিমত্তা", "অ্যাপ", "সাইবার", "ডিজিটাল", "চিপ",
    ],
    en: [
      "tech", "ai", "artificial intelligence", "smartphone", "app", "cyber",
      "digital", "chip", "startup", "internet", "cybersecurity",
    ],
  },
  national: {
    bn: [
      "সরকার", "সংসদ", "মন্ত্রণালয়", "পুলিশ", "আদালত", "নির্বাচন", "ডিএমপি",
      "রাজধানী", "মন্ত্রী", "রাষ্ট্রপতি", "প্রধান উপদেষ্টা", "জেলা", "মামলা",
    ],
    en: [
      "government", "parliament", "police", "court", "election", "minister",
      "dhaka", "bangladesh",
    ],
  },
};

const checkOrder: LexTopic[] = ["economy", "sports", "tech", "national"];

export function assignTopic(title: string, src: Source): Topic {
  if (INTL_SERVICE_IDS.has(src.id) || src.region === "intl") return "world";
  const t = title.toLowerCase();
  for (const topic of checkOrder) {
    const words = src.lang === "en" ? TOPIC_LEXICON[topic].en : TOPIC_LEXICON[topic].bn;
    if (words.some((w) => t.includes(w.toLowerCase()))) return topic;
  }
  return "general";
}
