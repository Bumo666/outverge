"use client";

import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export function CopyFallback({
  lang,
  text,
  onClose,
}: {
  lang: Lang;
  text: string;
  onClose: () => void;
}) {
  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="copy-fallback-title">
      <div className="modal-card">
        <h2 id="copy-fallback-title">{t(lang, "copyFallbackTitle")}</h2>
        <textarea className="fallback-text" readOnly value={text} />
        <button type="button" className="secondary" onClick={onClose}>
          {t(lang, "copyFallbackClose")}
        </button>
      </div>
    </div>
  );
}
