"use client";

import { useState } from "react";
import {
  MUSEUM_COPY,
  evaluateMuseumDraft,
  initialMuseumState,
  selectMuseumLabel,
  toggleMuseumExercise,
  toggleMuseumHighlight,
  updateMuseumDraft,
} from "@/lib/interactive";
import type { Lang } from "@/lib/types";

export function MuseumLabelInteractive({ lang }: { lang: Lang }) {
  const [state, setState] = useState(initialMuseumState);
  const showCallout = state.selected === "B" && state.highlightRevealed;
  const draftEval = evaluateMuseumDraft(state.draft, lang);

  return (
    <section className="flagship" aria-label={MUSEUM_COPY.kicker[lang]} data-testid="flagship-museum-label">
      <div className="flagship-head">
        <span className="flagship-tag">{MUSEUM_COPY.kicker[lang]}</span>
      </div>
      <p className="flagship-prompt">{MUSEUM_COPY.prompt[lang]}</p>

      <figure className="flagship-figure">
        <div className="flagship-stage">
          <svg
            className="flagship-svg flagship-svg-ticket"
            viewBox="0 0 320 180"
            role="img"
            aria-label={MUSEUM_COPY.artifactNote[lang]}
          >
            {/* Archival mount mat */}
            <rect x="8" y="8" width="304" height="164" rx="6" className="ticket-mat" />

            {/* Subtle drop shadow under ticket */}
            <rect x="28" y="37" width="278" height="126" rx="4" className="ticket-shadow" />

            {/* Vintage municipal bus ticket body */}
            <g className="ticket-body">
              <path
                d="M28 34 H298 A4 4 0 0 1 302 38 V156 A4 4 0 0 1 298 160 H28 A4 4 0 0 1 24 156 V38 A4 4 0 0 1 28 34 Z"
                className="ticket-paper"
              />
              {/* Inner archival rule frame */}
              <rect x="30" y="42" width="214" height="110" rx="2" className="ticket-rule" />
              {/* Perforated stub line */}
              <line x1="252" y1="36" x2="252" y2="158" className="ticket-perf" />
              {/* Top and bottom band hairlines inside ticket */}
              <line x1="30" y1="64" x2="244" y2="64" className="ticket-hairline" />
              <line x1="30" y1="128" x2="244" y2="128" className="ticket-hairline" />

              {/* Left punch-zone grid marks */}
              <line x1="66" y1="64" x2="66" y2="128" className="ticket-hairline" />
              <text x="48" y="79" textAnchor="middle" className="ticket-micro">
                IN
              </text>
              <text x="48" y="122" textAnchor="middle" className="ticket-micro">
                OUT
              </text>

              {/* Header typography centered inside inner frame */}
              <text x="137" y="57" textAnchor="middle" className="ticket-title">
                MUNICIPAL TRANSIT · ROUTE 14
              </text>

              {/* Main fare & details */}
              <text x="72" y="88" className="ticket-fare">
                ONE FARE · ZONE A
              </text>
              <text x="72" y="113" className="ticket-sub">
                RETAIN FOR INSPECTION
              </text>

              {/* Serial number and ride label */}
              <text x="38" y="144" className="ticket-serial">
                No. 0482
              </text>
              <text x="236" y="144" textAnchor="end" className="ticket-micro">
                SINGLE RIDE
              </text>

              {/* Stub typography */}
              <text x="277" y="78" textAnchor="middle" className="ticket-stub-num">
                14
              </text>
              <text x="277" y="106" textAnchor="middle" className="ticket-micro">
                STUB
              </text>
              <text x="277" y="134" textAnchor="middle" className="ticket-serial">
                0482
              </text>

              {/* The punch hole on the left edge — exposes the mat beneath */}
              <circle cx="48" cy="96" r="6.5" className="ticket-hole-rim" />
              <circle cx="48" cy="96" r="5.5" className="ticket-hole" />
            </g>

            {/* Focus callout only when Label B is active and the user reveals the highlight; leader routes outside the ticket left edge */}
            <g className={`ticket-callout${showCallout ? " is-active" : ""}`} aria-hidden="true">
              <circle cx="48" cy="96" r="10" className="ticket-callout-ring" />
              <polyline points="38,96 18,96 18,28" fill="none" className="ticket-callout-stem" />
              <rect x="10" y="4" width="98" height="24" rx="12" className="ticket-callout-pill" />
              <text x="59" y="21" textAnchor="middle" className="ticket-callout-text">
                {MUSEUM_COPY.calloutTag[lang]}
              </text>
            </g>
          </svg>
        </div>
        <figcaption className="flagship-caption">{MUSEUM_COPY.artifactNote[lang]}</figcaption>
      </figure>

      <div className="segmented flagship-segmented" role="group" aria-label={MUSEUM_COPY.groupAria[lang]}>
        <button
          type="button"
          aria-pressed={state.selected === "A"}
          onClick={() => setState((prev) => selectMuseumLabel(prev, "A"))}
        >
          {MUSEUM_COPY.tabA[lang]}
        </button>
        <button
          type="button"
          aria-pressed={state.selected === "B"}
          onClick={() => setState((prev) => selectMuseumLabel(prev, "B"))}
        >
          {MUSEUM_COPY.tabB[lang]}
        </button>
      </div>

      <div className="museum-placard" aria-live="polite">
        <p className="museum-placard-tag">
          {state.selected === "A" ? MUSEUM_COPY.tabA[lang] : MUSEUM_COPY.tabB[lang]}
        </p>
        <p className="museum-placard-quote">
          {state.selected === "A" ? MUSEUM_COPY.labelA[lang] : MUSEUM_COPY.labelB[lang]}
        </p>
      </div>

      {state.selected === "B" ? (
        <div className="museum-highlight-prompt">
          <p className="museum-highlight-question">{MUSEUM_COPY.highlightQuestion[lang]}</p>
          <button
            type="button"
            className="flagship-nudge museum-highlight-btn"
            aria-pressed={state.highlightRevealed}
            onClick={() => setState((prev) => toggleMuseumHighlight(prev))}
          >
            {state.highlightRevealed
              ? MUSEUM_COPY.highlightHideBtn[lang]
              : MUSEUM_COPY.highlightShowBtn[lang]}
          </button>
        </div>
      ) : null}

      {state.selected === "A" && !state.revealed ? (
        <button
          type="button"
          className="flagship-nudge"
          onClick={() => setState((prev) => selectMuseumLabel(prev, "B"))}
        >
          {MUSEUM_COPY.tapBHint[lang]}
        </button>
      ) : null}

      {state.revealed ? (
        <div className="flagship-reveal" aria-live="polite">
          <p className="flagship-reveal-title">{MUSEUM_COPY.revealTitle[lang]}</p>
          <p className="flagship-reveal-body">{MUSEUM_COPY.revealBody[lang]}</p>
          {state.selected === "A" ? <p className="flagship-subnote">{MUSEUM_COPY.compareBackNote[lang]}</p> : null}

          <div className="flagship-exercise-wrap">
            <button
              type="button"
              className="ghost flagship-inline-toggle"
              aria-expanded={state.exerciseOpen}
              onClick={() => setState((prev) => toggleMuseumExercise(prev))}
            >
              {state.exerciseOpen ? MUSEUM_COPY.exerciseToggleClose[lang] : MUSEUM_COPY.exerciseToggleOpen[lang]}
            </button>

            {state.exerciseOpen ? (
              <div className="flagship-exercise">
                <label className="flagship-exercise-label" htmlFor="museum-draft-input">
                  {MUSEUM_COPY.exercisePrompt[lang]}
                </label>
                <textarea
                  id="museum-draft-input"
                  className="flagship-textarea"
                  rows={2}
                  value={state.draft}
                  placeholder={MUSEUM_COPY.exercisePlaceholder[lang]}
                  onChange={(event) => setState((prev) => updateMuseumDraft(prev, event.target.value))}
                />
                <div className="flagship-exercise-meta">
                  <span className={`flagship-count${draftEval.status === "long" ? " is-over" : ""}`}>
                    {MUSEUM_COPY.exerciseCount[lang](draftEval.count, draftEval.limit)}
                  </span>
                  {draftEval.hasText ? (
                    <button
                      type="button"
                      className="ghost flagship-clear-btn"
                      onClick={() => setState((prev) => updateMuseumDraft(prev, ""))}
                    >
                      {MUSEUM_COPY.exerciseClear[lang]}
                    </button>
                  ) : null}
                </div>
                {draftEval.status !== "empty" ? (
                  <p className="flagship-exercise-feedback" role="status">
                    {draftEval.status === "concise"
                      ? MUSEUM_COPY.exerciseFeedbackConcise[lang]
                      : MUSEUM_COPY.exerciseFeedbackLong[lang]}
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}
    </section>
  );
}
