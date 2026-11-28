// /read?src=<id>&u=<article-url> — the ad-free server-side reader (spec §9),
// rendered as a dynamic RSC page. src/middleware.ts attaches the strict nonce
// CSP + noindex + no-store headers; this page only computes content.
// Bad/foreign u → notFound() with zero outbound fetch (validateReaderUrl).
import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReaderPage } from "./ReaderPage";
import type { NavArticle } from "@/components/ReaderNav";
import {
  neighbours,
  related,
  resolveArticle,
  sectionOrderFor,
  validateReaderUrl,
} from "@/lib/reader";
import { itemIdFor } from "@/lib/snapshot";
import { loadFullArticles, loadSnapshot } from "@/lib/page-data";
import { getSource } from "@/lib/sources";
import type { SnapshotItem, Source } from "@/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ src?: string; u?: string }>;

// generateMetadata and the page both need the snapshot — memoize per request
const readSnapshot = cache(loadSnapshot);

const readerHref = (it: SnapshotItem): string =>
  `/read?src=${encodeURIComponent(it.src)}&u=${encodeURIComponent(it.link)}`;

function resolveTarget(
  srcId: string | undefined,
  u: string | undefined,
): { src: Source; target: URL } | null {
  const src = srcId ? getSource(srcId) : undefined;
  const target = src && u ? validateReaderUrl(src, u) : null;
  return src && target ? { src, target } : null;
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { src: srcId, u } = await searchParams;
  const found = resolveTarget(srcId, u);
  if (!found) {
    return { title: "খবরটি পাওয়া যায়নি", robots: { index: false, follow: false } };
  }
  const { src, target } = found;
  const item = readSnapshot()?.items[itemIdFor(src.id, target.href)];
  return {
    title: item ? `${item.title} — ${src.nameBn ?? src.name}` : src.nameBn ?? src.name,
    robots: { index: false, follow: false },
    alternates: { canonical: target.href },
  };
}

export default async function ReadPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { src: srcId, u } = await searchParams;
  const found = resolveTarget(srcId, u);
  if (!found) notFound();
  const { src, target } = found;

  const snapshot = readSnapshot();
  const itemId = itemIdFor(src.id, target.href);
  const item = snapshot?.items[itemId] ?? null;
  const result = await resolveArticle(src, target.href, loadFullArticles(src.id));

  const order = snapshot ? sectionOrderFor(itemId, snapshot) : [];
  const walk = neighbours(itemId, order);
  const navItem = (id: string | null): NavArticle | null => {
    if (!id || !snapshot) return null;
    const it = snapshot.items[id];
    return it ? { id, title: it.title, href: readerHref(it) } : null;
  };

  const relatedItems = item && snapshot
    ? related(item, Object.values(snapshot.items)).map((it) => ({
        title: it.title,
        href: readerHref(it),
        source: getSource(it.src) ?? src,
        time: it.time,
      }))
    : [];

  const extractTitle = result.kind === "article" ? result.title : undefined;
  const headline =
    item?.title ?? extractTitle ?? "এই খবরটি মূল পত্রিকার সাইটে পড়ুন";

  return (
    <ReaderPage
      kind={result.kind === "article" ? "article" : "summary"}
      canonical={target.href}
      src={src}
      headline={headline}
      time={item?.time ?? null}
      heroImage={item?.image ?? null}
      html={result.kind === "article" ? result.html : undefined}
      summary={result.kind === "summary" ? item?.summary ?? undefined : undefined}
      now={new Date()}
      prev={navItem(walk.prev)}
      next={navItem(walk.next)}
      relatedItems={relatedItems}
    />
  );
}
