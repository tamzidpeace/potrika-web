"use client";

// Story rail + full-screen story overlay (U30): the hour's top stories as
// tappable 9:15 cards; tapping opens the immersive view with 7 s progress
// segments, right-tap = next, left-tap = previous, Esc closes. Auto-advance
// never runs under prefers-reduced-motion (spec §11 motion rule).
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { relativeTimeBn } from "@/lib/format";
import { monogramColor, monogramLetter } from "@/lib/monogram";
import { SourceLogo } from "./SourceLogo";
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
  const [paused, setPaused] = useState(false);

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

  // auto-advance, disabled under prefers-reduced-motion or when paused
  useEffect(() => {
    if (paused) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    const t = setTimeout(next, SEGMENT_MS);
    return () => clearTimeout(t);
  }, [next, paused]);

  const item = items[idx];
  const src = sources[item.src];
  const when = relativeTimeBn(item.time, new Date());
  const readerHref = `/read?src=${encodeURIComponent(src.id)}&u=${encodeURIComponent(item.link)}`;
  const prevImg = items[idx - 1]?.image ?? null;
  const nextImg = items[idx + 1]?.image ?? null;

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
        // buttons and links own their clicks — the left/right tap zones only
        // apply to bare taps on the overlay surface
        if ((e.target as HTMLElement).closest("button, a")) return;
        if (e.target === e.currentTarget) {
          onClose();
          return;
        }
        const rect = e.currentTarget.getBoundingClientRect();
        e.clientX - rect.left < rect.width / 3 ? prev() : next();
      }}
    >
      {/* WhatsApp-style ambience: the current story's own image, blurred and
          darkened, fills the viewport behind the card. Purely decorative
          (pointer-events: none) so tap zones and outside-tap-to-close behave
          exactly as before; keyed on idx for a quick crossfade on advance. */}
      {item.image ? (
        <div className="story-backdrop" key={idx} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={item.image} alt="" referrerPolicy="no-referrer" />
        </div>
      ) : null}
      {/* Instagram-style neighbour peek: the adjacent stories, dimmed and
          blurred, hint there is more rail beyond the card. Decorative only. */}
      {prevImg ? (
        <div className="story-ghost left" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={prevImg} alt="" referrerPolicy="no-referrer" />
        </div>
      ) : null}
      {nextImg ? (
        <div className="story-ghost right" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={nextImg} alt="" referrerPolicy="no-referrer" />
        </div>
      ) : null}
      <div className="story-stage">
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
          <SourceLogo src={src} size={26} fontPx={13} />
          <span className="nm">{src.nameBn ?? src.name}</span>
          <span className="when">{when}</span>
          <button
            type="button"
            className="pause"
            aria-label={paused ? UI.bn.storyPlay : UI.bn.storyPause}
            onClick={() => setPaused((p) => !p)}
          >
            {paused ? (
              <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
                <path d="M7 5l12 7-12 7z" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="currentColor" stroke="none" aria-hidden="true">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            )}
          </button>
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
        <a className="story-body story-body-link" href={readerHref}>
          <h2>{item.title}</h2>
          <p>{item.summary}</p>
        </a>
        <div className="story-foot">
          <a className="btn primary" href={readerHref}>
            {UI.bn.storyRead}
          </a>
        </div>
      </div>
      <button type="button" className="story-arrow prev" aria-label={UI.bn.storyPrev} onClick={prev}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <button type="button" className="story-arrow next" aria-label={UI.bn.storyNext} onClick={next}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M9 5l7 7-7 7" />
        </svg>
      </button>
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
                <SourceLogo src={src} size={26} fontPx={13} />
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
