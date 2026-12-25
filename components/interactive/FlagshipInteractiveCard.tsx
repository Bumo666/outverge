"use client";

import { ConfoundingChartInteractive } from "@/components/interactive/ConfoundingChartInteractive";
import { MetroMapInteractive } from "@/components/interactive/MetroMapInteractive";
import { MuseumLabelInteractive } from "@/components/interactive/MuseumLabelInteractive";
import { flagshipKindForCard } from "@/lib/interactive";
import type { Lang } from "@/lib/types";

export function FlagshipInteractiveCard({ cardId, lang }: { cardId: string; lang: Lang }) {
  const kind = flagshipKindForCard(cardId);
  if (kind === "museumLabel") return <MuseumLabelInteractive key={cardId} lang={lang} />;
  if (kind === "transitMap") return <MetroMapInteractive key={cardId} lang={lang} />;
  if (kind === "confounding") return <ConfoundingChartInteractive key={cardId} lang={lang} />;
  return null;
}
