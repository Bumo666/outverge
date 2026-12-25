"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import {
  METRO_COPY,
  METRO_LINES,
  METRO_STATIONS,
  METRO_VIEWBOX,
  getMetroStation,
  initialMetroState,
  metroLinePolyline,
  metroRiverPath,
  selectMetroStation,
  setMetroMorph,
  stationPosition,
  type MetroStationId,
} from "@/lib/interactive";
import type { Lang } from "@/lib/types";

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const MAX_STATION_TAP_RADIUS = 54;

function clientPointToSvg(svg: SVGSVGElement, clientX: number, clientY: number) {
  const ctm = svg.getScreenCTM();
  if (ctm) {
    const pt = svg.createSVGPoint();
    pt.x = clientX;
    pt.y = clientY;
    const svgPt = pt.matrixTransform(ctm.inverse());
    return { x: svgPt.x, y: svgPt.y };
  }
  const rect = svg.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const vb = svg.viewBox.baseVal;
  const vbWidth = vb.width || METRO_VIEWBOX.width;
  const vbHeight = vb.height || METRO_VIEWBOX.height;
  // Match the SVG default xMidYMid meet when the viewport has extra space.
  const scale = Math.min(rect.width / vbWidth, rect.height / vbHeight);
  return {
    x: vb.x + (clientX - rect.left - (rect.width - vbWidth * scale) / 2) / scale,
    y: vb.y + (clientY - rect.top - (rect.height - vbHeight * scale) / 2) / scale,
  };
}

export function MetroMapInteractive({ lang }: { lang: Lang }) {
  const [state, setState] = useState(initialMetroState);
  const rafRef = useRef<number | null>(null);
  const morphRef = useRef(state.morph);

  useEffect(() => {
    morphRef.current = state.morph;
  }, [state.morph]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const cancelAnim = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  };

  const animateMorphTo = (target: number) => {
    cancelAnim();
    if (prefersReducedMotion()) {
      setState((prev) => setMetroMorph(prev, target));
      return;
    }
    const startVal = morphRef.current;
    if (startVal === target) return;
    const duration = 260;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - elapsed, 3);
      const next = Math.round(startVal + (target - startVal) * eased);
      setState((prev) => setMetroMorph(prev, next));
      if (elapsed < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = window.requestAnimationFrame(step);
  };

  const ratio = state.morph / 100;
  const activeStation = getMetroStation(state.selectedStation);
  const riverPath = metroRiverPath(state.morph);
  const isGeo = state.morph <= 15;
  const isSchematic = state.morph >= 85;
  const statusText = isGeo
    ? METRO_COPY.statusGeo[lang]
    : isSchematic
      ? METRO_COPY.statusSchematic[lang]
      : METRO_COPY.statusMid[lang];
  const modeCallout = isGeo
    ? METRO_COPY.geoPrompt[lang]
    : isSchematic
      ? METRO_COPY.schematicContrast[lang]
      : null;

  const handleStationSelect = (id: MetroStationId) => {
    setState((prev) => selectMetroStation(prev, id));
  };

  const handleMapClick = (event: MouseEvent<SVGSVGElement>) => {
    const pt = clientPointToSvg(event.currentTarget, event.clientX, event.clientY);
    if (!pt || pt.x < 0 || pt.y < 0 || pt.x > METRO_VIEWBOX.width || pt.y > METRO_VIEWBOX.height) return;
    let nearestId: MetroStationId | null = null;
    let nearestDist = Infinity;
    for (const station of METRO_STATIONS) {
      const pos = stationPosition(station, state.morph);
      const dist = Math.hypot(pos.x - pt.x, pos.y - pt.y);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestId = station.id;
      }
    }
    if (nearestId && nearestDist <= MAX_STATION_TAP_RADIUS) {
      handleStationSelect(nearestId);
    }
  };

  return (
    <section className="flagship" aria-label={METRO_COPY.kicker[lang]} data-testid="flagship-metro-map">
      <div className="flagship-head">
        <span className="flagship-tag">{METRO_COPY.kicker[lang]}</span>
      </div>
      <p className="flagship-prompt">{METRO_COPY.prompt[lang]}</p>

      <div className="segmented flagship-segmented" role="group" aria-label={METRO_COPY.sliderLabel[lang]}>
        <button type="button" aria-pressed={state.morph < 50} onClick={() => animateMorphTo(0)}>
          {METRO_COPY.geoBtn[lang]}
        </button>
        <button type="button" aria-pressed={state.morph >= 50} onClick={() => animateMorphTo(100)}>
          {METRO_COPY.schematicBtn[lang]}
        </button>
      </div>

      <div className="metro-slider-row">
        <label className="metro-slider-label" htmlFor="metro-morph-slider">
          <span>{METRO_COPY.sliderLabel[lang]}</span>
          <span className="metro-slider-value">{state.morph}%</span>
        </label>
        <input
          id="metro-morph-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          value={state.morph}
          aria-valuetext={`${state.morph}% — ${state.morph >= 50 ? METRO_COPY.schematicBtn[lang] : METRO_COPY.geoBtn[lang]}`}
          className="metro-range"
          onChange={(event) => {
            cancelAnim();
            setState((prev) => setMetroMorph(prev, Number(event.target.value)));
          }}
        />
      </div>

      <figure className="flagship-figure">
        <div className="flagship-stage">
          <svg
            className="flagship-svg flagship-svg-metro"
            viewBox={`0 0 ${METRO_VIEWBOX.width} ${METRO_VIEWBOX.height}`}
            role="img"
            aria-label={statusText}
            onClick={handleMapClick}
          >
            {/* Subtle schematic guide grid fading in near schematic mode */}
            <g className="metro-grid" opacity={Number((ratio * 0.45).toFixed(2))} aria-hidden="true">
              <line x1="36" y1="104" x2="286" y2="104" />
              <line x1="174" y1="24" x2="174" y2="166" />
              <line x1="144" y1="50" x2="144" y2="190" />
              <line x1="64" y1="54" x2="174" y2="164" />
            </g>

            {/* Stylized river straightening from geographic meander to schematic ribbon */}
            <path d={riverPath} className="metro-river" />
            <text x="16" y="191" className="metro-river-label">
              {METRO_COPY.riverLabel[lang]}
            </text>

            {/* 3 Transit Lines */}
            {METRO_LINES.map((line) => (
              <polyline
                key={line.id}
                points={metroLinePolyline(line, state.morph)}
                fill="none"
                stroke={line.colorVar}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}

            {/* Stations (pointer convenience handled on the SVG; chips below are the accessible buttons) */}
            {METRO_STATIONS.map((station) => {
              const pos = stationPosition(station, state.morph);
              const isSelected = station.id === state.selectedStation;
              const geoDx = station.geoLabelDx ?? station.labelDx;
              const labelDx = geoDx + (station.labelDx - geoDx) * ratio;
              const labelDy = station.geoLabelDy + (station.labelDy - station.geoLabelDy) * ratio;
              const labelAnchor =
                state.morph < 50 && station.geoLabelAnchor ? station.geoLabelAnchor : station.labelAnchor;
              const primaryLine = METRO_LINES.find((line) => line.id === station.lines[0]);
              const strokeColor = primaryLine?.colorVar ?? "var(--accent)";

              return (
                <g
                  key={station.id}
                  data-station={station.id}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  className={`metro-station${isSelected ? " is-selected" : ""}`}
                >
                  {isSelected ? <circle cx="0" cy="0" r={station.interchange ? 11 : 9} className="metro-selected-ring" /> : null}

                  {station.interchange ? (
                    <>
                      <circle cx="0" cy="0" r="6.5" className="metro-interchange-outer" />
                      <circle cx="0" cy="0" r="3" className="metro-interchange-inner" />
                    </>
                  ) : (
                    <circle cx="0" cy="0" r="4.5" fill="var(--raised)" stroke={strokeColor} strokeWidth="2.5" />
                  )}

                  <text
                    x={labelDx}
                    y={labelDy}
                    textAnchor={labelAnchor}
                    className={`metro-label${isSelected ? " is-selected" : ""}`}
                  >
                    {station.name[lang]}
                  </text>
                </g>
              );
            })}

            {/* Scale bar in top-right corner; label sits below so the line never crosses text */}
            <g transform="translate(262, 12)" className="metro-scale" aria-hidden="true">
              <line
                x1="0"
                y1="6"
                x2="50"
                y2="6"
                className={`metro-scale-bar${state.morph >= 50 ? " is-invalid" : ""}`}
              />
              <line x1="0" y1="3" x2="0" y2="9" className="metro-scale-tick" />
              <line x1="50" y1="3" x2="50" y2="9" className="metro-scale-tick" />
              <text x="50" y="29" textAnchor="end" className="metro-scale-text">
                {state.morph < 50 ? METRO_COPY.scaleReal[lang] : METRO_COPY.scaleDistorted[lang]}
              </text>
            </g>
          </svg>
        </div>

        <div className="metro-legend" aria-hidden="true">
          {METRO_LINES.map((line) => (
            <span key={line.id} className="metro-legend-item">
              <span className="metro-swatch" style={{ background: line.colorVar }} />
              <strong>{line.code}</strong>
              <span>{line.name[lang]}</span>
            </span>
          ))}
        </div>
      </figure>

      {modeCallout ? (
        <p className="metro-callout-note" aria-live="polite">
          {modeCallout}
        </p>
      ) : null}

      <p className="flagship-subnote" aria-live="polite">
        {statusText}
      </p>

      <div className="metro-station-picker">
        <p className="metro-picker-label">{METRO_COPY.stationPickerLabel[lang]}</p>
        <div className="metro-station-chips" role="group" aria-label={METRO_COPY.stationPickerLabel[lang]}>
          {METRO_STATIONS.map((station) => (
            <button
              key={station.id}
              type="button"
              className="metro-chip"
              aria-pressed={state.selectedStation === station.id}
              onClick={() => handleStationSelect(station.id)}
            >
              {station.name[lang]}
            </button>
          ))}
        </div>
      </div>

      <div className="flagship-reveal" aria-live="polite">
        <p className="flagship-reveal-title">
          {activeStation.name[lang]}
          {activeStation.interchange ? (
            <span className="metro-inline-badge">{METRO_COPY.interchangeBadge[lang]}</span>
          ) : null}
        </p>
        <p className="metro-distance-note">{activeStation.distanceCompare[lang]}</p>
        <p className="flagship-reveal-body">{activeStation.detail[lang]}</p>
      </div>
    </section>
  );
}
