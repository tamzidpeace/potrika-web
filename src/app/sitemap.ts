import type { MetadataRoute } from "next";
import { SOURCES } from "@/lib/sources";

const BASE = "https://potrika-web.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "",
    "/papers",
    ...SOURCES.map((s) => `/papers/${s.id}`),
    "/about",
  ].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: new Date(),
    changeFrequency: "hourly",
    priority: path === "" ? 1 : path === "/papers" ? 0.8 : 0.6,
  }));
}
