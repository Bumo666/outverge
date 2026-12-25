"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CopyFallback } from "@/components/CopyFallback";
import { ArrowRight, Bookmark, BrandMark, Compass, Menu, Route, Sunrise } from "@/components/Icons";
import { FlagshipInteractiveCard } from "@/components/interactive/FlagshipInteractiveCard";
import { MenuDrawer, type DrawerMode } from "@/components/MenuDrawer";
import { LetterBar, ReadingProgress } from "@/components/ReadingProgress";
import { CARDS, CARD_IDS, CONTENT, dailyCardId, getCard, nextCardId, otherRegionSources, sourceRoleLabel, sourcesForRegion } from "@/lib/catalog";
import { copyWithFallback, publicCardCopy, publicPathCopy, type PathCopyMode } from "@/lib/copy";
import { buildJsonExport, buildMarkdownExport, downloadText } from "@/lib/export";
import { createExploreSession } from "@/lib/exploreSession";
import { mergeBackup, type ImportSummary } from "@/lib/importBackup";
import { categoryLabel, formatEyebrowDate, languageName, moodLabel, scopeLabel, t } from "@/lib/i18n";
import { LETTER_TITLE } from "@/lib/letter";
import { letterBlocks } from "@/lib/letterStructure";
import { addNote, clearNotes, deleteNote, editNote } from "@/lib/notes";
import { CADENCE_CPP, FOUNDER_PENDING, skippableStepIds, weekPlan } from "@/lib/paths";
import { canLogPractice, togglePractice, toggleRevisit } from "@/lib/practice";
import { buildQuery, parseQuery, resolveA11y, resolveLang, resolveLeading, resolveRegion, resolveTone } from "@/lib/resolve";
import {
  loadState,
  probeLocalStorage,
  readA11y,
  readLang,
  readLeading,
  readRegion,
  readTone,
  saveA11y,
  saveLang,
  saveLeading,
  saveRegion,
  saveState,
  saveTone,
  wipeLocalData,
  type StorageLike,
  type StoreStatus,
} from "@/lib/storage";
import type { A11yMode, Card, Lang, Leading, Mood, Region, Source, Tone, UserState, ViewId } from "@/lib/types";
import { DEFAULT_FIRST_CARD_ID } from "@/lib/types";
import { emptyState } from "@/lib/storage";

type Props = { initialView: ViewId };

function todayIso(urlDate?: string | null) {
  if (urlDate && /^\d{4}-\d{2}-\d{2}$/.test(urlDate)) return urlDate;
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function viewFromLocation(pathname: string, query: Record<string, string>, fallback: ViewId): ViewId {
  if (query.entry === "letter" || pathname.startsWith("/letter")) return "letter";
  if (pathname.startsWith("/explore")) return "explore";
  if (pathname.startsWith("/paths")) return "paths";
  if (pathname.startsWith("/records")) return "records";
  if (pathname.startsWith("/privacy")) return "privacy";
  if (pathname === "/" || pathname === "") return fallback === "letter" && query.entry === "letter" ? "letter" : "today";
  return fallback;
}

function pathForView(view: ViewId) {
  if (view === "letter") return "/letter";
  if (view === "today") return "/";
  return `/${view}`;
}

const NAV_ITEMS = [
  { id: "today", key: "todayNav", Icon: Sunrise },
  { id: "explore", key: "exploreNav", Icon: Compass },
  { id: "paths", key: "pathsNav", Icon: Route },
  { id: "records", key: "recordsNav", Icon: Bookmark },
] as const;

function applyReadingSettings(a11y: A11yMode, leading: Leading, tone: Tone) {
  const { dataset } = document.documentElement;
  dataset.a11y = a11y;
  dataset.leading = leading;
  dataset.tone = tone;
}

function revealHeading(el: HTMLHeadingElement | null) {
  if (!el) return;
  const header = document.querySelector<HTMLElement>(".topbar");
  const headerBottom = header?.getBoundingClientRect().bottom ?? 56;
  const top = el.getBoundingClientRect().top;
  const delta = top - (headerBottom + 12);
  if (Math.abs(delta) > 1) window.scrollBy(0, delta);
  el.focus({ preventScroll: true });
}

export function OutvergeApp({ initialView }: Props) {
  const [ready, setReady] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [region, setRegion] = useState<Region>("global");
  const [a11y, setA11y] = useState<A11yMode>("default");
  const [leading, setLeading] = useState<Leading>("standard");
  const [tone, setTone] = useState<Tone>("default");
  const [view, setView] = useState<ViewId>(initialView);
  const [state, setState] = useState<UserState>(emptyState());
  const [storage, setStorage] = useState<StorageLike | null>(null);
  const [storeStatus, setStoreStatus] = useState<StoreStatus>({ mode: "localStorage", reason: "ok", degraded: false });
  const [cardId, setCardId] = useState(DEFAULT_FIRST_CARD_ID);
  const [moodOpen, setMoodOpen] = useState(false);
  const [practiceOpen, setPracticeOpen] = useState(false);
  const [drawer, setDrawer] = useState<DrawerMode | null>(null);
  const [copyText, setCopyText] = useState<string | null>(null);
  const [revealedUrl, setRevealedUrl] = useState<string | null>(null);
  const [session] = useState(createExploreSession);
  const [otherRegionsOpen, setOtherRegionsOpen] = useState(false);
  const [importSummary, setImportSummary] = useState<ImportSummary | null>(null);
  const [clearArmed, setClearArmed] = useState(false);
  const [noteDraft, setNoteDraft] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState("");
  const [pathMode, setPathMode] = useState<PathCopyMode>("two-nights");
  const [skipped, setSkipped] = useState<Record<string, string[]>>({});
  const [exportNotes, setExportNotes] = useState(true);
  const [exportTried, setExportTried] = useState(true);
  const [exportRevisit, setExportRevisit] = useState(true);
  const [isoDate, setIsoDate] = useState("2026-12-25");
  const headingRef = useRef<HTMLHeadingElement | null>(null);
  const cardHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const letterRef = useRef<HTMLElement | null>(null);
  const drawerTriggerRef = useRef<HTMLElement | null>(null);
  const pendingFocus = useRef<"view" | "card" | null>(null);
  // Bumped on every navigation, so choosing the view you are already on still moves focus to its heading.
  const [navCount, setNavCount] = useState(0);
  const [copyNotice, setCopyNotice] = useState("");

  const card = getCard(cardId) ?? CARDS[0];

  const persist = useCallback(
    (next: UserState) => {
      setState(next);
      if (storage) {
        const status = saveState(storage, next);
        setStoreStatus(status.degraded ? status : storeStatus.degraded ? storeStatus : status);
      }
    },
    [storage, storeStatus],
  );

  const syncUrl = useCallback(
    (nextView: ViewId, nextLang: Lang, nextRegion: Region, nextCard: string, extra?: Record<string, string>) => {
      const query = parseQuery(window.location.search);
      const params: Record<string, string> = {
        lang: nextLang,
        region: nextRegion,
        card: nextCard,
        a11y,
      };
      if (query.date) params.date = query.date;
      if (nextView === "letter") params.entry = "letter";
      if (extra) Object.assign(params, extra);
      const url = `${pathForView(nextView)}${buildQuery(params)}`;
      window.history.pushState({}, "", url);
    },
    [a11y],
  );

  useEffect(() => {
    if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
    const probed = probeLocalStorage();
    setStorage(probed.storage);
    const loadedResult = loadState(probed.storage);
    const loaded = loadedResult.state;
    setStoreStatus(loadedResult.status.degraded ? loadedResult.status : probed.status);
    const query = parseQuery(window.location.search);
    const nextLang = resolveLang({
      urlLang: query.lang,
      savedLang: readLang(probed.storage),
      navigatorLanguage: navigator.language,
    });
    const nextRegion = resolveRegion({ urlRegion: query.region, savedRegion: readRegion(probed.storage) });
    const nextA11y = resolveA11y({ urlA11y: query.a11y, savedA11y: readA11y(probed.storage) });
    const nextLeading = resolveLeading(readLeading(probed.storage));
    const nextTone = resolveTone(readTone(probed.storage));
    const date = todayIso(query.date);
    const nextCard = dailyCardId(date, !loaded.seenFirstVisit, query.card, loaded.lastCardId);
    const nextView = viewFromLocation(window.location.pathname, query, initialView);
    setLang(nextLang);
    setRegion(nextRegion);
    setA11y(nextA11y);
    setLeading(nextLeading);
    setTone(nextTone);
    setIsoDate(date);
    setCardId(nextCard);
    setView(nextView);
    setState({ ...loaded, lastCardId: nextCard, seenFirstVisit: true });
    saveLang(probed.storage, nextLang);
    saveRegion(probed.storage, nextRegion);
    saveA11y(probed.storage, nextA11y);
    const saved = saveState(probed.storage, { ...loaded, lastCardId: nextCard, seenFirstVisit: true });
    if (saved.degraded) setStoreStatus(saved);
    document.documentElement.lang = nextLang;
    applyReadingSettings(nextA11y, nextLeading, nextTone);
    setReady(true);
  }, [initialView]);

  useEffect(() => {
    const onPop = () => {
      const query = parseQuery(window.location.search);
      setDrawer(null);
      setNavCount((count) => count + 1);
      setView(viewFromLocation(window.location.pathname, query, "today"));
      if (query.lang === "zh" || query.lang === "en") setLang(query.lang);
      const nextRegion = resolveRegion({ urlRegion: query.region });
      if (query.region) setRegion(nextRegion);
      if (query.a11y) setA11y(resolveA11y({ urlA11y: query.a11y }));
      const resolved = dailyCardId(todayIso(query.date), false, query.card);
      setCardId(resolved);
      pendingFocus.current = "view";
      window.scrollTo(0, 0);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  useEffect(() => {
    if (ready) applyReadingSettings(a11y, leading, tone);
  }, [ready, a11y, leading, tone]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = lang;
    if (pendingFocus.current === "view" || pendingFocus.current === "card") {
      const target = pendingFocus.current === "card" ? cardHeadingRef.current : headingRef.current;
      const frame = window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => revealHeading(target));
      });
      pendingFocus.current = null;
      return () => window.cancelAnimationFrame(frame);
    }
  }, [ready, view, cardId, lang, navCount]);

  useEffect(() => {
    if (ready && view === "today") session.remember([cardId]);
  }, [ready, view, cardId, session]);

  const go = (nextView: ViewId) => {
    pendingFocus.current = "view";
    setNavCount((count) => count + 1);
    setView(nextView);
    setPracticeOpen(false);
    syncUrl(nextView, lang, region, cardId);
    window.scrollTo(0, 0);
  };

  const openDrawer = (mode: DrawerMode, trigger: HTMLElement) => {
    drawerTriggerRef.current = trigger;
    setDrawer(mode);
  };

  const changeLeading = (next: Leading) => {
    setLeading(next);
    if (storage) saveLeading(storage, next);
  };

  const changeTone = (next: Tone) => {
    setTone(next);
    if (storage) saveTone(storage, next);
  };

  const changeLang = (next: Lang) => {
    setLang(next);
    if (storage) saveLang(storage, next);
    syncUrl(view, next, region, cardId);
  };

  const changeA11y = (next: A11yMode) => {
    setA11y(next);
    if (storage) saveA11y(storage, next);
    const query = parseQuery(window.location.search);
    const params: Record<string, string> = { lang, region, card: cardId, a11y: next };
    if (query.date) params.date = query.date;
    if (view === "letter") params.entry = "letter";
    window.history.pushState({}, "", `${pathForView(view)}${buildQuery(params)}`);
  };

  const changeRegion = (next: Region) => {
    setRegion(next);
    if (storage) saveRegion(storage, next);
    syncUrl(view, lang, next, cardId);
  };

  const changeCard = (nextId: string, nextMood: Mood | null = state.mood, keepTop = false) => {
    pendingFocus.current = keepTop ? null : "card";
    setCardId(nextId);
    setPracticeOpen(false);
    persist({ ...state, mood: nextMood, lastCardId: nextId, seenFirstVisit: true });
    syncUrl("today", lang, region, nextId);
    setView("today");
    if (keepTop) window.scrollTo(0, 0);
  };

  const handleCopy = async (text: string) => {
    const result = await copyWithFallback(text);
    if (result === "fallback") setCopyText(text);
    else {
      setCopyNotice(t(lang, "copied"));
      window.setTimeout(() => setCopyNotice(""), 2000);
    }
  };

  const importFile = async (file: File) => {
    const raw = await file.text().catch(() => "");
    const result = mergeBackup(state, raw, CARD_IDS);
    setImportSummary(result.summary);
    if (result.summary.ok) persist(result.state);
  };

  if (!ready) {
    return (
      <div className="app-shell" data-view={view}>
        <main className="main">
          <p>{t(lang, "loading")}</p>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell" data-view={view}>
      <a className="skip-link" href="#main">
        {t(lang, "skipToContent")}
      </a>
      <header className="topbar">
        <div className="topbar-inner">
          <a className="brand" href={`/${buildQuery({ lang, region, card: cardId })}`} onClick={(e) => { e.preventDefault(); go("today"); }}>
            <BrandMark className="brand-mark" />
            <span className="brand-name">Outverge</span>
          </a>
          <nav className="top-nav" aria-label={t(lang, "navAria")}>
            {NAV_ITEMS.map(({ id, key }) => (
              <button key={id} type="button" className="nav-link" aria-current={view === id ? "page" : undefined} onClick={() => go(id)}>
                {t(lang, key)}
              </button>
            ))}
          </nav>
          <div className="topbar-actions">
            {view === "letter" ? (
              <button
                type="button"
                className="aa-btn"
                aria-label={t(lang, "readingSettingsAria")}
                aria-haspopup="dialog"
                aria-expanded={drawer === "reading"}
                onClick={(event) => openDrawer("reading", event.currentTarget)}
              >
                Aa
              </button>
            ) : (
              <button type="button" className="letter-btn" onClick={() => go("letter")} aria-label={t(lang, "letterBtnAria")}>
                {t(lang, "letterBtn")}
              </button>
            )}
            <button
              type="button"
              className="menu-btn"
              aria-label={t(lang, "menu")}
              aria-haspopup="dialog"
              aria-expanded={drawer === "menu"}
              onClick={(event) => openDrawer("menu", event.currentTarget)}
            >
              <Menu />
              <span className="menu-label">{t(lang, "menu")}</span>
            </button>
          </div>
        </div>
        {view === "letter" ? <ReadingProgress lang={lang} articleRef={letterRef} /> : null}
      </header>

      <main id="main" className="main">
        {storeStatus.degraded ? (
          <div className="banner degraded-banner" role="status" data-testid="storage-degraded-banner">
            <p>{t(lang, "degradedBanner")}</p>
            {view === "records" ? null : (
              <button type="button" className="secondary" onClick={() => go("records")}>
                {t(lang, "degradedExport")}
              </button>
            )}
          </div>
        ) : null}
        {view === "today" ? (
          <TodayView
            lang={lang}
            region={region}
            card={card}
            isoDate={isoDate}
            mood={state.mood}
            moodOpen={moodOpen}
            practiceOpen={practiceOpen}
            headingRef={headingRef}
            cardHeadingRef={cardHeadingRef}
            tried={Boolean(state.practice[card.card_id])}
            revisited={Boolean(state.revisit[card.card_id])}
            revealedUrl={revealedUrl}
            advancedPool={state.advancedPool}
            otherRegionsOpen={otherRegionsOpen}
            noteDraft={noteDraft}
            onNoteDraft={setNoteDraft}
            onAddNote={() => {
              persist(addNote(state, noteDraft, card.card_id));
              setNoteDraft("");
            }}
            onToggleAdvanced={() => persist({ ...state, advancedPool: !state.advancedPool })}
            onToggleOtherRegions={() => setOtherRegionsOpen((open) => !open)}
            onMoodOpen={() => setMoodOpen((open) => !open)}
            onMood={(mood) => {
              setMoodOpen(false);
              if (mood && mood !== "any") {
                const poolFirst = nextCardId(card.card_id, mood, false, state.advancedPool);
                changeCard(poolFirst === card.card_id ? nextCardId(card.card_id, mood, false, state.advancedPool) : poolFirst, mood, true);
              } else {
                persist({ ...state, mood });
              }
            }}
            onSkipMood={() => {
              persist({ ...state, mood: "any" });
              setMoodOpen(false);
            }}
            onStart={() => {
              if (card.has_practice) setPracticeOpen((open) => !open);
              else document.getElementById("sources")?.scrollIntoView({ block: "start" });
            }}
            onTried={() => persist(togglePractice(state, card))}
            onRevisit={() => persist(toggleRevisit(state, card))}
            onNext={() => changeCard(nextCardId(card.card_id, state.mood, false, state.advancedPool))}
            onPerspective={() => changeCard(nextCardId(card.card_id, state.mood, true, state.advancedPool))}
            onCopy={() => handleCopy(publicCardCopy(card, lang, region))}
            onRevealUrl={setRevealedUrl}
            onCopyUrl={(url) => handleCopy(url)}
          />
        ) : null}

        {view === "letter" ? (
          <LetterView lang={lang} headingRef={headingRef} articleRef={letterRef} onBack={() => go("today")} />
        ) : null}

        {view === "explore" ? (
          <ExploreView
            lang={lang}
            region={region}
            headingRef={headingRef}
            session={session}
            onOpenCard={(id) => changeCard(id, state.mood, true)}
            onCopyTerm={(term) => handleCopy(term)}
          />
        ) : null}

        {view === "paths" ? (
          <PathsView
            lang={lang}
            headingRef={headingRef}
            mode={pathMode}
            skipped={skipped}
            onMode={setPathMode}
            onSkip={(pathId, stepId) => {
              const current = new Set(skipped[pathId] ?? skippableStepIds(CONTENT.paths.find((p) => p.path_id === pathId)!));
              if (current.has(stepId)) current.delete(stepId);
              else current.add(stepId);
              setSkipped({ ...skipped, [pathId]: [...current] });
            }}
            onCopy={(path) =>
              handleCopy(
                publicPathCopy(path, lang, pathMode, new Set(pathMode === "two-evenings-week" ? skipped[path.path_id] ?? skippableStepIds(path) : [])),
              )
            }
          />
        ) : null}

        {view === "records" ? (
          <RecordsView
            lang={lang}
            headingRef={headingRef}
            state={state}
            exportNotes={exportNotes}
            exportTried={exportTried}
            exportRevisit={exportRevisit}
            noteDraft={noteDraft}
            editingNoteId={editingNoteId}
            editingNoteText={editingNoteText}
            clearArmed={clearArmed}
            importSummary={importSummary}
            onPrivacy={() => go("privacy")}
            onNoteDraft={setNoteDraft}
            onAddNote={() => {
              persist(addNote(state, noteDraft, null));
              setNoteDraft("");
            }}
            onStartEdit={(id, text) => {
              setEditingNoteId(id);
              setEditingNoteText(text);
            }}
            onEditText={setEditingNoteText}
            onSaveEdit={() => {
              if (!editingNoteId) return;
              persist(editNote(state, editingNoteId, editingNoteText));
              setEditingNoteId(null);
              setEditingNoteText("");
            }}
            onCancelEdit={() => {
              setEditingNoteId(null);
              setEditingNoteText("");
            }}
            onDeleteNote={(id) => persist(deleteNote(state, id))}
            onArmClear={() => setClearArmed(true)}
            onConfirmClear={() => {
              persist(clearNotes(state));
              setClearArmed(false);
            }}
            onCancelClear={() => setClearArmed(false)}
            onImportFile={importFile}
            onUndo={(id) => {
              const next = { ...state.practice };
              delete next[id];
              persist({ ...state, practice: next });
            }}
            onUndoRevisit={(id) => {
              const next = { ...state.revisit };
              delete next[id];
              persist({ ...state, revisit: next });
            }}
            onExportNotes={setExportNotes}
            onExportTried={setExportTried}
            onExportRevisit={setExportRevisit}
            onExportMd={() =>
              downloadText(
                "outverge-records.md",
                buildMarkdownExport(state, CARDS, lang, {
                  includeNotes: exportNotes,
                  includeTried: exportTried,
                  includeRevisit: exportRevisit,
                }),
                "text/markdown",
              )
            }
            onExportJson={() =>
              downloadText(
                "outverge-records.json",
                buildJsonExport(state, CARDS, lang, {
                  includeNotes: exportNotes,
                  includeTried: exportTried,
                  includeRevisit: exportRevisit,
                }),
                "application/json",
              )
            }
          />
        ) : null}

        {view === "privacy" ? (
          <PrivacyView
            lang={lang}
            headingRef={headingRef}
            onWipe={() => {
              if (!window.confirm(t(lang, "wipeConfirm"))) return;
              if (storage) wipeLocalData(storage);
              session.clear();
              setImportSummary(null);
              setLeading("standard");
              setTone("default");
              persist(emptyState());
            }}
            onExport={() => go("records")}
            importSummary={importSummary}
            onImportFile={importFile}
          />
        ) : null}
      </main>

      {view === "letter" ? (
        <LetterBar lang={lang} articleRef={letterRef} onToday={() => go("today")} />
      ) : (
        <nav className="bottom-nav" aria-label={t(lang, "navAria")}>
          {NAV_ITEMS.map(({ id, key, Icon }) => (
            <button key={id} type="button" className="nav-link" aria-current={view === id ? "page" : undefined} onClick={() => go(id)}>
              <Icon className="nav-icon" />
              <span className="nav-label">{t(lang, key)}</span>
            </button>
          ))}
        </nav>
      )}

      {drawer ? (
        <MenuDrawer
          mode={drawer}
          lang={lang}
          region={region}
          a11y={a11y}
          leading={leading}
          tone={tone}
          triggerRef={drawerTriggerRef}
          onLang={changeLang}
          onRegion={changeRegion}
          onA11y={changeA11y}
          onLeading={changeLeading}
          onTone={changeTone}
          onPrivacy={() => go("privacy")}
          onClosed={() => setDrawer(null)}
        />
      ) : null}

      {copyNotice ? <div className="banner" role="status">{copyNotice}</div> : null}
      {copyText ? <CopyFallback lang={lang} text={copyText} onClose={() => setCopyText(null)} /> : null}
    </div>
  );
}

function SourceList({
  lang,
  sources,
  revealedUrl,
  onRevealUrl,
  onCopyUrl,
}: {
  lang: Lang;
  sources: Source[];
  revealedUrl: string | null;
  onRevealUrl: (url: string | null) => void;
  onCopyUrl: (url: string) => void;
}) {
  return (
    <div id="sources" className="stack">
      {sources.map((source) => (
        <article key={source.url} className="source-item">
          <p className="source-title-row">
            <a
              className="source-link"
              href={source.url}
              target="_blank"
              rel="noreferrer"
              onContextMenu={(event) => {
                event.preventDefault();
                onRevealUrl(source.url);
              }}
            >
              {source.source_name}
            </a>
            <span className="source-badge">
              {languageName(lang, source.source_language)} · {scopeLabel(lang, source.region_scope)}
            </span>
            {source.source_role ? <span className="role-badge">{sourceRoleLabel(source.source_role, lang)}</span> : null}
          </p>
          {source.where_to_look_first ? <p className="source-look">{source.where_to_look_first[lang]}</p> : null}
          {source.role_note ? <p className="role-note">{source.role_note[lang]}</p> : null}
          {source.scope_note ? <p className="role-note">{source.scope_note[lang]}</p> : null}
          <div className="row-actions">
            <button type="button" className="ghost reveal-url" onClick={() => onRevealUrl(revealedUrl === source.url ? null : source.url)}>
              {t(lang, "revealUrl")}
            </button>
          </div>
          {revealedUrl === source.url ? (
            <p>
              {t(lang, "rawUrl")}:{" "}
              <button type="button" className="source-link" onClick={() => onCopyUrl(source.url)}>
                {source.url}
              </button>
            </p>
          ) : null}
          {source.access_status === "region_restricted_fallback_needed" ? <p className="muted">{t(lang, "youtubeFallback")}</p> : null}
          {source.region_scope === "us-reference" ? <p className="muted">{t(lang, "usTaxonomy")}</p> : null}
          {source.low_bandwidth_fallback ? (
            <details>
              <summary>{t(lang, "sourceGuide")}</summary>
              <p>{source.low_bandwidth_fallback[lang]}</p>
            </details>
          ) : null}
        </article>
      ))}
    </div>
  );
}

function TodayView(props: {
  lang: Lang;
  region: Region;
  card: Card;
  isoDate: string;
  mood: Mood | null;
  moodOpen: boolean;
  practiceOpen: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  cardHeadingRef: React.RefObject<HTMLHeadingElement | null>;
  tried: boolean;
  revisited: boolean;
  revealedUrl: string | null;
  advancedPool: boolean;
  otherRegionsOpen: boolean;
  noteDraft: string;
  onNoteDraft: (value: string) => void;
  onAddNote: () => void;
  onToggleAdvanced: () => void;
  onToggleOtherRegions: () => void;
  onMoodOpen: () => void;
  onMood: (mood: Mood) => void;
  onSkipMood: () => void;
  onStart: () => void;
  onTried: () => void;
  onRevisit: () => void;
  onNext: () => void;
  onPerspective: () => void;
  onCopy: () => void;
  onRevealUrl: (url: string | null) => void;
  onCopyUrl: (url: string) => void;
}) {
  const { lang, region, card } = props;
  const variants = card.practice?.region_variants;
  const variantKey = region === "china" ? "cn-campus" : region === "united-states" ? "us-reference" : region === "global" ? "global" : "en-non-us";
  const variant = variants?.[variantKey]?.[lang] ?? variants?.global?.[lang];
  return (
    <section>
      <article className="card" aria-label={t(lang, "cardRegion")}>
        <div className="eyebrow-row">
          <p className="eyebrow">
            {formatEyebrowDate(lang, props.isoDate)} · {categoryLabel(lang, card.category)}
          </p>
          <button
            type="button"
            className={`mood-toggle${props.mood && props.mood !== "any" ? " is-filtered" : ""}`}
            onClick={props.onMoodOpen}
            aria-expanded={props.moodOpen}
          >
            {t(lang, "moodTrigger")}
            <span className="visually-hidden">
              {`: ${t(lang, "moodPrompt")}${props.mood ? ` ${moodLabel(lang, props.mood)}` : ""}`}
            </span>
          </button>
        </div>
        {props.moodOpen ? (
          <div className="mood-row">
            {(["opportunity", "cross", "curiosity", "humanities", "any"] as Mood[]).map((mood) => (
              <button key={mood} type="button" className="chip" aria-pressed={props.mood === mood} onClick={() => props.onMood(mood)}>
                {moodLabel(lang, mood)}
              </button>
            ))}
            <button type="button" className="chip" onClick={props.onSkipMood}>
              {t(lang, "moodSkip")}
            </button>
            <button type="button" className="chip" aria-pressed={props.advancedPool} onClick={props.onToggleAdvanced}>
              {t(lang, "advancedPool")}
            </button>
          </div>
        ) : null}
        <h1 className="question-heading" tabIndex={-1} ref={(node) => { props.cardHeadingRef.current = node; props.headingRef.current = node; }}>
          {card.question[lang]}
        </h1>
        <FlagshipInteractiveCard cardId={card.card_id} lang={lang} />
        <button type="button" className="primary" onClick={props.onStart} aria-expanded={card.has_practice ? props.practiceOpen : undefined}>
          {card.has_practice ? (props.practiceOpen ? t(lang, "hideSteps") : t(lang, "startHere")) : t(lang, "openSource")}
        </button>
        {card.one_step_earlier ? (
          <p>
            <strong>{t(lang, "oneStepEarlier")}: </strong>
            {card.one_step_earlier[lang]}
          </p>
        ) : null}
        <p>{card.why_worth_looking[lang]}</p>
        {card.question_note ? <p className="muted">{card.question_note[lang]}</p> : null}
        {card.scope_note ? <p className="muted">{card.scope_note[lang]}</p> : null}
        {card.open_angles?.length ? (
          <ul className="open-angles">
            {card.open_angles.map((angle) => (
              <li key={angle.id}>
                <strong>{angle.label[lang]}: </strong>
                {angle.prompt[lang]}
              </li>
            ))}
          </ul>
        ) : null}
        {card.search_terms?.[lang]?.length ? (
          <p>
            <strong>{t(lang, "searchTerms")}: </strong>
            {card.search_terms[lang].join(lang === "zh" ? "、" : ", ")}
          </p>
        ) : null}

        {card.has_practice && card.practice && props.practiceOpen ? (
          <div className="panel">
              <div className="stack">
                <p>
                  <strong>{t(lang, "quick3")}: </strong>
                  {card.practice.quick_3min[lang]}
                </p>
                <p>
                  <strong>{t(lang, "deep15")}: </strong>
                  {card.practice.deep_15min[lang]}
                </p>
                {variant ? (
                  <div>
                    <p>
                      <strong>{t(lang, "regionSteps")}</strong> · {variant.label}
                    </p>
                    <ul>
                      {variant.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {canLogPractice(card) ? (
                  <button type="button" className="primary" onClick={props.onTried}>
                    {props.tried ? t(lang, "triedUndo") : t(lang, "tried")}
                  </button>
                ) : null}
              </div>
          </div>
        ) : card.has_practice ? null : (
          <div className="panel">
            <button type="button" className="secondary" onClick={props.onRevisit}>
              {props.revisited ? t(lang, "savedRevisit") : t(lang, "saveRevisit")}
            </button>
          </div>
        )}

        <p className="muted">
          {t(lang, "caveat")}: {card.caveat[lang]}
        </p>
        <SourceList
          lang={lang}
          sources={sourcesForRegion(card, region, lang)}
          revealedUrl={props.revealedUrl}
          onRevealUrl={props.onRevealUrl}
          onCopyUrl={props.onCopyUrl}
        />
        <button type="button" className="ghost reveal-url" onClick={props.onToggleOtherRegions}>
          {CONTENT.explore_other_regions.label[lang] || t(lang, "exploreOtherRegions")}
        </button>
        {props.otherRegionsOpen ? (
          <div className="panel">
            <p className="muted">{CONTENT.explore_other_regions.behavior?.[lang]}</p>
            <SourceList
              lang={lang}
              sources={otherRegionSources(card, region, lang)}
              revealedUrl={props.revealedUrl}
              onRevealUrl={props.onRevealUrl}
              onCopyUrl={props.onCopyUrl}
            />
          </div>
        ) : null}
        <label>
          {t(lang, "notesLabel")}
          <textarea value={props.noteDraft} placeholder={t(lang, "notesPlaceholder")} onChange={(event) => props.onNoteDraft(event.target.value)} />
        </label>
        <button type="button" className="secondary" onClick={props.onAddNote}>
          {t(lang, "addNote")}
        </button>
        <div className="row-actions">
          <button type="button" className="secondary" onClick={props.onNext}>
            {t(lang, "nextQuestion")}
          </button>
          <button type="button" className="secondary" onClick={props.onPerspective}>
            {t(lang, "switchPerspective")}
          </button>
          <button type="button" className="ghost" onClick={props.onCopy}>
            {t(lang, "copyCard")}
          </button>
        </div>
      </article>
    </section>
  );
}

function LetterView({
  lang,
  headingRef,
  articleRef,
  onBack,
}: {
  lang: Lang;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  articleRef: React.RefObject<HTMLElement | null>;
  onBack: () => void;
}) {
  return (
    <article className="letter" ref={articleRef}>
      <h1 className="page-heading" tabIndex={-1} ref={headingRef}>
        {LETTER_TITLE[lang]}
      </h1>
      {letterBlocks(lang).map((block, index) => {
        const key = `${block.type}-${index}`;
        if (block.type === "heading") {
          return (
            <h2 key={key} className="letter-heading">
              {block.text}
            </h2>
          );
        }
        return (
          <p key={key} className={block.type === "paragraph" ? undefined : `letter-${block.type}`}>
            {block.text}
          </p>
        );
      })}
      <button type="button" className="primary letter-cta" onClick={onBack}>
        {t(lang, "backToToday")} <ArrowRight size={18} />
      </button>
    </article>
  );
}

function ExploreView({
  lang,
  headingRef,
  session,
  onOpenCard,
  onCopyTerm,
}: {
  lang: Lang;
  region: Region;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  session: ReturnType<typeof createExploreSession>;
  onOpenCard: (id: string) => void;
  onCopyTerm: (term: string) => void;
}) {
  const [eventId, setEventId] = useState<string | null>(null);
  const [matches, setMatches] = useState<string[]>([]);
  const explore = CONTENT.explore_v41;
  const event = explore.events.find((item) => item.id === eventId);
  const surprise = eventId === explore.surprise_entry.id;
  const cycle = explore.surprise_entry.cycle_card_ids;
  const surpriseCard = getCard(matches[0]);
  const onSurprise = () => {
    setEventId(explore.surprise_entry.id);
    setMatches(session.take(cycle, 1));
  };
  const exhausted = lang === "zh" ? "本次浏览已看完这些卡片。试试其他选项。" : "You’ve seen these cards this session. Try another option.";
  const realCase = event?.real_case[lang];
  return (
    <section>
      <h1 className="page-heading" tabIndex={-1} ref={headingRef}>
        {explore.prompt_title[lang]}
      </h1>
      <p>{explore.intro[lang]}</p>
      <p className="muted">{explore.anti_test_notice[lang]}</p>
      <div className="mood-row">
        {explore.events.map((item) => (
          <button key={item.id} type="button" className="chip" aria-pressed={eventId === item.id} onClick={() => {
            setEventId(item.id);
            setMatches(session.take(item.related_card_ids));
          }}>
            {item.label[lang]}
          </button>
        ))}
        <button type="button" className="chip" aria-pressed={surprise} onClick={onSurprise}>
          {explore.surprise_entry.label[lang]}
        </button>
      </div>
      {event && realCase ? (
        <div className="ability-result">
          <p>
            <strong>{lang === "zh" ? "一个你可能没听过的方向" : "An unfamiliar direction"}: </strong>
            {event.unfamiliar_direction[lang]}
          </p>
          <p className="source-title-row">
            <a className="source-link" href={realCase.url} target="_blank" rel="noreferrer">
              {realCase.title[lang]}
            </a>
            <span className="role-badge">{sourceRoleLabel(realCase.source_role, lang)}</span>
          </p>
          <p className="role-note">{realCase.role_note[lang]}</p>
          <p>
            <strong>{t(lang, "searchTerms")}: </strong>
          </p>
          <div className="mood-row">
            {event.searchable_terms[lang].map((term) => (
              <button key={term} type="button" className="chip" onClick={() => onCopyTerm(term)}>
                {term}
              </button>
            ))}
          </div>
          <p>
            <strong>{t(lang, "sampleTask")}: </strong>
            {event.micro_experience[lang]}
          </p>
          <p>
            <strong>{t(lang, "relatedCards")}: </strong>
          </p>
          <div className="mood-row">
            {!matches.length && <p role="status">{exhausted}</p>}
            {matches.map((id) => (
              <button key={id} type="button" className="chip" onClick={() => onOpenCard(id)}>
                {getCard(id)?.question[lang] ?? id}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {surprise && !surpriseCard && <p role="status">{exhausted}</p>}
      {surprise && surpriseCard ? (
        <div className="ability-result">
          <p>{surpriseCard.question[lang]}</p>
          <button type="button" className="secondary" onClick={() => onOpenCard(surpriseCard.card_id)}>
            {lang === "zh" ? "打开这张卡" : "Open this card"}
          </button>
          <button type="button" className="ghost" onClick={onSurprise}>
            {t(lang, "showAnother")}
          </button>
        </div>
      ) : null}
    </section>
  );
}

function PathsView({
  lang,
  headingRef,
  mode,
  skipped,
  onMode,
  onSkip,
  onCopy,
}: {
  lang: Lang;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  mode: PathCopyMode;
  skipped: Record<string, string[]>;
  onMode: (mode: PathCopyMode) => void;
  onSkip: (pathId: string, stepId: string) => void;
  onCopy: (path: (typeof CONTENT.paths)[number]) => void;
}) {
  return (
    <section>
      <h1 className="page-heading" tabIndex={-1} ref={headingRef}>
        {t(lang, "pathsHeading")}
      </h1>
      <p>{t(lang, "pathsLead")}</p>
      <div className="segmented">
        <button type="button" aria-pressed={mode === "two-nights"} onClick={() => onMode("two-nights")}>
          {t(lang, "twoNights")}
        </button>
        <button type="button" aria-pressed={mode === "two-evenings-week"} onClick={() => onMode("two-evenings-week")}>
          {t(lang, "twoEveningsWeek")}
        </button>
      </div>
      {CONTENT.paths.map((path) => {
        const summary = path.first_screen_summary[lang];
        const skipIds = new Set(mode === "two-evenings-week" ? skipped[path.path_id] ?? skippableStepIds(path) : []);
        const plan = weekPlan(path, lang);
        const example = path.verifiable_example as Record<string, unknown>;
        return (
          <article key={path.path_id} className="path-block">
            <p className="badge">{t(lang, "teachingBadge")}</p>
            {path.phone_only_check?.all_core_steps_phone_only ? <p className="badge">{t(lang, "phoneOnly")}</p> : null}
            <h2>{path.title[lang]}</h2>
            <p className="muted">{path.status_notice[lang]}</p>
            {path.calculation_assumption ? (
              <div className="panel">
                <h3>{path.calculation_assumption.title[lang]}</h3>
                <ul>
                  {path.calculation_assumption.points.map((point) => (
                    <li key={point.zh}>{point[lang]}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {path.audience_feedback_step ? (
              <div className="panel">
                <p>{path.audience_feedback_step.who[lang]}</p>
                <ul>
                  {path.audience_feedback_step.questions.map((question) => (
                    <li key={question.zh}>{question[lang]}</li>
                  ))}
                </ul>
                {path.second_revision_step ? <p>{path.second_revision_step[lang]}</p> : null}
              </div>
            ) : null}
            <p>
              <strong>{lang === "zh" ? "今晚做什么" : "What I do tonight"}: </strong>
              {summary.what_tonight}
            </p>
            <p>
              <strong>{lang === "zh" ? "用什么" : "With what"}: </strong>
              {summary.tools}
            </p>
            <p>
              <strong>{lang === "zh" ? "多久" : "How long"}: </strong>
              {summary.duration}
            </p>
            <p>
              <strong>{lang === "zh" ? "结束时手里有什么" : "What I'll have"}: </strong>
              {summary.deliverable}
            </p>
            <p>
              <strong>{lang === "zh" ? "怎么知道做对了" : "How I know it's right"}: </strong>
              {summary.how_to_know_right}
            </p>
            {mode === "two-evenings-week" ? (
              <div className="panel">
                <h3>{t(lang, "weekPlan")}</h3>
                <p>{plan.schedule}</p>
                <p>
                  <strong>{t(lang, "thisWeekArtifact")}: </strong>
                  {plan.artifact}
                </p>
                <p>
                  <strong>{t(lang, "nextNight")}: </strong>
                  {plan.next}
                </p>
              </div>
            ) : null}
            {path.path_id === "v4-path-step-cadence" ? (
              <p className="muted">
                {lang === "zh"
                  ? "核对：4 次落地、3 个间隔、平均 0.5 秒 → 120 步/分钟。错误算法 4 ÷ 1.5 × 60 = 160。只有 1 个时间点 → 数据不足。"
                  : "Check: 4 landings, 3 intervals, 0.5 s average → 120 steps/min. Wrong naive formula 4 / 1.5 × 60 = 160. One timestamp → insufficient data."}
              </p>
            ) : (
              <p className="muted">
                {String((example[lang] as { before?: string; after?: string })?.before ?? "")} →{" "}
                {String((example[lang] as { after?: string })?.after ?? "")}
              </p>
            )}
            {path.nights.map((night) => (
              <section key={night.night}>
                <h3>{night.title[lang]}</h3>
                {night.desktop_optional_note ? <p className="muted">{night.desktop_optional_note[lang]}</p> : null}
                <ol>
                  {night.steps[lang].map((step, index) => {
                    const id = `${path.path_id}-n${night.night}-s${index}`;
                    if (skipIds.has(id)) return null;
                    return (
                      <li key={id}>
                        {step}{" "}
                        {mode === "two-evenings-week" && skippableStepIds(path).includes(id) ? (
                          <button type="button" className="ghost" onClick={() => onSkip(path.path_id, id)}>
                            {t(lang, "skipStep")}
                          </button>
                        ) : null}
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
            {mode === "two-evenings-week" ? (
              <details>
                <summary>{t(lang, "skippedSteps")}</summary>
                <ul>
                  {skippableStepIds(path).map((id) => {
                    const match = id.match(/-n(\d+)-s(\d+)$/);
                    const nightNo = Number(match?.[1]);
                    const stepIndex = Number(match?.[2]);
                    const night = path.nights.find((item) => item.night === nightNo);
                    const active = skipIds.has(id);
                    return (
                      <li key={id}>
                        {night?.steps[lang][stepIndex]}{" "}
                        <button type="button" className="ghost" onClick={() => onSkip(path.path_id, id)}>
                          {active ? t(lang, "restoreStep") : t(lang, "skipStep")}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </details>
            ) : null}
            {path.path_id === "v4-path-step-cadence" ? (
              <details>
                <summary>{t(lang, "cppSnippet")}</summary>
                <pre>{CADENCE_CPP}</pre>
              </details>
            ) : null}
            <details>
              <summary>{t(lang, "founderFacts")}</summary>
              <ul>
                {(FOUNDER_PENDING[path.path_id]?.[lang] ?? []).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </details>
            <button type="button" className="secondary" onClick={() => onCopy(path)}>
              {t(lang, "copyPath")}
            </button>
          </article>
        );
      })}
    </section>
  );
}

function BackupInput({ lang, summary, onFile }: {
  lang: Lang;
  summary: ImportSummary | null;
  onFile: (file: File) => void;
}) {
  const zh = lang === "zh";
  const lines = summary?.invalidLines ?? [];
  const archived = summary ? summary.practiceSkipped.length + summary.revisitSkipped.length : 0;
  return (
    <>
      <label>
        {t(lang, "importBackup")}
        <input
          type="file"
          accept=".json,.jsonl,.txt,application/json,application/x-ndjson,application/jsonl,text/plain"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onFile(file);
            event.target.value = "";
          }}
        />
      </label>
      {summary && (
        <p role={summary.ok ? "status" : "alert"}>
          {!summary.ok ? t(lang, "importInvalid") : zh
            ? `导入笔记 ${summary.notesImported} 条，合并重复笔记 ${summary.notesMerged} 条，练习 ${summary.practiceImported} 条，书签 ${summary.revisitImported} 条。归档旧编号 ${archived} 个。`
            : `Imported ${summary.notesImported} notes, ${summary.practiceImported} practice entries and ${summary.revisitImported} bookmarks. Merged ${summary.notesMerged} duplicate notes. Archived ${archived} legacy IDs.`}
          {lines.length > 0 && (zh
            ? ` 跳过 ${lines.length} 行无效记录（行号 ${lines.slice(0, 10).join("、")}${lines.length > 10 ? "…" : ""}）。`
            : ` Skipped ${lines.length} invalid lines (lines ${lines.slice(0, 10).join(", ")}${lines.length > 10 ? "…" : ""}).`)}
        </p>
      )}
    </>
  );
}

function RecordsView({
  lang,
  headingRef,
  state,
  exportNotes,
  exportTried,
  exportRevisit,
  noteDraft,
  editingNoteId,
  editingNoteText,
  clearArmed,
  importSummary,
  onPrivacy,
  onNoteDraft,
  onAddNote,
  onStartEdit,
  onEditText,
  onSaveEdit,
  onCancelEdit,
  onDeleteNote,
  onArmClear,
  onConfirmClear,
  onCancelClear,
  onImportFile,
  onUndo,
  onUndoRevisit,
  onExportNotes,
  onExportTried,
  onExportRevisit,
  onExportMd,
  onExportJson,
}: {
  lang: Lang;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  state: UserState;
  exportNotes: boolean;
  exportTried: boolean;
  exportRevisit: boolean;
  noteDraft: string;
  editingNoteId: string | null;
  editingNoteText: string;
  clearArmed: boolean;
  importSummary: ImportSummary | null;
  onPrivacy: () => void;
  onNoteDraft: (value: string) => void;
  onAddNote: () => void;
  onStartEdit: (id: string, text: string) => void;
  onEditText: (value: string) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDeleteNote: (id: string) => void;
  onArmClear: () => void;
  onConfirmClear: () => void;
  onCancelClear: () => void;
  onImportFile: (file: File) => void;
  onUndo: (id: string) => void;
  onUndoRevisit: (id: string) => void;
  onExportNotes: (value: boolean) => void;
  onExportTried: (value: boolean) => void;
  onExportRevisit: (value: boolean) => void;
  onExportMd: () => void;
  onExportJson: () => void;
}) {
  const triedIds = Object.keys(state.practice);
  const revisitIds = Object.keys(state.revisit);
  return (
    <section>
      <h1 className="page-heading" tabIndex={-1} ref={headingRef}>
        {t(lang, "recordsHeading")}
      </h1>
      <button type="button" className="privacy-link" onClick={onPrivacy}>
        {t(lang, "privacyLink")}
      </button>
      <label>
        {t(lang, "notesLabel")}
        <textarea value={noteDraft} placeholder={t(lang, "notesPlaceholder")} onChange={(event) => onNoteDraft(event.target.value)} />
      </label>
      <button type="button" className="secondary" onClick={onAddNote}>
        {t(lang, "addNote")}
      </button>
      {state.notes.length ? (
        <ul className="note-list">
          {state.notes.map((note) => (
            <li key={note.id}>
              {editingNoteId === note.id ? (
                <>
                  <textarea value={editingNoteText} onChange={(event) => onEditText(event.target.value)} />
                  <button type="button" className="secondary" onClick={onSaveEdit}>
                    {t(lang, "saveNote")}
                  </button>
                  <button type="button" className="ghost" onClick={onCancelEdit}>
                    {t(lang, "cancelNote")}
                  </button>
                </>
              ) : (
                <>
                  <p>{note.text}</p>
                  <button type="button" className="ghost" onClick={() => onStartEdit(note.id, note.text)}>
                    {t(lang, "editNote")}
                  </button>
                  <button type="button" className="ghost" onClick={() => onDeleteNote(note.id)}>
                    {t(lang, "deleteNote")}
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t(lang, "emptyNotes")}</p>
      )}
      {state.notes.length ? (
        clearArmed ? (
          <div className="row-actions">
            <button type="button" className="danger" onClick={onConfirmClear}>
              {t(lang, "clearNotesConfirm")}
            </button>
            <button type="button" className="ghost" onClick={onCancelClear}>
              {t(lang, "cancelNote")}
            </button>
          </div>
        ) : (
          <button type="button" className="ghost" onClick={onArmClear}>
            {t(lang, "clearNotes")}
          </button>
        )
      ) : null}
      <h2>{t(lang, "triedList")}</h2>
      {triedIds.length ? (
        <ul>
          {triedIds.map((id) => (
            <li key={id}>
              {getCard(id)?.question[lang] ?? id}{" "}
              <button type="button" className="ghost" onClick={() => onUndo(id)}>
                {t(lang, "undo")}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t(lang, "emptyTried")}</p>
      )}
      <h2>{t(lang, "revisitList")}</h2>
      {revisitIds.length ? (
        <ul>
          {revisitIds.map((id) => (
            <li key={id}>
              {getCard(id)?.question[lang] ?? id}{" "}
              <button type="button" className="ghost" onClick={() => onUndoRevisit(id)}>
                {t(lang, "undo")}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">{t(lang, "emptyRevisit")}</p>
      )}
      <h2>{t(lang, "exportHeading")}</h2>
      <label>
        <input type="checkbox" checked={exportNotes} onChange={(event) => onExportNotes(event.target.checked)} /> {t(lang, "includeNotes")}
      </label>
      <label>
        <input type="checkbox" checked={exportTried} onChange={(event) => onExportTried(event.target.checked)} /> {t(lang, "includeTried")}
      </label>
      <label>
        <input type="checkbox" checked={exportRevisit} onChange={(event) => onExportRevisit(event.target.checked)} /> {t(lang, "includeRevisit")}
      </label>
      <div className="row-actions">
        <button type="button" className="secondary" onClick={onExportMd}>
          {t(lang, "exportMd")}
        </button>
        <button type="button" className="secondary" onClick={onExportJson}>
          {t(lang, "exportJson")}
        </button>
      </div>
      <p className="muted">{t(lang, "crossOriginNote")}</p>
      <BackupInput lang={lang} summary={importSummary} onFile={onImportFile} />
    </section>
  );
}

function PrivacyView({
  lang,
  headingRef,
  onWipe,
  onExport,
  importSummary,
  onImportFile,
}: {
  lang: Lang;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  onWipe: () => void;
  onExport: () => void;
  importSummary: ImportSummary | null;
  onImportFile: (file: File) => void;
}) {
  return (
    <section>
      <h1 className="page-heading" tabIndex={-1} ref={headingRef}>
        {t(lang, "privacyHeading")}
      </h1>
      {lang === "zh" ? (
        <>
          <p>Outverge 把笔记、练习自我报告和再看书签只存在你这台设备的浏览器本地存储里，命名空间是 outverge.v4.*。</p>
          <p>本站不设账号，不收集服务器端行为数据，也不调用任何第三方 AI 接口。唯一的只读状态接口是 /api/status。</p>
          <p>你可以随时导出 Markdown 或 JSON，也可以一键清除本地数据。语言和地区切换不会翻译你的私人笔记，也不会重复计算练习次数。</p>
        </>
      ) : (
        <>
          <p>Outverge keeps notes, self-reported practice, and revisit bookmarks only in this browser&apos;s local storage, under the outverge.v4.* namespace.</p>
          <p>There are no accounts, no server-side tracking, and no third-party AI calls. The only read-only status route is /api/status.</p>
          <p>You can export Markdown or JSON at any time, or wipe local data in one step. Switching language or region never translates private notes and never double-counts practice.</p>
        </>
      )}
      <p className="muted">{t(lang, "crossOriginNote")}</p>
      <BackupInput lang={lang} summary={importSummary} onFile={onImportFile} />
      <div className="row-actions">
        <button type="button" className="primary" onClick={onExport}>
          {t(lang, "exportHeading")}
        </button>
        <button type="button" className="danger" onClick={onWipe}>
          {t(lang, "wipe")}
        </button>
      </div>
    </section>
  );
}
