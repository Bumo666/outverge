"use client";

import { useState } from "react";
import {
  CONFOUNDING_COPY,
  CONFOUNDING_POINTS,
  CONFOUNDING_STATS,
  chooseConfoundingGuess,
  initialConfoundingState,
  resetConfoundingState,
  setConfoundingViewMode,
  type ConfoundingGuess,
  type RegressionResult,
} from "@/lib/interactive";
import type { Lang } from "@/lib/types";

const CHART = {
  width: 320,
  height: 228,
  left: 40,
  right: 16,
  top: 28,
  bottom: 48,
  xMin: 0,
  xMax: 12,
  yMin: 58,
  yMax: 94,
} as const;

function xPx(visits: number): number {
  const plotW = CHART.width - CHART.left - CHART.right;
  return Number((CHART.left + ((visits - CHART.xMin) / (CHART.xMax - CHART.xMin)) * plotW).toFixed(2));
}

function yPx(score: number): number {
  const plotH = CHART.height - CHART.top - CHART.bottom;
  return Number((CHART.top + (1 - (score - CHART.yMin) / (CHART.yMax - CHART.yMin)) * plotH).toFixed(2));
}

function trendEndpoints(reg: RegressionResult, xStart: number, xEnd: number) {
  return {
    x1: xPx(xStart),
    y1: yPx(reg.intercept + reg.slope * xStart),
    x2: xPx(xEnd),
    y2: yPx(reg.intercept + reg.slope * xEnd),
  };
}

function formatSigned(val: number, digits = 2): string {
  const rounded = Number(val.toFixed(digits));
  if (Object.is(rounded, -0) || rounded === 0) return `0.${"0".repeat(digits)}`;
  return `${rounded > 0 ? "+" : ""}${rounded.toFixed(digits)}`;
}

export function ConfoundingChartInteractive({ lang }: { lang: Lang }) {
  const [state, setState] = useState(initialConfoundingState);
  const isSplit = state.revealed && state.viewMode === "split";

  const pooledLine = trendEndpoints(CONFOUNDING_STATS.pooled, 1.2, 10.8);
  const steadyLine = trendEndpoints(CONFOUNDING_STATS.steady, 5.2, 10.8);
  const cramLine = trendEndpoints(CONFOUNDING_STATS.cram, 1.2, 6.8);

  const replyText =
    state.guess === "causal"
      ? CONFOUNDING_COPY.revealReplyCausal[lang]
      : state.guess === "hidden"
        ? CONFOUNDING_COPY.revealReplyHidden[lang]
        : CONFOUNDING_COPY.revealReplyUnsure[lang];

  const guesses: { id: ConfoundingGuess; label: string }[] = [
    { id: "causal", label: CONFOUNDING_COPY.guessCausal[lang] },
    { id: "hidden", label: CONFOUNDING_COPY.guessHidden[lang] },
    { id: "unsure", label: CONFOUNDING_COPY.guessUnsure[lang] },
  ];

  return (
    <section className="flagship" aria-label={CONFOUNDING_COPY.kicker[lang]} data-testid="flagship-confounding">
      <div className="flagship-head">
        <span className="flagship-tag">{CONFOUNDING_COPY.kicker[lang]}</span>
      </div>
      <p className="flagship-prompt">{CONFOUNDING_COPY.prompt[lang]}</p>

      <figure className="flagship-figure">
        <div className="flagship-stage">
          <svg
            className="flagship-svg flagship-svg-chart"
            viewBox={`0 0 ${CHART.width} ${CHART.height}`}
            role="img"
            aria-label={isSplit ? CONFOUNDING_COPY.viewSplitBtn[lang] : CONFOUNDING_COPY.pooledLegend[lang]}
          >
            {/* Highlight the shared monthly visit range */}
            {isSplit ? (
              <rect
                x={xPx(5.2)}
                y={CHART.top}
                width={xPx(6.8) - xPx(5.2)}
                height={CHART.height - CHART.top - CHART.bottom}
                className="chart-overlap-band"
              />
            ) : null}

            {/* Horizontal grid lines */}
            {[60, 70, 80, 90].map((score) => (
              <g key={score}>
                <line x1={CHART.left} y1={yPx(score)} x2={CHART.width - CHART.right} y2={yPx(score)} className="chart-grid" />
                <text x={CHART.left - 6} y={yPx(score) + 3.5} textAnchor="end" className="chart-tick">
                  {score}
                </text>
              </g>
            ))}

            {/* X-axis baseline and ticks */}
            <line
              x1={CHART.left}
              y1={CHART.height - CHART.bottom}
              x2={CHART.width - CHART.right}
              y2={CHART.height - CHART.bottom}
              className="chart-axis"
            />
            {[0, 3, 6, 9, 12].map((visits) => (
              <g key={visits}>
                <line
                  x1={xPx(visits)}
                  y1={CHART.height - CHART.bottom}
                  x2={xPx(visits)}
                  y2={CHART.height - CHART.bottom + 4}
                  className="chart-axis"
                />
                <text x={xPx(visits)} y={CHART.height - CHART.bottom + 20} textAnchor="middle" className="chart-tick">
                  {visits}
                </text>
              </g>
            ))}

            {/* Axis titles */}
            <text
              x={(CHART.left + CHART.width - CHART.right) / 2}
              y={CHART.height - 7}
              textAnchor="middle"
              className="chart-axis-label"
            >
              {CONFOUNDING_COPY.xAxis[lang]}
            </text>
            <text x={CHART.left} y={19} textAnchor="start" className="chart-axis-label">
              {CONFOUNDING_COPY.yAxis[lang]}
            </text>

            {/* Pooled upward trend line (solid when pooled, dashed ghost when split) */}
            <line
              x1={pooledLine.x1}
              y1={pooledLine.y1}
              x2={pooledLine.x2}
              y2={pooledLine.y2}
              className={isSplit ? "chart-trend-ghost" : "chart-trend-pooled"}
            />

            {/* Within-group flat trend lines when split */}
            {isSplit ? (
              <>
                <line
                  x1={steadyLine.x1}
                  y1={steadyLine.y1}
                  x2={steadyLine.x2}
                  y2={steadyLine.y2}
                  className="chart-trend-steady"
                />
                <line
                  x1={cramLine.x1}
                  y1={cramLine.y1}
                  x2={cramLine.x2}
                  y2={cramLine.y2}
                  className="chart-trend-cram"
                />
              </>
            ) : null}

            {/* 24 Illustrative student points: neutral circles before split; blue circles vs orange diamonds after split */}
            {CONFOUNDING_POINTS.map((pt) => {
              const cx = xPx(pt.visits);
              const cy = yPx(pt.score);
              if (!isSplit) {
                return <circle key={pt.id} cx={cx} cy={cy} r={4} className="chart-dot-neutral" />;
              }
              if (pt.group === "steady") {
                return <circle key={pt.id} cx={cx} cy={cy} r={4.2} className="chart-dot-steady" />;
              }
              return (
                <polygon
                  key={pt.id}
                  points={`${cx},${cy - 4.8} ${cx + 4.8},${cy} ${cx},${cy + 4.8} ${cx - 4.8},${cy}`}
                  className="chart-dot-cram"
                />
              );
            })}
          </svg>
        </div>

        <div className="chart-legend" aria-live="polite">
          {!isSplit ? (
            <span className="chart-legend-item">
              <span className="chart-mark chart-mark-neutral" aria-hidden="true" />
              <span>{CONFOUNDING_COPY.pooledLegend[lang]}</span>
            </span>
          ) : (
            <>
              <span className="chart-legend-item">
                <span className="chart-mark chart-mark-steady" aria-hidden="true" />
                <span>{CONFOUNDING_COPY.steadyLegend[lang]}</span>
              </span>
              <span className="chart-legend-item">
                <span className="chart-mark chart-mark-cram" aria-hidden="true" />
                <span>{CONFOUNDING_COPY.cramLegend[lang]}</span>
              </span>
            </>
          )}
        </div>
      </figure>

      {!state.revealed ? (
        <div className="confounding-guess-box">
          <p className="confounding-guess-title">{CONFOUNDING_COPY.guessHeading[lang]}</p>
          <div className="confounding-choices" role="group" aria-label={CONFOUNDING_COPY.guessHeading[lang]}>
            {guesses.map((item) => (
              <button
                key={item.id}
                type="button"
                className="chip confounding-choice"
                onClick={() => setState((prev) => chooseConfoundingGuess(prev, item.id))}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="segmented flagship-segmented" role="group" aria-label={CONFOUNDING_COPY.viewSplitBtn[lang]}>
            <button
              type="button"
              aria-pressed={state.viewMode === "pooled"}
              onClick={() => setState((prev) => setConfoundingViewMode(prev, "pooled"))}
            >
              {CONFOUNDING_COPY.viewPooledBtn[lang]}
            </button>
            <button
              type="button"
              aria-pressed={state.viewMode === "split"}
              onClick={() => setState((prev) => setConfoundingViewMode(prev, "split"))}
            >
              {CONFOUNDING_COPY.viewSplitBtn[lang]}
            </button>
          </div>

          <div className="confounding-metrics" aria-live="polite">
            <div className="confounding-metric">
              <span className="confounding-metric-label">{CONFOUNDING_COPY.pooledMetricLabel[lang]}</span>
              <strong className="confounding-metric-val">
                r = {formatSigned(CONFOUNDING_STATS.pooled.r)} ({formatSigned(CONFOUNDING_STATS.pooled.slope, 1)}{" "}
                {lang === "zh" ? "分/次" : "pts/visit"})
              </strong>
            </div>
            <div className="confounding-metric">
              <span className="confounding-metric-label">{CONFOUNDING_COPY.withinMetricLabel[lang]}</span>
              <strong className="confounding-metric-val">
                ● {formatSigned(CONFOUNDING_STATS.steady.slope, 1)} · ◆ {formatSigned(CONFOUNDING_STATS.cram.slope, 1)}{" "}
                {lang === "zh" ? "分/次" : "pts/visit"}
              </strong>
            </div>
          </div>

          <div className="flagship-reveal" aria-live="polite">
            <p className="flagship-reveal-title">{replyText}</p>
            <p className="flagship-reveal-body">{CONFOUNDING_COPY.revealExplanation[lang]}</p>
            <p className="flagship-subnote confounding-caveat">{CONFOUNDING_COPY.revealCaveat[lang]}</p>

            {/* Compact Confounding Triangle matching Oxford Catalogue of Bias Figure 1 */}
            <div className="confounding-triangle-wrap">
              <svg
                className="confounding-triangle"
                viewBox="0 0 300 100"
                role="img"
                aria-label={CONFOUNDING_COPY.triangleNote[lang]}
              >
                <defs>
                  <marker id="ov-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M0 1 L7 4 L0 7 Z" fill="var(--accent)" />
                  </marker>
                </defs>
                {/* Top node: Confounder */}
                <rect x="40" y="4" width="220" height="28" rx="14" className="tri-box-accent" />
                <text x="150" y="22" textAnchor="middle" className="tri-text-accent">
                  {CONFOUNDING_COPY.triangleConfounder[lang]}
                </text>

                {/* Arrows from Confounder to Exposure & Outcome */}
                <line x1="116" y1="32" x2="72" y2="62" className="tri-arrow" markerEnd="url(#ov-arrow)" />
                <line x1="184" y1="32" x2="228" y2="62" className="tri-arrow" markerEnd="url(#ov-arrow)" />

                {/* Bottom-left: Exposure */}
                <rect x="6" y="66" width="122" height="28" rx="6" className="tri-box" />
                <text x="67" y="84" textAnchor="middle" className="tri-text">
                  {CONFOUNDING_COPY.triangleExposure[lang]}
                </text>

                {/* Bottom-right: Outcome */}
                <rect x="172" y="66" width="122" height="28" rx="6" className="tri-box" />
                <text x="233" y="84" textAnchor="middle" className="tri-text">
                  {CONFOUNDING_COPY.triangleOutcome[lang]}
                </text>

                {/* Dashed non-causal question link */}
                <line x1="128" y1="80" x2="172" y2="80" className="tri-dashed" />
                <text x="150" y="75" textAnchor="middle" className="tri-q">
                  ?
                </text>
              </svg>
              <p className="flagship-subnote">{CONFOUNDING_COPY.triangleNote[lang]}</p>
            </div>

            <button
              type="button"
              className="ghost flagship-inline-toggle"
              onClick={() => setState(resetConfoundingState())}
            >
              {CONFOUNDING_COPY.resetBtn[lang]}
            </button>
          </div>
        </>
      )}
    </section>
  );
}
