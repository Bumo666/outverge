"use client";

import { useEffect, useRef, type RefObject } from "react";
import { Close } from "@/components/Icons";
import { CONTENT } from "@/lib/catalog";
import { regionLabel, t } from "@/lib/i18n";
import { REGIONS } from "@/lib/resolve";
import type { A11yMode, Lang, Leading, Region, Tone } from "@/lib/types";

export type DrawerMode = "menu" | "reading";

type Option<T extends string> = { value: T; label: string; lang?: Lang };

function SegmentedSection<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
}: {
  id: string;
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <section className="drawer-section">
      <h3 className="drawer-label" id={id}>
        {label}
      </h3>
      <div className="segmented" role="group" aria-labelledby={id}>
        {options.map((option) => (
          <button key={option.value} type="button" lang={option.lang} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Mount to open. It unmounts through onClosed once the native dialog has closed. */
export function MenuDrawer({
  mode,
  lang,
  region,
  a11y,
  leading,
  tone,
  triggerRef,
  onLang,
  onRegion,
  onA11y,
  onLeading,
  onTone,
  onPrivacy,
  onClosed,
}: {
  mode: DrawerMode;
  lang: Lang;
  region: Region;
  a11y: A11yMode;
  leading: Leading;
  tone: Tone;
  triggerRef: RefObject<HTMLElement | null>;
  onLang: (next: Lang) => void;
  onRegion: (next: Region) => void;
  onA11y: (next: A11yMode) => void;
  onLeading: (next: Leading) => void;
  onTone: (next: Tone) => void;
  onPrivacy: () => void;
  onClosed: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const navigating = useRef(false);
  const pressedBackdrop = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const close = () => dialogRef.current?.close();

  return (
    <dialog
      ref={dialogRef}
      className="drawer"
      aria-labelledby="drawer-title"
      onPointerDown={(event) => {
        pressedBackdrop.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        // Both press and release must land on the backdrop, so a drag out of the panel does not close it.
        if (event.target === event.currentTarget && pressedBackdrop.current) close();
      }}
      onClose={() => {
        // Safari does not focus buttons on click, so the native focus return is not enough.
        if (!navigating.current) triggerRef.current?.focus({ preventScroll: true });
        onClosed();
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-head">
          <h2 className="drawer-title" id="drawer-title">
            {t(lang, mode === "menu" ? "menu" : "readingSettings")}
          </h2>
          <button type="button" className="drawer-close" aria-label={t(lang, "drawerClose")} onClick={close}>
            <Close />
          </button>
        </div>

        {mode === "menu" ? (
          <>
            <SegmentedSection
              id="drawer-language"
              label={t(lang, "languageLabel")}
              value={lang}
              onChange={onLang}
              options={[
                { value: "zh", label: t(lang, "langZh"), lang: "zh" },
                { value: "en", label: t(lang, "langEn"), lang: "en" },
              ]}
            />
            <section className="drawer-section">
              <h3 className="drawer-label" id="drawer-region">
                {t(lang, "regionHeading")}
              </h3>
              <div className="option-list" role="group" aria-labelledby="drawer-region">
                {REGIONS.map((item) => {
                  const option = CONTENT.region_options.find((entry) => entry.id === item);
                  return (
                    <button key={item} type="button" className="option-row" aria-pressed={region === item} onClick={() => onRegion(item)}>
                      <strong>{option?.label[lang] ?? regionLabel(lang, item)}</strong>
                      <span>{option?.description[lang]}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        ) : null}

        <SegmentedSection
          id="drawer-a11y"
          label={t(lang, "a11yLabel")}
          value={a11y}
          onChange={onA11y}
          options={[
            { value: "default", label: t(lang, "a11yDefault") },
            { value: "large-text", label: t(lang, "a11yLarge") },
            { value: "high-contrast", label: t(lang, "a11yContrast") },
          ]}
        />
        <SegmentedSection
          id="drawer-leading"
          label={t(lang, "leadingLabel")}
          value={leading}
          onChange={onLeading}
          options={[
            { value: "standard", label: t(lang, "leadingStandard") },
            { value: "relaxed", label: t(lang, "leadingRelaxed") },
          ]}
        />
        <SegmentedSection
          id="drawer-tone"
          label={t(lang, "toneLabel")}
          value={tone}
          onChange={onTone}
          options={[
            { value: "default", label: t(lang, "toneOff") },
            { value: "warm", label: t(lang, "toneOn") },
          ]}
        />

        {mode === "menu" ? (
          <section className="drawer-section">
            <h3 className="drawer-label">{t(lang, "privacyNav")}</h3>
            <button
              type="button"
              className="drawer-link"
              onClick={() => {
                // Close first: the native focus return is synchronous, and the heading takes focus two frames later.
                navigating.current = true;
                close();
                onPrivacy();
              }}
            >
              {t(lang, "privacyLink")}
            </button>
          </section>
        ) : null}
      </div>
    </dialog>
  );
}
