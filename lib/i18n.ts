import type { Lang, Mood, Region, ViewId } from "./types";

export const UI = {
  brand: { zh: "Outverge", en: "Outverge" },
  letterBtn: { zh: "读信", en: "Letter" },
  letterBtnAria: { zh: "读信：Adrian 的信", en: "Read Adrian's letter" },
  langZh: { zh: "中文", en: "中文" },
  langEn: { zh: "English", en: "English" },
  languageLabel: { zh: "语言", en: "Language" },
  menu: { zh: "菜单", en: "Menu" },
  drawerClose: { zh: "关闭", en: "Close" },
  readingSettings: { zh: "阅读设置", en: "Reading settings" },
  readingSettingsAria: { zh: "Aa 阅读设置", en: "Aa reading settings" },
  readingProgress: { zh: "阅读进度", en: "Reading progress" },
  regionGlobal: { zh: "全球", en: "Global" },
  regionCn: { zh: "中文校园", en: "CN Campus" },
  regionEnNonUs: { zh: "海外英语校园", en: "EN Non-US" },
  regionHeading: { zh: "地区场景（与语言无关）", en: "Region (independent of language)" },
  framing: {
    zh: "有些机会，你可能只是还不知道该搜什么。",
    en: "Some opportunities are only invisible because nobody told you what to search for.",
  },
  moodTrigger: { zh: "筛选", en: "Filter" },
  moodPrompt: { zh: "今天想看什么？", en: "What are you in the mood for?" },
  moodOpportunity: { zh: "机会发现", en: "Find an opening" },
  moodCross: { zh: "知识跨界", en: "Cross a field" },
  moodCuriosity: { zh: "纯粹好奇", en: "Pure curiosity" },
  moodHumanities: { zh: "人文与设计", en: "Humanities & design" },
  moodAny: { zh: "随便看看", en: "Just look around" },
  moodSkip: { zh: "跳过", en: "Skip" },
  startHere: { zh: "看看我能从哪一步开始", en: "See where I can start" },
  hideSteps: { zh: "收起步骤", en: "Hide steps" },
  categoryOpportunity: { zh: "机会发现", en: "Opportunity" },
  categoryCross: { zh: "知识跨界", en: "Cross-disciplinary" },
  categoryCuriosity: { zh: "纯粹好奇", en: "Pure curiosity" },
  categoryHumanities: { zh: "人文与设计", en: "Humanities & design" },
  scopeGlobal: { zh: "全球通用", en: "Global" },
  scopeCn: { zh: "中文校园", en: "CN Campus" },
  scopeEnNonUs: { zh: "海外英语校园", en: "Non-US" },
  scopeUs: { zh: "美国参考", en: "US reference" },
  openSource: { zh: "打开原文", en: "Open source" },
  saveRevisit: { zh: "我想再看看", en: "Save to revisit" },
  savedRevisit: { zh: "已加入再看（点此取消）", en: "Saved to revisit (tap to undo)" },
  seeHow: { zh: "看看怎么做", en: "See how to try" },
  hideHow: { zh: "收起做法", en: "Hide the steps" },
  tried: { zh: "我试过了", en: "I tried it" },
  triedUndo: { zh: "已记录试过（点此撤销）", en: "Logged as tried (undo)" },
  nextQuestion: { zh: "换一张", en: "Next question" },
  switchPerspective: { zh: "换个视角", en: "Switch perspective" },
  copyCard: { zh: "复制这张卡片", en: "Copy this card" },
  copied: { zh: "已复制", en: "Copied" },
  copyFallbackTitle: { zh: "无法自动复制，请手动全选复制", en: "Clipboard unavailable — select and copy manually" },
  copyFallbackClose: { zh: "关闭", en: "Close" },
  sourceGuide: { zh: "打不开原站？看文字引导", en: "Can't open external site? Read offline guide" },
  revealUrl: { zh: "显示并复制原始链接", en: "Show and copy the raw URL" },
  rawUrl: { zh: "原始链接", en: "Raw URL" },
  whereFirst: { zh: "先看哪里", en: "Where to look first" },
  searchTerms: { zh: "可以先搜这些词", en: "Search terms to try" },
  whyLook: { zh: "为什么值得看一眼", en: "Why this is worth a look" },
  caveat: { zh: "说明", en: "Note" },
  regionSteps: { zh: "按你选的地区，可以这样开始", en: "A starting point for the region you chose" },
  quick3: { zh: "3 分钟", en: "3 minutes" },
  deep15: { zh: "15 分钟", en: "15 minutes" },
  todayNav: { zh: "今天", en: "Today" },
  exploreNav: { zh: "探索", en: "Explore" },
  pathsNav: { zh: "路径", en: "Paths" },
  recordsNav: { zh: "记录", en: "Records" },
  privacyNav: { zh: "隐私", en: "Privacy" },
  privacyLink: { zh: "隐私与数据", en: "Privacy & data" },
  backToToday: { zh: "回到今天的问题", en: "Start Today's Question" },
  letterHeading: { zh: "一份助力你突破未知的礼物", en: "A Gift to Help You Step Beyond the Unknown" },
  storageBanner: {
    zh: "这台设备暂时无法写入本地存储，记录会先留在当前页面内存里。刷新后可能丢失。",
    en: "This device cannot write local storage right now, so notes stay in this page's memory. They may disappear after refresh.",
  },
  exploreTitle: {
    zh: "我只知道自己的专业，不知道能搜什么",
    en: "I only know my major — what can I even search for?",
  },
  exploreLead: {
    zh: "点一个你平时就会做的能力，看看还能搜什么。",
    en: "Tap one everyday ability you already use, and see what else you can search.",
  },
  sampleTask: { zh: "一件手机就能做的小事", en: "A small task you can do on a phone" },
  unfamiliarTerms: { zh: "两个你可能还没搜过的词", en: "Two unfamiliar search terms" },
  verifiedCase: { zh: "一个可核对的真实案例", en: "One verified real-world case" },
  followUp: { zh: "一个可以接着想的问题", en: "One follow-up question" },
  nonStemTitle: { zh: "把复杂事情解释给别人听", en: "Explaining complex ideas clearly" },
  nonStemLead: {
    zh: "一条完全不引向写代码的探索路线：博物馆教育、科学传播与技术写作。",
    en: "A complete exploration route with zero steering toward coding: museum education, science communication, and technical writing.",
  },
  pathsHeading: { zh: "今晚就能动手的两条教学路径", en: "Two teaching paths you can start tonight" },
  pathsLead: {
    zh: "先回答：我今晚做什么、用什么、多久、结束时手里有什么、怎么知道做对了。",
    en: "What I do tonight, with what, how long, what I'll have at the end, and how I know it's right.",
  },
  teachingBadge: { zh: "教学示例 · 非作者个人经历", en: "Teaching example · not founder biography" },
  founderFacts: { zh: "待创始人确认的事实", en: "Facts still awaiting founder confirmation" },
  twoNights: { zh: "两晚入门", en: "Two-night starter" },
  twoEveningsWeek: { zh: "每周两晚", en: "Two nights a week" },
  copyPath: { zh: "复制当前路径", en: "Copy current path" },
  skippedSteps: { zh: "可跳过的步骤（可展开恢复）", en: "Skippable steps (expand to restore)" },
  restoreStep: { zh: "恢复这一步", en: "Restore this step" },
  skipStep: { zh: "先跳过", en: "Skip for now" },
  weekPlan: { zh: "本周安排", en: "This week's plan" },
  thisWeekArtifact: { zh: "这周结束时手里有什么", en: "This week's artifact" },
  nextNight: { zh: "下一晚从哪里开始", en: "Where to start next night" },
  recordsHeading: { zh: "只属于你的本地记录", en: "Your local records" },
  notesLabel: { zh: "私人笔记（只存在这台设备，不会被翻译）", en: "Private notes (stay on this device, never auto-translated)" },
  notesPlaceholder: { zh: "写下你愿意留给自己的话。", en: "Write anything you want to keep for yourself." },
  triedList: { zh: "我试过了（自我报告，可撤销）", en: "Logged as tried (self-report, undo anytime)" },
  revisitList: { zh: "我想再看看（纯粹好奇书签）", en: "Save to revisit (pure curiosity bookmarks)" },
  emptyTried: { zh: "还没有自我报告的练习。展开做法并点“我试过了”才会出现在这里。", en: "No self-reported practice yet. Expand the steps and tap “I tried it” to log one." },
  emptyRevisit: { zh: "还没有纯粹好奇书签。", en: "No pure-curiosity bookmarks yet." },
  undo: { zh: "撤销", en: "Undo" },
  exportHeading: { zh: "导出本地记录", en: "Export local records" },
  includeNotes: { zh: "包含私人笔记", en: "Include private notes" },
  includeTried: { zh: "包含我试过了", en: "Include tried cards" },
  includeRevisit: { zh: "包含再看书签", en: "Include revisit bookmarks" },
  exportMd: { zh: "下载 Markdown", en: "Download Markdown" },
  exportJson: { zh: "下载 JSON", en: "Download JSON" },
  wipe: { zh: "清除这台设备上的本地数据", en: "Wipe local data on this device" },
  wipeConfirm: { zh: "确定清除？此操作不能从服务器恢复，因为服务器没有你的数据。", en: "Wipe local data? The server cannot restore it, because the server never stored it." },
  privacyHeading: { zh: "隐私说明", en: "Privacy" },
  memoryMode: { zh: "当前使用内存回退", en: "Using in-memory fallback" },
  todayHeading: { zh: "今天的问题", en: "Today's question" },
  cppSnippet: { zh: "可运行的 C++ 步频小程序", en: "Runnable C++ cadence snippet" },
  skipToContent: { zh: "跳到主要内容", en: "Skip to main content" },
  navAria: { zh: "主要导航", en: "Main navigation" },
  cardRegion: { zh: "今日卡片", en: "Today card" },
  loading: { zh: "正在打开本地内容…", en: "Opening local content…" },
  dateLabel: { zh: "日期", en: "Date" },
  usTaxonomy: { zh: "美国分类拓展，不是本地招聘清单", en: "US taxonomy reference, not a local job board" },
  youtubeFallback: { zh: "部分网络可能打不开 YouTube，请优先用开放原页。", en: "YouTube may be blocked on some networks; use the open source page first." },
  degradedBanner: {
    zh: "当前为临时保存模式（浏览器限制或存储空间不足）：刷新页面后本页改动可能丢失。你可以继续正常浏览，并随时在「记录」页导出备份。",
    en: "Temporary save mode (browser storage unavailable or full): changes may be lost on reload. You can keep using Outverge and export a backup anytime on Records.",
  },
  degradedExport: { zh: "去记录页导出备份", en: "Export a backup on Records" },
  crossOriginNote: {
    zh: "浏览器会按域名隔离本地存储；如果你从旧域名（如 horizon-615b）迁移，请先在旧站导出 JSONL / JSON 备份，再在这里导入。",
    en: "Browsers isolate local storage by domain. If you are moving from an old domain such as horizon-615b, export a JSONL / JSON backup there first, then import it here.",
  },
  importBackup: { zh: "导入 JSON 或 JSONL 备份 / Import JSON or JSONL backup", en: "Import JSON or JSONL backup / 导入 JSON 或 JSONL 备份" },
  importInvalid: { zh: "无法导入：未找到有效的 JSON 或 JSONL 记录。现有记录没有被改动。", en: "Could not import: no valid JSON or JSONL records found. Existing records were left unchanged." },
  addNote: { zh: "添加私人笔记", en: "Add private note" },
  saveNote: { zh: "保存", en: "Save" },
  cancelNote: { zh: "取消", en: "Cancel" },
  editNote: { zh: "编辑", en: "Edit" },
  deleteNote: { zh: "删除", en: "Delete" },
  clearNotes: { zh: "清空全部私人笔记", en: "Clear all private notes" },
  clearNotesConfirm: { zh: "确认清空全部私人笔记", en: "Confirm clear all private notes" },
  emptyNotes: { zh: "还没有私人笔记。", en: "No private notes yet." },
  advancedPool: { zh: "进阶池 / Advanced pool (1)", en: "Advanced pool / 进阶池 (1)" },
  exploreOtherRegions: { zh: "看看其他地区的同类入口", en: "Explore other regions" },
  phoneOnly: { zh: "仅用手机即可完成", en: "Phone-only" },
  a11yLabel: { zh: "阅读舒适度", en: "Reading comfort" },
  a11yDefault: { zh: "标准", en: "Standard" },
  a11yLarge: { zh: "更大字号", en: "Larger text" },
  a11yContrast: { zh: "高对比", en: "High contrast" },
  leadingLabel: { zh: "行距", en: "Line spacing" },
  leadingStandard: { zh: "标准", en: "Standard" },
  leadingRelaxed: { zh: "宽松", en: "Relaxed" },
  toneLabel: { zh: "暖色纸张", en: "Warm paper" },
  toneOff: { zh: "关", en: "Off" },
  toneOn: { zh: "开", en: "On" },
  oneStepEarlier: { zh: "先弄清这件事", en: "One step earlier" },
  showAnother: { zh: "再看一张", en: "Show another" },
  relatedCards: { zh: "相关卡片", en: "Related cards" },
  copyTerm: { zh: "复制", en: "Copy" },
} as const;

export function t(lang: Lang, key: keyof typeof UI): string {
  return UI[key][lang];
}

export function regionLabel(lang: Lang, region: Region): string {
  if (region === "china") return lang === "zh" ? "中国高校环境" : "China";
  if (region === "uk") return lang === "zh" ? "英国" : "United Kingdom";
  if (region === "switzerland") return lang === "zh" ? "瑞士" : "Switzerland";
  if (region === "france") return lang === "zh" ? "法国" : "France";
  if (region === "united-states") return lang === "zh" ? "美国" : "United States";
  return t(lang, "regionGlobal");
}

export function moodLabel(lang: Lang, mood: Mood): string {
  if (mood === "opportunity") return t(lang, "moodOpportunity");
  if (mood === "cross") return t(lang, "moodCross");
  if (mood === "curiosity") return t(lang, "moodCuriosity");
  if (mood === "humanities") return t(lang, "moodHumanities");
  return t(lang, "moodAny");
}

export function viewTitle(lang: Lang, view: ViewId): string {
  if (view === "letter") return t(lang, "letterHeading");
  if (view === "explore") return t(lang, "exploreTitle");
  if (view === "paths") return t(lang, "pathsHeading");
  if (view === "records") return t(lang, "recordsHeading");
  if (view === "privacy") return t(lang, "privacyHeading");
  return t(lang, "todayHeading");
}

export function formatDateLabel(lang: Lang, isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(lang === "zh" ? "zh-CN" : "en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "short",
  }).format(date);
}

export function formatEyebrowDate(lang: Lang, isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  if (lang === "zh") {
    return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
  }
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export function categoryLabel(lang: Lang, category: "opportunity" | "cross_disciplinary" | "pure_curiosity" | "humanities_design"): string {
  if (category === "opportunity") return t(lang, "categoryOpportunity");
  if (category === "cross_disciplinary") return t(lang, "categoryCross");
  if (category === "humanities_design") return t(lang, "categoryHumanities");
  return t(lang, "categoryCuriosity");
}

export function scopeLabel(lang: Lang, scope: string): string {
  if (scope === "cn-campus" || scope === "china") return lang === "zh" ? "中国" : "China";
  if (scope === "uk") return lang === "zh" ? "英国" : "UK";
  if (scope === "switzerland") return lang === "zh" ? "瑞士" : "Switzerland";
  if (scope === "france") return lang === "zh" ? "法国" : "France";
  if (scope === "en-non-us") return t(lang, "scopeEnNonUs");
  if (scope === "us-reference" || scope === "united-states") return t(lang, "scopeUs");
  return t(lang, "scopeGlobal");
}

export function languageName(lang: Lang, sourceLanguage: string): string {
  const map: Record<string, { zh: string; en: string }> = {
    zh: { zh: "中文", en: "中文" },
    en: { zh: "EN", en: "EN" },
    ja: { zh: "日文", en: "JA" },
    "zh-Hant": { zh: "繁中", en: "ZH-Hant" },
  };
  return map[sourceLanguage]?.[lang] ?? sourceLanguage;
}
