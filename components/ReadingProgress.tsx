"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ArrowRight } from "@/components/Icons";
import { t } from "@/lib/i18n";
import { readingRatio } from "@/lib/readingProgress";
import type { Lang } from "@/lib/types";

type ArticleRef = RefObject<HTMLElement | null>;

/** onRatio must be stable. Scroll state stays in the calling component, so the app does not re-render. */
function useArticleProgress(articleRef: ArticleRef, onRatio: (ratio: number) => void) {
  useEffect(() => {
    const article = articleRef.current;
    if (!article) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = article.getBoundingClientRect();
      onRatio(
        readingRatio({
          scrollY: window.scrollY,
          articleTop: rect.top + window.scrollY,
          articleHeight: rect.height,
          viewportHeight: window.innerHeight,
        }),
      );
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    // Reading settings and language change the article height without a window resize.
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(article);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
    };
  }, [articleRef, onRatio]);
}

export function ReadingProgress({ lang, articleRef }: { lang: Lang; articleRef: ArticleRef }) {
  const fillRef = useRef<HTMLSpanElement | null>(null);
  const [percent, setPercent] = useState(0);
  const onRatio = useCallback((ratio: number) => {
    if (fillRef.current) fillRef.current.style.transform = `scaleX(${ratio})`;
    setPercent(Math.floor(ratio * 100));
  }, []);
  useArticleProgress(articleRef, onRatio);
  return (
    <div
      className="reading-progress"
      role="progressbar"
      aria-label={t(lang, "readingProgress")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <span className="reading-progress-fill" style={{ transform: "scaleX(0)" }} ref={fillRef} />
    </div>
  );
}

export function LetterBar({ lang, articleRef, onToday }: { lang: Lang; articleRef: ArticleRef; onToday: () => void }) {
  const [percent, setPercent] = useState(0);
  const onRatio = useCallback((ratio: number) => setPercent(Math.floor(ratio * 100)), []);
  useArticleProgress(articleRef, onRatio);
  return (
    <div className="letter-bar">
      {/* The header progressbar already announces this value. */}
      <span className="letter-bar-progress" aria-hidden="true">
        {percent}%
      </span>
      <button type="button" className="letter-bar-cta" onClick={onToday}>
        {t(lang, "todayHeading")} <ArrowRight size={18} />
      </button>
    </div>
  );
}
