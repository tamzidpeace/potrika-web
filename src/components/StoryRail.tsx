"use client";

// Story rail + full-screen story overlay (U30): the hour's top stories as
// tappable 9:15 cards; tapping opens the immersive view with 7 s progress
// segments, right-tap = next, left-tap = previous, Esc closes. Auto-advance
// never runs under prefers-reduced-motion (spec §11 motion rule).
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { relativeTimeBn } from "@/lib/format";
import { monogramColor, monogramLetter } from "@/lib/monogram";
import { UI } from "@/lib/ui-strings";
import type { SnapshotItem, Source } from "@/lib/types";

const SEGMENT_MS = 7000;

function StoryOverlay({
  items,
  sources,
  startAt,
  onClose,
}: {
  items: SnapshotItem[];
  sources: Record<string, Source>;
  startAt: number;
  onClose: () => void;
}) {
  const [idx, setIdx] = useState(startAt);

  const next = useCallback(() => {
    if (idx >= items.length - 1) onClose();
    else setIdx((i) => i + 1);
  }, [idx, items.length, onClose]);
  const prev = useCallback(() => setIdx((i) => Math.max(0, i - 1)), []);

  // body scroll lock while open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // keyboard: ←/→/Esc
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, onClose]);

  // auto-advance, disabled under prefers-reduced-motion
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const t = setTimeout(next, SEGMENT_MS);
    return () => clearTimeout(t);
  }, [next]);

  const item = items[idx];
  const src = sources[item.src];
  const when = relativeTimeBn(item.time, new Date());

  // Portal to document.body: the overlay must escape every ancestor, or a
  // .rise section's filling transform animation becomes its containing block
  // and position:fixed/inset:0 maps to the section box instead of the viewport
  // (the fullscreen takeover renders as a floating box mid-page).
  return createPortal(
    <div
      className="story-view open"
      role="dialog"
      aria-modal="true"
      aria-label="স্টোরি ভিউ"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
          return;
        }
        const rect = e.currentTarget.getBoundingClientRect();
        e.clientX - rect.left < rect.width / 3 ? prev() : next();
      }}
    >
      <div className="story-card">
        <div className="story-bars" aria-hidden="true">
          {items.map((_, n) => (
            <span
              key={n}
              className={`seg${n < idx ? " done" : n === idx ? " cur" : ""}`}
            />
          ))}
        </div>
        <div className="story-head">
          <span
            className="logo-dot"
            style={{ background: monogramColor(src.id) }}
            aria-hidden="true"
          >
            {monogramLetter(src.name, src.nameBn)}
          </span>
          <span className="nm">{src.nameBn ?? src.name}</span>
          <span className="when">{when}</span>
          <button type="button" className="close" aria-label={UI.bn.closeStory} onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="story-media">
          {item.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.image} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span
              className="thumb mono"
              style={{ background: monogramColor(src.id), width: "100%", height: "100%", fontSize: 64 }}
              aria-hidden="true"
            >
              {monogramLetter(src.name, src.nameBn)}
            </span>
          )}
        </div>
        <div className="story-body">
          <h2>{item.title}</h2>
          <p>{item.summary}</p>
        </div>
        <div className="story-foot">
          <a className="btn primary" href={`/read?src=${encodeURIComponent(src.id)}&u=${encodeURIComponent(item.link)}`}>
            {UI.bn.storyRead}
          </a>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function StoryRail({
  items,
  sources,
  now,
}: {
  items: SnapshotItem[];
  sources: Record<string, Source>;
  now: Date;
}) {
  const [openAt, setOpenAt] = useState<number | null>(null);
  return (
    <>
      <div className="story-rail" id="storyRail">
        {items.map((item, i) => {
          const src = sources[item.src];
          if (!src) return null;
          return (
            <button
              key={item.id}
              type="button"
              className="story"
              onClick={() => setOpenAt(i)}
            >
              {item.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="bg" src={item.image} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
              ) : null}
              <span className="who">
                <span
                  className="logo-dot"
                  style={{ background: monogramColor(src.id) }}
                  aria-hidden="true"
                >
                  {monogramLetter(src.name, src.nameBn)}
                </span>
              </span>
              {i === 0 ? <span className="fresh">নতুন</span> : null}
              <span className="t">{item.title}</span>
            </button>
          );
        })}
      </div>
      <p className="hintline">{UI.bn.storyHint}</p>
      {openAt !== null ? (
        <StoryOverlay
          items={items}
          sources={sources}
          startAt={openAt}
          onClose={() => setOpenAt(null)}
        />
      ) : null}
    </>
  );
}
