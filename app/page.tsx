"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from "react";
import Image from "next/image";
import {
  AlertCircle, ArrowDown, ArrowRight, ArrowUp, BookOpen, Bot, BrainCircuit, Check, CheckCircle2,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, Cloud, Download, FileText, Home, Import,
  Copy, Database, ExternalLink, Eye, EyeOff, GripVertical, Languages, Library, Link2, ListChecks, MessageCircle, Moon, NotebookPen, Pencil, Play, Plus,
  RefreshCw, RotateCcw, ScanText, Search, Send, Settings2, Share2, ShieldCheck, Shuffle, Sparkles,
  Flag, Pin, Printer, Scissors, Star, Sun, Target, ThumbsUp, Trash2, Upload, UserRound, X, Zap,
} from "lucide-react";
import questionBank from "./questions.json";
import { AnnotatedOption, AiDialogue, ChapterDirectory, InkNote, NoteImages } from "./components/PracticeExtras";
import EnglishLearningView from "./components/EnglishLearningView";
import MinerUWorkbench from "./components/MinerUWorkbench";
import DocumentImportWorkbench from "./components/DocumentImportWorkbench";
import StudyProfile from "./components/StudyProfile";
import StudyLeaderboard from "./components/StudyLeaderboard";
import HomeNotifications from "./components/HomeNotifications";
import MockExamTimer from "./components/MockExamTimer";
import ExamCountdown from "./components/ExamCountdown";
import AccountAvatar from "./components/AccountAvatar";
import InfoNotice from "./components/InfoNotice";
import FlashcardGuide from "./components/FlashcardGuide";
import FlashcardStudy, { FlashcardImport } from "./components/FlashcardStudy";
import { flashcardSourceBankName, isFlashcardBank, questionFlashcard, sourceFlashcardDeckId } from "./lib/flashcards";
import PavilionAnnotationDialog from "./components/PavilionAnnotationDialog";
import { syncHasProblem } from "./lib/sync-feedback";
import { automaticThemeNames, dailyQuoteIndex, homeDetails, homeQuotes, languageNames, systemLanguageNames, nextTheme, resolveClockDark, resolveSystemDark, resolveUiLanguage, uiLanguages, uiText, type ThemeMode, type UiLanguage, type UiLanguageMode } from "./lib/ui-preferences";
import { useStudyTracker } from "./components/useStudyTracker";
import { MathText } from "./components/MathText";
import { QuestionImages } from "./components/QuestionImages";
import { ZoomableImage } from "./components/ImagePreview";
import { extractQuestionFileText, importQuestionFile, QuestionRecognitionError, type ImportUpdate } from "./lib/file-import";
import { AI_SOURCE_CONVERSION_PROMPT, downloadAiSourcePackage, downloadHongdouExample } from "./lib/ai-source-export";
import { convertOrdinaryQuestionBank, isStandardQuestionBankJson } from "./lib/ordinary-json-import";
import { copyableQuestionText, independentQuestionContext } from "./lib/ai-explanation";
import {
  activateQuestionBank, archiveBankNotes, deleteArchivedBankNotes, listArchivedBankNotes, switchLocalLearningAccount, clearActiveBank, createSharedQuestionBankPackage, deleteQuestionBank,
  exportQuestionBankSyncBundle, listQuestionBanks, editQuestionBankGroup, loadQuestionBankGroupDescriptions, loadActiveBank, loadLocalAnswerSelections, loadLocalLearningRecords, loadQuestionBankGroupOrder, loadQuestionBankOrder,
  loadQuestionBank, loadQuestionBankSortMode, mergeQuestionBankSyncBundle, parseSharedQuestionBankPackage, saveActiveBank,
  saveQuestionBank, saveQuestionBankGroupOrder, saveQuestionBankOrder, saveQuestionBankSortMode, saveLocalAnswerSelections, saveLocalLearningRecords,
  updateQuestionBankDetails, PAVILION_STUDY_STAGES, type PavilionQuestionBank, type PavilionStudyStage, type QuestionBankInput, type QuestionBankSortMode, type SavedQuestionBank, type ArchivedBankNotes,
} from "./lib/local-bank";
import { exportEnglishTestSyncBundle, mergeEnglishTestSyncBundle } from "./lib/english-test";
import { exportEnglishPracticeSyncBundle, mergeEnglishPracticeSyncBundle } from "./lib/english-practice";
import {
  learningRecordsEqual, mergeLearningRecords, normalizeLearningRecords, stampLearningRecord,
  type LearningRecordsInput, type RecordLedger, type StudyActivity,
} from "./lib/record-sync";
import { type MedicalQuestionType, type QuizQuestion } from "./lib/question-parser";
import { isMineruHybridJson, parseMineruHybridQuestionBank, type MinerUQuestionBank } from "./lib/mineru-import";
import {
  detectWestern306Blueprint, parseModernWestern306Questions, reconcileMedicalQuestionsWithSourceAnswers,
  mergeWestern306CompanionQuestions, standardizeParsedWestern306Questions, WESTERN_306_SUBJECTS, western306Score,
  western306SubjectForQuestion, type Western306Subject,
} from "./lib/medical-ai-import";
import { pavilionSubject, suggestQuestionBankGroup } from "./lib/bank-grouping";
import { latestPavilionEntry, newerPavilionEntry, normalizePavilionRevision, preservePavilionRecordIds } from "./lib/pavilion-revision";
import { getSearchTerms, compileSearchRegex, searchQuestionBanks, selectQuestionSearchBanks, type QuestionSearchBankScope, type QuestionSearchScope } from "./lib/question-search";
import { compactQuestionNumbers } from "./lib/question-number";
import { filterPracticeQuestionTypes, isCaseQuestion, isXQuestion, practiceStats, questionStemTypeMarker, toggleAllQuestionOptions, newerPreferences, type QuestionTypeScope } from "./lib/practice-stats";
import { completedPracticeQuestions, sampleExamByChapter } from "./lib/exam-sampling";
import { gradeMockExam } from "./lib/mock-exam";
import NotePreviewDialog from "./components/NotePreviewDialog";
import { declaredSharedStemMembers, editableQuestionType, sharedCaseDraft, removeSharedPrefix, reviseSharedCase } from "./lib/shared-case";
import { changeNoteTags, cleanNoteTag, noteTagCatalog, type TagAction } from "./lib/note-tags";
import { encodeSyncRequest } from "./lib/sync-transfer";
import { bankRevisions, banksNeedingTransfer } from "./lib/sync-revisions";
import SyncStatusNotice from "./components/SyncStatusNotice";
import SyncFileList from "./components/SyncFileList";
import { syncErrorMessage, type SyncFileChange } from "./lib/sync-feedback";
import { fetchSync } from "./lib/sync-request";
import { deleteQuestionAndRenumber, insertQuestionAfter, moveQuestionChapter, orderEditedSession, relabelOptions, remapOptionLabels, removeMarkedQuestions, type OptionLabelMap } from "./lib/question-edit";
import { applyBatchAnswers, batchOriginalQuestionNumber, pendingAnswerQuestions, type BatchAnswerEntry } from "./lib/batch-answer";
import { exportableNoteMarkdown, hasOptionAnnotation, hasQuestionNote, hideNoteExportMarkers, markNoteExportBlock, noteImageMarkdown, remapOptionAnnotations } from "./lib/note-annotations";
import { markdownInlineTokens, readMarkdownTable } from "./lib/markdown-table";
import { collectNoteExportSections, downloadBankNoteArchive, groupBankNotes, hasExportableExternalExplanation, hasQuestionExplanation, hasSourceExplanation, printNotePdf } from "./lib/note-pdf-export";

type Progress = Record<string, "correct" | "wrong">;
type Scope = "all" | "unanswered" | "wrong" | "favorite";
type Western306SubjectScope = "all" | Western306Subject;
type StudyMode = "standard" | "blind" | "memorize";
type AiMode = "summary" | "pitfall" | "companion";
type View = "home" | "quiz" | "banks" | "flashcards" | "bank-requests" | "notes" | "copyright" | "profile" | "leaderboard";
type AccountSession = { id: string; nickname: string; email?: string; expiresAt: number; avatarSlot?: number };
type SharedComment = { id: string; nickname: string; text: string; createdAt: string; status?: string; likes: number; own?: boolean; replyTo?: string | null };
type ImportReport = { id: string; name: string; status: "waiting" | "processing" | "success" | "failed" | "cancelled" | "ai-ready"; detail: string };
type AiFallbackFile = { id: string; fileName: string; extractedText: string };
type IncomingBankShare = {
  token: string;
  status: "loading" | "ready" | "error" | "importing";
  bank?: QuestionBankInput;
  expiresAt?: string;
  error?: string;
};
type BankReplacementChoice = "replace" | "preserve" | "cancel";
type BankReplacementPrompt = { existing: SavedQuestionBank; incoming: QuestionBankInput };
type Western306ImportReport = {
  profile?: string;
  recognitionMode?: "deterministic" | "ai";
  examYear?: number;
  examFormat?: string;
  expectedQuestionCount?: number;
  totalPoints?: number;
  typeCounts?: Record<string, number>;
  answeredCount?: number;
  pendingAnswerCount?: number;
  missingSourceNumbers?: string[];
  duplicateSourceNumbers?: string[];
  reconciledAnswerCount?: number;
  reconciledExplanationCount?: number;
  oneToOneVerified?: boolean;
  suggestedGroupName?: string;
  warnings?: string[];
};

function preserveQuestionBankRecordIds(existing: SavedQuestionBank, incoming: QuizQuestion[]) {
  const bySourceNumber = new Map(existing.questions.map((question) => [question.sourceNumber, question.id]));
  return incoming.map((question, index) => ({
    ...question,
    id: bySourceNumber.get(question.sourceNumber) ?? existing.questions[index]?.id ?? question.id,
  }));
}

type BankRequestStatus = "looking" | "found" | "paused";
type BankRequest = {
  id: string;
  title: string;
  stage: string;
  subject: string;
  preferredSource: string;
  details: string;
  resourceUrl?: string;
  status: BankRequestStatus;
  createdAt: string;
  updatedAt: string;
};

type MarkdownLineKind = "heading1" | "heading2" | "heading3" | "quote" | "list" | "paragraph" | "space";
type Settings = {
  updatedAt?: number;
  noteTags?: string[];
  scope: Scope;
  questionTypes: QuestionTypeScope;
  western306Subject: Western306SubjectScope;
  questionOrder: "sequential" | "random";
  studyMode: StudyMode;
  shuffleOptions: boolean;
  autoNext: boolean;
  confirmOnOptionClick: boolean;
  showAnswerOnReturn: boolean;
  autoFavoriteWrong: boolean;
  darkMode: boolean;
  themeMode: ThemeMode;
};

const defaultSettings: Settings = {
  scope: "all",
  questionTypes: "single",
  western306Subject: "all",
  questionOrder: "sequential",
  studyMode: "standard",
  shuffleOptions: false,
  autoNext: false,
  confirmOnOptionClick: false,
  showAnswerOnReturn: false,
  autoFavoriteWrong: true,
  darkMode: false,
  themeMode: "auto",
};

function normalizeSettings(value: unknown): Settings {
  if (!value || typeof value !== "object" || Array.isArray(value)) return defaultSettings;
  const stored = value as Partial<Settings>;
  const studyMode: StudyMode = stored.studyMode === "blind" || stored.studyMode === "memorize" ? stored.studyMode : "standard";
  const western306Subject: Western306SubjectScope = stored.western306Subject === "physiology"
    || stored.western306Subject === "biochemistry"
    || stored.western306Subject === "pathology"
    || stored.western306Subject === "internal-medicine"
    || stored.western306Subject === "surgery"
    ? stored.western306Subject
    : "all";
  const themeMode: ThemeMode = stored.themeMode === "light" || stored.themeMode === "dark" || stored.themeMode === "system" || stored.themeMode === "auto"
    ? stored.themeMode
    : stored.darkMode ? "dark" : "auto";
  return { ...defaultSettings, ...stored, questionTypes: stored.questionTypes === "all" || stored.questionTypes === "cases" ? stored.questionTypes : "single", noteTags: noteTagCatalog(stored.noteTags), studyMode, western306Subject, themeMode, darkMode: themeMode === "dark", confirmOnOptionClick: stored.confirmOnOptionClick === true };
}

function noteSource(question: QuizQuestion) {
  return `${question.category} · 原题号 ${question.sourceNumber}`;
}

function parseNoteTags(markdown: string) {
  return [...new Set([...markdown.matchAll(/#([\p{L}\p{N}_-]{1,24})/gu)].map((match) => match[1]))];
}

function removeNoteTag(markdown: string, tag: string) {
  const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return markdown
    .replace(new RegExp(`(^|\\s)#${escaped}(?=\\s|$|[，。；、,.!?！？])`, "gu"), "$1")
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseNoteSource(markdown: string, question: QuizQuestion) {
  return markdown.match(/^>\s*来源[：:]\s*(.+)$/m)?.[1]?.trim() || noteSource(question);
}

function markdownSummary(markdown: string) {
  return markdown
    .replace(/!\[[^\]]*\]\(data:image\/jpeg;base64,[A-Za-z0-9+/=]+\)/g, "笔记图片").replace(/```elapse-ink\n[^`]+\n```/g, "手绘笔记")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s*(?:来源|标签|参考框架|AI整理)[：:].*$/gm, "")
    .replace(/^[-*]\s+/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function appendTagToNote(markdown: string, tag: string, question: QuizQuestion) {
  const clean = tag.trim().replace(/^#+/, "").replace(/[^\p{L}\p{N}_-]/gu, "").slice(0, 24);
  if (!clean || parseNoteTags(markdown).includes(clean)) return markdown;
  const base = markdown.trim() || `# ${question.stem}\n\n> 来源：${noteSource(question)}`;
  return `${base}\n\n> 标签：#${clean}\n`;
}

function appendAiToNote(markdown: string, question: QuizQuestion, modeLabel: string, content: string, includeInExport?: boolean) {
  const cleanContent = content.trim();
  if (!cleanContent) return markdown;
  const source = noteSource(question);
  const base = markdown.trim() || `# ${question.stem}\n\n> 来源：${source}`;
  const block = [
    `## AI 整理 · ${modeLabel}`,
    `> 来源：${source}`,
    "> 参考框架：第十版 人卫教材（请以教材原文核对）",
    "",
    cleanContent,
  ].join("\n");
  if (includeInExport !== undefined) {
    const excluded = markNoteExportBlock(block, false);
    const next = markNoteExportBlock(block, includeInExport);
    if (base.includes(excluded)) return base.replace(excluded, next);
    if (base.includes(block)) return base.replace(block, next);
    return `${base}\n\n${next}\n`;
  }
  if (base.includes(block)) return markdown;
  return `${base}\n\n${block}\n`;
}

// Measure actual wrapped text. The original rows remain a minimum.
function AutoSizeTextarea({ className, rows = 1, value, ...props }: ComponentPropsWithoutRef<"textarea">) {
  const input = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const element = input.current;
    if (!element) return;
    const fit = () => {
      if (!element.clientWidth) return;
      element.style.height = "auto";
      const style = getComputedStyle(element);
      const border = parseFloat(style.borderTopWidth || "0") + parseFloat(style.borderBottomWidth || "0");
      element.style.height = `${Math.ceil(element.scrollHeight + border + 1)}px`;
    };
    fit();
    let width = element.clientWidth;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth !== width) { width = element.clientWidth; fit(); }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [value, rows]);
  return <textarea {...props} ref={input} className={`autosize-textarea ${className ?? ""}`} rows={rows} value={value} />;
}

function inlineMarkdown(text: string): ReactNode[] {
  return markdownInlineTokens(text).map(({ kind, text: part }, index) => {
    if (kind === "break") return <br key={index} />;
    if (kind === "code") return <code key={index}>{part}</code>;
    if (kind === "strong") return <strong key={index}>{inlineMarkdown(part)}</strong>;
    if (kind === "italic") return <em key={index}>{inlineMarkdown(part)}</em>;
    if (kind === "strongItalic") return <strong key={index}><em>{inlineMarkdown(part)}</em></strong>;
    if (kind === "underline") return <u key={index}>{inlineMarkdown(part)}</u>;
    if (kind === "strike") return <s key={index}>{inlineMarkdown(part)}</s>;
    return <span key={index}>{part}</span>;
  });
}

function MarkdownNotePreview({ value, empty = "还没有可预览的内容。" }: { value: string; empty?: string }) {
  const lines = hideNoteExportMarkers(value).replace(/```elapse-ink\n[^`]+\n```/g, "✎ 已保存手绘笔记（进入题目查看）").replace(/\r/g, "").split("\n");
  let tableEnd = 0;
  const tableCell = (text: string) => inlineMarkdown(text.replace(/!\[[^\]]*\]\(data:image\/jpeg;base64,[A-Za-z0-9+/=]+\)/g, "📷 笔记图片"));
  const rendered = lines.map((line, index) => {
    if (index < tableEnd) return null;
    const image = /^!\[([^\]]*)\]\((data:image\/jpeg;base64,[A-Za-z0-9+/=]+)\)$/.exec(line.trim());
    if (image) return <ZoomableImage key={index} src={image[2]} alt={image[1] || "笔记图片"} />;
    const table = readMarkdownTable(lines, index);
    if (table) {
      tableEnd = table.next;
      return <div className="markdown-table-scroll" key={index}><table><thead><tr>{table.headers.map((cell, column) => <th scope="col" key={column}>{tableCell(cell)}</th>)}</tr></thead><tbody>{table.rows.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, column) => column === 0 ? <th scope="row" key={column}>{tableCell(cell)}</th> : <td key={column}>{tableCell(cell)}</td>)}</tr>)}</tbody></table></div>;
    }
    let kind: MarkdownLineKind = "paragraph";
    let content = line.replace(/!\[[^\]]*\]\(data:image\/jpeg;base64,[A-Za-z0-9+/=]+\)/g, "📷 笔记图片");
    if (!line.trim()) kind = "space";
    else if (line.startsWith("### ")) { kind = "heading3"; content = line.slice(4); }
    else if (line.startsWith("## ")) { kind = "heading2"; content = line.slice(3); }
    else if (line.startsWith("# ")) { kind = "heading1"; content = line.slice(2); }
    else if (line.startsWith("> ")) { kind = "quote"; content = line.slice(2); }
    else if (/^(?:[-*]|\d+[.)])\s+/.test(line)) { kind = "list"; content = line.replace(/^[-*]\s+/, ""); }
    if (kind === "space") return <span className="markdown-space" key={index} />;
    if (kind === "heading1") return <h3 key={index}>{inlineMarkdown(content)}</h3>;
    if (kind === "heading2") return <h4 key={index}>{inlineMarkdown(content)}</h4>;
    if (kind === "heading3") return <h5 key={index}>{inlineMarkdown(content)}</h5>;
    if (kind === "quote") return <blockquote key={index}>{inlineMarkdown(content)}</blockquote>;
    if (kind === "list") return <p className="markdown-list" key={index}>{inlineMarkdown(content)}</p>;
    return <p key={index}>{inlineMarkdown(content)}</p>;
  });
  return <div className="markdown-note-preview">{value.trim() ? rendered : <p className="markdown-empty">{empty}</p>}</div>;
}

class ImportTimeoutError extends Error {
  constructor() {
    super("导入超过 3 分钟，已停止等待；建议拆分文件后重试");
    this.name = "ImportTimeoutError";
  }
}

function withImportTimeout<T>(
  promise: Promise<T>,
  timeout = 180_000,
  options: { signal?: AbortSignal; onTimeout?: () => void } = {},
): Promise<T> {
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      window.clearTimeout(timer);
      options.signal?.removeEventListener("abort", abort);
    };
    const finish = (callback: () => void) => {
      if (settled) return;
      settled = true;
      cleanup();
      callback();
    };
    const abort = () => finish(() => reject(new DOMException("导入已取消", "AbortError")));
    const timer = window.setTimeout(() => finish(() => {
      reject(new ImportTimeoutError());
      options.onTimeout?.();
    }), timeout);
    if (options.signal?.aborted) return abort();
    options.signal?.addEventListener("abort", abort, { once: true });
    promise.then((value) => finish(() => resolve(value)), (error) => finish(() => reject(error)));
  });
}

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(Math.random() * (index + 1));
    [result[index], result[target]] = [result[target], result[index]];
  }
  return result;
}

function commentThreadId(bankId: string | null, questionId: string) {
  const namespace = bankId || "demo";
  const value = `${namespace}::${questionId}`;
  return value.length <= 120 ? value : `${namespace.slice(0, 56)}::${questionId.slice(-60)}`;
}

function HighlightMatches({ text, query }: { text: string; query: string }) {
  const terms = getSearchTerms(query).sort((left, right) => right.length - left.length);
  if (!terms.length) return <>{text}</>;
  const escaped = terms.map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const matcher = new RegExp(`(${escaped.join("|")})`, "giu");
  const normalizedTerms = new Set(terms.map((term) => term.toLocaleLowerCase()));
  return <>{text.split(matcher).map((part, index) => normalizedTerms.has(part.normalize("NFKC").toLocaleLowerCase()) ? <mark className="search-highlight" key={`${part}-${index}`}>{part}</mark> : <span key={`${part}-${index}`}>{part}</span>)}</>;
}

export default function HomePage() {
  const [view, setView] = useState<View>("home");
  const [flashcardId, setFlashcardId] = useState<string | null>(null);
  const [flashcardImport, setFlashcardImport] = useState(false);
  const [learningMode, setLearningMode] = useState<"medical" | "english">("medical");
  const [questions, setQuestions] = useState<QuizQuestion[]>(questionBank as QuizQuestion[]);
  const [bankName, setBankName] = useState("演示题库");
  const [questionBanks, setQuestionBanks] = useState<SavedQuestionBank[]>([]);
  const [activeBankId, setActiveBankId] = useState<string | null>(null);
  const [sessionQuestions, setSessionQuestions] = useState<QuizQuestion[]>([]);
  const [sessionTypeScope, setSessionTypeScope] = useState<QuestionTypeScope>("all");
  const [sessionSequential, setSessionSequential] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [excludedOptions, setExcludedOptions] = useState<Record<string, string[]>>({});
  const [submitted, setSubmitted] = useState(false);
  const [sessionStudyMode, setSessionStudyMode] = useState<StudyMode>("standard");
  const [sessionScope, setSessionScope] = useState<Scope>("all");
  const [sessionIsExam, setSessionIsExam] = useState(false);
  const [examFinished, setExamFinished] = useState(false);
  const [examStartedAt, setExamStartedAt] = useState<number | null>(null);
  const [examFinishedAt, setExamFinishedAt] = useState<number | null>(null);
  const [examPins, setExamPins] = useState<string[]>([]);
  const [reviewProgress, setReviewProgress] = useState<Progress>({});
  const [reviewSelections, setReviewSelections] = useState<Record<string, string[]>>({});
  const [revealedAnswers, setRevealedAnswers] = useState<string[]>([]);
  const [progress, setProgress] = useState<Progress>({});
  const [firstProgress, setFirstProgress] = useState<Progress>({});
  const [answerSelections, setAnswerSelections] = useState<Record<string, string[]>>({});
  const [favorites, setFavorites] = useState<string[]>([]);
  const [favoriteStars, setFavoriteStars] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [killedQuestions, setKilledQuestions] = useState<string[]>([]);
  const [recordLedger, setRecordLedger] = useState<RecordLedger>({});
  const [activity, setActivity] = useState<StudyActivity>({});
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [showSettings, setShowSettings] = useState(false);
  const [pavilionTarget, setPavilionTarget] = useState<string | null>(null);
  const [pavilionUpdate, setPavilionUpdate] = useState<{ bankId: string; entry: PavilionQuestionBank } | null>(null);
  const pavilionDismissed = useRef(new Set<string>());
  const pavilionCache = useRef<{ accountId: string; at: number; entries: PavilionQuestionBank[] } | null>(null);
  const [showAnswerSheet, setShowAnswerSheet] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showMineruWorkbench, setShowMineruWorkbench] = useState(false);
  const [show306Workbench, setShow306Workbench] = useState(false);
  const [showDocumentWorkbench, setShowDocumentWorkbench] = useState(false);
  const [documentInitialFile, setDocumentInitialFile] = useState<File | null>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showMobilePanel, setShowMobilePanel] = useState(false);
  const [importState, setImportState] = useState<ImportUpdate>({ phase: "等待文件", progress: 0, detail: "支持 Word、文字 PDF 和扫描 PDF" });
  const [importError, setImportError] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const [importReports, setImportReports] = useState<ImportReport[]>([]);
  const [aiFallbackFiles, setAiFallbackFiles] = useState<AiFallbackFile[]>([]);
  const [answerTargetBank, setAnswerTargetBank] = useState<SavedQuestionBank | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [aiMode, setAiMode] = useState<AiMode>("summary");
  const [aiTexts, setAiTexts] = useState<Partial<Record<AiMode, string>>>({});
  const [aiLoading, setAiLoading] = useState(false);
  const [nickname, setNickname] = useState("红豆同学");
  const [account, setAccount] = useState<AccountSession | null>(null);
  const [noteArchives, setNoteArchives] = useState<ArchivedBankNotes[]>([]);
  const [comments, setComments] = useState<Record<string, SharedComment[]>>({});
  const [showAccount, setShowAccount] = useState(false);
  const [syncReady, setSyncReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState("尚未开启多端同步");
  const [syncFiles, setSyncFiles] = useState<SyncFileChange[]>([]);
  const [manualSyncing, setManualSyncing] = useState(false);
  const [syncRevision, setSyncRevision] = useState(0);
  const [systemDark, setSystemDark] = useState(false);
  const [clockDark, setClockDark] = useState(false);
  const [localReady, setLocalReady] = useState(false);
  const [toast, setToast] = useState("");
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [languageMode, setLanguageMode] = useState<UiLanguageMode>("system");
  const [deviceLanguage, setDeviceLanguage] = useState<UiLanguage>("zh-CN");
  const language = languageMode === "system" ? deviceLanguage : languageMode;
  const [incomingBankShare, setIncomingBankShare] = useState<IncomingBankShare | null>(null);
  const [bankReplacementPrompt, setBankReplacementPrompt] = useState<BankReplacementPrompt | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const draftSaveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const nextQuestionTimer = useRef<number | null>(null);
  const importAbortRef = useRef<AbortController | null>(null);
  const syncInFlightRef = useRef(false);
  const syncQueuedRef = useRef(false);
  const syncedBankRevisionsRef = useRef<Record<string, string>>({});
  const bankNavigationRef = useRef(0);
  const latestRecordsRef = useRef<LearningRecordsInput>({});
  const learningOwnerRef = useRef("guest");
  const studyAnsweredRef = useRef(new Set<string>());
  const recordStudyAnswer = useStudyTracker(localReady && view === "quiz" && learningMode === "medical", account?.id ?? "guest", (owner, update) => {
    if (learningOwnerRef.current !== owner) return;
    const current = normalizeLearningRecords(latestRecordsRef.current);
    persistLearningRecords({ ...current, activity: update(current.activity ?? {}) });
  });
  function trackStudyAnswer(id: string, result: "correct" | "wrong" | "pending") {
    if (studyAnsweredRef.current.has(id)) return;
    studyAnsweredRef.current.add(id);
    recordStudyAnswer(result);
  }
  const latestSettingsRef = useRef<Settings>(defaultSettings);
  useEffect(() => { latestSettingsRef.current = settings; }, [settings]);
  const shareImportCheckedRef = useRef(false);
  const bankReplacementResolverRef = useRef<((choice: BankReplacementChoice) => void) | null>(null);

  useEffect(() => () => importAbortRef.current?.abort(), []);

  useEffect(() => {
    latestRecordsRef.current = { progress, firstProgress, favorites, favoriteStars, notes, killed: killedQuestions, ledger: recordLedger, activity };
  }, [progress, firstProgress, favorites, favoriteStars, notes, killedQuestions, recordLedger, activity]);

  useEffect(() => {
    let active = true;

    async function restoreLocalData() {
      await Promise.resolve();
      if (!active) return;
      try {
        const savedLearningMode = localStorage.getItem("avecove-learning-mode");
        if (savedLearningMode === "english" || savedLearningMode === "medical") setLearningMode(savedLearningMode);
        const storedRecords = await loadLocalLearningRecords<LearningRecordsInput>().catch(() => undefined);
        if (!active) return;
        const legacyRecords: LearningRecordsInput = storedRecords ? {} : {
          progress: JSON.parse(localStorage.getItem("hongdou-progress") ?? localStorage.getItem("medquiz-progress") ?? "{}"),
          firstProgress: JSON.parse(localStorage.getItem("hongdou-first-progress") ?? "{}"),
          favorites: JSON.parse(localStorage.getItem("hongdou-favorites") ?? "[]"),
          favoriteStars: JSON.parse(localStorage.getItem("hongdou-favorite-stars") ?? "{}"),
          notes: JSON.parse(localStorage.getItem("hongdou-notes") ?? "{}"),
          killed: JSON.parse(localStorage.getItem("hongdou-killed-questions") ?? "[]"),
          ledger: JSON.parse(localStorage.getItem("hongdou-record-ledger") ?? "{}"),
        };
        persistLearningRecords(normalizeLearningRecords(storedRecords ?? legacyRecords));
        setSettings(normalizeSettings(JSON.parse(localStorage.getItem("hongdou-settings") ?? "{}")));
        const savedSelections = await loadLocalAnswerSelections<Record<string, string[]>>().catch(() => undefined)
          ?? JSON.parse(localStorage.getItem("hongdou-answer-selections") ?? "{}");
        if (savedSelections && typeof savedSelections === "object" && !Array.isArray(savedSelections)) {
          setAnswerSelections(Object.fromEntries(Object.entries(savedSelections).filter((entry): entry is [string, string[]] => Array.isArray(entry[1]) && entry[1].every((label) => typeof label === "string" && /^[A-G]$/.test(label)))));
        }
        setNickname(localStorage.getItem("hongdou-nickname") ?? "红豆同学");
        setNoteArchives(await listArchivedBankNotes());
      } catch {
        // Ignore invalid local data and keep safe defaults.
      }

      const saved = await loadActiveBank().catch(() => undefined);
      const banks = await listQuestionBanks().catch(() => []);
      if (!active) return;
      setQuestionBanks(banks);
      if (saved?.questions.length) {
        setQuestions(saved.questions);
        setBankName(saved.name);
        setActiveBankId(saved.id);
      }
      setLocalReady(true);
    }

    void restoreLocalData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (localReady) void saveLocalAnswerSelections(answerSelections)
      .then(() => localStorage.removeItem("hongdou-answer-selections"))
      .catch(() => setSyncStatus("浏览器本地存储不足；请先导出备份并检查可用空间"));
  }, [answerSelections, localReady]);

  useEffect(() => {
    if (!localReady || shareImportCheckedRef.current) return;
    const token = new URL(window.location.href).searchParams.get("importBank")?.trim() ?? "";
    if (!token) return;
    shareImportCheckedRef.current = true;
    const controller = new AbortController();
    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      setLearningMode("medical");
      localStorage.setItem("avecove-learning-mode", "medical");
      setIncomingBankShare({ token, status: "loading" });
      return fetch(`/api/share-bank?token=${encodeURIComponent(token)}`, { signal: controller.signal });
    }).then(async (response) => {
        if (!response) return;
        const result = await response.json() as { package?: unknown; expiresAt?: string; error?: string };
        if (!response.ok || !result.package) throw new Error(result.error ?? "无法读取这条题库分享链接。");
        const bank = parseSharedQuestionBankPackage(result.package);
        setIncomingBankShare({ token, status: "ready", bank, expiresAt: result.expiresAt });
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setIncomingBankShare({ token, status: "error", error: error instanceof Error ? error.message : "无法读取这条题库分享链接。" });
      });
    return () => controller.abort();
  }, [localReady]);

  useEffect(() => {
    const dark = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
    const light = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: light)") : null;
    const update = () => {
      const now = new Date();
      setSystemDark(resolveSystemDark(Boolean(dark?.matches), Boolean(light?.matches), now.getHours()));
      setClockDark(resolveClockDark(now.getHours()));
      setQuoteIndex(dailyQuoteIndex(now));
    };
    update();
    const timer = window.setInterval(update, 30_000);
    for (const query of [dark, light]) {
      if (query?.addEventListener) query.addEventListener("change", update);
      else query?.addListener?.(update);
    }
    window.addEventListener("focus", update);
    window.addEventListener("pageshow", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      for (const query of [dark, light]) {
        if (query?.removeEventListener) query.removeEventListener("change", update);
        else query?.removeListener?.(update);
      }
      window.removeEventListener("focus", update);
      window.removeEventListener("pageshow", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    const changed = () => setSyncRevision((value) => value + 1);
    window.addEventListener("avecove-sync-change", changed);
    return () => window.removeEventListener("avecove-sync-change", changed);
  }, []);

  useEffect(() => {
    const update = () => setDeviceLanguage(resolveUiLanguage("system", navigator.languages.length ? navigator.languages : [navigator.language]));
    update();
    try {
      const stored = localStorage.getItem("elapse-ui-language");
      if (stored && uiLanguages.includes(stored as UiLanguage)) queueMicrotask(() => setLanguageMode(stored as UiLanguage));
    } catch { /* optional local preference */ }
    window.addEventListener("languagechange", update);
    return () => window.removeEventListener("languagechange", update);
  }, []);

  function changeLanguage(mode: UiLanguageMode) {
    setLanguageMode(mode);
    try { localStorage.setItem("elapse-ui-language", mode); } catch { /* optional local preference */ }
  }

  function switchLearningMode(mode: "medical" | "english") {
    setLearningMode(mode);
    localStorage.setItem("avecove-learning-mode", mode);
  }

  useEffect(() => {
    if (!localReady) return;
    let active = true;
    async function restoreAccount() {
      try {
        const response = await fetch("/api/auth/session");
        const result = await response.json() as { user?: AccountSession | null };
        if (!active || !result.user) return;
        await activateLearningAccount(result.user.id);
        setAccount(result.user);
        setNickname(result.user.nickname);
        await pullRemoteState();
      } catch {
        // The local-only experience remains available when the server is offline.
      }
    }
    void restoreAccount();
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localReady]);

  useEffect(() => {
    if (!account || !syncReady) return;
    const timer = window.setTimeout(() => { void pushRemoteState(); }, 1_200);
    return () => window.clearTimeout(timer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, favoriteStars, favorites, firstProgress, killedQuestions, nickname, notes, progress, recordLedger, activity, settings, syncReady, syncRevision]);

  useEffect(() => {
    if (!account) return;
    const resume = () => {
      if (navigator.onLine && document.visibilityState === "visible") void pullRemoteState();
    };
    window.addEventListener("online", resume);
    document.addEventListener("visibilitychange", resume);
    const timer = window.setInterval(resume, 60_000);
    return () => {
      window.removeEventListener("online", resume);
      document.removeEventListener("visibilitychange", resume);
      window.clearInterval(timer);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account]);

  const current = sessionQuestions[currentIndex];
  const instantConfirm = Boolean(settings.confirmOnOptionClick && (sessionIsExam ? !examFinished : sessionStudyMode === "standard")
    && current && !isXQuestion(current) && (current.answer.length === 1 || !current.answer.length));
  const currentDiscussionId = current ? commentThreadId(activeBankId, current.id) : "";

  useEffect(() => () => {
    if (nextQuestionTimer.current !== null) window.clearTimeout(nextQuestionTimer.current);
    nextQuestionTimer.current = null;
  }, [view, currentIndex, current?.id, sessionQuestions, showSettings, showAnswerSheet, showSearch]);

  useEffect(() => {
    if (!currentDiscussionId) return;
    const controller = new AbortController();
    void fetch(`/api/comments?questionId=${encodeURIComponent(currentDiscussionId)}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json() as { comments?: SharedComment[] };
        if (response.ok) setComments((value) => ({ ...value, [currentDiscussionId]: result.comments ?? [] }));
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [account, currentDiscussionId]);

  const killedIds = useMemo(() => new Set(killedQuestions), [killedQuestions]);
  const isolatedReviewSession = sessionIsExam || sessionScope === "wrong" || sessionScope === "favorite";
  const displayedProgress = isolatedReviewSession ? reviewProgress : progress;
  const displayedAnswerSelections = isolatedReviewSession ? reviewSelections : answerSelections;
  const statsQuestions = settings.western306Subject === "all" || !questions.some(q => q.examProfile === "western-medicine-306") ? questions : questions.filter((q) => western306SubjectForQuestion(q) === settings.western306Subject);
  const bankStats = practiceStats(statsQuestions, progress, settings.questionTypes, killedQuestions);
  const { answered, correct, wrong } = bankStats;
  const accuracy = bankStats.graded ? Math.round((correct / bankStats.graded) * 100) : 0;
  const examScore = questions.some((question) => question.examProfile === "western-medicine-306")
    ? western306Score(questions.filter((question) => !killedIds.has(question.id)), progress, firstProgress)
    : undefined;
  const sessionExamScore = !isolatedReviewSession && sessionQuestions.some((question) => question.examProfile === "western-medicine-306")
    ? western306Score(sessionQuestions.filter((question) => !killedIds.has(question.id)), progress, firstProgress)
    : undefined;
  const sessionAnswered = sessionQuestions.filter((question) => !killedIds.has(question.id) && Boolean(displayedProgress[question.id])).length;
  const sessionCompleted = sessionQuestions.filter((question) => sessionIsExam ? Boolean(displayedAnswerSelections[question.id]?.length) : killedIds.has(question.id) || Boolean(displayedProgress[question.id])).length;
  const sessionCorrect = sessionQuestions.filter((question) => !killedIds.has(question.id) && displayedProgress[question.id] === "correct").length;
  const sessionAccuracy = sessionAnswered ? (sessionCorrect / sessionAnswered) * 100 : 0;
  const isFavorite = current ? favorites.includes(current.id) : false;
  const currentFavoriteStars = current && isFavorite ? Math.max(1, favoriteStars[current.id] ?? 1) : 0;
  const currentGroupMembers = current ? declaredSharedStemMembers(current, sessionQuestions) : [];
  const currentGroupQuestions = current && currentGroupMembers.length
    ? [...currentGroupMembers, current].sort((a, b) => sessionQuestions.indexOf(a) - sessionQuestions.indexOf(b))
    : [];

  const availableQuestionCount = bankStats.total;
  const homeProgress = Math.min(100, Math.round((answered / Math.max(availableQuestionCount, 1)) * 100));
  const hasModernWestern306 = questions.some((question) => question.examProfile === "western-medicine-306"
    && (question.examFormat === "modern-165" || (question.examYear ?? 0) >= 2017));
  const subjectFilteredQuestions = settings.western306Subject !== "all" && hasModernWestern306
    ? questions.filter((question) => western306SubjectForQuestion(question) === settings.western306Subject)
    : questions;
  const western306SubjectCounts = useMemo(() => Object.fromEntries([
    ["all", questions.length],
    ...WESTERN_306_SUBJECTS.map((subject) => [
      subject.id,
      questions.filter((question) => western306SubjectForQuestion(question) === subject.id).length,
    ]),
  ]) as Record<Western306SubjectScope, number>, [questions]);
  const typeCounts = useMemo(() => ({
    single: subjectFilteredQuestions.filter((question) => !isXQuestion(question)).length,
    cases: subjectFilteredQuestions.filter(isCaseQuestion).length,
    all: subjectFilteredQuestions.length,
  }), [subjectFilteredQuestions]);
  const scopeCounts = useMemo(() => {
    const availableSubjectQuestions = subjectFilteredQuestions.filter((question) => !killedIds.has(question.id));
    const typedQuestions = filterPracticeQuestionTypes(availableSubjectQuestions, settings.questionTypes);
    return {
      all: typedQuestions.length,
      unanswered: typedQuestions.filter((question) => !progress[question.id]).length,
      wrong: typedQuestions.filter((question) => progress[question.id] === "wrong" && (!favorites.includes(question.id) || (favoriteStars[question.id] ?? 1) <= 1)).length,
      favorite: typedQuestions.filter((question) => favorites.includes(question.id)).length,
    };
  }, [favorites, favoriteStars, killedIds, progress, settings.questionTypes, subjectFilteredQuestions]);
  const searchableBanks = useMemo(() => {
    const savedCurrent = activeBankId ? questionBanks.find((bank) => bank.id === activeBankId) : undefined;
    const currentBank: SavedQuestionBank = savedCurrent ? { ...savedCurrent, name: bankName, questions } : {
      id: "__demo__",
      name: bankName,
      description: "",
      sourceTitle: "",
      edition: "",
      author: "",
      copyrightNotice: "",
      groupName: "",
      featured: false,
      questions,
      importedAt: new Date(0).toISOString(),
      updatedAt: new Date(0).toISOString(),
    };
    return [currentBank, ...questionBanks.filter((bank) => bank.id !== currentBank.id)];
  }, [activeBankId, bankName, questionBanks, questions]);
  const knownNoteTags = useMemo(() => [...new Set([...(settings.noteTags ?? []), ...Object.values(notes).flatMap(parseNoteTags)])].sort(), [notes, settings.noteTags]);

  function manageNoteTag(action: TagAction, tag: string, replacement?: string) {
    const records = normalizeLearningRecords(latestRecordsRef.current);
    const result = changeNoteTags(records.notes, latestSettingsRef.current.noteTags ?? [], action, tag, replacement);
    let ledger = records.ledger;
    const now = Date.now();
    for (const id of result.changedIds) ledger = stampLearningRecord(ledger, id, { note: result.notes[id] }, now);
    persistLearningRecords({ ...records, notes: result.notes, ledger });
    saveSettings({ ...latestSettingsRef.current, noteTags: result.catalog });
    setToast(action === "delete" ? `已移除 #${tag} 标签，笔记正文保留 🏷️` : action === "rename" ? `标签已改为 #${replacement}，相关笔记同步更新 ✏️` : `已添加 #${tag} 标签 🏷️`);
  }

  function saveSettings(next: Settings) {
    const normalized = normalizeSettings({ ...next, updatedAt: Date.now() });
    latestSettingsRef.current = normalized;
    setSettings(normalized);
    localStorage.setItem("hongdou-settings", JSON.stringify(normalized));
  }

  async function refreshLocalQuestionBanks() {
    const navigation = bankNavigationRef.current;
    const banks = await listQuestionBanks().catch(() => []);
    const active = await loadActiveBank().catch(() => null);
    setQuestionBanks(banks);
    if (navigation === bankNavigationRef.current && active?.questions.length) {
      setQuestions(active.questions);
      setBankName(active.name);
      setActiveBankId(active.id);
    }
  }

  function clearIncomingBankShare() {
    const url = new URL(window.location.href);
    url.searchParams.delete("importBank");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    setIncomingBankShare(null);
  }

  async function importIncomingBankShare() {
    if (!incomingBankShare?.bank || incomingBankShare.status !== "ready") return;
    setIncomingBankShare({ ...incomingBankShare, status: "importing" });
    try {
      const saved = await saveImportedBank({
        ...incomingBankShare.bank,
        importedAt: new Date().toISOString(),
      });
      setQuestionBanks(await listQuestionBanks());
      switchLearningMode("medical");
      setView(isFlashcardBank(saved) ? "flashcards" : "banks");
      clearIncomingBankShare();
      setToast(`“${saved.name}”已通过分享链接导入题库 📚✨ 请核对题目与答案后再开始练习。`);
    } catch (error) {
      setIncomingBankShare({
        ...incomingBankShare,
        status: "error",
        error: error instanceof Error ? error.message : "题库暂时无法保存，请稍后重试。",
      });
    }
  }

  function persistLearningRecords(records: Parameters<typeof normalizeLearningRecords>[0]) {
    const normalized = normalizeLearningRecords({ ...records, activity: records.activity ?? latestRecordsRef.current.activity });
    latestRecordsRef.current = normalized;
    setProgress(normalized.progress);
    setFirstProgress(normalized.firstProgress);
    setFavorites(normalized.favorites);
    setFavoriteStars(normalized.favoriteStars);
    setNotes(normalized.notes);
    setKilledQuestions(normalized.killed);
    setRecordLedger(normalized.ledger);
    setActivity(normalized.activity ?? {});
    void saveLocalLearningRecords(normalized).then(() => {
      for (const key of ["hongdou-progress", "hongdou-first-progress", "hongdou-favorites", "hongdou-favorite-stars", "hongdou-notes", "hongdou-killed-questions", "hongdou-record-ledger"]) {
        localStorage.removeItem(key);
      }
    }).catch(() => setSyncStatus("浏览器本地存储不足；本次作答仍可查看，请先导出备份"));
  }

  async function collectLearningState() {
    const [questionBanksBundle, englishTests] = await Promise.all([
      exportQuestionBankSyncBundle(),
      exportEnglishTestSyncBundle(),
    ]);
    const records = normalizeLearningRecords(latestRecordsRef.current);
    return {
      progress: records.progress,
      firstProgress: records.firstProgress,
      favorites: records.favorites,
      favoriteStars: records.favoriteStars,
      notes: records.notes,
      killedQuestions: records.killed,
      recordLedger: records.ledger,
      activity: records.activity,
      settings: latestSettingsRef.current, nickname, bankName,
      questionBanks: questionBanksBundle,
      englishTests,
      englishPractice: exportEnglishPracticeSyncBundle(),
    };
  }

  async function applyLearningState(state: Record<string, unknown>) {
    // A bank download can take time. Merge against the latest answers/notes,
    // not the render that started the request, so studying during sync is safe.
    const localRecords = normalizeLearningRecords(latestRecordsRef.current);
    const mergedRecords = mergeLearningRecords(
      localRecords,
      { progress: state.progress, firstProgress: state.firstProgress, favorites: state.favorites, favoriteStars: state.favoriteStars, notes: state.notes, killed: state.killedQuestions, ledger: state.recordLedger, activity: state.activity },
    );
    if (!learningRecordsEqual(localRecords, mergedRecords)) persistLearningRecords(mergedRecords);
    if (state.settings && typeof state.settings === "object" && !Array.isArray(state.settings)) {
      const local = latestSettingsRef.current;
      const remote = normalizeSettings(state.settings);
      const next = localStorage.getItem("hongdou-settings") ? newerPreferences(local, remote) : remote;
      if (JSON.stringify(next) !== JSON.stringify(local)) {
        latestSettingsRef.current = next;
        setSettings(next);
        localStorage.setItem("hongdou-settings", JSON.stringify(next));
      }
    }
    if (typeof state.nickname === "string" && state.nickname.trim()) saveNickname(state.nickname);
    await mergeQuestionBankSyncBundle(state.questionBanks);
    await mergeEnglishTestSyncBundle(state.englishTests);
    mergeEnglishPracticeSyncBundle(state.englishPractice);
    if (state.questionBanks) await refreshLocalQuestionBanks();
  }

  async function applyRemoteSyncState(state: Record<string, unknown>) {
    const bundle = state.questionBanks as { banks?: SavedQuestionBank[] } | undefined;
    const revisions = bundle?.banks ?? [];
    const local = bankRevisions(await listQuestionBanks());
    const changed: SavedQuestionBank[] = [];
    for (const revision of banksNeedingTransfer(revisions, local)) {
      const response = await fetchSync(`/api/sync?bank=${encodeURIComponent(revision.id)}`, {
        headers: { "X-Elapse-Sync-Accept": "gzip", "X-Elapse-Sync-Protocol": "2" }, signal: AbortSignal.timeout(90_000),
      });
      if (!response.ok) throw new Error(`读取云端题库失败（HTTP ${response.status}），本机数据保留，请重试。`);
      const result = await response.json() as { bank?: SavedQuestionBank | null };
      if (!result.bank) throw new Error("云端题库尚未完整到达，本机数据保留，请重试。");
      changed.push(result.bank);
    }
    await applyLearningState({ ...state, questionBanks: bundle ? { ...bundle, banks: changed } : undefined });
    syncedBankRevisionsRef.current = bankRevisions(revisions);
    return changed;
  }

  async function pushRemoteState(showMessage = false) {
    if (syncInFlightRef.current) {
      syncQueuedRef.current = true;
      if (showMessage) setToast("已有一次同步正在进行，请稍候 ☁️");
      return;
    }
    syncInFlightRef.current = true;
    setManualSyncing(true);
    setSyncStatus(showMessage ? "正在快速同步变化内容… ☁️" : "正在自动同步学习记录… ☁️");
    let uploadConfirmed = false;
    try {
      const state = await collectLearningState();
      state.questionBanks.banks = banksNeedingTransfer(state.questionBanks.banks, syncedBankRevisionsRef.current);
      const uploadedBanks = state.questionBanks.banks;
      const transfer = await encodeSyncRequest({ state });
      const response = await fetchSync("/api/sync", {
        method: "PUT",
        headers: { ...transfer.headers, "X-Elapse-Sync-Accept": "gzip", "X-Elapse-Sync-Protocol": "2" },
        body: transfer.body,
        signal: AbortSignal.timeout(90_000),
      }, (attempt) => setSyncStatus(`云端暂时繁忙，正在第 ${attempt} 次重试… ☁️`));
      const result = await response.json().catch(() => ({})) as {
        error?: string;
        state?: { payload?: Record<string, unknown> };
      };
      if (!response.ok) throw new Error(result.error || (response.status === 413 ? "服务器拒绝了过大的同步包。本机数据仍保留，请导出备份后联系管理员。" : `同步失败（HTTP ${response.status}），本机数据保留，请重试。`));
      uploadConfirmed = true;
      setSyncStatus("上传已确认，正在核对云端变化… ☁️");
      setSyncReady(true);
      if (uploadedBanks.length) setSyncFiles(uploadedBanks.map((bank) => ({ id: bank.id, name: bank.name, direction: "上传", at: new Date().toISOString() })));
      const downloadedBanks = result.state?.payload ? await applyRemoteSyncState(result.state.payload) : [];
      const at = new Date().toISOString();
      const changes: SyncFileChange[] = [...uploadedBanks.map((bank) => ({ id: bank.id, name: bank.name, direction: "上传" as const, at })), ...downloadedBanks.map((bank) => ({ id: bank.id, name: bank.name, direction: "下载" as const, at }))];
      if (changes.length) setSyncFiles(changes);
      setSyncReady(true);
      setSyncStatus(`题库与记录已同步 · ${new Date().toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })} ☁️ · 数据 ${(transfer.originalBytes / 1_000_000).toFixed(1)} MB / 传输 ${(transfer.transferBytes / 1_000_000).toFixed(1)} MB`);
      if (showMessage) setToast("题库、刷题记录与英文练习已安全同步 ☁️✨");
    } catch (error) {
      setSyncStatus(uploadConfirmed ? `云端已同步 ☁️；本机刷新未完成，请快速同步重试。${syncErrorMessage(error)}` : syncErrorMessage(error));
    } finally {
      syncInFlightRef.current = false;
      setManualSyncing(false);
      if (syncQueuedRef.current) { syncQueuedRef.current = false; setSyncRevision((value) => value + 1); }
    }
  }

  async function pullRemoteState(showMessage = false) {
    // Pull and push share one lock: a stale failed pull must never overwrite
    // the status or revision acknowledgement of a successful upload.
    if (syncInFlightRef.current) { syncQueuedRef.current = true; return; }
    syncInFlightRef.current = true;
    setManualSyncing(true);
    setSyncStatus("正在读取云端学习记录… ☁️");
    try {
      const response = await fetchSync("/api/sync", { headers: { "X-Elapse-Sync-Accept": "gzip", "X-Elapse-Sync-Protocol": "2" } }, (attempt) => setSyncStatus(`云端暂时繁忙，正在第 ${attempt} 次重试… ☁️`));
      if (!response.ok) throw new Error(`读取云端失败（HTTP ${response.status}），本机数据保留，请重试。`);
      const result = await response.json() as { state?: { payload?: Record<string, unknown> } | null };
      if (result.state?.payload && Object.keys(result.state.payload).length) {
        const downloaded = await applyRemoteSyncState(result.state.payload);
        if (downloaded.length) setSyncFiles(downloaded.map((bank) => ({ id: bank.id, name: bank.name, direction: "下载", at: new Date().toISOString() })));
      }
      setSyncReady(true);
      setSyncStatus(result.state ? "云端记录已接入 ☁️✨" : "同步空间已创建，正在上传本机记录 ☁️");
      if (showMessage) setToast("多端学习记录已刷新 ☁️✨");
    } catch (error) {
      setSyncReady(false);
      setSyncStatus(syncErrorMessage(error));
    } finally {
      syncInFlightRef.current = false;
      setManualSyncing(false);
      if (syncQueuedRef.current) { syncQueuedRef.current = false; setSyncRevision((value) => value + 1); }
    }
  }

  async function activateLearningAccount(owner: string) {
    if (syncInFlightRef.current) throw new Error("☁️ 请等当前同步完成，再切换身份。");
    setSyncReady(false);
    const stored = await switchLocalLearningAccount(owner);
    learningOwnerRef.current = owner;
    const restored = normalizeLearningRecords(stored.records as LearningRecordsInput);
    persistLearningRecords({ ...restored, activity: restored.activity ?? {} });
    setAnswerSelections(stored.selections);
    setNoteArchives(await listArchivedBankNotes());
    await refreshLocalQuestionBanks();
    syncedBankRevisionsRef.current = {};
    setView("home");
    setAiTexts({});
    setReviewProgress({});
    setReviewSelections({});
  }

  async function finishAuthentication(user: AccountSession) {
    await activateLearningAccount(user.id);
    setAccount(user);
    saveNickname(user.nickname);
    setSyncReady(false);
    await pullRemoteState();
    setShowAccount(false);
    setToast("身份已接入 🔐☁️ 现在换台设备，也能接着上次的进度继续学 ✨");
  }

  async function logoutAccount() {
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => undefined);
    await activateLearningAccount("guest");
    setAccount(null);
    setSyncReady(false);
    setSyncStatus("尚未开启多端同步");
    setShowAccount(false);
    setToast("已退出同步身份；个人记录保留在该账号的本机空间 🔐");
  }

  async function deleteAccount() {
    if (!window.confirm("确定注销同步身份吗？云端学习记录和评论将永久删除，本机记录仍会保留。")) return;
    const response = await fetch("/api/account", { method: "DELETE" });
    if (!response.ok) return setToast("暂时无法注销，请稍后再试。");
    setAccount(null);
    setSyncReady(false);
    setShowAccount(false);
    setToast("云端身份与相关数据已删除。本机题库和学习记录没有受到影响。");
  }

  async function exportLearningRecord() {
    const content = JSON.stringify({ product: "AveCove Elapse", version: 2, exportedAt: new Date().toISOString(), state: await collectLearningState() }, null, 2);
    const url = URL.createObjectURL(new Blob([content], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `红豆生南国-学习记录-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importLearningRecord(file: File) {
    try {
      const data = JSON.parse(await file.text()) as { product?: string; state?: Record<string, unknown> };
      if (!data.state || typeof data.state !== "object") throw new Error("invalid");
      await applyLearningState(data.state);
      setToast("学习记录已接回来了 📚☁️ 熟悉的进度，一步都没有落下 ✨");
    } catch {
      setToast("这份学习记录无法识别，请选择从本产品导出的 JSON 文件。");
    }
  }

  function buildSession(custom?: Partial<Settings>, limit?: number, proportionalExam = false) {
    const active = { ...settings, ...custom, ...(proportionalExam ? { studyMode: "blind" as const } : {}) };
    const sourceQuestions = questions;
    const sourceHasModernWestern306 = sourceQuestions.some((question) => question.examProfile === "western-medicine-306"
      && (question.examFormat === "modern-165" || (question.examYear ?? 0) >= 2017));
    const subjectQuestions = active.western306Subject !== "all" && sourceHasModernWestern306
      ? sourceQuestions.filter((question) => western306SubjectForQuestion(question) === active.western306Subject)
      : sourceQuestions;
    let pool = filterPracticeQuestionTypes(subjectQuestions, active.questionTypes).filter((question) => {
      if (killedIds.has(question.id)) return false;
      if (active.scope === "unanswered") return !progress[question.id];
      if (active.scope === "wrong") return progress[question.id] === "wrong" && (!favorites.includes(question.id) || (favoriteStars[question.id] ?? 1) <= 1);
      if (active.scope === "favorite") return favorites.includes(question.id);
      return true;
    });
    if (proportionalExam) {
      const starPriority = Object.fromEntries(favorites.map(id => [id, Math.max(1, favoriteStars[id] ?? 1)]));
      pool = sampleExamByChapter(completedPracticeQuestions(pool, progress), limit ?? 100, Math.random, starPriority);
      if (!pool.length) {
        setToast("📝 暂无已确认作答的可抽题目。先完成普通练习，再来模拟考试；仅选未确认、待答案和已斩题不会抽入。");
        return;
      }
    }
    else {
      if (active.questionOrder === "random" || active.scope === "wrong" || active.scope === "favorite") pool = shuffle(pool);
      if (limit && limit > 0) pool = pool.slice(0, limit);
    }
    if (active.shuffleOptions) pool = pool.map((question) => ({ ...question, options: shuffle(question.options) }));
    const firstQuestion = pool[0];
    setSessionIsExam(proportionalExam);
    setExamFinished(false);
    setExamStartedAt(proportionalExam ? Date.now() : null);
    setExamFinishedAt(null);
    setExamPins([]);
    const memorizing = active.studyMode === "memorize";
    setSessionQuestions(pool);
    setSessionTypeScope(active.questionTypes);
    setSessionStudyMode(active.studyMode);
    setSessionSequential(!proportionalExam && active.questionOrder === "sequential" && active.scope !== "wrong" && active.scope !== "favorite");
    setSessionScope(active.scope);
    setReviewProgress({});
    setReviewSelections({});
    setRevealedAnswers([]);
    setCurrentIndex(0);
    setSelected(memorizing ? [...(firstQuestion?.answer ?? [])] : []);
    setExcludedOptions({});
    setSubmitted(memorizing);
    setAiTexts({});
    setView("quiz");
    setShowSettings(false);
  }

  function openPractice(custom?: Partial<Settings>, limit?: number, proportionalExam = false) {
    studyAnsweredRef.current = new Set();
    if (custom) {
      buildSession(custom, limit, proportionalExam);
    } else {
      setShowSettings(true);
    }
  }

  function resetQuestion(nextIndex: number, revealAnswer = false) {
    if (nextQuestionTimer.current !== null) {
      window.clearTimeout(nextQuestionTimer.current);
      nextQuestionTimer.current = null;
    }
    const boundedIndex = Math.max(0, Math.min(nextIndex, sessionQuestions.length - 1));
    const target = sessionQuestions[boundedIndex];
    const memorizing = sessionStudyMode === "memorize";
    const blindRevealed = Boolean(target && sessionStudyMode === "blind" && revealedAnswers.includes(target.id));
    const shouldRevealPrevious = Boolean(
      sessionStudyMode === "standard"
      && revealAnswer
      && target
      && (displayedProgress[target.id] || (!isolatedReviewSession && target.draftAnswer?.length))
      && target.answer.length,
    );
    const restoredSelection = target ? [...(displayedAnswerSelections[target.id] ?? (isolatedReviewSession ? [] : target.draftAnswer ?? []))] : [];
    setCurrentIndex(boundedIndex);
    setSelected(memorizing ? [...(target?.answer ?? [])] : restoredSelection);
    setSubmitted(memorizing || blindRevealed || shouldRevealPrevious);
    setAiTexts({});
    setAiMode("summary");
  }

  function replaceSessionQuestions(next: QuizQuestion[]) {
    const pool = filterPracticeQuestionTypes(next, sessionTypeScope);
    const retained = current ? pool.findIndex(question => question.id === current.id) : -1;
    setSessionQuestions(pool);
    if (retained >= 0) {
      if (retained !== currentIndex) setCurrentIndex(retained);
      return true;
    }
    if (current) {
      const index = Math.max(0, Math.min(currentIndex, pool.length - 1));
      const target = pool[index];
      const memorizing = sessionStudyMode === "memorize";
      setCurrentIndex(index);
      setSelected(target ? [...(memorizing ? target.answer : displayedAnswerSelections[target.id] ?? target.draftAnswer ?? [])] : []);
      setSubmitted(memorizing || Boolean(target && sessionStudyMode === "blind" && revealedAnswers.includes(target.id)));
      setAiTexts({});
      setAiMode("summary");
    }
    return false;
  }

  function goPreviousQuestion() {
    let target = currentIndex - 1;
    while (!sessionIsExam && target >= 0 && killedIds.has(sessionQuestions[target].id)) target -= 1;
    if (target < 0) {
      setToast("千里之行，始于足下 ✨ 已经是本轮第一题了。");
      return;
    }
    resetQuestion(target, settings.showAnswerOnReturn);
  }

  function goNextQuestion() {
    let target = currentIndex + 1;
    while (!sessionIsExam && target < sessionQuestions.length && killedIds.has(sessionQuestions[target].id)) target += 1;
    if (target >= sessionQuestions.length) {
      if (sessionIsExam && !examFinished) { finishMockExam(); return; }
      setToast("完结撒花 🎉 已经到达本轮最后一题！");
      return;
    }
    resetQuestion(target, settings.showAnswerOnReturn);
  }

  function updateKilledQuestions(questionIds: string[], killed: boolean) {
    if (sessionIsExam) { setToast("模拟考试不更改日常斩题记录"); return; }
    const validIds = [...new Set(questionIds)].filter((id) => [...questions, ...sessionQuestions].some((question) => question.id === id));
    if (!validIds.length) return;
    const nextKilled = killed
      ? [...new Set([...killedQuestions, ...validIds])]
      : killedQuestions.filter((id) => !validIds.includes(id));
    let nextLedger = { ...recordLedger };
    const changedAt = Date.now();
    for (const questionId of validIds) nextLedger = stampLearningRecord(nextLedger, questionId, { killed }, changedAt);
    persistLearningRecords({ progress, firstProgress, favorites, notes, killed: nextKilled, ledger: nextLedger });
    if (killed && current && validIds.includes(current.id)) {
      const next = sessionQuestions.findIndex((question, index) => index > currentIndex && !nextKilled.includes(question.id));
      const previous = [...sessionQuestions].map((question, index) => ({ question, index })).reverse()
        .find(({ question, index }) => index < currentIndex && !nextKilled.includes(question.id))?.index;
      if (next >= 0) resetQuestion(next, settings.showAnswerOnReturn);
      else if (previous !== undefined) resetQuestion(previous, settings.showAnswerOnReturn);
    }
    setToast(killed ? `已斩 ${validIds.length} 题：本轮跳过，且不计入正确率 ／` : `已恢复 ${validIds.length} 题，可重新作答。`);
  }

  function openQuestion(questionId: string) {
    const pool = filterPracticeQuestionTypes(questions, settings.questionTypes);
    const index = pool.findIndex((question) => question.id === questionId);
    if (index < 0) {
      if (settings.questionTypes !== "all" && questions.some(question => question.id === questionId)) setToast("这道题不在当前题型范围内，可在练习设置切换为「全部题型」。");
      return;
    }
    setSessionQuestions(pool);
    setSessionTypeScope(settings.questionTypes);
    setSessionStudyMode("standard");
    setSessionScope("all");
    setSessionSequential(true);
    setSessionIsExam(false);
    setExamFinished(false);
    setRevealedAnswers([]);
    setCurrentIndex(index);
    setSelected([...(answerSelections[questionId] ?? pool[index].draftAnswer ?? [])]);
    setExcludedOptions({});
    setSubmitted(Boolean(settings.showAnswerOnReturn && progress[questionId]));
    setAiTexts({});
    setView("quiz");
    setShowSearch(false);
    setShowNotes(false);
  }

  function toggleOption(label: string) {
    if (!current || submitted) return;
    setExcludedOptions((value) => ({ ...value, [current.id]: (value[current.id] ?? []).filter((item) => item !== label) }));
    if (instantConfirm) {
      setSelected([label]);
      if (sessionIsExam) {
        // Record only this sitting. The last answer stays visible until the
        // user explicitly hands in; advancing there would submit the exam.
        setReviewSelections(answers => ({ ...answers, [current.id]: [label] }));
        if (currentIndex < sessionQuestions.length - 1) resetQuestion(currentIndex + 1);
      } else {
        confirmPracticeAnswer([label], true);
      }
      return;
    }
    const next = isXQuestion(current)
      ? selected.includes(label) ? selected.filter((item) => item !== label) : [...selected, label]
      : selected.includes(label) ? [] : [label];
    setSelected(next);
    if (isolatedReviewSession) setReviewSelections((answers) => ({ ...answers, [current.id]: next }));
    else setAnswerSelections((answers) => ({ ...answers, [current.id]: next }));
  }

  function toggleAllOptions() {
    if (!current || submitted || !isXQuestion(current)) return;
    const next = toggleAllQuestionOptions(current, selected);
    setSelected(next);
    if (next.length) setExcludedOptions(value => ({ ...value, [current.id]: [] }));
    if (isolatedReviewSession) setReviewSelections(answers => ({ ...answers, [current.id]: next }));
    else setAnswerSelections(answers => ({ ...answers, [current.id]: next }));
  }

  function toggleExcludedOption(label: string, beforeClick?: { selected: string[]; excluded: boolean }) {
    if (!current || submitted) return;
    // A native double-click follows its first click. Restore other selections
    // from before that click, while keeping single-click response immediate.
    const nextSelection = (beforeClick?.selected ?? selected).filter((item) => item !== label);
    setSelected(nextSelection);
    const removeSelection = (answers: Record<string, string[]>) => ({
      ...answers,
      [current.id]: nextSelection,
    });
    if (isolatedReviewSession) setReviewSelections(removeSelection);
    else setAnswerSelections(removeSelection);
    setExcludedOptions((value) => {
      const currentExcluded = value[current.id] ?? [];
      const remaining = currentExcluded.filter((item) => item !== label);
      const next = (beforeClick?.excluded ?? currentExcluded.includes(label))
        ? remaining
        : [...remaining, label];
      return { ...value, [current.id]: next };
    });
  }

  function finishMockExam() {
    if (examFinished) return;
    if (!window.confirm("📝 确定交卷评分吗？未作答题不计分，交卷后可核对答案。本场不影响日常进度和正确率。")) return;
    const choices = { ...reviewSelections, ...(current ? { [current.id]: [...selected] } : {}) };
    const result = gradeMockExam(sessionQuestions, choices);
    for (const question of sessionQuestions) {
      if (choices[question.id]?.length) trackStudyAnswer(question.id, result.progress[question.id] ?? "pending");
    }
    setReviewSelections(choices);
    setReviewProgress(result.progress);
    setRevealedAnswers(sessionQuestions.map(question => question.id));
    setExamFinishedAt(Date.now());
    setExamFinished(true);
    setSubmitted(true);
    setToast(`📋 本场得分 ${result.earned}/${result.maximum} · 正确 ${result.correct} · 错误 ${result.wrong} · 未答 ${result.unanswered} · 待答案 ${result.pending}。不计入日常统计。`);
  }

  function submitAnswer() {
    if (sessionIsExam) { finishMockExam(); return; }
    confirmPracticeAnswer(selected);
  }

  function scheduleNextQuestion() {
    if (nextQuestionTimer.current !== null) window.clearTimeout(nextQuestionTimer.current);
    nextQuestionTimer.current = window.setTimeout(() => {
      nextQuestionTimer.current = null;
      goNextQuestion();
    }, 700);
  }

  function confirmPracticeAnswer(choices: string[], advanceAfterCorrect = false) {
    if (!current || !choices.length) return;
    trackStudyAnswer(current.id, !current.answer.length ? "pending" : [...choices].sort().join(",") === [...current.answer].sort().join(",") ? "correct" : "wrong");
    if (isolatedReviewSession) setReviewSelections((value) => ({ ...value, [current.id]: [...choices] }));
    else setAnswerSelections((value) => ({ ...value, [current.id]: [...choices] }));
    if (sessionStudyMode === "blind") {
      setRevealedAnswers((value) => value.includes(current.id) ? value : [...value, current.id]);
    }
    if (!current.answer.length) {
      setSubmitted(true);
      setSessionQuestions((value) => value.map((question) => question.id === current.id ? { ...question, draftAnswer: [...choices] } : question));
      setQuestions((value) => value.map((question) => question.id === current.id ? { ...question, draftAnswer: [...choices] } : question));
      if (activeBankId) {
        const bankId = activeBankId, questionId = current.id, draft = [...choices];
        // Serialize quick locks and read the latest bank so earlier writes cannot erase later drafts.
        draftSaveQueueRef.current = draftSaveQueueRef.current.then(async () => {
          const bank = await loadQuestionBank(bankId);
          if (!bank) return;
          const pendingQuestions = bank.questions.map(question => question.id === questionId ? { ...question, draftAnswer: draft } : question);
          await saveQuestionBank({ ...bank, questions: pendingQuestions, updatedAt: new Date().toISOString() });
        }).catch(() => { setToast("作答已保留，但暂时没有写入题库；请先导出学习记录备份。⚠️"); });
        setQuestionBanks(banks => banks.map(bank => bank.id === bankId ? { ...bank, questions: bank.questions.map(question => question.id === questionId ? { ...question, draftAnswer: draft } : question) } : bank));
      }
      goNextQuestion();
      setToast(currentIndex < sessionQuestions.length - 1 ? "✍️ 已锁定并进入下一题；在答题卡补答案后自动判分。" : "✍️ 本轮最后一题已锁定；打开答题卡补答案后自动判分。");
      return;
    }
    const result = [...choices].sort().join("") === [...current.answer].sort().join("") ? "correct" : "wrong";
    const shouldAdvance = sessionStudyMode === "standard" && (advanceAfterCorrect || settings.autoNext) && result === "correct";
    // Reveal feedback immediately; durable storage is asynchronous and must
    // never block the current question's correct/wrong state.
    setSubmitted(true);
    if (isolatedReviewSession) setReviewProgress((value) => ({ ...value, [current.id]: result as "correct" | "wrong" }));
    if (sessionScope === "favorite") {
      const previousStars = Math.max(1, favoriteStars[current.id] ?? 1);
      const nextStars = result === "wrong" ? Math.min(99, previousStars + 1) : Math.max(1, previousStars - 1);
      const nextFavorites = favorites.includes(current.id) ? favorites : [...favorites, current.id];
      const nextLedger = stampLearningRecord(recordLedger, current.id, { favorite: true, favoriteStars: nextStars });
      persistLearningRecords({ progress, firstProgress, favorites: nextFavorites, favoriteStars: { ...favoriteStars, [current.id]: nextStars }, notes, ledger: nextLedger });
      setToast(result === "wrong" ? `本题精选星级升至 ${nextStars} 星 ★` : `本题精选星级降至 ${nextStars} 星，仍保留精选 ★`);
      if (shouldAdvance) scheduleNextQuestion();
      return;
    }
    const nextProgress = { ...progress, [current.id]: result as "correct" | "wrong" };
    const nextFirstProgress = firstProgress[current.id]
      ? firstProgress
      : { ...firstProgress, [current.id]: result as "correct" | "wrong" };
    const shouldFavorite = result === "wrong" && (sessionScope === "wrong" || settings.autoFavoriteWrong) && !favorites.includes(current.id);
    const lowerReviewStars = sessionScope === "wrong" && result === "correct" && favorites.includes(current.id);
    const nextFavorites = shouldFavorite ? [...favorites, current.id] : favorites;
    // Wrong-question review also strengthens an existing Featured question.
    // A newly featured mistake starts at one star; ordinary practice is unchanged.
    const raiseReviewStars = sessionScope === "wrong" && result === "wrong" && favorites.includes(current.id);
    const nextStars = raiseReviewStars ? Math.min(99, Math.max(1, favoriteStars[current.id] ?? 1) + 1)
      : lowerReviewStars ? Math.max(1, (favoriteStars[current.id] ?? 1) - 1) : 1;
    const nextFavoriteStars = { ...favoriteStars };
    if (raiseReviewStars || lowerReviewStars || shouldFavorite) nextFavoriteStars[current.id] = nextStars;
    const nextLedger = stampLearningRecord(recordLedger, current.id, {
      progress: result,
      ...(!firstProgress[current.id] ? { firstProgress: result } : {}),
      ...(shouldFavorite || lowerReviewStars ? { favorite: true } : {}),
      ...(raiseReviewStars || lowerReviewStars || shouldFavorite ? { favoriteStars: nextStars } : {}),
    });
    persistLearningRecords({ progress: nextProgress, firstProgress: nextFirstProgress, favorites: nextFavorites, favoriteStars: nextFavoriteStars, notes, ledger: nextLedger });
    if (raiseReviewStars) setToast(`再次做错，本题精选星级升至 ${nextStars} 星 ★`);
    if (lowerReviewStars) setToast(`答对降为 ${nextStars} 星，仍保留精选 ★`);
    if (shouldAdvance) scheduleNextQuestion();
  }

  function toggleFavorite() {
    if (!current) return;
    const next = isFavorite ? favorites.filter((id) => id !== current.id) : [...favorites, current.id];
    const nextStars = isFavorite ? 0 : 1;
    const nextFavoriteStars = { ...favoriteStars };
    if (isFavorite) delete nextFavoriteStars[current.id];
    else nextFavoriteStars[current.id] = 1;
    const nextLedger = stampLearningRecord(recordLedger, current.id, { favorite: !isFavorite, favoriteStars: nextStars });
    persistLearningRecords({ progress, firstProgress, favorites: next, favoriteStars: nextFavoriteStars, notes, ledger: nextLedger });
  }

  function updateNote(value: string) {
    if (!current) return;
    const next = { ...notes };
    if (value) next[current.id] = value;
    else delete next[current.id];
    const nextLedger = stampLearningRecord(recordLedger, current.id, { note: value || null });
    persistLearningRecords({ progress, firstProgress, favorites, notes: next, ledger: nextLedger });
  }

  async function askAi(mode: AiMode) {
    if (!current) return;
    setAiMode(mode);
    if (!submitted) return;
    if (mode === "pitfall") return;
    if (aiTexts[mode] || (mode === "summary" && current.aiExplanation?.trim())) return;
    setAiLoading(true);
    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-elapse-account-id": account?.id ?? "" },
        body: JSON.stringify({ question: independentQuestionContext(current), mode }),
      });
      const result = await response.json() as { explanation?: string; error?: string };
      if (!response.ok || !result.explanation?.trim()) throw new Error(result.error || "AI 本次没有返回正文，请重试");
      setAiTexts((value) => ({ ...value, [mode]: result.explanation }));
    } catch (error) {
      setAiTexts((value) => { const next = { ...value }; delete next[mode]; return next; });
      setToast(error instanceof Error ? `${error.message} · 可点击重新生成` : "AI 请求失败，可点击重新生成");
    } finally {
      setAiLoading(false);
    }
  }

  function saveNickname(value: string) {
    const next = value.slice(0, 20);
    setNickname(next);
    localStorage.setItem("hongdou-nickname", next);
  }

  async function reloadComments(threadId = currentDiscussionId) {
    if (!threadId) return;
    const response = await fetch(`/api/comments?questionId=${encodeURIComponent(threadId)}`);
    const result = await response.json() as { comments?: SharedComment[]; error?: string };
    if (!response.ok) throw new Error(result.error || "暂时无法读取讨论");
    setComments((value) => ({ ...value, [threadId]: result.comments ?? [] }));
  }

  async function addComment(text: string, parentId?: string) {
    if (!account) {
      setShowAccount(true);
      throw new Error("登录同步身份后即可参与讨论");
    }
    const response = await fetch("/api/comments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questionId: currentDiscussionId, text, parentId }),
    });
    const result = await response.json() as { error?: string; message?: string };
    if (!response.ok) throw new Error(result.error || "评论发布失败");
    await reloadComments();
    setToast(result.message || "评论发布成功 ✨");
  }

  async function likeComment(id: string) {
    if (!account) {
      setShowAccount(true);
      throw new Error("登录后即可点赞");
    }
    const response = await fetch(`/api/comments/${encodeURIComponent(id)}/like`, { method: "POST" });
    const result = await response.json() as { error?: string; likes?: number };
    if (!response.ok) throw new Error(result.error || "点赞失败");
    setComments((value) => ({
      ...value,
      [currentDiscussionId]: (value[currentDiscussionId] ?? []).map((comment) => comment.id === id ? { ...comment, likes: result.likes ?? comment.likes } : comment),
    }));
  }

  async function reportComment(id: string) {
    if (!account) {
      setShowAccount(true);
      throw new Error("登录后即可举报");
    }
    const response = await fetch(`/api/comments/${encodeURIComponent(id)}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason: "内容不当" }),
    });
    const result = await response.json() as { error?: string; message?: string };
    if (!response.ok) throw new Error(result.error || "举报失败");
    setToast(result.message || "已收到举报");
  }

  async function deleteComment(id: string) {
    const response = await fetch(`/api/comments/${encodeURIComponent(id)}`, { method: "DELETE" });
    const result = await response.json() as { error?: string };
    if (!response.ok) throw new Error(result.error || "删除失败");
    setComments((value) => ({ ...value, [currentDiscussionId]: (value[currentDiscussionId] ?? []).filter((comment) => comment.id !== id) }));
  }

  async function saveAiAsOriginalExplanation(text: string) {
    if (!current || current.explanation?.trim() || current.personalExplanation?.trim() || !text.trim()) return;
    await reviseCurrentQuestion({
      ...current,
      explanation: text.trim(),
      explanationSource: "AI 生成解析 · 手动保存",
    });
    setToast("AI 解析已写入原题解析，并保存到当前题库 ✨");
  }

  async function saveSourceExplanationExport(includeInExport: boolean) {
    if (!current || !submitted || !hasSourceExplanation(current)) return;
    const questionId = current.id;
    const owner = learningOwnerRef.current;
    try {
      await draftSaveQueueRef.current;
      const bank = activeBankId ? await loadQuestionBank(activeBankId) : null;
      if (activeBankId && !bank) throw new Error("当前题库无法写入");
      if (owner !== learningOwnerRef.current) return;
      const patch = (items: QuizQuestion[]) => items.map(q => q.id === questionId ? { ...q, personalExplanationExport: includeInExport } : q);
      const saved = await saveQuestionBank({
        ...(bank ?? { id: `revised-demo-${Date.now()}`, name: `${bankName}（已修订）`, importedAt: new Date().toISOString() }),
        questions: patch(bank?.questions ?? questions), updatedAt: new Date().toISOString(),
      }, !bank);
      if (owner !== learningOwnerRef.current) return;
      setQuestionBanks(banks => bank ? banks.map(b => b.id === saved.id ? saved : b) : [saved, ...banks]);
      if (!bank) { setActiveBankId(saved.id); setBankName(saved.name); }
      setQuestions(patch);
      setSessionQuestions(patch);
    } catch (error) {
      setToast(error instanceof Error ? `解析导出设置未保存：${error.message}` : "解析导出设置未保存，请重试");
    }
  }

  async function saveExternalExplanation(destination: "source" | "ai" | "note", text: string, includeInExport: boolean) {
    if (!current || !submitted || !text.trim()) return;
    if (destination === "note") {
      updateNote(appendAiToNote(notes[current.id] ?? "", current, "外部解析", text, includeInExport));
      setToast("已追加到本题 Markdown 笔记");
      return;
    }
    await draftSaveQueueRef.current;
    const bank = activeBankId ? await loadQuestionBank(activeBankId) : null;
    if (activeBankId && !bank) throw new Error("当前题库无法写入，请返回题库后重试");
    const field = destination === "source" ? "personalExplanation" : "aiExplanation";
    const exportField = destination === "source" ? "personalExplanationExport" : "aiExplanationExport";
    const patch = (items: QuizQuestion[]) => items.map(q => q.id === current.id ? { ...q, [field]: text.trim(), [exportField]: includeInExport } : q);
    const saved = await saveQuestionBank({
      ...(bank ?? { id: `revised-demo-${Date.now()}`, name: `${bankName}（已修订）`, importedAt: new Date().toISOString() }),
      questions: patch(bank?.questions ?? questions),
      updatedAt: new Date().toISOString(),
    }, true);
    setQuestionBanks(banks => bank ? banks.map(b => b.id === saved.id ? saved : b) : [saved, ...banks]);
    if (!bank) { setActiveBankId(saved.id); setBankName(saved.name); }
    setQuestions(saved.questions);
    setSessionQuestions(items => patch(items));
    setAiMode(destination === "source" ? "pitfall" : "summary");
    if (destination === "ai") setAiTexts(value => ({ ...value, summary: text.trim() }));
    setToast(destination === "source" ? "已保存到原题解析（个人整理，原文保留）" : "已保存到 AI 解析");
  }

  function updateImportReport(id: string, patch: Partial<ImportReport>) {
    setImportReports((reports) => reports.map((report) => report.id === id ? { ...report, ...patch } : report));
  }

  function cancelImport() {
    if (!importAbortRef.current || importAbortRef.current.signal.aborted) return;
    setImportState((state) => ({ ...state, phase: "正在取消导入", detail: "正在停止当前文件解析与 OCR，请稍候…" }));
    importAbortRef.current.abort();
  }

  function requestBankReplacement(existing: SavedQuestionBank, incoming: QuestionBankInput) {
    return new Promise<BankReplacementChoice>((resolve) => {
      bankReplacementResolverRef.current = resolve;
      setBankReplacementPrompt({ existing, incoming });
    });
  }

  function resolveBankReplacement(choice: BankReplacementChoice) {
    bankReplacementResolverRef.current?.(choice);
    bankReplacementResolverRef.current = null;
    setBankReplacementPrompt(null);
  }

  async function saveImportedBank(input: QuestionBankInput) {
    if (isFlashcardBank(input)) return saveQuestionBank({ ...input, id: undefined });
    const existing = input.id ? (await listQuestionBanks()).find((bank) => bank.id === input.id) : undefined;
    if (!existing) return saveActiveBank(input);
    const choice = await requestBankReplacement(existing, input);
    if (choice === "cancel") throw new DOMException("已取消替换同主键题库", "AbortError");
    if (choice === "replace") await resetSavedBankProgress(existing);
    const questions = choice === "preserve" ? preserveQuestionBankRecordIds(existing, input.questions) : input.questions;
    return saveActiveBank({ ...input, id: existing.id, questions });
  }

  async function importPavilionBank(input: QuestionBankInput, entry: PavilionQuestionBank, revision: string) {
    const owner = learningOwnerRef.current;
    const origin = normalizePavilionRevision({ id: entry.id, revision });
    if (!origin) throw new Error("藏经阁版本信息无效，请刷新后重试");
    const banks = await listQuestionBanks();
    if (owner !== learningOwnerRef.current) throw new Error("账号已切换，请重试");
    const tracked = banks.find(bank => bank.pavilion?.id === entry.id);
    if (tracked?.pavilion && Date.parse(tracked.pavilion.revision) >= Date.parse(origin.revision)) {
      setToast("已是这份题库的最新版本");
      return;
    }
    const legacy = !entry.own ? banks.find(bank => !bank.pavilion && latestPavilionEntry(bank, [entry])?.id === entry.id) : undefined;
    // Older copies have no publication ID. Require unchanged content before adopting one.
    const legacyMatches = legacy && preservePavilionRecordIds(legacy.questions, input.questions, () => "").filter(q => q.id).length;
    const existing = tracked ?? (legacy && legacyMatches && legacyMatches >= Math.ceil(Math.min(legacy.questions.length, input.questions.length) / 2) ? legacy : undefined);
    const id = existing?.id ?? `pavilion-${entry.id}`;
    let index = 0;
    const updated = preservePavilionRecordIds(existing?.questions ?? [], input.questions, () => `${id}:${Date.parse(origin.revision)}:${++index}`);
    const now = new Date().toISOString();
    const saved = await saveQuestionBank({ ...input, id, questions: updated, pavilion: origin, groupName: existing?.groupName ?? input.groupName,
      featured: existing?.featured, importedAt: existing?.importedAt ?? now, updatedAt: now }, !isFlashcardBank(input) && (!existing || existing.id === activeBankId));
    await refreshLocalQuestionBanks();
    setToast(existing ? `“${saved.name}”已更新，匹配题目的记录已保留。` : `“${saved.name}”已导入 📚`);
  }

  async function handleFiles(files: File[]) {
    if (!files.length || importBusy) return;
    const batch = files.map((file, index) => ({ file, id: `${Date.now()}-${index}-${file.name}` }));
    const initialReports: ImportReport[] = batch.map(({ file, id }) => ({ id, name: file.name, status: "waiting", detail: "等待导入" }));
    setImportBusy(true);
    setImportError("");
    setImportReports(initialReports);
    setAiFallbackFiles([]);
    setImportState({ phase: "准备批量导入", progress: 2, detail: `共 ${files.length} 个文件` });
    const fallbackFiles: AiFallbackFile[] = [];
    let successCount = 0;
    let failureCount = 0;
    let cancelled = false;
    const batchController = new AbortController();
    importAbortRef.current = batchController;

    for (let index = 0; index < batch.length; index += 1) {
      const { file, id } = batch[index];
      if (batchController.signal.aborted) {
        cancelled = true;
        break;
      }
      updateImportReport(id, { status: "processing", detail: `正在处理 ${index + 1} / ${batch.length}` });
      let acceptUpdates = true;
      const fileController = new AbortController();
      const cancelCurrentFile = () => fileController.abort();
      batchController.signal.addEventListener("abort", cancelCurrentFile, { once: true });
      try {
        let importedName = file.name.replace(/\.(doc|docx|pdf|json)$/i, "");
        let importedDescription = "";
        let importedGroupName = "";
        let importedSourceTitle = "";
        let importedEdition = "";
        let importedAuthor = "";
        let importedCopyrightNotice = "";
        let importedId: string | undefined;
        let importedQuestions: QuizQuestion[];
        let usedOcr = false;
        let answeredCount = 0;
        let pendingAnswerCount = 0;
        if (/\.json$/i.test(file.name)) {
          const rawJson = JSON.parse(await withImportTimeout(file.text(), 30_000, {
            signal: fileController.signal,
            onTimeout: () => fileController.abort(),
          })) as unknown;
          const ordinaryJson = !isMineruHybridJson(rawJson) && !isStandardQuestionBankJson(rawJson);
          const imported = isMineruHybridJson(rawJson)
            ? parseMineruHybridQuestionBank(rawJson, file.name)
            : parseSharedQuestionBankPackage(ordinaryJson ? convertOrdinaryQuestionBank(rawJson, file.name) : rawJson);
          const answerOnly306Companion = !isMineruHybridJson(rawJson)
            && imported.questions.length >= 100
            && imported.questions.every((question) => !question.stem.trim())
            && imported.questions.some((question) => question.answer.length > 0 || question.explanation?.trim());
          if (answerOnly306Companion) {
            throw new Error("这是 306 答案解析包：请打开“西综 306 标准化工作台”，将真题原卷放在左侧、此 JSON 放在右侧，系统会按原题号合并题干、答案与解析。");
          }
          importedName = imported.name;
          importedId = "id" in imported && typeof imported.id === "string" ? imported.id : undefined;
          importedDescription = imported.description ?? "";
          importedGroupName = imported.groupName ?? "";
          importedSourceTitle = imported.sourceTitle ?? "";
          importedEdition = imported.edition ?? "";
          importedAuthor = imported.author ?? "";
          importedCopyrightNotice = imported.copyrightNotice ?? "";
          importedQuestions = imported.questions;
          answeredCount = importedQuestions.filter((question) => question.answer.length).length;
          pendingAnswerCount = importedQuestions.length - answeredCount;
          setImportState({
            phase: isMineruHybridJson(rawJson) ? "正在读取 MinerU JSON" : ordinaryJson ? "已识别普通题库 JSON" : "正在接收分享题库",
            progress: 82,
            detail: `[${index + 1}/${batch.length}] ${file.name}`,
          });
        } else {
          const result = await withImportTimeout(importQuestionFile(file, (update) => {
            if (acceptUpdates) setImportState({ ...update, detail: `[${index + 1}/${batch.length}] ${file.name} · ${update.detail}` });
          }, fileController.signal), 180_000, {
            signal: fileController.signal,
            onTimeout: () => fileController.abort(),
          });
          importedQuestions = result.questions;
          importedName = result.questions[0]?.category || importedName;
          usedOcr = result.usedOcr;
          answeredCount = result.answeredCount;
          pendingAnswerCount = result.pendingAnswerCount;
        }
        const saved = await saveImportedBank({
          id: importedId,
          name: importedName,
          description: importedDescription,
          sourceTitle: importedSourceTitle,
          edition: importedEdition,
          author: importedAuthor,
          copyrightNotice: importedCopyrightNotice,
          groupName: importedGroupName || suggestQuestionBankGroup(importedName, importedQuestions),
          questions: importedQuestions,
          importedAt: new Date().toISOString(),
        });
        setQuestions(saved.questions);
        setBankName(saved.name);
        setActiveBankId(saved.id);
        if (isFlashcardBank(saved)) { await refreshLocalQuestionBanks();setView("flashcards");setFlashcardId(null); }
        successCount += 1;
        updateImportReport(id, {
          status: "success",
          detail: `${saved.questions.length} 道客观题 · 答案 ${answeredCount}${pendingAnswerCount ? ` · 待答案 ${pendingAnswerCount}` : ""}${usedOcr ? " · OCR" : ""}`,
        });
      } catch (error) {
        if (batchController.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) {
          cancelled = true;
          updateImportReport(id, { status: "cancelled", detail: "已由你取消，未保存当前文件" });
          break;
        } else if (error instanceof QuestionRecognitionError && error.extractedText.trim()) {
          fallbackFiles.push({ id, fileName: error.fileName, extractedText: error.extractedText });
          updateImportReport(id, { status: "ai-ready", detail: "未识别出完整题目；请下载提取文字 JSON，交给 AI 整理后再导入" });
        } else {
          failureCount += 1;
          updateImportReport(id, { status: "failed", detail: error instanceof Error ? error.message : "导入失败，请检查文件" });
        }
      } finally {
        acceptUpdates = false;
        batchController.signal.removeEventListener("abort", cancelCurrentFile);
      }
    }

    if (cancelled) {
      setImportReports((reports) => reports.map((report) => report.status === "waiting" ? { ...report, status: "cancelled", detail: "批量导入已取消，未开始处理" } : report));
    }
    setQuestionBanks(await listQuestionBanks().catch(() => questionBanks));
    setImportState(cancelled
      ? { phase: "导入已取消", progress: 100, detail: `已保留成功导入的 ${successCount} 个文件，其余文件未继续处理` }
      : { phase: "批量导入完成", progress: 100, detail: `成功 ${successCount} 个 · 待整理 ${fallbackFiles.length} 个 · 失败 ${failureCount} 个` });
    setImportError(cancelled ? "本次导入已安全取消；当前正在处理的文件没有写入题库。" : failureCount ? `${failureCount} 个文件导入失败或超时，请查看下方明细后重试。` : "");
    setImportBusy(false);
    importAbortRef.current = null;
    if (successCount) {
      setToast(`${successCount} 份题库已就位 🎉 此刻就是新起点，题海有岸，胜利正在装进口袋 🫘📚🏆✨`);
    }
    if (fallbackFiles.length && !cancelled) setAiFallbackFiles(fallbackFiles);
  }

  function downloadAiSource(file: AiFallbackFile) {
    downloadAiSourcePackage(file.fileName, file.extractedText);
  }

  async function saveDocumentWorkbenchResult(fileName: string, questions: QuizQuestion[]) {
    const name = fileName.replace(/\.(doc|docx|pdf)$/i, "");
    const saved = await saveImportedBank({ name, groupName: suggestQuestionBankGroup(name, questions), questions, importedAt: new Date().toISOString() });
    setQuestions(saved.questions);
    setBankName(saved.name);
    setActiveBankId(saved.id);
    setQuestionBanks(await listQuestionBanks());
    setToast(`${saved.questions.length} 道题已保存，请抽查题干、选项与答案。`);
  }

  async function saveMineruWorkbenchResult(bank: MinerUQuestionBank) {
    const saved = await saveActiveBank({
      ...bank,
      name: bank.name.trim(),
      groupName: bank.groupName.trim() || suggestQuestionBankGroup(bank.name, bank.questions),
      importedAt: new Date().toISOString(),
    });
    setQuestions(saved.questions);
    setBankName(saved.name);
    setActiveBankId(saved.id);
    setQuestionBanks(await listQuestionBanks());
    setShowMineruWorkbench(false);
    const pending = saved.questions.filter((question) => !question.answer.length).length;
    setToast(`MinerU 工作台已保存 ${saved.questions.length} 道题${pending ? ` · ${pending} 题待答案` : " · 答案已关联"} ✨`);
  }

  async function save306WorkbenchResult(name: string, questions: QuizQuestion[], report: Western306ImportReport) {
    const counts = report.typeCounts ?? {};
    const description = [
      `西医综合 306 标准化题库${report.examYear ? ` · ${report.examYear}` : ""}`,
      "版式：2017 年起现代卷 A/B/X（A-D 四选项）",
      `已识别 ${questions.length}${report.expectedQuestionCount ? `/${report.expectedQuestionCount}` : ""} 题`,
      `A ${counts.A ?? 0} · B ${counts.B ?? 0} · X ${counts.X ?? 0}`,
      `已关联答案 ${report.answeredCount ?? 0} 题 · 待答案 ${report.pendingAnswerCount ?? 0} 题`,
    ].join("；");
    const saved = await saveActiveBank({
      name,
      description,
      groupName: report.suggestedGroupName || "考研西综306",
      questions,
      importedAt: new Date().toISOString(),
    });
    setQuestions(saved.questions);
    setBankName(saved.name);
    setActiveBankId(saved.id);
    setQuestionBanks(await listQuestionBanks());
    setShow306Workbench(false);
    if ((report.pendingAnswerCount ?? 0) > 0) setAnswerTargetBank(saved);
    setToast(`306 标准化完成：保留 ${saved.questions.length} 道有效题${report.missingSourceNumbers?.length ? `，仍缺 ${report.missingSourceNumbers.length} 题` : ""}。`);
  }

  async function mergeAnswerFile(bank: SavedQuestionBank, file: File, onUpdate: (update: ImportUpdate) => void) {
    const controller = new AbortController();
    const extracted = await withImportTimeout(extractQuestionFileText(file, onUpdate, controller.signal), 8 * 60_000, {
      signal: controller.signal,
      onTimeout: () => controller.abort(),
    });
    onUpdate({ phase: "AI 关联答案", progress: 72, detail: "正在按原题号匹配答案、解析与题目" });
    const response = await fetch("/api/import-answers", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-elapse-account-id": account?.id ?? "" },
      signal: controller.signal,
      body: JSON.stringify({
        fileName: file.name,
        text: extracted.text.slice(0, 480_000),
        questions: bank.questions.map((question) => ({
          id: question.id,
          sourceNumber: question.sourceNumber,
          category: question.category,
          stem: question.stem,
          options: question.options,
          questionType: question.questionType,
        })),
      }),
    });
    const result = await response.json() as {
      answers?: Array<{ sourceNumber: string; answer: string[]; explanation?: string; answerSource?: string }>;
      error?: string;
    };
    if (!response.ok || !result.answers?.length) throw new Error(result.error || "没有找到可关联的答案");
    const patches = new Map(result.answers.map((answer) => [answer.sourceNumber, answer]));
    let checkedDrafts = 0;
    const latest = normalizeLearningRecords(latestRecordsRef.current);
    const nextProgress = { ...latest.progress };
    const nextFirstProgress = { ...latest.firstProgress };
    let nextLedger = { ...latest.ledger };
    const mergedQuestions = bank.questions.map((question) => {
      const patch = patches.get(question.sourceNumber);
      if (!patch) return question;
      const updated = {
        ...question,
        answer: patch.answer,
        answerPending: false,
        explanation: patch.explanation || question.explanation,
        answerSource: patch.answerSource || question.answerSource || file.name,
      };
      if (question.draftAnswer?.length) {
        const status = [...question.draftAnswer].sort().join("") === [...patch.answer].sort().join("") ? "correct" : "wrong";
        nextProgress[question.id] = status;
        if (!nextFirstProgress[question.id]) nextFirstProgress[question.id] = status;
        nextLedger = stampLearningRecord(nextLedger, question.id, {
          progress: status,
          ...(!firstProgress[question.id] ? { firstProgress: status } : {}),
        });
        checkedDrafts += 1;
      }
      return updated;
    });
    const saved = await saveQuestionBank({
      ...bank,
      questions: mergedQuestions,
      description: `${bank.description}\n答案已于 ${new Date().toLocaleDateString("zh-CN")} 从“${file.name}”关联。`.trim(),
      updatedAt: new Date().toISOString(),
    }, true);
    persistLearningRecords({ ...latest, progress: nextProgress, firstProgress: nextFirstProgress, ledger: nextLedger });
    setQuestionBanks((banks) => banks.map((candidate) => candidate.id === saved.id ? saved : candidate));
    if (activeBankId === saved.id) {
      setQuestions(saved.questions);
      setBankName(saved.name);
      const replacements = new Map(saved.questions.map(question => [question.id, question]));
      const retainedCurrent = replaceSessionQuestions(sessionQuestions.map(question => replacements.get(question.id) ?? question));
      if (retainedCurrent && current && nextProgress[current.id] && replacements.get(current.id)?.answer.length) {
        setSubmitted(true);
        setRevealedAnswers(ids => ids.includes(current.id) ? ids : [...ids, current.id]);
      }
    }
    onUpdate({ phase: "答案导入完成", progress: 100, detail: `已关联 ${result.answers.length} 题${checkedDrafts ? `，并核对 ${checkedDrafts} 份测试作答` : ""}` });
    setToast(`答案已关联 ${result.answers.length} 题${checkedDrafts ? `，${checkedDrafts} 份测试作答已自动判定` : ""} ✅`);
    return { matched: result.answers.length, checkedDrafts, remaining: saved.questions.filter((question) => !question.answer.length).length };
  }

  async function restoreDemoBank() {
    await clearActiveBank();
    setQuestions(questionBank as QuizQuestion[]);
    setBankName("演示题库");
    setActiveBankId(null);
    setToast("已恢复演示题库，随时可以重新出发");
  }

  async function selectQuestionBank(id: string, destination: View = "home") {
    const navigation = ++bankNavigationRef.current;
    try {
      const bank = await activateQuestionBank(id);
      if (navigation !== bankNavigationRef.current) return;
      setQuestions(bank.questions);
      setBankName(bank.name);
      setActiveBankId(bank.id);
      setView(destination);
    } catch (error) {
      setToast(error instanceof Error ? error.message : "暂时无法切换题库");
    }
  }

  async function updateSavedBankDetails(id: string, details: { name: string; description: string; sourceTitle: string; edition: string; author: string; copyrightNotice: string; groupName: string }) {
    const updated = await updateQuestionBankDetails(id, details);
    setQuestionBanks((banks) => banks.map((bank) => bank.id === id ? updated : bank));
    if (activeBankId === id) setBankName(updated.name);
    setToast(`“${updated.name}”的题库信息已保存 ✍️📚`);
  }

  async function toggleSavedBankFeatured(id: string, featured: boolean) {
    const updated = await updateQuestionBankDetails(id, { featured });
    setQuestionBanks((banks) => banks.map((bank) => bank.id === id ? updated : bank));
    setToast(featured ? `“${updated.name}”已加入精选试卷 ⭐✨` : `“${updated.name}”已移出精选试卷`);
  }

  async function reviseCurrentQuestion(revision: QuizQuestion, children: QuizQuestion[] = [], labels?: OptionLabelMap) {
    await draftSaveQueueRef.current;
    const optionLabels = new Set(revision.options.map((option) => option.label.toUpperCase()));
    const revisedAnswer = [...new Set(revision.answer.map((label) => label.toUpperCase()))]
      .filter((label) => optionLabels.has(label));
    const revisedQuestion: QuizQuestion = {
      ...revision,
      stem: revision.stem.trim(),
      options: revision.options.map((option) => ({ ...option, text: option.text.trim() })),
      answer: revisedAnswer,
      answerPending: revisedAnswer.length === 0,
      multiple: revision.questionType === "X" || revisedAnswer.length > 1,
    };
    const replaceQuestion = (items: QuizQuestion[]) => {
      const revised = reviseSharedCase(items, revisedQuestion, children);
      const original = items.find(q => q.id === revisedQuestion.id);
      return original && original.category !== revisedQuestion.category
        ? moveQuestionChapter(revised.map(q => q.id === revisedQuestion.id ? { ...q, category: original.category } : q), revisedQuestion.id, revisedQuestion.category)
        : revised;
    };
    const nextQuestions = replaceQuestion(questions);
    let saved: SavedQuestionBank;

    if (activeBankId) {
      const bank = questionBanks.find((candidate) => candidate.id === activeBankId);
      if (!bank) throw new Error("当前题库暂时无法写入，请返回“我的题库”后重试");
      saved = await saveQuestionBank({
        ...bank,
        questions: replaceQuestion(bank.questions),
        updatedAt: new Date().toISOString(),
      }, true);
      setQuestionBanks((banks) => banks.map((candidate) => candidate.id === saved.id ? saved : candidate));
    } else {
      saved = await saveQuestionBank({
        id: `revised-demo-${Date.now()}`,
        name: `${bankName}（已修订）`,
        description: "由演示题库在刷题过程中修订并保存。",
        questions: nextQuestions,
        importedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }, true);
      setActiveBankId(saved.id);
      setBankName(saved.name);
      setQuestionBanks((banks) => [saved, ...banks.filter((candidate) => candidate.id !== saved.id)]);
    }

    setQuestions(saved.questions);
    const chapterChanged = questions.find(q => q.id === revisedQuestion.id)?.category !== revisedQuestion.category;
    const retainedCurrent = replaceSessionQuestions(orderEditedSession(sessionQuestions, saved.questions, chapterChanged && sessionSequential && !sessionIsExam));
    setAiTexts({});

    const id = revisedQuestion.id;
    const remap = (items: string[]) => labels ? remapOptionLabels(items, labels) : items;
    const previousSelection = remap(answerSelections[id] ?? (!isolatedReviewSession ? selected : []));
    const latest = normalizeLearningRecords(latestRecordsRef.current);
    let nextLedger = latest.ledger;
    let nextProgress = latest.progress;
    let nextNotes = latest.notes;
    if (labels) {
      const updateSelections = (items: Record<string, string[]>) => id in items ? { ...items, [id]: remap(items[id]) } : items;
      if (retainedCurrent) setSelected(remap);
      setAnswerSelections(updateSelections);
      setReviewSelections(updateSelections);
      setExcludedOptions(updateSelections);
      if (latest.notes[id]) {
        const note = remapOptionAnnotations(latest.notes[id], labels);
        if (note !== latest.notes[id]) {
          nextNotes = { ...latest.notes, [id]: note };
          nextLedger = stampLearningRecord(nextLedger, id, { note });
        }
      }
    }
    if ((!isolatedReviewSession || Boolean(latest.progress[id])) && sessionStudyMode !== "memorize" && submitted && revisedAnswer.length && previousSelection.length) {
      const revisedResult = [...previousSelection].sort().join("") === [...revisedAnswer].sort().join("") ? "correct" : "wrong";
      if (latest.progress[id] !== revisedResult) {
        nextProgress = { ...latest.progress, [id]: revisedResult };
        nextLedger = stampLearningRecord(nextLedger, id, { progress: revisedResult });
      }
    }
    if (nextLedger !== latest.ledger) persistLearningRecords({ ...latest, progress: nextProgress, notes: nextNotes, ledger: nextLedger });

    setToast("题目修订已保存 ✏️✨ 当前题库、多端同步与后续分享都会使用这个版本。");
  }

  async function saveBatchAnswerEntries(entries: BatchAnswerEntry[]) {
    const lockedSelections = { ...answerSelections, ...reviewSelections, ...(current && selected.length ? { [current.id]: [...selected] } : {}) };
    await draftSaveQueueRef.current;
    const bank = activeBankId ? await loadQuestionBank(activeBankId) : undefined;
    const sourceQuestions = bank?.questions ?? questions;
    const pendingTargets = new Set(pendingAnswerQuestions(sourceQuestions).map(question => question.id));
    const pendingEntries = entries.filter(entry => pendingTargets.has(entry.questionId));
    const applied = applyBatchAnswers(sourceQuestions, pendingEntries);
    if (!applied.updatedCount) throw new Error("本组题目还没有可保存的有效答案");

    let saved: SavedQuestionBank;
    if (bank) {
      saved = await saveQuestionBank({ ...bank, questions: applied.questions, updatedAt: new Date().toISOString() }, true);
      setQuestionBanks((banks) => banks.map((candidate) => candidate.id === saved.id ? saved : candidate));
    } else {
      saved = await saveQuestionBank({
        id: `answered-demo-${Date.now()}`,
        name: `${bankName}（已补答案）`,
        description: "由演示题库在答题卡中批量补录标准答案并保存。",
        questions: applied.questions,
        importedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }, true);
      setActiveBankId(saved.id);
      setBankName(saved.name);
      setQuestionBanks((banks) => [saved, ...banks.filter((candidate) => candidate.id !== saved.id)]);
    }

    const replacement = new Map(saved.questions.map((question) => [question.id, question]));
    setQuestions(saved.questions);
    const retainedCurrent = replaceSessionQuestions(sessionQuestions.map(question => replacement.get(question.id) ?? question));

    const latest = normalizeLearningRecords(latestRecordsRef.current);
    const nextProgress = { ...latest.progress };
    const nextFirstProgress = { ...latest.firstProgress };
    let nextLedger = { ...latest.ledger };
    let checkedDrafts = 0;
    for (const entry of pendingEntries) {
      const question = replacement.get(entry.questionId);
      const draft = lockedSelections[entry.questionId] ?? question?.draftAnswer ?? [];
      if (!question?.answer.length || !draft.length) continue;
      const status = [...draft].sort().join("") === [...question.answer].sort().join("") ? "correct" : "wrong";
      nextProgress[question.id] = status;
      const firstWasMissing = !nextFirstProgress[question.id];
      if (firstWasMissing) nextFirstProgress[question.id] = status;
      nextLedger = stampLearningRecord(nextLedger, question.id, {
        progress: status,
        ...(firstWasMissing ? { firstProgress: status } : {}),
      });
      checkedDrafts += 1;
      if (isolatedReviewSession) setReviewProgress(value => ({ ...value, [question.id]: status }));
      if (retainedCurrent && current?.id === question.id) {
        setSelected([...draft]);
        setSubmitted(true);
        setRevealedAnswers(ids => ids.includes(question.id) ? ids : [...ids, question.id]);
      }
    }
    if (checkedDrafts) persistLearningRecords({ ...latest, progress: nextProgress, firstProgress: nextFirstProgress, ledger: nextLedger });
    setToast(`已补录 ${applied.updatedCount} 题答案${checkedDrafts ? `，并核对 ${checkedDrafts} 份先前作答` : ""} ✅`);
  }

  async function insertQuestionAfterCurrent(afterQuestionId: string, draft: QuizQuestion) {
    const baseQuestions = activeBankId
      ? questionBanks.find((candidate) => candidate.id === activeBankId)?.questions
      : questions;
    if (!baseQuestions) throw new Error("当前题库暂时无法写入，请返回“我的题库”后重试");
    const result = insertQuestionAfter(baseQuestions, afterQuestionId, draft);
    let saved: SavedQuestionBank;
    if (activeBankId) {
      const bank = questionBanks.find((candidate) => candidate.id === activeBankId);
      if (!bank) throw new Error("当前题库暂时无法写入，请返回“我的题库”后重试");
      saved = await saveQuestionBank({ ...bank, questions: result.questions, updatedAt: new Date().toISOString() }, true);
      setQuestionBanks((banks) => banks.map((candidate) => candidate.id === saved.id ? saved : candidate));
    } else {
      saved = await saveQuestionBank({
        id: `expanded-demo-${Date.now()}`,
        name: `${bankName}（已补题）`,
        description: "由演示题库在刷题过程中手动补充题目并保存。",
        questions: result.questions,
        importedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }, true);
      setActiveBankId(saved.id);
      setBankName(saved.name);
      setQuestionBanks((banks) => [saved, ...banks.filter((candidate) => candidate.id !== saved.id)]);
    }
    const savedById = new Map(saved.questions.map((question) => [question.id, question]));
    setQuestions(saved.questions);
    const updated = sessionQuestions.map(question => savedById.get(question.id) ?? question);
    const currentSessionIndex = updated.findIndex(question => question.id === afterQuestionId);
    if (currentSessionIndex >= 0) updated.splice(currentSessionIndex + 1, 0, savedById.get(result.inserted.id) ?? result.inserted);
    replaceSessionQuestions(updated);
    setToast(`新题已插入为原题号 ${result.inserted.sourceNumber}，后续连续题号已自动顺延 ➕📚`);
  }

  async function deleteCurrentQuestion(questionId: string) {
    const baseQuestions = activeBankId
      ? questionBanks.find((candidate) => candidate.id === activeBankId)?.questions
      : questions;
    if (!baseQuestions) throw new Error("当前题库暂时无法写入，请返回“我的题库”后重试");
    const result = deleteQuestionAndRenumber(baseQuestions, questionId);
    let saved: SavedQuestionBank;
    if (activeBankId) {
      const bank = questionBanks.find((candidate) => candidate.id === activeBankId);
      if (!bank) throw new Error("当前题库暂时无法写入，请返回“我的题库”后重试");
      saved = await saveQuestionBank({ ...bank, questions: result.questions, updatedAt: new Date().toISOString() }, true);
      setQuestionBanks((banks) => banks.map((candidate) => candidate.id === saved.id ? saved : candidate));
    } else {
      saved = await saveQuestionBank({
        id: `trimmed-demo-${Date.now()}`,
        name: `${bankName}（已删题）`,
        description: "由演示题库在刷题过程中删除题目并保存。",
        questions: result.questions,
        importedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }, true);
      setActiveBankId(saved.id);
      setBankName(saved.name);
      setQuestionBanks((banks) => [saved, ...banks.filter((candidate) => candidate.id !== saved.id)]);
    }

    const savedById = new Map(saved.questions.map((question) => [question.id, question]));
    const nextSession = sessionQuestions
      .filter((question) => question.id !== questionId)
      .map((question) => savedById.get(question.id) ?? question);
    const nextIndex = Math.min(currentIndex, Math.max(0, nextSession.length - 1));
    const nextCurrent = nextSession[nextIndex];
    setQuestions(saved.questions);
    setSessionQuestions(nextSession);
    setCurrentIndex(nextIndex);
    setSelected(nextCurrent ? [...(answerSelections[nextCurrent.id] ?? nextCurrent.draftAnswer ?? [])] : []);
    setSubmitted(Boolean(nextCurrent && settings.showAnswerOnReturn && progress[nextCurrent.id]));
    setAiTexts({});
    setRevealedAnswers((ids) => ids.filter((id) => id !== questionId));
    setExcludedOptions((items) => Object.fromEntries(Object.entries(items).filter(([id]) => id !== questionId)));
    setAnswerSelections((items) => Object.fromEntries(Object.entries(items).filter(([id]) => id !== questionId)));

    const nextProgress = { ...progress };
    const nextFirstProgress = { ...firstProgress };
    const nextNotes = { ...notes };
    const nextLedger = { ...recordLedger };
    delete nextProgress[questionId];
    delete nextFirstProgress[questionId];
    delete nextNotes[questionId];
    delete nextLedger[questionId];
    persistLearningRecords({
      progress: nextProgress,
      firstProgress: nextFirstProgress,
      favorites: favorites.filter((id) => id !== questionId),
      notes: nextNotes,
      killed: killedQuestions.filter((id) => id !== questionId),
      ledger: nextLedger,
    });
    setToast(`原题号 ${result.deleted.sourceNumber} 已删除，连续题号与学习记录已同步整理 🗑️📚`);
  }

  async function deleteKilledQuestions() {
    const bank = questionBanks.find(item => item.id === activeBankId);
    if (!bank) throw new Error("请先导入并打开一份题库，再清理已斩题。");
    const result = removeMarkedQuestions(bank.questions, killedQuestions);
    if (!result.deleted.length) throw new Error("当前题库没有已斩题。");
    const saved = await saveQuestionBank({ ...bank, questions: result.questions, updatedAt: new Date().toISOString() }, true);
    const removed = new Set(result.deleted.map(question => question.id));
    setQuestionBanks(banks => banks.map(item => item.id === saved.id ? saved : item));
    setQuestions(saved.questions);
    const nextSession = sessionQuestions.filter(question => !removed.has(question.id));
    setSessionQuestions(nextSession);
    setCurrentIndex(0); setSelected([]); setSubmitted(false); setAiTexts({});
    if (!nextSession.length) setView("banks");
    setToast(`已清理 ${removed.size} 道已斩题 🗑️ 修订版将用于同步与分享。`);
  }

  async function removeSavedBank(id: string, archiveNotes = true) {
    const bank = questionBanks.find(item => item.id === id);
    if (!bank) throw new Error("题库已不存在，请刷新后重试。");
    if (archiveNotes) {
      const records = normalizeLearningRecords(latestRecordsRef.current);
      const archive = await archiveBankNotes({ ...bank, questions: bank.questions.filter(question => !records.killed.includes(question.id)) }, records.notes, favorites);
      setNoteArchives(await listArchivedBankNotes());
      if (archive.questions.length) downloadBankNoteArchive(archive, killedQuestions);
    }
    await deleteQuestionBank(id);
    setQuestionBanks((banks) => banks.filter((bank) => bank.id !== id));
    if (activeBankId === id) await restoreDemoBank();
    if (account) await pushRemoteState();
    setToast(account ? "我的题库已删除并同步到其他设备；藏经阁公开副本不受影响 ☁️" : "我的题库已从本机移除；藏经阁公开副本不受影响");
  }

  async function resetSavedBankProgress(bank: SavedQuestionBank) {
    const questionIds = new Set(bank.questions.map((question) => question.id));
    setAnswerSelections((value) => Object.fromEntries(Object.entries(value).filter(([id]) => !questionIds.has(id))));
    const nextProgress = Object.fromEntries(Object.entries(progress).filter(([id]) => !questionIds.has(id))) as Progress;
    const nextFirstProgress = Object.fromEntries(Object.entries(firstProgress).filter(([id]) => !questionIds.has(id))) as Progress;
    const nextFavorites = favorites.filter((id) => !questionIds.has(id));
    const nextNotes = Object.fromEntries(Object.entries(notes).filter(([id]) => !questionIds.has(id)));
    const nextKilled = killedQuestions.filter((id) => !questionIds.has(id));
    const resetAt = Date.now();
    const nextLedger = { ...recordLedger };
    for (const questionId of questionIds) {
      nextLedger[questionId] = {
        ...nextLedger[questionId],
        progress: { value: null, updatedAt: resetAt },
        firstProgress: { value: null, updatedAt: resetAt },
        favorite: { value: false, updatedAt: resetAt },
        favoriteStars: { value: 0, updatedAt: resetAt },
        note: { value: null, updatedAt: resetAt },
        killed: { value: false, updatedAt: resetAt },
      };
    }
    persistLearningRecords({ progress: nextProgress, firstProgress: nextFirstProgress, favorites: nextFavorites, notes: nextNotes, killed: nextKilled, ledger: nextLedger });
    setToast(`“${bank.name}”的刷题记录已重置，题库本身仍然保留。`);
  }

  async function openSavedQuestion(bank: SavedQuestionBank, questionId: string) {
    if (isFlashcardBank(bank)) { setFlashcardId(bank.id);setView("flashcards");setShowSearch(false);setShowNotes(false);return; }
    const pool = filterPracticeQuestionTypes(bank.questions, settings.questionTypes);
    const index = pool.findIndex((question) => question.id === questionId);
    if (index < 0) {
      if (settings.questionTypes !== "all" && bank.questions.some(question => question.id === questionId)) setToast("这道题不在当前题型范围内，可在练习设置切换为「全部题型」。");
      return;
    }
    await selectQuestionBank(bank.id, "quiz");
    setSessionQuestions(pool);
    setSessionTypeScope(settings.questionTypes);
    setSessionStudyMode("standard");
    setSessionScope("all");
    setSessionSequential(true);
    setSessionIsExam(false);
    setExamFinished(false);
    setRevealedAnswers([]);
    setCurrentIndex(index);
    setSelected([...(answerSelections[questionId] ?? pool[index].draftAnswer ?? [])]);
    setSubmitted(Boolean(settings.showAnswerOnReturn && progress[questionId]));
    setAiTexts({});
  }

  const resolvedDark = settings.themeMode === "auto" ? clockDark : settings.themeMode === "system" ? systemDark : settings.themeMode === "dark";
  const flashDeck = questionBanks.find(bank => bank.id === flashcardId && isFlashcardBank(bank));
  const sourceBankNames = useMemo(() => new Map(questionBanks.filter(bank => !isFlashcardBank(bank)).map(bank => [bank.id, bank.name])), [questionBanks]);
  const currentPublicationBank = learningMode !== "english" && view === "quiz" && !sessionIsExam ? activeBankId : view === "flashcards" ? flashDeck?.id : null;
  const publicationBank = questionBanks.find(bank => bank.id === currentPublicationBank);
  const publicationAccount = account?.id;
  useEffect(() => {
    if (!publicationBank || !publicationAccount) return;
    let cancelled = false;
    const check = async () => {
      const cached = pavilionCache.current;
      const fresh = cached?.accountId === publicationAccount && Date.now() - cached.at < 90_000;
      try {
        const entries = fresh && cached ? cached.entries : await fetchPublicPavilionEntries();
        if (cancelled) return;
        if (!fresh) pavilionCache.current = { accountId: publicationAccount, at: Date.now(), entries };
        const entry = newerPavilionEntry(publicationBank, entries);
        if (entry && !pavilionDismissed.current.has(`${publicationAccount}:${entry.id}:${entry.uploadedAt}`)) setPavilionUpdate({ bankId: publicationBank.id, entry });
      } catch { /* An unavailable public catalogue must not interrupt offline study. */ }
    };
    void check();
    window.addEventListener("focus", check);
    return () => { cancelled = true; window.removeEventListener("focus", check); };
  }, [publicationAccount, publicationBank]);
  function closePavilionUpdate(open: boolean) {
    if (!pavilionUpdate) return;
    const { entry } = pavilionUpdate;
    pavilionDismissed.current.add(`${publicationAccount}:${entry.id}:${entry.uploadedAt}`);
    setPavilionUpdate(null);
    if (open) { setPavilionTarget(entry.id); setView("bank-requests"); }
  }
  const saveFlashDeck = async (input: QuestionBankInput) => {
    const saved = await saveQuestionBank({...input,updatedAt:new Date().toISOString()});
    setQuestionBanks(banks=>[saved,...banks.filter(bank=>bank.id!==saved.id)]);
  };
  const flashNote = (id:string,text:string) => {
    const latest = normalizeLearningRecords(latestRecordsRef.current);
    persistLearningRecords({...latest,notes:{...latest.notes,[id]:text},ledger:stampLearningRecord(latest.ledger,id,{note:text||null})});
  };
  const flashStar = (id:string) => {
    const latest = normalizeLearningRecords(latestRecordsRef.current);const enabled=!latest.favorites.includes(id);
    persistLearningRecords({...latest,favorites:enabled?[...latest.favorites,id]:latest.favorites.filter(x=>x!==id),ledger:stampLearningRecord(latest.ledger,id,{favorite:enabled,favoriteStars:enabled?1:0})});
  };
  const flashSlash = (ids: string[], slashed: boolean) => {
    if (!flashDeck) return;
    const allowedIds = new Set(flashDeck.questions.map(card => card.id));
    const valid = new Set(ids.filter(id => allowedIds.has(id)));
    if (!valid.size) return;
    const latest = normalizeLearningRecords(latestRecordsRef.current);
    const killed = slashed ? [...new Set([...latest.killed, ...valid])] : latest.killed.filter(id => !valid.has(id));
    const updatedAt = Date.now();
    let ledger = latest.ledger;
    for (const id of valid) ledger = stampLearningRecord(ledger, id, { killed: slashed }, updatedAt);
    persistLearningRecords({ ...latest, killed, ledger });
  };
  const addFlashcard = async (question:QuizQuestion, content?:string) => {
    try {
      const card = questionFlashcard(question, content);
      const id = sourceFlashcardDeckId(activeBankId);
      const existing = questionBanks.find(bank=>bank.id===id);
      const sourceName = (activeBankId && sourceBankNames.get(activeBankId)) || bankName;
      await saveFlashDeck({...existing,id,name:existing?.name ?? `${sourceName} · 闪卡`,groupName:sourceName,sourceTitle:sourceName,questions:[...(existing?.questions.filter(q=>q.id!==card.id)??[]),card],importedAt:existing?.importedAt??new Date().toISOString()});
      if (notes[question.id]) flashNote(card.id,notes[question.id]);
      setToast("已加入唯快不破 ⚡ 同源题库自动归组，笔记已保留。");
    } catch(e) { setToast(e instanceof Error?e.message:"制作闪卡失败"); }
  };

  if (learningMode === "english") {
    return <main className={`product english-product ${resolvedDark ? "dark" : ""}`}><EnglishLearningView accountId={account?.id} onExit={() => switchLearningMode("medical")} /></main>;
  }

  return (
    <main lang={language} className={`product ${resolvedDark ? "dark" : ""}`}>
      {view === "flashcards" && flashDeck ? <FlashcardStudy defaultQuick={settings.confirmOnOptionClick} key={flashDeck.id} bank={flashDeck} notes={notes} favorites={favorites} slashedIds={killedIds} onSlash={flashSlash} accountId={account?.id} onNote={flashNote} onStar={flashStar} onSave={saveFlashDeck} onBack={() => setFlashcardId(null)} renderMarkdown={value => <MarkdownNotePreview value={value} />} /> : view === "leaderboard" ? <StudyLeaderboard language={language} loggedIn={Boolean(account)} onBack={() => setView("home")} onAccount={() => setShowAccount(true)} /> : view === "profile" ? <StudyProfile language={language} nickname={nickname} account={account} activity={activity} progress={progress} ledger={recordLedger} onBack={() => setView("home")} onAccount={() => setShowAccount(true)} /> : view === "home" ? (
        <HomeView
          bankName={bankName}
          questions={questions.length}
          answered={answered}
          wrong={wrong}
          noteCount={Object.values(notes).filter((note) => note.trim().length > 0).length}
          accuracy={accuracy}
          progress={homeProgress}
          examScore={examScore}
          onPractice={(custom, limit, proportionalExam) => openPractice(custom ? { ...custom, studyMode: "standard" } : undefined, limit, proportionalExam)}
          onImport={() => setShowImport(true)}
          onBanks={() => setView("banks")} onFlashcards={() => {setFlashcardId(null);setView("flashcards");}}
          onSearch={() => setShowSearch(true)}
          onNotes={() => setView("notes")}
          onProfile={() => setView("profile")}
          onLeaderboard={() => setView("leaderboard")}
          onCopyright={() => setView("copyright")}
          onToggleTheme={() => {
            const themeMode = nextTheme(settings.themeMode);
            saveSettings({ ...settings, themeMode, darkMode: themeMode === "dark" });
          }}
          themeMode={settings.themeMode}
          language={language}
          languageMode={languageMode}
          onLanguage={changeLanguage}
          onVault={() => setView("bank-requests")}
          darkMode={resolvedDark}
          account={account}
          syncStatus={syncStatus}
          syncing={manualSyncing}
          quote={homeQuotes[quoteIndex]}
          onAccount={() => setShowAccount(true)}
          onSync={() => pushRemoteState(true)}
          onEnglish={() => switchLearningMode("english")}
        />
      ) : (view === "banks" || view === "flashcards") ? (
        <QuestionBankPage key={`${account?.id ?? "guest"}:${view}`} visibilityKey={`${account?.id ?? "guest"}:${view}`} flashcards={view === "flashcards"} sourceBankNames={sourceBankNames}
          language={language}
          banks={questionBanks.filter(bank => view === "flashcards" ? isFlashcardBank(bank) : !isFlashcardBank(bank))}
          typeScope={settings.questionTypes}
          killedQuestions={killedQuestions}
          activeBankId={activeBankId}
          onHome={() => setView("home")}
          onImport={() => view === "flashcards" ? setFlashcardImport(true) : setShowImport(true)}
          onRequests={() => setView("bank-requests")}
          onImportAnswers={(bank) => setAnswerTargetBank(bank)}
          onSelect={async (id) => {if(view === "flashcards")setFlashcardId(id);else await selectQuestionBank(id,"home");}}
          onUpdate={updateSavedBankDetails}
          onGroupSaved={refreshLocalQuestionBanks}
          onToggleFeatured={toggleSavedBankFeatured}
          onDelete={removeSavedBank}
          onReset={resetSavedBankProgress}
          progress={progress}
          favorites={favorites}
          favoriteStars={favoriteStars}
          notes={notes}
        />
      ) : view === "bank-requests" ? (
        <QuestionBankVaultPage key={`${account?.id ?? "guest"}:${pavilionTarget ?? "all"}`} targetId={pavilionTarget} language={language} banks={questionBanks} account={account} onImport={importPavilionBank} onRequireLogin={() => setShowAccount(true)} onBack={() => { setPavilionTarget(null); setView("banks"); }} />
      ) : view === "notes" ? (
        <NotesPage language={language} killedQuestions={killedQuestions} archives={noteArchives} onDeleteArchive={async archive => {
          const owner = learningOwnerRef.current;
          await deleteArchivedBankNotes(archive, owner);
          const archives = await listArchivedBankNotes();
          if (owner === learningOwnerRef.current) setNoteArchives(archives);
        }} banks={searchableBanks} progress={progress} favorites={favorites} favoriteStars={favoriteStars} notes={notes} tagCatalog={settings.noteTags ?? []} onGroupNotes={(ids, tag) => {
          const clean = cleanNoteTag(tag);
          if (!clean) throw new Error("请输入分组名称");
          const latest = normalizeLearningRecords(latestRecordsRef.current);
          const nextNotes = { ...latest.notes };
          let ledger = latest.ledger;
          for (const id of ids) {
            const question = questionBanks.flatMap(bank => bank.questions).find(q => q.id === id) ?? questions.find(q => q.id === id);
            if (question && nextNotes[id]) {
              nextNotes[id] = appendTagToNote(nextNotes[id], clean, question);
              ledger = stampLearningRecord(ledger, id, { note: nextNotes[id] });
            }
          }
          persistLearningRecords({ ...latest, notes: nextNotes, ledger });
          saveSettings({ ...settings, noteTags: [...new Set([...(settings.noteTags ?? []), clean])] });
        }} onManageTag={manageNoteTag} onBack={() => setView("home")} onOpen={async (bank, questionId) => {
          if (bank.id === "__demo__") openQuestion(questionId);
          else await openSavedQuestion(bank, questionId);
        }} />
      ) : view === "copyright" ? (
        <CopyrightPage bankName={bankName} onHome={() => setView("home")} onRestoreDemo={restoreDemoBank} />
      ) : current ? (
        <QuizView
          language={language}
          killedQuestions={sessionIsExam ? [] : killedQuestions}
          chapterProgress={sessionIsExam ? reviewProgress : progress}
          bankName={bankName}
          bankQuestions={sessionIsExam ? sessionQuestions : bankStats.available}
          onOpenQuestion={sessionIsExam ? id => resetQuestion(sessionQuestions.findIndex(question => question.id === id)) : openQuestion}
          onSearchNotes={() => setShowNotes(true)}
          current={current}
          currentIndex={currentIndex}
          total={sessionQuestions.length}
          completed={sessionCompleted}
          accuracy={sessionAccuracy}
          examScore={sessionExamScore}
          selected={selected}
          excluded={excludedOptions[current.id] ?? []}
          submitted={submitted}
          studyMode={sessionStudyMode}
          mockExam={sessionIsExam}
          examFinished={examFinished}
          examStartedAt={examStartedAt}
          examFinishedAt={examFinishedAt}
          examDuration={sessionQuestions.some(q => q.examProfile === "western-medicine-306") ? 180 : 60}
          examPinned={examPins.includes(current.id)}
          onToggleExamPin={() => setExamPins(ids => ids.includes(current.id) ? ids.filter(id => id !== current.id) : [...ids, current.id])}
          mockExamSummary={sessionIsExam && examFinished ? gradeMockExam(sessionQuestions, reviewSelections) : undefined}
          result={displayedProgress[current.id]}
          killed={!sessionIsExam && killedIds.has(current.id)}
          relatedQuestions={currentGroupQuestions}
          relatedProgress={displayedProgress}
          favorite={isFavorite}
          favoriteStars={currentFavoriteStars}
          note={notes[current.id] ?? ""}
          aiMode={aiMode}
          aiTexts={aiTexts}
          aiLoading={aiLoading}
          account={account}
          comments={comments[currentDiscussionId] ?? []}
          mobilePanel={showMobilePanel}
          onHome={() => setView("home")}
          onToggleOption={toggleOption}
          onToggleAllOptions={toggleAllOptions}
          instantConfirm={instantConfirm}
          onExcludeOption={toggleExcludedOption}
          onSearch={() => setShowSearch(true)}
          onOpenRelated={(questionId) => {
            const index = sessionQuestions.findIndex((question) => question.id === questionId);
            if (index >= 0) resetQuestion(index, settings.showAnswerOnReturn);
          }}
          onUpdateKilled={updateKilledQuestions}
          onSubmit={submitAnswer}
          onPrevious={goPreviousQuestion}
          onNext={goNextQuestion}
          onFavorite={toggleFavorite}
          onAnswerSheet={() => setShowAnswerSheet(true)}
          onSettings={() => setShowSettings(true)}
          onNote={updateNote}
          onAi={askAi}
          onSaveAiExplanation={saveAiAsOriginalExplanation}
          onSourceExplanationExport={saveSourceExplanationExport}
          onSaveExternalExplanation={saveExternalExplanation}
          onComment={addComment}
          onLikeComment={likeComment}
          onReportComment={reportComment}
          onDeleteComment={deleteComment}
          onRequireLogin={() => setShowAccount(true)}
          onMobilePanel={() => setShowMobilePanel((value) => !value)}
          onFlashcard={(content) => {if(current)void addFlashcard(current,content);}} onEditQuestion={reviseCurrentQuestion}
          onAddQuestion={insertQuestionAfterCurrent}
          onDeleteQuestion={deleteCurrentQuestion}
          knownNoteTags={knownNoteTags}
        />
      ) : (
        <EmptySession onHome={() => setView("home")} />
      )}

      {showSettings && (
        <SettingsModal settings={settings} counts={scopeCounts} typeCounts={typeCounts} western306SubjectCounts={western306SubjectCounts} showWestern306Subjects={hasModernWestern306} onChange={saveSettings} onClose={() => setShowSettings(false)} onStart={() => buildSession()} />
      )}
      {showAnswerSheet && (
        <AnswerSheet questions={sessionQuestions} examPins={sessionIsExam ? examPins : undefined} progress={displayedProgress} favorites={sessionIsExam ? [] : favorites} favoriteStars={sessionIsExam ? {} : favoriteStars} notes={sessionIsExam && !examFinished ? {} : notes} killed={sessionIsExam ? [] : killedQuestions} answerSelections={displayedAnswerSelections} currentIndex={currentIndex} onBatchAnswers={sessionIsExam ? async () => { setToast("模拟考试内不修改题库答案"); } : saveBatchAnswerEntries} onDeleteKilled={sessionIsExam ? undefined : deleteKilledQuestions} onUpdateKilled={sessionIsExam ? () => { setToast("模拟考试不更改斩题记录"); } : updateKilledQuestions} onJump={(next) => { resetQuestion(next, settings.showAnswerOnReturn); setShowAnswerSheet(false); }} onClose={() => setShowAnswerSheet(false)} />
      )}
      {flashcardImport && <FlashcardImport onSave={async input => {await saveFlashDeck(input);setView("flashcards");setFlashcardId(null);}} onClose={() => setFlashcardImport(false)} onExtract={() => { setFlashcardImport(false); setDocumentInitialFile(null); setShowDocumentWorkbench(true); }} />}
      {showImport && (
        <ImportModal
          state={importState}
          busy={importBusy}
          error={importError}
          dragActive={dragActive}
          reports={importReports}
          fileRef={fileRef}
          onClose={() => setShowImport(false)}
          onFiles={handleFiles}
          onCancel={cancelImport}
          onDrag={setDragActive}
          aiSourceFiles={aiFallbackFiles}
          onExportAiSource={downloadAiSource}
          onDocuments={(file) => { setDocumentInitialFile(file ?? null); setShowImport(false); setShowDocumentWorkbench(true); }}
          onMineru={() => { setShowImport(false); setShowMineruWorkbench(true); }}
          onFlashcards={() => {setShowImport(false);setFlashcardImport(true);}} on306={() => { setShowImport(false); setShow306Workbench(true); }}
        />
      )}
      {showMineruWorkbench && <MinerUWorkbench onClose={() => setShowMineruWorkbench(false)} onSave={saveMineruWorkbenchResult} />}
      {showDocumentWorkbench && <DocumentImportWorkbench initialFile={documentInitialFile} onClose={() => { setShowDocumentWorkbench(false); setDocumentInitialFile(null); }} onSave={saveDocumentWorkbenchResult} />}
      {show306Workbench && <Western306Workbench onClose={() => setShow306Workbench(false)} onSave={save306WorkbenchResult} />}
      {answerTargetBank && <AnswerImportModal bank={answerTargetBank} onMerge={mergeAnswerFile} onClose={() => setAnswerTargetBank(null)} />}
      {showSearch && <SearchModal banks={searchableBanks} returnToQuiz={view === "quiz" && Boolean(current)} onOpen={async (bank, questionId) => { if (bank.id === "__demo__") openQuestion(questionId); else { await openSavedQuestion(bank, questionId); setShowSearch(false); } }} onClose={() => setShowSearch(false)} />}
      {showNotes && <NotesModal bankName={bankName} killedQuestions={killedQuestions} questions={questions} progress={progress} favorites={favorites} favoriteStars={favoriteStars} notes={notes} onOpen={openQuestion} onClose={() => setShowNotes(false)} />}
      {showAccount && <AccountModal account={account} syncStatus={syncStatus} syncFiles={syncFiles} syncing={manualSyncing} nickname={nickname} onClose={() => setShowAccount(false)} onAuthenticated={finishAuthentication} onNickname={user => { setAccount(user); saveNickname(user.nickname); }} onLogout={logoutAccount} onDelete={deleteAccount} onSync={() => pushRemoteState(true)} onExport={() => { void exportLearningRecord(); }} onImport={importLearningRecord} />}
      {bankReplacementPrompt && <BankReplacementModal prompt={bankReplacementPrompt} onChoose={resolveBankReplacement} />}
      {incomingBankShare && <IncomingBankShareModal share={incomingBankShare} onImport={() => void importIncomingBankShare()} onClose={clearIncomingBankShare} />}
      {publicationAccount && pavilionUpdate && pavilionUpdate.bankId === currentPublicationBank && <div className="modal-layer"><section className="bank-replacement-modal" role="dialog" aria-modal="true" aria-label="题库有新版本"><header><h2>题库有新版本</h2></header><p>《{pavilionUpdate.entry.name}》已更新。导入后，能匹配的题目会保留刷题进度、笔记和精选。未匹配的题目不会继承旧记录。</p><footer><button className="ghost-action" onClick={() => closePavilionUpdate(false)}>取消</button><button className="primary-action" onClick={() => closePavilionUpdate(true)}>前往藏经阁</button></footer></section></div>}
      {toast && <SuccessToast message={toast} onClose={() => setToast("")} />}
    </main>
  );
}

function Brand({ compact = false }: { compact?: boolean }) {
  return <div className={`brand ${compact ? "compact" : ""}`}><span className="brand-logo"><Image src="/hongdou-logo.png" alt="红豆生南国蛇形医学标识" width={48} height={48} priority /></span><div><strong>红豆生南国</strong></div></div>;
}

function HomeView({ language, languageMode, onLanguage, onVault, themeMode, bankName, questions, answered, wrong, noteCount, accuracy, progress, examScore, onPractice, onImport, onBanks, onSearch, onNotes, onProfile, onLeaderboard, onCopyright, onToggleTheme, darkMode, account, syncStatus, syncing, quote, onAccount, onSync, onEnglish, onFlashcards }: {
  language: UiLanguage; languageMode: UiLanguageMode; onLanguage: (mode: UiLanguageMode) => void; onVault: () => void; themeMode: ThemeMode;
  bankName: string; questions: number; answered: number; wrong: number; noteCount: number; accuracy: number; progress: number;
  examScore?: { earned: number; answeredMaximum: number; total: number };
  onFlashcards: () => void; onPractice: (custom?: Partial<Settings>, limit?: number, proportionalExam?: boolean) => void; onImport: () => void; onBanks: () => void; onSearch: () => void; onNotes: () => void;
  onLeaderboard: () => void; onProfile: () => void; onCopyright: () => void; onToggleTheme: () => void; darkMode: boolean;
  account: AccountSession | null; syncStatus: string; syncing: boolean; quote: (typeof homeQuotes)[number]; onAccount: () => void; onSync: () => void; onEnglish: () => void;
}) {
  const t = uiText(language);
  const copy = homeDetails[language];
  const themed = language === "zh-CN";
  const themeLabel = themeMode === "auto" ? automaticThemeNames[language] : themeMode === "system" ? t.system : themeMode === "dark" ? t.themeDark : t.themeLight;
  return <div className="home-shell">
    <aside className="home-sidebar">
      <Brand />
      <nav className="side-nav">
        <button className="active" aria-label={themed ? "桃花岛 首页" : t.home}><Home size={19} /><span className="wuxia-label">{themed ? "桃花岛" : t.home}</span></button>
        <button onClick={onBanks} aria-label={themed ? "四十二章经 我的题库" : t.banks}><Database size={19} /><span className="wuxia-label">{themed ? "四十二章经" : t.banks}</span></button>
        <button onClick={onFlashcards}><Zap size={19}/><span className="wuxia-label">{themed ? "唯快不破" : "Flashcards"}</span></button><button onClick={() => onPractice({ scope: "wrong" })} aria-label={themed ? "降龙十八斩 错题复盘" : t.wrong}><AlertCircle size={19} /><span className="wuxia-label">{themed ? "降龙十八斩" : t.wrong}</span>{wrong > 0 && <em>{wrong}</em>}</button>
        <button onClick={() => onPractice({ scope: "favorite" })} aria-label={themed ? "易筋精 精选题" : t.favorites}><Star size={19} /><span className="wuxia-label">{themed ? "易筋精" : t.favorites}</span></button>
        <button onClick={onNotes} aria-label={themed ? "葵花宝典 我的笔记" : t.notes}><NotebookPen size={19} /><span className="wuxia-label">{themed ? "葵花宝典" : t.notes}</span>{noteCount > 0 && <em>{noteCount}</em>}</button>
        <button onClick={onProfile}><UserRound size={19} /><span className="wuxia-label">{themed ? "唯我独尊" : t.profile}</span></button>
        <button onClick={onLeaderboard}><Target size={19}/><span className="wuxia-label">{themed ? "华山论剑" : t.arena}</span></button>
      </nav>
      <div className="sidebar-bottom"><button className={`sync-entry${account && syncHasProblem(syncStatus, syncing) ? " sync-problem" : ""}`} onClick={onAccount} aria-label={account ? t.syncManage : t.sync} title={account ? t.syncManage : t.sync}><Cloud size={18} /><span>{account ? t.syncManage : t.sync}</span></button>{account && <SyncStatusNotice status={syncStatus} syncing={syncing} onSync={onSync} onDetails={onAccount} />}<button className="import-entry" aria-label={t.importBank} onClick={onImport}><Import size={18} /><span>{t.importBank}</span></button><a className="custom-ai-entry" aria-label={t.customAi} href="/custom-ai"><Bot size={17} /><span>{t.customAi}</span></a><button className="copyright-link" onClick={onCopyright}><FileText size={16} />{t.legal}</button></div>
    </aside>
    <section className="home-main">
      <header className="home-topbar"><div className="top-actions"><button className="english-learning-toggle" aria-label="English Learning" onClick={onEnglish}><Languages size={17} /><span>English Learning</span></button><button aria-label={t.search} onClick={onSearch}><Search size={19} /></button><button aria-label={t.theme} title={themeLabel} onClick={onToggleTheme}>{darkMode ? <Sun size={19} /> : <Moon size={19} />}</button><HomeNotifications key={account?.id ?? "guest"} accountId={account?.id} language={language} onOpenVault={onVault} /><button className="profile" onClick={onAccount} aria-label={t.account}><AccountAvatar slot={account?.avatarSlot} /></button><span className="home-language-control"><select className="home-language-select" aria-label={t.language} value={languageMode} onChange={event => onLanguage(event.target.value as UiLanguageMode)}><option value="system">{systemLanguageNames[language]}</option>{uiLanguages.map(value => <option key={value} value={value}>{languageNames[value]}</option>)}</select><ChevronDown size={14} aria-hidden="true" /></span></div></header>
      <ExamCountdown key={account?.id ?? "guest"} owner={account?.id ?? "guest"} />
      <section className="home-verse-banner" aria-label="诗词名句" lang="zh-CN"><blockquote>{quote.title}</blockquote><footer><a href={quote.url} target="_blank" rel="noreferrer">—— <cite>{quote.author}《{quote.work}》</cite></a></footer></section>
      <section className="home-bento" aria-label={t.today}>
        <article className="hero-card bento-hero">
          <div className="hero-copy"><span className="overline"><Sparkles size={14} /> {t.today}</span><h2>{bankName}</h2><div className="hero-actions"><button className="primary-action" onClick={() => onPractice({ scope: answered ? "unanswered" : "all" })}><Play size={17} fill="currentColor" />{answered ? t.resume : t.start}</button><button className="ghost-action" onClick={() => onPractice()}>{t.practiceSettings} <Settings2 size={16} /></button></div></div>
        </article>
        <article className="bento-progress-card" aria-label={`${t.studyProgress} ${progress}%`}>
          <span className="overline">{t.studyProgress}</span>
          <div className="hero-progress"><div className="progress-orbit" style={{ "--p": `${progress * 3.6}deg` } as React.CSSProperties}><div><strong>{progress}%</strong><span>{t.studyProgress}</span></div></div><ul>{examScore ? <><li><span>西综题目</span><b>{questions}</b></li><li><span>首次作答得分</span><b>{examScore.earned}</b></li><li><span>试卷总分</span><b>{examScore.total}</b></li></> : <><li><span>{t.total}</span><b>{questions}</b></li><li><span>{t.done}</span><b>{answered}</b></li><li><span>{t.accuracy}</span><b>{accuracy}%</b></li></>}</ul></div>
        </article>
        <article className="bento-practice">
          <div className="section-heading"><div><h2>{t.practice}</h2></div><button onClick={() => onPractice()}>{t.settings} <ChevronRight size={16} /></button></div>
          <section className="mode-grid">
            <button className="mode-card red" onClick={() => onPractice({ scope: "unanswered", questionOrder: "sequential" })}><span><BookOpen size={20} /></span><div><strong>{t.sequential}</strong></div><ChevronRight size={18} /></button>
            <button className="mode-card green" aria-describedby="home-exam-note" onClick={() => onPractice({ scope: "all", questionOrder: "random" }, 20, true)}><span><Shuffle size={20} /></span><div><strong>{t.challenge}</strong></div><ChevronRight size={18} /></button>
            <button className="mode-card gold" onClick={() => onPractice({ scope: "wrong", questionOrder: "random" })}><span><RotateCcw size={20} /></span><div><strong>{t.wrong}</strong>{wrong > 0 && <p>{wrong}</p>}</div><ChevronRight size={18} /></button>
            <button className="mode-card blue" aria-describedby="home-exam-note" onClick={() => onPractice({ scope: "all", questionOrder: "random", shuffleOptions: true }, 100, true)}><span><Clock3 size={20} /></span><div><strong>{t.exam}</strong></div><ChevronRight size={18} /></button>
          </section>
        </article>
        <article className="bento-library-card">
          <span className="bento-library-icon"><Database size={24} /></span>
          <div><h2>{t.library}</h2><p className="library-question-count"><strong>{questions.toLocaleString(language)}</strong> {t.questions}</p></div>
          <div className="bento-library-actions"><button onClick={onBanks}>{t.viewBanks} <ArrowRight size={16} /></button><button onClick={onImport}><Import size={16} />{copy.importShort}</button></div>
        </article>
        <article className="insight-card bento-insight"><div className="card-title"><span><Target size={18} /></span><strong>{t.insights}</strong></div><div className="metrics"><div><b>{answered}</b><span>{t.done}</span></div><div><b>{accuracy}%</b><span>{t.accuracy}</span></div><div><b>{wrong}</b><span>{t.wrong}</span></div></div></article>
        <article className="ai-preview bento-ai"><div className="ai-preview-head"><span className="ai-orb"><BrainCircuit size={22} /></span><strong>{t.ai}</strong></div><div className="ai-chips"><span>{copy.summary}</span><span>{copy.source}</span><span>{copy.related}</span></div><button onClick={() => onPractice({ scope: "unanswered" })}>{copy.tryAi} <ArrowRight size={16} /></button></article>
      </section>
      <InfoNotice className="home-exam-note" id="home-exam-note" title={t.practice}>{copy.examNote}</InfoNotice>
      <footer className="home-footer"><span>© 2026 Sifortonzh. All rights reserved.</span><nav aria-label="站点相关链接"><a href="https://avecrouge.top/" target="_blank" rel="noreferrer">{copy.blog}</a><button onClick={onCopyright}>{t.legal}</button></nav></footer>
    </section>
  </div>;
}

const UNGROUPED_BANKS = "未分组题库";

function reconcileQuestionBankGroupOrder(order: string[], names: string[]) {
  const available = new Set(names);
  const kept = order.filter((name, index) => available.has(name) && order.indexOf(name) === index);
  const missing = names
    .filter((name) => !kept.includes(name))
    .sort((left, right) => left === UNGROUPED_BANKS ? 1 : right === UNGROUPED_BANKS ? -1 : left.localeCompare(right, "zh-CN"));
  return [...kept, ...missing];
}

function reconcileQuestionBankOrder(order: string[], ids: string[]) {
  const available = new Set(ids);
  return [...order.filter((id, index) => available.has(id) && order.indexOf(id) === index), ...ids.filter((id) => !order.includes(id))];
}

function QuestionBankPage({ visibilityKey, onGroupSaved, flashcards = false, sourceBankNames, language, banks, activeBankId, progress, favorites, favoriteStars, notes, typeScope, killedQuestions, onHome, onImport, onRequests, onImportAnswers, onSelect, onUpdate, onToggleFeatured, onDelete, onReset }: {
  visibilityKey: string;
  language: UiLanguage;
  banks: SavedQuestionBank[];
  flashcards?: boolean;
  sourceBankNames: ReadonlyMap<string, string>;
  onGroupSaved: () => Promise<void>;
  typeScope: QuestionTypeScope;
  killedQuestions: string[];
  activeBankId: string | null;
  progress: Progress;
  favorites: string[];
  favoriteStars: Record<string, number>;
  notes: Record<string, string>;
  onHome: () => void;
  onImport: () => void;
  onRequests: () => void;
  onImportAnswers: (bank: SavedQuestionBank) => void;
  onSelect: (id: string) => Promise<void>;
  onUpdate: (id: string, details: { name: string; description: string; sourceTitle: string; edition: string; author: string; copyrightNotice: string; groupName: string }) => Promise<void>;
  onToggleFeatured: (id: string, featured: boolean) => Promise<void>;
  onDelete: (id: string, archiveNotes?: boolean) => Promise<void>;
  onReset: (bank: SavedQuestionBank) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editSourceTitle, setEditSourceTitle] = useState("");
  const [editEdition, setEditEdition] = useState("");
  const [editAuthor, setEditAuthor] = useState("");
  const [editCopyrightNotice, setEditCopyrightNotice] = useState("");
  const [editGroupName, setEditGroupName] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [archiveBeforeDelete, setArchiveBeforeDelete] = useState(true);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [sharingBank, setSharingBank] = useState<SavedQuestionBank | null>(null);
  const [resettingBank, setResettingBank] = useState<SavedQuestionBank | null>(null);
  const [groupOrder, setGroupOrder] = useState<string[]>([]);
  const [bankOrder, setBankOrder] = useState<string[]>([]);
  const [sortMode, setSortMode] = useState<QuestionBankSortMode>("imported-desc");
  const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
  const [collapsedGroups, setCollapsedGroups] = useState<string[]>([]);
  const [visibilityReady, setVisibilityReady] = useState(false);
  const visibilityStorageKey = `hongdou-bank-visibility:v1:${visibilityKey}`;
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(visibilityStorageKey) || "{}");
        const names = (value: unknown) => Array.isArray(value) ? value.filter((name): name is string => typeof name === "string") : [];
        setExpandedGroups(names(saved.expanded));
        setCollapsedGroups(names(saved.collapsed));
      } catch { /* Corrupt or unavailable preferences must not block the library. */ }
      setVisibilityReady(true);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [visibilityStorageKey]);
  useEffect(() => {
    if (!visibilityReady) return;
    try { localStorage.setItem(visibilityStorageKey, JSON.stringify({ expanded: expandedGroups, collapsed: collapsedGroups })); } catch {}
  }, [expandedGroups, collapsedGroups, visibilityReady, visibilityStorageKey]);
  const [groupVisibleLimit, setGroupVisibleLimit] = useState(6);
  const [draggedGroup, setDraggedGroup] = useState<string | null>(null);
  const [locatedBankId, setLocatedBankId] = useState<string | null>(null);
  const [libraryReady, setLibraryReady] = useState(false);
  const [groupDescriptions, setGroupDescriptions] = useState<Record<string,string>>({});
  const [groupEdit, setGroupEdit] = useState<{previous:string;name:string;description:string}|null>(null);
  const [groupBusy, setGroupBusy] = useState(false);
  const [groupError, setGroupError] = useState("");
  useEffect(() => { void loadQuestionBankGroupDescriptions().then(setGroupDescriptions); }, [banks]);
  const autoLocatedBank = useRef<string | null>(null);
  const libraryRoot = useRef<HTMLDivElement>(null);
  const keyword = query.trim();
  const displayGroups = useMemo(() => new Map(banks.map(bank => [bank.id, (flashcards ? flashcardSourceBankName(bank, sourceBankNames) : undefined) || bank.groupName || (flashcards ? bank.name : UNGROUPED_BANKS)])), [banks, flashcards, sourceBankNames]);
  const filteredBanks = useMemo(() => {
    const terms = getSearchTerms(query);
    if (!terms.length) return banks;
    return banks.filter((bank) => {
      const searchable = [bank.name, displayGroups.get(bank.id), bank.description, bank.sourceTitle, bank.edition, bank.author]
        .join(" ")
        .toLocaleLowerCase("zh-CN");
      return terms.every((term) => searchable.includes(term.toLocaleLowerCase("zh-CN")));
    });
  }, [banks, displayGroups, query]);
  const availableGroupNames = useMemo(
    () => [...new Set(displayGroups.values())],
    [displayGroups],
  );
  const availableBankIds = useMemo(() => banks.map((bank) => bank.id), [banks]);

  useEffect(() => {
    let active = true;
    void Promise.all([loadQuestionBankGroupOrder(), loadQuestionBankOrder(), loadQuestionBankSortMode()]).then(([savedGroupOrder, savedBankOrder, savedSortMode]) => {
      if (!active) return;
      setGroupOrder(savedGroupOrder);
      setBankOrder(reconcileQuestionBankOrder(savedBankOrder, [...new Set([...savedBankOrder, ...availableBankIds])]));
      setSortMode(savedSortMode);
      setLibraryReady(true);
    });
    return () => { active = false; };
  }, [availableBankIds]);

  useEffect(() => {
    if (!libraryReady || !visibilityReady || !activeBankId || autoLocatedBank.current === activeBankId) return;
    const bank = banks.find((entry) => entry.id === activeBankId);
    if (!bank) return;
    const groupName = displayGroups.get(bank.id) || UNGROUPED_BANKS;
    if (collapsedGroups.includes(groupName)) {
      autoLocatedBank.current = bank.id;
      return;
    }
    let scrollFrame = 0;
    let timeout = 0;
    const frame = window.requestAnimationFrame(() => {
      setExpandedGroups((names) => names.includes(groupName) ? names : [...names, groupName]);
      setLocatedBankId(bank.id);
      autoLocatedBank.current = bank.id;
      scrollFrame = window.requestAnimationFrame(() => {
        libraryRoot.current?.querySelector<HTMLElement>(`[data-bank-id="${CSS.escape(bank.id)}"]`)?.scrollIntoView({ block: "center", behavior: "instant" });
      });
      timeout = window.setTimeout(() => setLocatedBankId((id) => id === bank.id ? null : id), 2_200);
    });
    return () => { window.cancelAnimationFrame(frame); window.cancelAnimationFrame(scrollFrame); window.clearTimeout(timeout); };
  }, [activeBankId, banks, displayGroups, libraryReady, visibilityReady, collapsedGroups]);

  useEffect(() => {
    const updateLimit = () => setGroupVisibleLimit(window.matchMedia("(max-width: 619px)").matches ? 3 : window.matchMedia("(max-width: 899px)").matches ? 4 : 6);
    updateLimit();
    window.addEventListener("resize", updateLimit);
    return () => window.removeEventListener("resize", updateLimit);
  }, []);

  const groupedBanks = useMemo(() => {
    const groups = new Map<string, SavedQuestionBank[]>();
    for (const bank of filteredBanks) {
      const key = displayGroups.get(bank.id) || UNGROUPED_BANKS;
      groups.set(key, [...(groups.get(key) ?? []), bank]);
    }
    const rank = new Map(groupOrder.map((name, index) => [name, index]));
    const bankRank = new Map(bankOrder.map((id, index) => [id, index]));
    const sortEntries = (entries: SavedQuestionBank[]) => [...entries].sort((left, right) => {
      if (sortMode === "custom") return (bankRank.get(left.id) ?? Number.MAX_SAFE_INTEGER) - (bankRank.get(right.id) ?? Number.MAX_SAFE_INTEGER);
      if (sortMode === "imported-asc") return left.importedAt.localeCompare(right.importedAt);
      if (sortMode === "name-asc") return left.name.localeCompare(right.name, "zh-CN");
      if (sortMode === "name-desc") return right.name.localeCompare(left.name, "zh-CN");
      return right.importedAt.localeCompare(left.importedAt);
    });
    return [...groups.entries()]
      .sort(([left], [right]) => {
        const leftRank = rank.get(left);
        const rightRank = rank.get(right);
        if (leftRank !== undefined || rightRank !== undefined) return (leftRank ?? Number.MAX_SAFE_INTEGER) - (rightRank ?? Number.MAX_SAFE_INTEGER);
        return left === UNGROUPED_BANKS ? 1 : right === UNGROUPED_BANKS ? -1 : left.localeCompare(right, "zh-CN");
      })
      .map(([name, entries]) => ({ name, banks: sortEntries(entries) }));
  }, [bankOrder, displayGroups, filteredBanks, groupOrder, sortMode]);
  const featuredBanks = useMemo(
    () => {
      const rank = new Map(bankOrder.map((id, index) => [id, index]));
      return filteredBanks.filter((bank) => bank.featured).sort((left, right) => sortMode === "custom"
        ? (rank.get(left.id) ?? Number.MAX_SAFE_INTEGER) - (rank.get(right.id) ?? Number.MAX_SAFE_INTEGER)
        : sortMode === "imported-asc" ? left.importedAt.localeCompare(right.importedAt)
          : sortMode === "name-asc" ? left.name.localeCompare(right.name, "zh-CN")
            : sortMode === "name-desc" ? right.name.localeCompare(left.name, "zh-CN") : right.importedAt.localeCompare(left.importedAt));
    },
    [bankOrder, filteredBanks, sortMode],
  );

  function locateOriginalBank(bank: SavedQuestionBank) {
    const groupName = displayGroups.get(bank.id) || UNGROUPED_BANKS;
    setCollapsedGroups((names) => names.filter(name => name !== groupName));
    setExpandedGroups((names) => names.includes(groupName) ? names : [...names, groupName]);
    setLocatedBankId(bank.id);
    window.setTimeout(() => {
      document.querySelector<HTMLElement>(`[data-bank-id="${CSS.escape(bank.id)}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 60);
    window.setTimeout(() => setLocatedBankId((id) => id === bank.id ? null : id), 2_200);
  }

  function persistGroupOrder(next: string[]) {
    const combined = [...groupOrder.filter(name => !availableGroupNames.includes(name)), ...next];
    setGroupOrder(combined);
    void saveQuestionBankGroupOrder(combined);
  }

  function persistBankOrder(next: string[]) {
    const normalized = [...bankOrder.filter(id => !availableBankIds.includes(id)), ...reconcileQuestionBankOrder(next, availableBankIds)];
    setBankOrder(normalized);
    void saveQuestionBankOrder(normalized);
  }

  function changeSortMode(next: QuestionBankSortMode) {
    setSortMode(next);
    void saveQuestionBankSortMode(next);
  }

  function moveBank(groupName: string, id: string, offset: -1 | 1) {
    const group = groupedBanks.find((item) => item.name === groupName);
    if (!group) return;
    const index = group.banks.findIndex((bank) => bank.id === id);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= group.banks.length) return;
    const next = reconcileQuestionBankOrder(bankOrder, availableBankIds);
    const sourcePosition = next.indexOf(id);
    const targetPosition = next.indexOf(group.banks[target].id);
    if (sourcePosition < 0 || targetPosition < 0) return;
    [next[sourcePosition], next[targetPosition]] = [next[targetPosition], next[sourcePosition]];
    persistBankOrder(next);
  }

  function toggleGroup(name: string) {
    setExpandedGroups((names) => names.includes(name) ? names.filter((entry) => entry !== name) : [...names, name]);
  }

  function moveGroup(name: string, offset: -1 | 1) {
    const current = reconcileQuestionBankGroupOrder(groupOrder, availableGroupNames);
    const index = current.indexOf(name);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= current.length) return;
    const next = [...current];
    [next[index], next[target]] = [next[target], next[index]];
    persistGroupOrder(next);
  }

  function dropGroup(targetName: string) {
    if (!draggedGroup || draggedGroup === targetName) return setDraggedGroup(null);
    const current = reconcileQuestionBankGroupOrder(groupOrder, availableGroupNames);
    const sourceIndex = current.indexOf(draggedGroup);
    const targetIndex = current.indexOf(targetName);
    if (sourceIndex < 0 || targetIndex < 0) return setDraggedGroup(null);
    const next = [...current];
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    persistGroupOrder(next);
    setDraggedGroup(null);
  }

  async function submitEdit(bank: SavedQuestionBank) {
    const name = editName.trim().slice(0, 60);
    const description = editDescription.trim().slice(0, 4_000);
    const sourceTitle = editSourceTitle.trim().slice(0, 160);
    const edition = editEdition.trim().slice(0, 80);
    const author = editAuthor.trim().slice(0, 120);
    const copyrightNotice = editCopyrightNotice.trim().slice(0, 500);
    const groupName = editGroupName.trim().slice(0, 60);
    if (!name) return;
    if (name !== bank.name || description !== bank.description || sourceTitle !== bank.sourceTitle || edition !== bank.edition || author !== bank.author || copyrightNotice !== bank.copyrightNotice || groupName !== bank.groupName) {
      await onUpdate(bank.id, { name, description, sourceTitle, edition, author, copyrightNotice, groupName });
    }
    setEditingId(null);
  }

  function beginEdit(bank: SavedQuestionBank) {
    setEditingId(bank.id);
    setEditName(bank.name);
    setEditDescription(bank.description);
    setEditSourceTitle(bank.sourceTitle);
    setEditEdition(bank.edition);
    setEditAuthor(bank.author);
    setEditCopyrightNotice(bank.copyrightNotice);
    setEditGroupName(bank.groupName);
  }

  function exportBankNotes(bank: SavedQuestionBank) {
    const sections = collectNoteExportSections(bank.questions, progress, favorites, notes, favoriteStars, killedQuestions);
    if (sections.length) printNotePdf(bank.name, sections, notes, killedQuestions);
  }

  const t = uiText(language);
  return <div className={flashcards ? "bank-page flashcard-library" : "bank-page"} ref={libraryRoot}>
    <header className="bank-page-header"><button className="icon-button" onClick={onHome} aria-label={t.home}><ChevronLeft /></button><Brand compact /><span className="bank-page-header-spacer" /><button className="request-bank-action" onClick={onRequests}><Library size={17} />{t.vault}</button><button className="primary-action" onClick={onImport}><Import size={17} />{flashcards ? "导入闪卡" : t.importBank}</button></header>
    <main>
      <label className="bank-global-search"><Search /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={flashcards ? "搜索闪卡名称、分组、简介或来源" : "搜索题库名称、分组、简介或来源"} />{keyword && <span>{filteredBanks.length}</span>}</label>
      <section className="bank-library-section"><div className="bank-section-title compact"><div><h2>{flashcards ? "⚡ 唯快不破 · 闪卡" : keyword ? homeDetails[language].bankResults : t.banks} <em>{keyword ? `${filteredBanks.length}/${banks.length}` : banks.length}</em></h2></div><div className="bank-section-controls">{keyword && <button className="bank-search-clear" onClick={() => setQuery("")}><X size={16} />清除搜索</button>}<div className="bank-sort-control"><label htmlFor="bank-sort-mode">{flashcards ? "闪卡排序" : "题库排序"}</label><select id="bank-sort-mode" value={sortMode} onChange={(event) => changeSortMode(event.target.value as QuestionBankSortMode)}><option value="imported-desc">最近导入</option><option value="imported-asc">最早导入</option><option value="name-asc">名称 A-Z</option><option value="name-desc">名称 Z-A</option><option value="custom">自定义排序</option></select></div></div></div>{filteredBanks.length ? <div className="bank-library-content"><section className="featured-bank-section" aria-labelledby="featured-bank-title"><header><div><span className="featured-bank-mark"><Sparkles /></span><span><h2 id="featured-bank-title">{flashcards ? "精选闪卡" : "精选试卷"}</h2></span></div><em>{featuredBanks.length} 份精选</em></header>{featuredBanks.length ? <div className="featured-bank-grid">{featuredBanks.map((bank) => {
        const stats = practiceStats(bank.questions, progress, flashcards ? "all" : typeScope, killedQuestions);
        const completed = stats.answered;
        const completion = stats.percent;
        const completionLabel = completion.toFixed(2);
        const isActive = bank.id === activeBankId;
        return <article className={`featured-bank-card ${isActive ? "active" : ""}`} key={`featured-${bank.id}`}><div className="featured-bank-card-head"><span><Star fill="currentColor" />精选</span><small>{displayGroups.get(bank.id)}</small></div><h3><button className="featured-bank-title-link" onClick={() => locateOriginalBank(bank)} title={`定位到“${displayGroups.get(bank.id) || UNGROUPED_BANKS}”中的原题库`}>{bank.name}<ChevronRight /></button></h3><p>{bank.questions.length} 道题 · 已完成 {completed} 道</p><div className="featured-bank-progress" aria-label={`精选试卷学习进度 ${completionLabel}%`}><i><b style={{ width: `${completion}%` }} /></i><strong>{completionLabel}%</strong></div><footer><button className="featured-bank-open" onClick={() => onSelect(bank.id)} disabled={isActive}>{isActive ? "正在使用" : "使用这份试卷"}</button><button className="featured-bank-remove" aria-label={`取消精选 ${bank.name}`} title="取消精选" onClick={() => void onToggleFeatured(bank.id, false)}><Star fill="currentColor" /></button></footer></article>;
      })}</div> : <div className="featured-bank-empty"><Star /><div><strong>还没有精选试卷</strong></div></div>}</section><div className="bank-group-list">{groupedBanks.map((group, groupIndex) => {
        const groupExpanded = expandedGroups.includes(group.name);
        const groupCollapsed = collapsedGroups.includes(group.name);
        const contentId = `bank-group-${encodeURIComponent(group.name)}`;
        const visibleBanks = groupExpanded ? group.banks : group.banks.slice(0, groupVisibleLimit);
        const hiddenCount = group.banks.length - visibleBanks.length;
        return <section className={`bank-group-section ${draggedGroup === group.name ? "dragging" : ""}`} key={group.name} draggable onDragStart={() => setDraggedGroup(group.name)} onDragEnd={() => setDraggedGroup(null)} onDragOver={(event) => event.preventDefault()} onDrop={() => dropGroup(group.name)}><header className="bank-group-heading"><div className="bank-group-title"><GripVertical className="bank-group-grip" aria-hidden="true" /><button type="button" className="bank-group-summary" aria-expanded={!groupCollapsed} aria-controls={contentId} onClick={() => setCollapsedGroups(names => groupCollapsed ? names.filter(name => name !== group.name) : [...names, group.name])}><ChevronRight className="bank-group-disclosure" size={16} aria-hidden="true" /><Library size={18} aria-hidden="true" /><span><strong>{group.name}</strong><small>{group.banks.length} 份{flashcards ? "闪卡" : "题库"} · {group.banks.reduce((sum, bank) => sum + bank.questions.length, 0)} 道题</small></span></button></div><div className="bank-group-order">{!(flashcards && group.banks.some(bank => flashcardSourceBankName(bank, sourceBankNames))) && <button type="button" aria-label={`编辑分组 ${group.name}`} onClick={() => { setGroupError("");setGroupEdit({previous:group.name,name:group.name,description:groupDescriptions[group.name]??""}); }}><Pencil size={16}/></button>}<span><button type="button" aria-label={`上移分组 ${group.name}`} title="上移分组" disabled={groupIndex === 0} onClick={() => moveGroup(group.name, -1)}><ArrowUp /></button><button type="button" aria-label={`下移分组 ${group.name}`} title="下移分组" disabled={groupIndex === groupedBanks.length - 1} onClick={() => moveGroup(group.name, 1)}><ArrowDown /></button></span></div></header><div className="bank-group-content" id={contentId} hidden={groupCollapsed}>{!groupCollapsed && <>{groupDescriptions[group.name] && <p className="group-description">{groupDescriptions[group.name]}</p>}<div className="bank-card-grid">{visibleBanks.map((bank, bankIndex) => {
        const singleCount = bank.questions.filter((question) => !isXQuestion(question)).length;
        const multipleCount = bank.questions.length - singleCount;
        const isActive = bank.id === activeBankId;
        const isEditing = editingId === bank.id;
        const isDeleting = deletingId === bank.id;
        const pendingAnswerCount = bank.questions.filter((question) => !question.answer.length).length;
        const stats = practiceStats(bank.questions, progress, flashcards ? "all" : typeScope, killedQuestions);
        const completedCount = stats.answered;
        const completion = stats.percent;
        const completionLabel = completion.toFixed(2);
        const noteExportCount = collectNoteExportSections(bank.questions, progress, favorites, notes, favoriteStars, killedQuestions)
          .reduce((sum, section) => sum + section.questions.length, 0);
        return <article className={`bank-card ${isActive ? "active" : ""} ${locatedBankId === bank.id ? "located" : ""}`} data-bank-id={bank.id} key={bank.id}>
          <header><span className="bank-card-icon"><Database /></span><div className="bank-card-head-actions">{pendingAnswerCount > 0 && <button type="button" className="bank-answer-badge" title={`${pendingAnswerCount} 题待答案，点击导入答案`} onClick={() => onImportAnswers(bank)}><CircleHelp size={13} />待答案</button>}{isActive && <em><Check size={13} />{flashcards ? "当前闪卡" : "当前题库"}</em>}{sortMode === "custom" && <span className="bank-item-order"><button type="button" aria-label={`上移题库 ${bank.name}`} title="上移题库" disabled={bankIndex === 0} onClick={() => moveBank(group.name, bank.id, -1)}><ArrowUp /></button><button type="button" aria-label={`下移题库 ${bank.name}`} title="下移题库" disabled={bankIndex === group.banks.length - 1} onClick={() => moveBank(group.name, bank.id, 1)}><ArrowDown /></button></span>}<button type="button" className={`bank-feature-toggle ${bank.featured ? "active" : ""}`} aria-label={`${bank.featured ? "取消精选" : "设为精选"} ${bank.name}`} aria-pressed={bank.featured} title={bank.featured ? "移出精选试卷" : "加入精选试卷"} onClick={() => void onToggleFeatured(bank.id, !bank.featured)}><Star fill={bank.featured ? "currentColor" : "none"} /></button></div></header>
          {isEditing ? <form className="bank-edit" onSubmit={(event) => { event.preventDefault(); void submitEdit(bank); }}>
            <label><span>{flashcards ? "闪卡名称" : "题库名称"}</span><input autoFocus value={editName} onChange={(event) => setEditName(event.target.value)} maxLength={60} /></label>
            {!(flashcards && flashcardSourceBankName(bank, sourceBankNames)) && <label><span>所属分组</span><input value={editGroupName} onChange={(event) => setEditGroupName(event.target.value)} maxLength={60} list="question-bank-groups" placeholder="例如：考研西综306；留空则不分组" /><datalist id="question-bank-groups">{groupedBanks.filter((item) => item.name !== "未分组题库").map((item) => <option key={item.name} value={item.name} />)}</datalist></label>}
            <div className="bank-source-edit-grid"><label><span>题库来源</span><input value={editSourceTitle} onChange={(event) => setEditSourceTitle(event.target.value)} maxLength={160} placeholder="如：人民卫生出版社教材" /></label><label><span>版本</span><input value={editEdition} onChange={(event) => setEditEdition(event.target.value)} maxLength={80} placeholder="如：第 9 版" /></label></div>
            <label><span>作者 / 编者</span><input value={editAuthor} onChange={(event) => setEditAuthor(event.target.value)} maxLength={120} placeholder="按原资料如实填写" /></label>
            <label><span>版权与使用说明</span><textarea value={editCopyrightNotice} onChange={(event) => setEditCopyrightNotice(event.target.value)} maxLength={500} rows={3} placeholder="如：仅限个人学习；转载或分享须取得权利人许可。" /></label>
            <label><span>{flashcards ? "闪卡简介" : "题库简介"}</span><textarea value={editDescription} onChange={(event) => setEditDescription(event.target.value)} maxLength={4_000} rows={7} placeholder="可填写题库范围、章节目录、来源说明或适用考试；请勿录入患者及其他敏感信息。" /></label>
            <small>{editDescription.length} / 4000</small>
            <div><button type="submit" disabled={!editName.trim()}><Check size={15} />保存信息</button><button type="button" onClick={() => setEditingId(null)}><X size={15} />取消</button></div>
          </form> : <><span className="bank-group-chip">{displayGroups.get(bank.id)}</span><h3>{bank.name}</h3><p>{flashcards ? `${bank.questions.length} 张闪卡` : `${bank.questions.length} 道题 · 单选 ${singleCount} · 多选 ${multipleCount}`}</p>
            {(bank.sourceTitle || bank.edition || bank.author || bank.copyrightNotice) && <section className="bank-source-summary"><div><ShieldCheck size={14} /><strong>{[bank.sourceTitle, bank.edition].filter(Boolean).join(" · ") || "来源信息待补充"}</strong></div>{bank.author && <p>作者 / 编者：{bank.author}</p>}{bank.copyrightNotice && <p>版权说明：{bank.copyrightNotice}</p>}</section>}
            {bank.description && <section className="bank-description"><details><summary><span><FileText size={14} />{flashcards ? "闪卡简介" : "题库简介"}</span><span className="bank-description-toggle"><span className="bank-description-more">展开全文</span><span className="bank-description-less">收起</span><ChevronRight size={14} aria-hidden="true" /></span></summary><p>{bank.description}</p></details><p className="bank-description-preview">{bank.description}</p></section>}
            <div className="bank-card-progress" aria-label={`已完成 ${completedCount} 道，共 ${stats.total} 道，进度 ${completionLabel}%`}><div><span>{!flashcards && typeScope === "cases" ? "病例进度" : !flashcards && typeScope === "single" ? "非 X 型进度" : "学习进度"} · {completedCount}/{stats.total}</span><b>{completionLabel}%</b></div><i><b style={{ width: `${completion}%` }} /></i></div>
          </>}
          <p className="bank-import-date">导入日期：{new Date(bank.importedAt).toLocaleDateString("zh-CN")}</p>
          {isDeleting ? <div className="bank-delete-confirm"><p>确认删除“我的题库”中的这份文件？同步设备上的私人副本也会移除；藏经阁已发布的公开副本保持独立，不会一起删除。</p><label className="archive-delete-choice"><input type="checkbox" checked={archiveBeforeDelete} onChange={event => setArchiveBeforeDelete(event.target.checked)} disabled={deleteBusy}/>📓 是否将题库笔记以最少文件存储归档 📃</label><InfoNotice title="笔记归档">将笔记、图片、手绘和相关题目保存为一份离线 HTML，也可在「我的笔记」重新下载。</InfoNotice>{deleteError && <p role="alert">{deleteError}</p>}<div><button disabled={deleteBusy} onClick={async () => { setDeleteBusy(true); setDeleteError(""); try { await onDelete(bank.id, archiveBeforeDelete); setDeletingId(null); } catch (error) { setDeleteError(error instanceof Error ? error.message : "删除失败，题库保留"); } finally { setDeleteBusy(false); } }}>{deleteBusy ? "正在保存…" : "确认移除"}</button><button disabled={deleteBusy} onClick={() => setDeletingId(null)}>取消</button></div></div> : <footer><button className="bank-open" onClick={() => onSelect(bank.id)} disabled={isActive}>{isActive ? "正在使用" : "设为当前"}</button><button aria-label="编辑题库名称与简介" title="编辑题库名称与简介" onClick={() => beginEdit(bank)}><Pencil /></button><button aria-label="重置刷题记录" title="重置刷题记录" onClick={() => setResettingBank(bank)}><RotateCcw /></button><button aria-label="导出题库复习笔记" title={noteExportCount ? `导出 ${noteExportCount} 道精选或批注题为 PDF` : "暂无可导出的精选或批注题"} disabled={!noteExportCount} onClick={() => exportBankNotes(bank)}><Printer /></button><button aria-label="分享题库" title="分享题库" onClick={() => setSharingBank(bank)}><Share2 /></button><button className="danger" aria-label="删除题库" title="删除题库" onClick={() => { setDeletingId(bank.id); setArchiveBeforeDelete(true); setDeleteError(""); }}><Trash2 /></button></footer>}
        </article>;
      })}</div>{group.banks.length > groupVisibleLimit && <button type="button" className={`bank-group-toggle ${groupExpanded ? "expanded" : ""}`} aria-expanded={groupExpanded} onClick={() => toggleGroup(group.name)}>{groupExpanded ? "收起题库" : `展开其余 ${hiddenCount} 份题库`}<ChevronRight /></button>}</>}</div></section>;
      })}</div></div> : <div className="bank-empty">{keyword ? <CircleHelp /> : <Database />}<h2>{keyword ? "没有找到匹配的题库" : "题库书架还是空的"}</h2><p>{keyword ? "这里只搜索题库名称、分组、简介和来源；刷题时仍可使用“搜题”检索题目内容。" : "导入 Word、PDF 或同学分享的红豆题库文件后，会自动收录在这里。"}</p>{keyword ? <button className="ghost-action" onClick={() => setQuery("")}><X size={17} />清除搜索</button> : <button className="primary-action" onClick={onImport}><Import size={17} />导入第一份题库</button>}</div>}</section>
      <InfoNotice className="bank-library-notice" title="题库与同步">「我的题库」是私人书架，登录后可多端同步；已发布到藏经阁的副本独立保留。<p>Elapse · Sifortonzh · avecove.com</p></InfoNotice>
    </main>
    {groupEdit && <div className="modal-layer"><form className="settings-modal bank-group-edit" aria-labelledby="bank-group-edit-title" onSubmit={async event => { event.preventDefault();setGroupBusy(true);setGroupError("");try { const { previous, name, description } = groupEdit;const groupName = await editQuestionBankGroup(previous, name, description, banks.filter(bank => displayGroups.get(bank.id) === previous).map(bank => bank.id), availableGroupNames);const rename = (names: string[]) => [...new Set(names.map(entry => entry === previous ? groupName : entry))];setGroupOrder(rename);setExpandedGroups(rename);setCollapsedGroups(rename);await onGroupSaved();setGroupEdit(null); } catch(error) { setGroupError(error instanceof Error ? error.message : "保存失败"); } finally {setGroupBusy(false);} }}><h2 id="bank-group-edit-title">编辑分组</h2><label>名称<input autoFocus maxLength={60} required value={groupEdit.name} onChange={e=>setGroupEdit({...groupEdit,name:e.target.value})}/></label><label>简介<textarea maxLength={1000} rows={4} value={groupEdit.description} onChange={e=>setGroupEdit({...groupEdit,description:e.target.value})}/></label>{groupError&&<p role="alert">{groupError}</p>}<div className="bank-group-edit-actions"><button className="outline-action" type="button" disabled={groupBusy} onClick={()=>setGroupEdit(null)}>取消</button><button className="primary-action" type="submit" disabled={groupBusy||!groupEdit.name.trim()}>{groupBusy ? "保存中…" : "保存"}</button></div></form></div>}
    {sharingBank && <ShareBankModal bank={sharingBank} onClose={() => setSharingBank(null)} />}
    {resettingBank && <ResetBankProgressModal bank={resettingBank} progress={progress} favorites={favorites} notes={notes} onReset={onReset} onClose={() => setResettingBank(null)} />}
  </div>;
}

const BANK_REQUESTS_KEY = "hongdou-bank-requests-v1";
const BANK_REQUEST_STAGES = ["大一", "大二", "大三", "大四", "大五", "考研", "执医", "规培", "其他"];
const BANK_REQUEST_SUBJECTS: Record<string, string[]> = {
  大一: ["系统解剖学", "组织胚胎学", "生理学", "生物化学"],
  大二: ["病理学", "病理生理学", "药理学", "医学微生物学"],
  大三: ["诊断学", "内科学", "外科学", "医学影像学"],
  大四: ["妇产科学", "儿科学", "传染病学", "急救医学"],
  大五: ["眼科学", "耳鼻咽喉头颈外科学", "皮肤性病学", "全科医学"],
  考研: ["西医综合 306", "英语", "政治"],
  执医: ["执业医师综合", "实践技能"],
  规培: ["住院医师规范化培训", "临床技能"],
  其他: ["口腔医学", "护理学", "康复医学"],
};
const BANK_REQUEST_STATUS: Record<BankRequestStatus, string> = { looking: "征集中", found: "已找到", paused: "已暂停" };

function normalizeBankRequestUrl(value: string) {
  if (!value.trim()) return "";
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
  } catch {
    return "";
  }
}

function normalizeBankRequestStage(value: string) {
  if (value === "大一上" || value === "大一下") return "大一";
  if (value === "大二上" || value === "大二下") return "大二";
  if (value === "实习") return "大五";
  return BANK_REQUEST_STAGES.includes(value) ? value : "其他";
}

// Kept temporarily to migrate existing v2.1.3 local request data; the live page now uses the JSON vault below.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function QuestionBankRequestPage({ onBack }: { onBack: () => void }) {
  const emptyDraft = { title: "", stage: "大一", subject: "", preferredSource: "", details: "", resourceUrl: "" };
  const [requests, setRequests] = useState<BankRequest[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const value = JSON.parse(localStorage.getItem(BANK_REQUESTS_KEY) ?? "[]") as unknown;
      return Array.isArray(value)
        ? value
          .filter((item): item is BankRequest => Boolean(item && typeof item === "object" && "id" in item && "title" in item))
          .map((item) => ({ ...item, stage: normalizeBankRequestStage(item.stage), resourceUrl: normalizeBankRequestUrl(item.resourceUrl ?? "") }))
        : [];
    } catch {
      return [];
    }
  });
  const [draft, setDraft] = useState(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState("全部年级");
  const [statusFilter, setStatusFilter] = useState<"all" | BankRequestStatus>("all");
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  function persist(next: BankRequest[]) {
    setRequests(next);
    localStorage.setItem(BANK_REQUESTS_KEY, JSON.stringify(next));
  }

  function saveRequest(event: React.FormEvent) {
    event.preventDefault();
    const title = draft.title.trim().slice(0, 80);
    const subject = draft.subject.trim().slice(0, 60);
    if (!title || !subject) return;
    const resourceUrl = normalizeBankRequestUrl(draft.resourceUrl);
    if (draft.resourceUrl.trim() && !resourceUrl) return setMessage("题库链接需要使用 http:// 或 https:// 地址");
    const now = new Date().toISOString();
    if (editingId) {
      persist(requests.map((item) => item.id === editingId ? { ...item, ...draft, title, subject, resourceUrl, preferredSource: draft.preferredSource.trim().slice(0, 160), details: draft.details.trim().slice(0, 800), updatedAt: now } : item));
      setMessage("藏经阁条目已更新");
    } else {
      const duplicate = requests.find((item) => item.title === title && item.stage === draft.stage && item.subject === subject);
      if (duplicate) {
        const additions = draft.details.trim().slice(0, 800);
        const details = [duplicate.details, additions].filter(Boolean).filter((value, index, values) => values.indexOf(value) === index).join("\n\n补充：");
        persist(requests.map((item) => item.id === duplicate.id ? { ...item, preferredSource: draft.preferredSource.trim().slice(0, 160) || item.preferredSource, details, resourceUrl: resourceUrl || item.resourceUrl, updatedAt: now } : item));
        setMessage("已识别相同需求，并将补充内容合并到原记录");
      } else {
        persist([{ id: crypto.randomUUID(), ...draft, title, subject, resourceUrl, preferredSource: draft.preferredSource.trim().slice(0, 160), details: draft.details.trim().slice(0, 800), status: "looking", createdAt: now, updatedAt: now }, ...requests]);
        setMessage("寻卷需求已收入藏经阁，可直接分享给同学");
      }
    }
    setEditingId(null);
    setDraft(emptyDraft);
  }

  function beginEdit(request: BankRequest) {
    setEditingId(request.id);
    setDraft({ title: request.title, stage: request.stage, subject: request.subject, preferredSource: request.preferredSource, details: request.details, resourceUrl: request.resourceUrl ?? "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateStatus(id: string, status: BankRequestStatus) {
    persist(requests.map((item) => item.id === id ? { ...item, status, updatedAt: new Date().toISOString() } : item));
  }

  function requestText(request: BankRequest) {
    return [
      `【藏经阁寻卷】${request.title}`,
      `学习阶段：${request.stage}`,
      `科目：${request.subject}`,
      request.preferredSource ? `希望版本 / 来源：${request.preferredSource}` : "",
      request.details ? `补充说明：${request.details}` : "",
      request.resourceUrl ? `题库链接：${request.resourceUrl}` : "",
      "仅用于个人学习交流；请尊重原作者及出版机构版权。",
      "来自「红豆生南国 · Elapse」",
    ].filter(Boolean).join("\n");
  }

  async function shareRequest(request: BankRequest) {
    const text = requestText(request);
    const usingSystemShare = typeof navigator.share === "function";
    try {
      if (usingSystemShare) await navigator.share({ title: request.title, text });
      else await navigator.clipboard.writeText(text);
      setMessage(usingSystemShare ? "已打开系统分享" : "寻卷内容已复制");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      try { await navigator.clipboard.writeText(text); setMessage("寻卷内容已复制"); } catch { setMessage("暂时无法分享，请稍后重试"); }
    }
  }

  const visibleRequests = useMemo(() => requests.filter((request) => (
    (stageFilter === "全部年级" || request.stage === stageFilter)
    && (statusFilter === "all" || request.status === statusFilter)
    && (!query.trim() || [request.title, request.subject, request.preferredSource, request.details].join(" ").toLocaleLowerCase("zh-CN").includes(query.trim().toLocaleLowerCase("zh-CN")))
  )), [query, requests, stageFilter, statusFilter]);

  return <div className="bank-request-page">
    <header className="bank-page-header"><button className="bank-request-back" onClick={onBack} aria-label="返回我的题库"><ChevronLeft />返回题库</button><Brand compact /><span className="bank-page-header-spacer" /><strong className="bank-request-page-title">藏经阁</strong></header>
    <main>
      <section className="bank-request-compose"><header><div><span>QUESTION BANK PAVILION</span><h1>{editingId ? "修改藏经阁条目" : "藏经阁：汇集你想找的题库"}</h1><p>按学习阶段和科目整理需求；找到题库后可挂上一键导入链接，继续补充时会自动合并同名记录。</p></div><Library /></header><form onSubmit={saveRequest}><div className="bank-request-form-grid"><label><span>需求标题 *</span><input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} maxLength={80} placeholder="如：传染病学期中复习题" /></label><label><span>学习阶段</span><select value={draft.stage} onChange={(event) => setDraft({ ...draft, stage: event.target.value, subject: "" })}>{BANK_REQUEST_STAGES.map((stage) => <option key={stage}>{stage}</option>)}</select></label><label><span>科目 *</span><input value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value })} maxLength={60} placeholder="可直接填写或点选下方科目" /></label><label><span>希望版本 / 来源</span><input value={draft.preferredSource} onChange={(event) => setDraft({ ...draft, preferredSource: event.target.value })} maxLength={160} placeholder="如：人民卫生出版社第 9 版配套习题" /></label></div><div className="bank-request-subject-presets" aria-label={`${draft.stage}常用科目`}>{(BANK_REQUEST_SUBJECTS[draft.stage] ?? []).map((subject) => <button type="button" className={draft.subject === subject ? "active" : ""} key={subject} onClick={() => setDraft({ ...draft, subject })}>{subject}</button>)}</div><label><span>题库链接 <small>可选 · 支持红豆一键导入链接</small></span><input type="url" value={draft.resourceUrl} onChange={(event) => setDraft({ ...draft, resourceUrl: event.target.value })} maxLength={500} placeholder="https://allo.avecrouge.top/?share=…" /></label><label><span>补充说明</span><textarea value={draft.details} onChange={(event) => setDraft({ ...draft, details: event.target.value })} maxLength={800} rows={4} placeholder="可从任意进度开始补充：注明缺少的题号、章节、答案或解析；不要填写患者或个人敏感信息。" /></label><footer>{editingId && <button type="button" className="ghost-action" onClick={() => { setEditingId(null); setDraft(emptyDraft); }}>取消修改</button>}<button className="primary-action" disabled={!draft.title.trim() || !draft.subject.trim()}><Check />{editingId ? "保存修改" : "收入藏经阁"}</button></footer></form></section>
      <section className="bank-request-list"><nav className="bank-request-stage-nav" aria-label="按学习阶段查看"><button className={stageFilter === "全部年级" ? "active" : ""} onClick={() => setStageFilter("全部年级")}>全部</button>{BANK_REQUEST_STAGES.map((stage) => <button className={stageFilter === stage ? "active" : ""} key={stage} onClick={() => setStageFilter(stage)}>{stage}</button>)}</nav><header><div><span>PAVILION COLLECTION</span><h2>题库清单 <em>{visibleRequests.length}/{requests.length}</em></h2></div><div><label className="bank-request-search"><Search size={16} /><input aria-label="搜索藏经阁" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索科目或题库" /></label><select aria-label="按状态筛选" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | BankRequestStatus)}><option value="all">全部状态</option><option value="looking">征集中</option><option value="found">已找到</option><option value="paused">已暂停</option></select></div></header>{visibleRequests.length ? <div className="bank-request-grid">{visibleRequests.map((request) => <article key={request.id} className={request.status}><header><span>{request.stage}</span><em>{BANK_REQUEST_STATUS[request.status]}</em></header><h3>{request.title}</h3><p className="bank-request-subject">{request.subject}</p>{request.preferredSource && <p><b>版本 / 来源</b>{request.preferredSource}</p>}{request.details && <p><b>补充说明</b>{request.details}</p>}{request.resourceUrl && <a className="bank-request-resource" href={request.resourceUrl} target="_blank" rel="noreferrer"><Download size={15} />打开并导入题库<ExternalLink size={13} /></a>}<small>更新于 {new Date(request.updatedAt).toLocaleDateString("zh-CN")}</small><footer><button onClick={() => void shareRequest(request)}><Share2 />分享条目</button><button aria-label={`编辑 ${request.title}`} title="编辑" onClick={() => beginEdit(request)}><Pencil /></button><select aria-label={`${request.title}的状态`} value={request.status} onChange={(event) => updateStatus(request.id, event.target.value as BankRequestStatus)}><option value="looking">征集中</option><option value="found">已找到</option><option value="paused">已暂停</option></select><button className="danger" aria-label={`删除 ${request.title}`} title="删除" onClick={() => persist(requests.filter((item) => item.id !== request.id))}><Trash2 /></button></footer></article>)}</div> : <div className="bank-request-empty"><MessageCircle /><strong>这里还没有符合条件的题库</strong><p>新建条目后可持续补充，重复内容会合并到原记录。</p></div>}</section>
    </main>
    {message && <SuccessToast message={message} onClose={() => setMessage("")} />}
  </div>;
}

async function fetchPublicPavilionEntries() {
  const response = await fetch("/api/pavilion", { cache: "no-store" });
  const result = await response.json() as { entries?: PavilionQuestionBank[]; error?: string };
  if (!response.ok) throw new Error(result.error ?? "公共藏经阁暂时无法读取");
  return result.entries ?? [];
}

function QuestionBankVaultPage({ targetId, language, banks, account, onImport, onRequireLogin, onBack }: { targetId?: string | null; language: UiLanguage; banks: SavedQuestionBank[]; account: AccountSession | null; onImport: (bank: QuestionBankInput, entry: PavilionQuestionBank, revision: string) => Promise<void>; onRequireLogin: () => void; onBack: () => void }) {
  const [entries, setEntries] = useState<PavilionQuestionBank[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [sourceQuery, setSourceQuery] = useState("");
  const [sourceGroup, setSourceGroup] = useState("");
  const [uploadAnnotation, setUploadAnnotation] = useState("");
  const [editingAnnotation, setEditingAnnotation] = useState<PavilionQuestionBank | null>(null);
  const [uploadRating, setUploadRating] = useState(3);
  const [uploadSubject, setUploadSubject] = useState("");
  const collectionSearchRef = useRef<HTMLInputElement | null>(null);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState<"全部" | PavilionStudyStage>("全部");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    if (account) void fetchPublicPavilionEntries()
      .then((items) => { if (active) setEntries(items); })
      .catch((error) => { if (active) setMessage(error instanceof Error ? error.message : "公共藏经阁暂时无法读取"); });
    return () => { active = false; };
  }, [account]);

  const nameOrder = useMemo(() => new Intl.Collator("zh-CN-u-co-pinyin", { numeric: true }), []);
  useEffect(() => {
    if (!targetId || !entries.some(entry => entry.id === targetId)) return;
    const frame = window.requestAnimationFrame(() => {
      const card = document.getElementById("pavilion-publication");
      card?.focus({ preventScroll: true });
      card?.scrollIntoView({ block: "center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [targetId, entries]);
  const stageEntries = useMemo(() => entries.filter(entry => stageFilter === "全部" || entry.studyStage === stageFilter), [entries, stageFilter]);
  const subjects = useMemo(() => [...new Set(stageEntries.map(entry => entry.groupName))].sort(nameOrder.compare), [stageEntries, nameOrder]);
  const subjectSuggestions = useMemo(() => [...new Set([
    ...entries.map(entry => entry.groupName),
    ...banks.map(bank => pavilionSubject(bank.name, bank.groupName, bank.sourceTitle)),
  ])].filter(name => name && name !== "未分组").sort((a, b) => a.localeCompare(b, "zh-CN")), [banks, entries]);
  const visibleEntries = useMemo(() => {
    const keyword = query.trim().toLocaleLowerCase("zh-CN");
    return stageEntries.filter((entry) => (
      (!targetId || targetId === entry.id) &&
      (!subjects.includes(subjectFilter) || entry.groupName === subjectFilter)
      && (!keyword || [entry.name, entry.groupName, entry.studyStage].join(" ").toLocaleLowerCase("zh-CN").includes(keyword))
    )).sort((a, b) => nameOrder.compare(a.name, b.name) || a.id.localeCompare(b.id));
  }, [query, stageEntries, subjectFilter, subjects, nameOrder, targetId]);
  const groups = useMemo(() => {
    const bySubject = new Map<string, PavilionQuestionBank[]>();
    for (const entry of visibleEntries) {
      const name = entry.groupName || "未分组";
      const group = bySubject.get(name) ?? [];
      group.push(entry);
      bySubject.set(name, group);
    }
    return [...bySubject].sort(([a], [b]) => nameOrder.compare(a, b));
  }, [visibleEntries, nameOrder]);
  const visibleSources = useMemo(() => {
    const terms = getSearchTerms(sourceQuery).map(term => term.toLocaleLowerCase("zh-CN"));
    return banks.filter(bank => terms.every(term => [bank.name, bank.groupName, bank.sourceTitle, bank.description].join(" ").toLocaleLowerCase("zh-CN").includes(term)));
  }, [banks, sourceQuery]);
  const uploadGroups = useMemo(() => [...new Set(banks.map(bank => bank.groupName || UNGROUPED_BANKS))].sort(nameOrder.compare), [banks, nameOrder]);
  const groupSources = banks.filter(bank => (bank.groupName || UNGROUPED_BANKS) === sourceGroup);
  const entireGroupSelected = groupSources.length > 0 && groupSources.every(bank => selected.includes(bank.id));
  function toggleEntireSourceGroup() {
    const ids = new Set(groupSources.map(bank => bank.id));
    setSelected(items => entireGroupSelected ? items.filter(id => !ids.has(id)) : [...new Set([...items, ...ids])]);
  }

  function toggleSelected(id: string) {
    setSelected((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]);
  }

  async function uploadSelected() {
    if (!account) { onRequireLogin(); return; }
    const chosen = banks.filter((bank) => selected.includes(bank.id));
    if (!chosen.length || busy) return;
    setBusy(true);
    const uploaded = new Set<string>();
    const failures: string[] = [];
    try {
      for (const bank of chosen) {
        try {
          setMessage(`正在上传 ${uploaded.size + failures.length + 1}/${chosen.length} · ${bank.name}`);
          const response = await fetch("/api/pavilion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sourceBankId: bank.id, package: createSharedQuestionBankPackage(bank), subject: uploadSubject.trim(), annotation: uploadAnnotation.trim(), rating: uploadRating }) });
          const result = await response.json() as { error?: string };
          if (!response.ok) throw new Error(result.error ?? "上传失败");
          uploaded.add(bank.id);
        } catch (error) { failures.push(`${bank.name}：${error instanceof Error ? error.message : "上传失败"}`); }
      }
      setSelected(items => items.filter(id => !uploaded.has(id)));
      setEntries(await fetchPublicPavilionEntries());
      if (!failures.length) setUploadSubject("");
      setMessage(failures.length ? `成功 ${uploaded.size} 份，失败 ${failures.length} 份（已保留选择）。${failures.join("；")}` : `已将 ${chosen.length} 份题库以红豆 JSON 收入藏经阁`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "题库暂时无法收入藏经阁");
    } finally { setBusy(false); }
  }

  async function downloadEntry(entry: PavilionQuestionBank) {
    const response = await fetch(`/api/pavilion?id=${encodeURIComponent(entry.id)}`, { cache: "no-store" });
    const result = await response.json() as { package?: unknown; error?: string };
    if (!response.ok || !result.package) { setMessage(result.error ?? "题库下载失败"); return; }
    const blob = new Blob([JSON.stringify(result.package, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${entry.name.replace(/[\\/:*?"<>|]/g, "-").slice(0, 60) || "红豆题库"}.hongdou.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }

  async function importEntry(entry: PavilionQuestionBank) {
    if (importingId) return;
    setImportingId(entry.id);
    try {
      const response = await fetch(`/api/pavilion?id=${encodeURIComponent(entry.id)}`, { cache: "no-store" });
      const result = await response.json() as { package?: unknown; revision?: string; error?: string };
      if (!response.ok || !result.package) throw new Error(result.error ?? "题库暂时无法导入");
      await onImport(parseSharedQuestionBankPackage(result.package), entry, result.revision ?? entry.uploadedAt);
      setMessage(`“${entry.name}”已导入我的题库 📚✨`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "题库暂时无法导入，请重试");
    } finally { setImportingId(null); }
  }

  async function removeEntry(id: string) {
    const response = await fetch(`/api/pavilion?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const result = await response.json() as { error?: string };
    if (!response.ok) { setMessage(result.error ?? "题库移除失败"); return; }
    setEntries((items) => items.filter((item) => item.id !== id));
    setMessage("已从藏经阁移除，‘我的题库’原文件不受影响");
  }

  const allSelected = visibleSources.length > 0 && visibleSources.every((bank) => selected.includes(bank.id));
  const t = uiText(language);
  return <div className="bank-request-page bank-vault-page">
    <header className="bank-page-header"><button className="bank-request-back" onClick={onBack} aria-label={t.back}><ChevronLeft />{t.back}</button><h1 className="bank-request-page-title">{t.vault}</h1><span className="bank-page-header-spacer" /></header>
    <main>
      <section className="bank-request-compose bank-vault-uploader"><header><div><h2>批量上传题库</h2></div><Upload /></header><label className="bank-vault-source-search"><Search size={18}/><input aria-label="搜索待上传题库" value={sourceQuery} onChange={e=>setSourceQuery(e.target.value)} placeholder="搜索题库名称、分组或来源"/>{sourceQuery&&<button type="button" aria-label="清空待上传搜索" onClick={()=>setSourceQuery("")}><X size={16}/></button>}</label><div className="bank-vault-group-picker"><label>按分组选择<select aria-label="选择整个题库分组" value={sourceGroup} disabled={busy} onChange={e=>setSourceGroup(e.target.value)}><option value="">选择一个分组</option>{uploadGroups.map(group=><option key={group} value={group}>{group} · {banks.filter(bank=>(bank.groupName || UNGROUPED_BANKS)===group).length} 份</option>)}</select></label><button type="button" disabled={busy || !groupSources.length} onClick={toggleEntireSourceGroup}>{entireGroupSelected ? "取消整组" : `选择整组${groupSources.length ? `（${groupSources.length}份）` : ""}`}</button></div><div className="bank-vault-select-head"><button type="button" onClick={() => setSelected(ids => allSelected ? ids.filter(id => !visibleSources.some(bank => bank.id === id)) : [...new Set([...ids, ...visibleSources.map(bank => bank.id)])])}><CheckCircle2 />{allSelected ? "取消全选" : (sourceQuery.trim() ? "全选搜索结果" : "全选题库")}</button><span>已选择 {selected.length}/{banks.length} · 显示 {visibleSources.length} 份</span></div>{visibleSources.length ? <div className="bank-vault-source-grid">{visibleSources.map((bank) => <button type="button" key={bank.id} className={selected.includes(bank.id) ? "active" : ""} onClick={() => toggleSelected(bank.id)}><i>{selected.includes(bank.id) && <Check />}</i><span><strong>{bank.name}</strong><small>{pavilionSubject(bank.name, bank.groupName, bank.sourceTitle)} · {bank.questions.length} 题</small></span></button>)}</div> : <div className="bank-request-empty"><Database /><strong>{banks.length ? "没有匹配的题库" : "“我的题库”还是空的"}</strong><p>{banks.length ? "换一个关键词试试，已选择的题库会保留。" : "请先导入题库，再批量收入藏经阁。"}</p></div>}<label className="pavilion-subject-editor">上传科目（可选）<input list="pavilion-upload-subjects" maxLength={60} value={uploadSubject} onChange={event => setUploadSubject(event.target.value)} placeholder="留空自动匹配；也可指定同一科目" /><datalist id="pavilion-upload-subjects">{subjectSuggestions.map(subject => <option key={subject} value={subject} />)}</datalist></label><label className="pavilion-rating-editor">🌟 上传者自评<select aria-label="藏经阁上传星级" value={uploadRating} onChange={event => setUploadRating(Number(event.target.value))}>{[1, 2, 3, 4, 5].map(value => <option key={value} value={value}>{value} 星 {"★".repeat(value)}</option>)}</select></label><label className="pavilion-annotation-editor">📝 公开备注（可选 · {Array.from(uploadAnnotation).length}/50 字）<textarea aria-label="藏经阁公开批注" value={uploadAnnotation} onChange={event => setUploadAnnotation(Array.from(event.target.value).slice(0, 50).join(""))} rows={2} placeholder="题库特点、版本或使用提醒；请勿填写私人信息" /></label><InfoNotice title="上传说明">所有注册用户均可浏览与下载题库，也能看到备注和自评星级。本次备注应用于所有选中的题库。</InfoNotice><footer><button className="primary-action" onClick={() => void uploadSelected()} disabled={!selected.length || busy}><Upload />{busy ? "正在上传…" : `上传 ${selected.length || ""} 份题库`}</button></footer></section>
      <section className="bank-request-list">{targetId && <p><a href="#pavilion-publication">查看对应新版</a></p>}<nav className="bank-request-stage-nav" aria-label="按培养阶段筛选藏经阁"><button className={stageFilter === "全部" ? "active" : ""} onClick={() => { setStageFilter("全部"); setSubjectFilter(""); }}>全部</button>{PAVILION_STUDY_STAGES.map((stage) => <button className={stageFilter === stage ? "active" : ""} key={stage} onClick={() => { setStageFilter(stage); setSubjectFilter(""); }}>{stage}</button>)}<button type="button" className="pavilion-search-trigger" aria-label="搜索已收录题库" title="搜索已收录题库" onClick={() => { collectionSearchRef.current?.scrollIntoView({ block: "center", behavior: "smooth" }); collectionSearchRef.current?.focus({ preventScroll: true }); }}>🔍</button></nav><header><div><h2>已收录题库 <em>{visibleEntries.length}/{entries.length}</em></h2></div><label className="bank-request-search"><Search size={16} /><input ref={collectionSearchRef} aria-label="搜索藏经阁" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索题库或科目" /></label></header>{account && subjects.length > 0 && <label className="pavilion-subject-filter"><span>科目</span><select aria-label="按科目筛选藏经阁" value={subjects.includes(subjectFilter) ? subjectFilter : ""} onChange={event => setSubjectFilter(event.target.value)}><option value="">全部科目</option>{subjects.map(subject => <option key={subject} value={subject}>{subject}</option>)}</select></label>}{!account ? <div className="bank-request-empty"><UserRound /><strong>登录后查看公共藏经阁</strong><button className="primary-action" onClick={onRequireLogin}>登录 / 注册</button></div> : visibleEntries.length ? <div className="bank-group-list pavilion-subject-groups">{groups.map(([subject, items]) => <details className="bank-group-section pavilion-subject-group" key={subject} open><summary><strong>{subject}</strong><small>{items.length} 份</small></summary><div className="bank-request-grid bank-vault-grid">{items.map((entry) => <article key={entry.id} id={entry.id === targetId ? "pavilion-publication" : undefined} tabIndex={entry.id === targetId ? -1 : undefined} className={entry.flashcards ? "flashcard-pavilion" : ""}><header><div className="pavilion-meta"><span>{entry.studyStage}</span><em>{entry.uploaderNickname || "共享"}{entry.own ? " · 我的上传" : ""}</em></div>{entry.own && <button type="button" className="pavilion-note-edit" title="编辑备注与星级" aria-label={`编辑 ${entry.name} 的备注与星级`} onClick={() => setEditingAnnotation(entry)}><Pencil size={16} /></button>}</header><h3>{entry.flashcards ? "⚡ " : ""}{entry.name}</h3><p className="bank-request-subject">{entry.groupName || "未分组"} · 总题 {entry.questionCount} / 单选 {entry.singleCount ?? "—"} / X {entry.multipleCount ?? "—"}</p><p className="pavilion-rating-display" aria-label={entry.rating ? `上传者自评 ${entry.rating} 星` : "尚未评星"}>{entry.rating ? `${"★".repeat(entry.rating)}${"☆".repeat(5 - entry.rating)} · 上传者自评` : "尚未评星"}</p>{entry.annotation && <p className="pavilion-public-annotation">📝 {entry.annotation}</p>}<small>更新于 {new Date(entry.uploadedAt).toLocaleString("zh-CN")}</small><footer><button className="pavilion-import-button" disabled={Boolean(importingId)} onClick={() => void importEntry(entry)}><Import />{importingId === entry.id ? "正在导入…" : (targetId === entry.id ? "导入新版（保留记录）" : entry.flashcards ? "导入闪卡库" : "导入我的题库")}</button><div className="pavilion-file-actions"><button onClick={() => void downloadEntry(entry)}><Download />下载 JSON</button>{entry.own && <button className="danger" aria-label={`移出 ${entry.name}`} title="移出藏经阁" onClick={() => void removeEntry(entry.id)}><Trash2 />删除</button>}</div></footer></article>)}</div></details>)}</div> : <div className="bank-request-empty"><Library /><strong>{entries.length ? "当前筛选没有题库" : "藏经阁里还没有题库"}</strong></div>}</section>
    </main>{editingAnnotation && <PavilionAnnotationDialog entry={editingAnnotation} onClose={() => setEditingAnnotation(null)} onSave={changes => {
      setEntries(items => items.map(item => item.id === editingAnnotation.id ? { ...item, ...changes } : item));
      setEditingAnnotation(null);
      setMessage("📝 已更新藏经阁资料");
    }} />}{message && <SuccessToast message={message} onClose={() => setMessage("")} />}
  </div>;
}

function ResetBankProgressModal({ bank, progress, favorites, notes, onReset, onClose }: {
  bank: SavedQuestionBank;
  progress: Progress;
  favorites: string[];
  notes: Record<string, string>;
  onReset: (bank: SavedQuestionBank) => Promise<void>;
  onClose: () => void;
}) {
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const questionIds = new Set(bank.questions.map((question) => question.id));
  const answered = bank.questions.filter((question) => progress[question.id]).length;
  const wrong = bank.questions.filter((question) => progress[question.id] === "wrong").length;
  const favoriteCount = favorites.filter((id) => questionIds.has(id)).length;
  const noteCount = Object.entries(notes).filter(([id, note]) => questionIds.has(id) && note.trim()).length;
  const hasRecords = answered + favoriteCount + noteCount > 0;

  async function confirmReset() {
    if (!accepted || !hasRecords) return;
    setBusy(true);
    await onReset(bank);
    setBusy(false);
    onClose();
  }

  return <div className="modal-layer reset-progress-layer" onMouseDown={() => !busy && onClose()}><section className="reset-progress-modal" onMouseDown={(event) => event.stopPropagation()}><header><div><span>IRREVERSIBLE ACTION</span><h2>重置“{bank.name}”的刷题记录</h2></div><button onClick={onClose} disabled={busy}><X /></button></header><div className="reset-warning"><AlertCircle /><div><strong>{hasRecords ? "请谨慎操作：清空后无法撤销" : "这份题库目前没有可重置的记录"}</strong><p>题库与题目本身会保留，但该题库的完成进度、错题状态、收藏和个人笔记会被清空。</p></div></div><div className="reset-impact-grid"><article><b>{answered}</b><span>已答记录</span></article><article><b>{wrong}</b><span>错题记录</span></article><article><b>{favoriteCount}</b><span>精选题</span></article><article><b>{noteCount}</b><span>个人笔记</span></article></div><p className="reset-sync-note"><Cloud />若已开启多端同步，这次重置也会同步到云端和其他设备。</p><button className={`reset-confirm-check ${accepted ? "checked" : ""}`} role="checkbox" aria-checked={accepted} disabled={!hasRecords} onClick={() => setAccepted((value) => !value)}><i>{accepted && <Check />}</i><span>我已了解上述记录将永久清空，并确认继续。</span></button><footer><button className="ghost-action" onClick={onClose} disabled={busy}>取消</button><button className="reset-danger-action" onClick={() => void confirmReset()} disabled={!accepted || !hasRecords || busy}><RotateCcw />{busy ? "正在重置…" : "永久重置记录"}</button></footer></section></div>;
}

function ShareBankModal({ bank, onClose }: { bank: SavedQuestionBank; onClose: () => void }) {
  const [accepted, setAccepted] = useState(false);
  const [message, setMessage] = useState("");
  const [shareUrl, setShareUrl] = useState("");
  const [creatingLink, setCreatingLink] = useState(false);

  function makeFile() {
    const payload = createSharedQuestionBankPackage(bank);
    const safeName = bank.name.replace(/[\\/:*?"<>|]/g, "-").slice(0, 60) || "红豆题库";
    return new File([JSON.stringify(payload, null, 2)], `${safeName}.hongdou.json`, { type: "application/json" });
  }

  function downloadFile(file: File) {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("分享文件已保存，可发送给同学；对方能在“导入题库”中直接打开。 ✨");
  }

  async function systemShare() {
    const file = makeFile();
    try {
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({ title: bank.name, text: "红豆生南国题库分享", files: [file] });
        setMessage("题库已交给系统分享面板。");
      } else {
        downloadFile(file);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      downloadFile(file);
    }
  }

  async function copyShareLink(value: string) {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const field = document.createElement("textarea");
      field.value = value;
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      document.execCommand("copy");
      field.remove();
    }
    setMessage("导入链接已复制 ✨ 对方打开后确认版权提示，即可收进“我的题库”。");
  }

  async function createImportLink() {
    if (!accepted || creatingLink) return;
    if (shareUrl) return copyShareLink(shareUrl);
    setCreatingLink(true);
    setMessage("");
    try {
      const response = await fetch("/api/share-bank", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ package: createSharedQuestionBankPackage(bank) }),
      });
      const result = await response.json() as { token?: string; error?: string };
      if (!response.ok || !result.token) throw new Error(result.error ?? "暂时无法生成导入链接。");
      const url = new URL(window.location.origin);
      url.searchParams.set("importBank", result.token);
      const value = url.toString();
      setShareUrl(value);
      await copyShareLink(value);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "暂时无法生成导入链接，请使用分享文件。");
    } finally {
      setCreatingLink(false);
    }
  }

  const sourceLine = [bank.sourceTitle, bank.edition].filter(Boolean).join(" · ");
  return <div className="modal-layer" onMouseDown={onClose}><section className="share-bank-modal" onMouseDown={(event) => event.stopPropagation()}><header><div><span>SHARE WITH CARE</span><h2>分享“{bank.name}”</h2></div><button onClick={onClose}><X /></button></header><div className="share-copyright-alert"><ShieldCheck /><div><strong>分享之前，请先确认版权与隐私边界</strong><p>请确认你拥有这份题库的使用与传播权限。不要分享未经授权的教材、课程内容，也不要包含姓名、学号、患者资料或其他敏感信息。</p></div></div><div className="share-summary"><Database /><div><strong>{bank.questions.length} 道题</strong><span>文件或链接都会包含题库简介、来源署名、题干、选项与答案，并采用当前修订后的版本</span></div></div>{(sourceLine || bank.author || bank.copyrightNotice) && <div className="share-bank-source"><ShieldCheck /><div><strong>{sourceLine || "题库来源待补充"}</strong>{bank.author && <p>作者 / 编者：{bank.author}</p>}{bank.copyrightNotice && <p>版权说明：{bank.copyrightNotice}</p>}</div></div>}{bank.description && <div className="share-bank-description"><FileText /><div><strong>随题库分享的简介</strong><p>{bank.description}</p></div></div>}<button className={`copyright-check ${accepted ? "checked" : ""}`} role="checkbox" aria-checked={accepted} onClick={() => setAccepted((value) => !value)}><i>{accepted && <Check />}</i><span>我已确认拥有必要权限，并会尊重题库原作者与相关权利人的版权。</span></button>{shareUrl && <div className="share-link-result"><Link2 /><div><strong>导入链接已生成 · 7 天有效</strong><input aria-label="题库导入链接" readOnly value={shareUrl} onFocus={(event) => event.currentTarget.select()} /></div><button type="button" aria-label="复制导入链接" onClick={() => void copyShareLink(shareUrl)}><Copy /></button><a href={shareUrl} target="_blank" rel="noreferrer" aria-label="在新窗口测试导入链接"><ExternalLink /></a></div>}{message && <p className="share-message">{message}</p>}<footer><button className="ghost-action" onClick={() => accepted && downloadFile(makeFile())} disabled={!accepted}><Download />保存分享文件</button><button className="ghost-action share-link-action" onClick={() => void createImportLink()} disabled={!accepted || creatingLink}><Link2 />{creatingLink ? "正在生成…" : shareUrl ? "复制导入链接" : "生成导入链接"}</button><button className="primary-action" onClick={() => void systemShare()} disabled={!accepted}><Share2 />系统分享</button></footer></section></div>;
}

function IncomingBankShareModal({ share, onImport, onClose }: {
  share: IncomingBankShare;
  onImport: () => void;
  onClose: () => void;
}) {
  const loading = share.status === "loading";
  const importing = share.status === "importing";
  const bank = share.bank;
  return <div className="modal-layer incoming-share-layer"><section className="incoming-share-modal"><header><div><span>QUESTION BANK INVITATION</span><h2>{loading ? "正在打开题库分享…" : share.status === "error" ? "分享链接暂时无法打开" : `收到“${bank?.name}”`}</h2></div><button onClick={onClose} disabled={importing}><X /></button></header>{loading ? <div className="incoming-share-loading"><RefreshCw className="spinning" /><p>正在安全读取题库信息，请稍候…</p></div> : share.status === "error" ? <div className="incoming-share-error"><AlertCircle /><div><strong>没有导入任何内容</strong><p>{share.error}</p></div></div> : bank && <><div className="incoming-share-summary"><Database /><div><strong>{bank.questions.length} 道题 · {bank.groupName || "未分组"}</strong><p>{bank.description || "分享者没有填写题库简介。导入后可在题库信息中补充。"}</p></div></div>{(bank.sourceTitle || bank.edition || bank.author || bank.copyrightNotice) && <div className="incoming-share-source"><ShieldCheck /><div><strong>{[bank.sourceTitle, bank.edition].filter(Boolean).join(" · ") || "来源信息待补充"}</strong>{bank.author && <p>作者 / 编者：{bank.author}</p>}{bank.copyrightNotice && <p>版权说明：{bank.copyrightNotice}</p>}</div></div>}<div className="share-copyright-alert"><ShieldCheck /><div><strong>导入不代表获得转载或再分发授权</strong><p>请仅在分享者授权范围内学习和使用。导入后请抽查题干、选项与答案；不要传播含敏感信息或未经授权的内容。</p></div></div>{share.expiresAt && <p className="incoming-share-expiry">此链接有效期至 {new Date(share.expiresAt).toLocaleString("zh-CN")}。</p>}</>}<footer><button className="ghost-action" onClick={onClose} disabled={importing}>{share.status === "error" ? "关闭" : "暂不导入"}</button>{bank && <button className="primary-action" onClick={onImport} disabled={importing}><Import />{importing ? "正在导入…" : "确认并导入题库"}</button>}</footer></section></div>;
}

function hasOptionTextSelection(element: HTMLElement) {
  const selection = window.getSelection();
  return Boolean(selection && !selection.isCollapsed && (element.contains(selection.anchorNode) || element.contains(selection.focusNode)));
}

function SourceExportChoice({ question, busy, onChange }: { question: QuizQuestion; busy: boolean; onChange: (value: boolean) => void }) {
  return <label className="external-export-choice source-export-choice"><input type="checkbox" checked={question.personalExplanationExport === true} disabled={busy} onChange={event => onChange(event.target.checked)}/>导出笔记时包含原题解析</label>;
}

function QuizView(props: {
  language: UiLanguage;
  mockExam?: boolean; examFinished?: boolean; mockExamSummary?: ReturnType<typeof gradeMockExam>;
  examStartedAt: number | null; examFinishedAt: number | null; examDuration: number;
  examPinned: boolean; onToggleExamPin: () => void;
  chapterProgress: Progress;
  killedQuestions: string[];
  bankName: string; bankQuestions: QuizQuestion[]; onOpenQuestion: (id: string) => void; onSearchNotes: () => void;
  current: QuizQuestion; currentIndex: number; total: number; completed: number; accuracy: number; selected: string[]; excluded: string[]; submitted: boolean; studyMode: StudyMode;
  examScore?: { earned: number; answeredMaximum: number; total: number };
  result?: "correct" | "wrong"; favorite: boolean; favoriteStars: number; note: string; aiMode: AiMode;
  killed: boolean; relatedQuestions: QuizQuestion[]; relatedProgress: Progress;
  aiTexts: Partial<Record<AiMode, string>>; aiLoading: boolean; mobilePanel: boolean;
  account: AccountSession | null;
  comments: SharedComment[];
  onHome: () => void; onToggleOption: (label: string) => void; onToggleAllOptions: () => void; onExcludeOption: (label: string, beforeClick?: { selected: string[]; excluded: boolean }) => void; onSubmit: () => void;
  instantConfirm: boolean;
  onPrevious: () => void; onNext: () => void; onFavorite: () => void; onAnswerSheet: () => void;
  onSettings: () => void; onNote: (value: string) => void; onAi: (mode: AiMode) => void;
  onSaveAiExplanation: (text: string) => Promise<void>;
  onSourceExplanationExport: (includeInExport: boolean) => Promise<void>;
  onSaveExternalExplanation: (destination: "source" | "ai" | "note", text: string, includeInExport: boolean) => Promise<void>;
  onComment: (text: string, parentId?: string) => Promise<void>; onLikeComment: (id: string) => Promise<void>;
  onReportComment: (id: string) => Promise<void>; onDeleteComment: (id: string) => Promise<void>;
  onRequireLogin: () => void;
  onMobilePanel: () => void; onSearch: () => void;
  onOpenRelated: (questionId: string) => void;
  onUpdateKilled: (questionIds: string[], killed: boolean) => void;
  onFlashcard: (content?:string) => void;
  onEditQuestion: (question: QuizQuestion, children?: QuizQuestion[], labels?: OptionLabelMap) => Promise<void>;
  onAddQuestion: (afterQuestionId: string, question: QuizQuestion) => Promise<void>;
  onDeleteQuestion: (questionId: string) => Promise<void>;
  knownNoteTags: string[];
}) {
  const chapterStats = practiceStats(props.bankQuestions.filter(q => q.category === props.current.category), props.chapterProgress, false, props.killedQuestions);
  const libraryStats = practiceStats(props.bankQuestions, props.chapterProgress, false, props.killedQuestions);
  const [editingQuestion, setEditingQuestion] = useState(false);
  const [addingQuestion, setAddingQuestion] = useState<QuizQuestion | null>(null);
  const [deletingQuestion, setDeletingQuestion] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [showChapters, setShowChapters] = useState(false);
  const [externalEditor, setExternalEditor] = useState<{ id: string; copied: boolean } | null>(null);
  const [sourceExportBusy, setSourceExportBusy] = useState(false);
  const setSourceExportChoice = (value: boolean) => {
    if (sourceExportBusy) return;
    setSourceExportBusy(true);
    void props.onSourceExplanationExport(value).finally(() => setSourceExportBusy(false));
  };
  const { current, total, selected, excluded, submitted, studyMode, result, favorite, favoriteStars, note, aiMode, aiTexts, aiLoading, examScore } = props;
  const firstOptionClick = useRef<{ questionId: string; label: string; selected: string[]; excluded: boolean } | null>(null);
  const questionNumbers = useMemo(() => compactQuestionNumbers(props.bankQuestions, props.bankName), [props.bankQuestions, props.bankName]);
  const currentNumber = questionNumbers.get(current.id);
  const progress = libraryStats.percent;
  const progressLabel = progress.toFixed(2);
  const answerAvailable = current.answer.length > 0;
  const embeddedX = isXQuestion(current) && /【X】\s*$/.test(current.stem);
  const stemTypeMarker = embeddedX ? "【X】" : questionStemTypeMarker(current);
  const displayStem = embeddedX ? current.stem.replace(/【X】\s*$/, "") : current.stem;
  const memorizing = studyMode === "memorize";
  const blind = studyMode === "blind";
  const examActive = Boolean(props.mockExam && !props.examFinished);
  const lastExamQuestion = examActive && props.currentIndex === total - 1;
  const explanationIsAi = /AI/i.test(current.explanationSource ?? "");
  const modeSuffix = props.mockExam ? " · 模" : blind ? " · 盲" : memorizing ? " · 背" : "";
  const questionKind = `${props.currentIndex + 1}•${current.medicalQuestionType || current.questionType || (current.multiple ? "多" : "单")}${modeSuffix}${answerAvailable ? "" : " · 待"}`;
  const kindDescription = [props.mockExam ? "模拟考试" : blind ? "盲刷" : memorizing ? "背题" : "", answerAvailable ? "" : "待答案"].filter(Boolean).join(" · ");
  const beginAddingQuestion = () => setAddingQuestion({
    id: "manual-draft",
    sourceNumber: "待自动编号",
    category: current.category,
    stem: "",
    options: "ABCDE".split("").map((label) => ({ label, text: "" })),
    answer: [],
    answerPending: true,
    multiple: false,
    questionType: "A",
    medicalQuestionType: "A1",
  });
  const t = uiText(props.language);
  return <div className="quiz-shell">
    <header className="quiz-header"><button className="icon-button" onClick={props.onHome} aria-label={t.home}><ChevronLeft /></button><Brand compact /><div className="quiz-header-progress"><button className="chapter-trigger" onClick={() => setShowChapters(true)} title="打开章节目录">{props.bankName}{examScore ? ` · 首次得分 ${examScore.earned}/${examScore.total}` : ""} ▾</button><div><i style={{ width: `${progress}%` }} /></div><b title={`已完成 ${props.completed}/${total} · 学习进度 ${progressLabel}% · 正确率 ${props.accuracy.toFixed(2)}%`}>进度 {progressLabel}% · 正确率 {props.accuracy.toFixed(2)}% · 章节 {chapterStats.answered}/{chapterStats.total} · 全库 {libraryStats.answered}/{libraryStats.total}</b></div><button className="icon-button" onClick={props.onSettings} aria-label="练习设置"><Settings2 /></button></header>
    {props.mockExam && <div className="mock-exam-banner"><span role="status">{props.mockExamSummary ? `📋 本场 ${props.mockExamSummary.earned}/${props.mockExamSummary.maximum} 分 · 正确 ${props.mockExamSummary.correct} · 错误 ${props.mockExamSummary.wrong} · 未答 ${props.mockExamSummary.unanswered} · 待答案 ${props.mockExamSummary.pending}` : "📝 独立盲考 · 选择自动保存在本场，点击“交卷评分”统一核对 · 不影响日常统计"}</span><div className="mock-exam-tools">
      {props.examStartedAt !== null && <MockExamTimer key={props.examStartedAt} startedAt={props.examStartedAt} finishedAt={props.examFinishedAt} defaultMinutes={props.examDuration} />}
      <button type="button" className="exam-pin-button" aria-pressed={props.examPinned} onClick={props.onToggleExamPin}><Pin size={17} fill={props.examPinned ? "currentColor" : "none"} />{props.examPinned ? "已标记" : "标记本题"}</button>
      {examActive && <button className="exam-submit-top" onClick={props.onSubmit}>交卷评分</button>}
    </div></div>}
    <div className="quiz-workspace">
      <section className="question-pane">
        <div className="question-topline"><div><span className={`question-kind ${current.multiple ? "multi" : ""}`} title={kindDescription || undefined}>{questionKind}</span><span className="question-number" title={currentNumber?.details ?? `原题号 ${current.sourceNumber}`} aria-label={currentNumber?.details ?? `原题号 ${current.sourceNumber}`}>{currentNumber?.label ?? current.sourceNumber}</span></div><div className="question-top-actions"><button className="question-add-trigger" onClick={beginAddingQuestion} aria-label="新增题目"><Plus size={16} />增</button><button className="question-delete-trigger" onClick={() => { setDeleteError(""); setDeletingQuestion(true); }} aria-label="删除题目"><Trash2 size={16} />删</button><button className="question-edit-trigger" onClick={() => setEditingQuestion(true)} aria-label="纠错编辑"><Pencil size={16} />改</button><button className="question-search-trigger" onClick={props.onSearch} aria-label="搜索题目"><Search size={16} />查</button><button className={`question-kill-trigger ${props.killed ? "active" : ""}`} onClick={() => props.onUpdateKilled([current.id], !props.killed)} aria-label={props.killed ? "本题已斩" : "斩题"}><Scissors size={16} />斩</button><button className="question-flash-trigger" onClick={() => props.onFlashcard()} title="将正确答案制成闪卡">⚡ 闪</button><button className={favorite ? "favorite active" : "favorite"} onClick={props.onFavorite} aria-label={favorite ? `精选 ${favoriteStars} 星，取消精选` : "加入精选"} title={favorite ? `精选 ${favoriteStars} 星` : "加入精选"}><Star size={17} fill={favorite ? "currentColor" : "none"} />{favorite ? favoriteStars : "精选"}</button></div></div>
        {props.killed && <div className="killed-question-banner"><Scissors size={18} /><div><strong>本题已斩</strong></div><button onClick={() => props.onUpdateKilled([current.id], false)}>恢复本题</button></div>}
        {current.sharedStem && <section className="shared-medical-stem"><span>{current.medicalQuestionType === "A4" ? "递进病例" : "共用题干"}</span><p><MathText text={current.sharedStem} /></p><QuestionImages images={current.sharedStemImages} label="共用题干图片" /></section>}
        {props.relatedQuestions.length > 1 && <section className="linked-question-group"><header><strong>同组题目</strong></header><div>{props.relatedQuestions.map((question) => <button key={question.id} className={`${question.id === current.id ? "active" : ""} ${props.relatedProgress[question.id] ?? ""}`} onClick={() => props.onOpenRelated(question.id)}><b title={`原题号 ${question.sourceNumber}`}>{questionNumbers.get(question.id)?.label ?? question.sourceNumber}</b><span>{question.stem}</span>{props.relatedProgress[question.id] === "correct" ? <Check size={14} /> : props.relatedProgress[question.id] === "wrong" ? <X size={14} /> : null}</button>)}</div></section>}
        <article className="question-body"><h1><MathText text={displayStem} />{stemTypeMarker && <span className="question-stem-type">{stemTypeMarker}</span>}{isXQuestion(current) && !submitted && !memorizing && <button type="button" className="question-select-all" aria-pressed={current.options.length > 0 && current.options.every(option => selected.includes(option.label))} onClick={props.onToggleAllOptions}>{current.options.length > 0 && current.options.every(option => selected.includes(option.label)) ? "取消全选" : "全选"}</button>}</h1><QuestionImages key={current.id} images={current.sourceImages} extraImages={current.images} missing={current.imageSourceMissing || current.imagePending} />{!submitted && !memorizing && <p className="choose-hint option-gesture-hint">{props.instantConfirm ? examActive ? lastExamQuestion ? "单击确认 · 交卷后判分" : "单击确认并下一题" : "单击确认 · 右侧按钮排除" : "单击选择或取消 · 双击排除干扰项"}</p>}<div className="answer-options">{current.options.map((option) => {
          const picked = selected.includes(option.label);
          const ruledOut = excluded.includes(option.label);
          const isAnswer = submitted && current.answer.includes(option.label);
          const isWrong = submitted && picked && !current.answer.includes(option.label);
          return <AnnotatedOption key={`${current.id}-${option.label}`} label={option.label} submitted={submitted} excluded={ruledOut} onExclude={() => props.onExcludeOption(option.label)} note={note} onNote={props.onNote} choice={<div role="button" tabIndex={submitted ? -1 : 0} className={`answer-option ${picked ? "selected" : ""} ${ruledOut ? "excluded" : ""} ${isAnswer ? "correct" : ""} ${isWrong ? "wrong" : ""}`} aria-pressed={picked} aria-disabled={submitted} title={props.instantConfirm ? "点击即确认此答案" : ruledOut ? "已排除；单击可重新选择，双击取消排除" : "单击选择或取消，双击排除"} onKeyDown={event => { if (!submitted && !event.repeat && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); props.onToggleOption(option.label); } }} onClick={(event) => { if (submitted || event.detail > 1 || hasOptionTextSelection(event.currentTarget)) return; firstOptionClick.current = event.detail === 1 ? { questionId: current.id, label: option.label, selected, excluded: ruledOut } : null; props.onToggleOption(option.label); }} onDoubleClick={props.instantConfirm || submitted ? undefined : (event) => { event.preventDefault(); if (hasOptionTextSelection(event.currentTarget)) window.getSelection()?.removeAllRanges(); const first = firstOptionClick.current; firstOptionClick.current = null; props.onExcludeOption(option.label, first?.questionId === current.id && first.label === option.label ? first : undefined); }}><span>{option.label}</span><p className="answer-option-text"><MathText text={option.text} /></p>{ruledOut && !submitted ? <em className="answer-state-label excluded-label"><X size={16} />已排除</em> : isAnswer ? <em className="answer-state-label correct-label"><Check size={16} />正确</em> : isWrong ? <em className="answer-state-label wrong-label"><X size={16} />错误</em> : null}</div>}><QuestionImages images={option.sourceImages} extraImages={option.images} label={`${option.label} 选项图片`} /></AnnotatedOption>;
        })}</div></article>
        <div className={`quiz-actions ${blind && !submitted ? "blind-actions" : ""}`}>{blind && !submitted ? <button className="blind-check-action" onClick={props.onSubmit} disabled={!selected.length && !props.mockExam}><Eye size={17} />{props.mockExam ? "交卷评分" : answerAvailable ? "对答案" : "锁定作答"}</button> : <button className="subtle-button" onClick={props.onPrevious}><ChevronLeft size={17} />上一题</button>}{submitted || memorizing || blind ? <button className="primary-action" onClick={props.onNext}>下一题<ChevronRight size={17} /></button> : <button className="primary-action" onClick={props.onSubmit} disabled={!selected.length && !props.mockExam}>{answerAvailable ? t.confirm : "锁定作答"}<ArrowRight size={17} /></button>}</div>
        {submitted && !examActive && <div className="external-explanation-actions">
          <button type="button" onClick={async () => {
            let copied = false;
            try { await navigator.clipboard.writeText(copyableQuestionText(current)); copied = true; } catch { /* Manual copy is available in the editor. */ }
            setExternalEditor({ id: current.id, copied });
          }}><Copy size={15} />复制题目</button>
          <button type="button" onClick={() => setExternalEditor({ id: current.id, copied: false })}><Pencil size={15} />录入 / 编辑解析</button>
        </div>}
        {memorizing && answerAvailable && <div className="result-strip memorize-answer"><span><Eye /></span><div><strong>标准答案已展开</strong><p>题库答案：{current.answer.join("、")} · 背题模式不会计入对错记录</p></div><button onClick={() => props.onAi("summary")}><Sparkles size={16} />生成解析</button></div>}
        {!memorizing && submitted && answerAvailable && <div className={`result-strip ${result}`}><span>{result === "correct" ? <CheckCircle2 /> : <AlertCircle />}</span><div><strong>{result === "correct" ? "√ 正确" : "× 错误"}</strong><p>你的答案：{selected.join("、")} · 题库答案：{current.answer.join("、")}</p></div><button onClick={() => props.onAi("summary")}><Sparkles size={16} />生成解析</button></div>}
        {submitted && !answerAvailable && <div className="result-strip pending-answer"><span><Clock3 /></span><div><strong>{memorizing ? "本题暂无标准答案" : "本题选择已锁定，等待答案"}</strong><p>{memorizing ? "导入答案后再使用背题模式，即可直接查看。" : `你的选择：${selected.join("、")} · 导入答案后会自动核对`}</p></div></div>}
        {submitted && hasSourceExplanation(current) && <section className="source-explanation" data-explanation-kind={current.personalExplanation || explanationIsAi ? "ai" : "source"}><header><span>{current.personalExplanation || explanationIsAi ? <BrainCircuit size={17} /> : <FileText size={17} />}</span><div><strong>{current.personalExplanation ? "原题解析 · 个人整理" : explanationIsAi ? "AI 解析" : "原题解析"}</strong><small>{current.personalExplanation ? "外部解析 · 原文保留" : explanationIsAi ? "AI 生成并手动保存 · 不能替代教材原文" : "来自导入文件 · 请结合教材版本核对"}</small></div></header>{current.personalExplanation ? <MarkdownNotePreview value={current.personalExplanation} /> : current.explanation && <MarkdownNotePreview value={current.explanation} />}<QuestionImages images={current.explanationImages} label="解析图片" /><footer>解析来源：{current.personalExplanation ? "个人保存的外部解析" : current.explanationSource || current.answerSource || "导入文件中的答案或解析部分"}</footer><SourceExportChoice question={current} busy={sourceExportBusy} onChange={setSourceExportChoice} /></section>}
        {!memorizing && !submitted && <div className={`mobile-submit-bar ${blind ? "blind" : ""}`}><button onClick={props.onSubmit} disabled={!selected.length && !props.mockExam}>{blind ? <Eye size={18} /> : <CheckCircle2 size={18} />}{props.mockExam ? "交卷评分" : blind && answerAvailable ? "对答案" : answerAvailable ? t.confirm : "锁定作答"}</button><small>{selected.length ? `已选择 ${selected.join("、")}` : blind ? "可先选答案并继续做题" : "选择答案后再确认"}</small></div>}
      </section>
      <LearningPanel onFlashcard={props.onFlashcard} bankName={props.bankName} onSearchNotes={props.onSearchNotes} current={current} submitted={submitted} note={note} knownNoteTags={props.knownNoteTags} aiMode={aiMode} aiTexts={aiTexts} aiLoading={aiLoading} account={props.account} comments={props.comments} onNote={props.onNote} onAi={props.onAi} onSaveAiExplanation={props.onSaveAiExplanation} sourceExportBusy={sourceExportBusy} onSourceExportChoice={setSourceExportChoice} onComment={props.onComment} onLikeComment={props.onLikeComment} onReportComment={props.onReportComment} onDeleteComment={props.onDeleteComment} onRequireLogin={props.onRequireLogin} />
    </div>
    <button className={`tablet-quiz-action ${examActive ? "exam-submit-floating" : ""}`} onClick={examActive ? props.onSubmit : submitted || memorizing || blind ? props.onNext : props.onSubmit} disabled={!examActive && !submitted && !memorizing && !blind && !selected.length}>{examActive ? <><CheckCircle2 /><span>交卷评分</span></> : submitted || memorizing || blind ? <><span>下一题</span><ChevronRight /></> : <><CheckCircle2 /><span>确认答案</span></>}</button>
    <nav className="quiz-bottom"><button onClick={props.onPrevious}><ChevronLeft /><span>{t.previous}</span></button><button onClick={props.onAnswerSheet}><ListChecks /><span>{t.answerSheet}</span></button><button className={favorite ? "active" : ""} onClick={props.onFavorite}><Star fill={favorite ? "currentColor" : "none"} /><span>{t.favorites}</span></button><button onClick={props.onMobilePanel}><MessageCircle /><span>{t.learning}</span></button><button onClick={props.onSettings}><Settings2 /><span>{t.settings}</span></button><button className="mobile-next" onClick={props.onNext}><ChevronRight /><span>{lastExamQuestion ? "交卷评分" : t.next}</span></button></nav>
      {props.mobilePanel && <div className="mobile-learning"><button className="drawer-close" aria-label="关闭学习区" onClick={props.onMobilePanel}><X /></button><LearningPanel onFlashcard={props.onFlashcard} bankName={props.bankName} onSearchNotes={props.onSearchNotes} current={current} submitted={submitted} note={note} knownNoteTags={props.knownNoteTags} aiMode={aiMode} aiTexts={aiTexts} aiLoading={aiLoading} account={props.account} comments={props.comments} onNote={props.onNote} onAi={props.onAi} onSaveAiExplanation={props.onSaveAiExplanation} sourceExportBusy={sourceExportBusy} onSourceExportChoice={setSourceExportChoice} onComment={props.onComment} onLikeComment={props.onLikeComment} onReportComment={props.onReportComment} onDeleteComment={props.onDeleteComment} onRequireLogin={props.onRequireLogin} /></div>}
      {showChapters && <ChapterDirectory killed={props.killedQuestions} questions={props.bankQuestions} progress={props.chapterProgress} currentQuestionId={current.id} onOpen={props.onOpenQuestion} onClose={() => setShowChapters(false)} />}
      {editingQuestion && <QuestionCorrectionModal question={current} bankQuestions={props.bankQuestions} onSave={props.onEditQuestion} onClose={() => setEditingQuestion(false)} />}
      {addingQuestion && <QuestionCorrectionModal creating question={addingQuestion} onSave={(question) => props.onAddQuestion(current.id, question)} onClose={() => setAddingQuestion(null)} />}
      {submitted && !examActive && externalEditor?.id === current.id && <ExternalExplanationEditor key={current.id} question={current} copied={externalEditor.copied} generated={aiTexts.summary} onSave={props.onSaveExternalExplanation} onClose={() => setExternalEditor(null)} />}
      {deletingQuestion && <div className="modal-layer question-delete-layer" onMouseDown={() => !deleteBusy && setDeletingQuestion(false)}><section className="question-delete-modal" onMouseDown={(event) => event.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="question-delete-title"><span><Trash2 /></span><div><h2 id="question-delete-title">删除原题号 {current.sourceNumber}？</h2><p>本题及其作答、精选、笔记和斩题记录将删除。</p>{deleteError && <em>{deleteError}</em>}</div><footer><button className="ghost-action" disabled={deleteBusy} onClick={() => setDeletingQuestion(false)}>取消</button><button className="danger-action" disabled={deleteBusy} onClick={async () => { setDeleteBusy(true); setDeleteError(""); try { await props.onDeleteQuestion(current.id); setDeletingQuestion(false); } catch (error) { setDeleteError(error instanceof Error ? error.message : "删除失败，请稍后重试"); } finally { setDeleteBusy(false); } }}><Trash2 />{deleteBusy ? "正在删除…" : "确认删除"}</button></footer></section></div>}
  </div>;
}

function ExternalExplanationEditor({ question, copied, generated, onSave, onClose }: {
  question: QuizQuestion; copied: boolean; generated?: string;
  onSave: (destination: "source" | "ai" | "note", text: string, includeInExport: boolean) => Promise<void>; onClose: () => void;
}) {
  const [destination, setDestination] = useState<"source" | "ai" | "note">("ai");
  const [draft, setDraft] = useState(question.aiExplanation || generated || "");
  const [includeInExport, setIncludeInExport] = useState(question.aiExplanationExport !== false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copyStatus, setCopyStatus] = useState(copied);
  const questionText = copyableQuestionText(question);
  const chooseDestination = (next: "source" | "ai" | "note") => {
    if (destination === next) return;
    setDestination(next);
    setIncludeInExport(next === "source" ? question.personalExplanationExport === true : next === "ai" ? question.aiExplanationExport !== false : true);
    setPreview(false);
    // Keep pasted content when changing its destination; never silently
    // substitute an existing explanation for newly entered text.
  };
  const loadExisting = () => {
    setDraft(destination === "source" ? question.personalExplanation || question.explanation || ""
      : destination === "ai" ? question.aiExplanation || generated || "" : "");
    setPreview(false);
  };
  const save = async () => {
    if (busy || !draft.trim()) return;
    setBusy(true); setError("");
    try { await onSave(destination, draft, includeInExport); onClose(); }
    catch (e) { setError(e instanceof Error ? e.message : "保存失败，请重试"); }
    finally { setBusy(false); }
  };
  return <div className="modal-layer question-edit-layer" onMouseDown={() => !busy && onClose()}>
    <section role="dialog" aria-modal="true" aria-labelledby="external-explanation-title" className="question-edit-modal external-explanation-modal" onMouseDown={e => e.stopPropagation()}>
      <header><div><h2 id="external-explanation-title">外部解析 · Markdown</h2><p>{copyStatus ? "题目已复制（不含答案）。发送给外部 AI，返回后粘贴解析。" : "复制无答案题面，或编辑并保存已有解析。"}</p></div><button aria-label="关闭解析编辑" disabled={busy} onClick={onClose}><X /></button></header>
      <div className="question-edit-scroll external-explanation-scroll">
        <details open={!copyStatus || undefined}><summary>无答案题面</summary><AutoSizeTextarea aria-label="无答案题面" rows={4} readOnly value={questionText} onFocus={e => e.currentTarget.select()}/><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(questionText); setCopyStatus(true); setError(""); } catch { setError("自动复制失败，请长按或选中上方题面复制。"); } }}><Copy size={14}/>{copyStatus ? "再次复制" : "复制题目"}</button></details>
        <fieldset><legend>保存到</legend><div className="external-destination">{([["source","原题解析"],["ai","AI 解析"],["note","我的笔记"]] as const).map(([id,label]) => <button type="button" key={id} aria-pressed={destination === id} className={destination === id ? "active" : ""} onClick={() => chooseDestination(id)}>{label}</button>)}</div></fieldset>
        <p className="external-editor-hint">{destination === "source" ? "个人整理会显示在原题解析，保留导入的原文。" : destination === "note" ? "追加至现有笔记，不覆盖已有批注或笔记。" : "保留在本题的 AI 解析，随个人题库同步。"}</p>
        <div className="external-editor-toolbar"><button type="button" aria-pressed={!preview} onClick={() => setPreview(false)}>Markdown 编辑</button><button type="button" aria-pressed={preview} onClick={() => setPreview(true)}>预览</button>{destination !== "note" && <button type="button" onClick={loadExisting}>载入已有解析</button>}</div>
        {preview ? <MarkdownNotePreview value={draft}/> : <AutoSizeTextarea aria-label="解析 Markdown 编辑" value={draft} onChange={e => setDraft(e.target.value)} rows={8} placeholder="粘贴外部 AI 的 Markdown 解析…" />}
        <label className="external-export-choice"><input type="checkbox" checked={includeInExport} onChange={e=>setIncludeInExport(e.target.checked)}/>学习笔记导出时包含这份解析</label>
        {error && <p role="alert" className="external-editor-error">{error}</p>}
      </div>
      <footer><button className="ghost-action" disabled={busy} onClick={onClose}>取消</button><button className="primary-action" disabled={busy || !draft.trim()} onClick={() => void save()}><Check size={16}/>{busy ? "保存中…" : "保存解析"}</button></footer>
    </section>
  </div>;
}

function parseKillNumberSpec(value: string) {
  const result = new Set<number>();
  for (const rawPart of value.replace(/[，、；;]/g, ",").split(",")) {
    const part = rawPart.trim();
    if (!part) continue;
    const range = part.match(/^(\d{1,4})\s*[-—–~～至]\s*(\d{1,4})$/);
    if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      if (start <= end && end - start <= 500) for (let number = start; number <= end; number += 1) result.add(number);
      continue;
    }
    if (/^\d{1,4}$/.test(part)) result.add(Number(part));
  }
  return result;
}

function KillQuestionsModal({ questions, onApply, onClose }: {
  questions: QuizQuestion[];
  onApply: (ids: string[], killed: boolean) => void; onClose: () => void;
}) {
  const [range, setRange] = useState("");
  const requested = parseKillNumberSpec(range);
  const matched = questions.filter((_, index) => requested.has(index + 1));
  return <div className="modal-layer batch-kill-layer" onMouseDown={onClose}><section className="kill-question-modal" role="dialog" aria-modal="true" aria-label="批量斩题" onMouseDown={(event) => event.stopPropagation()}><header><div><h2>批量斩题 ✂️</h2></div><button onClick={onClose} aria-label="关闭批量斩题"><X /></button></header><div className="batch-kill-section"><label htmlFor="kill-question-range">答题卡题号</label><input id="kill-question-range" value={range} onChange={(event) => setRange(event.target.value)} placeholder="如 1-31，35，40-42" /><p>匹配 {matched.length} / {questions.length} 题</p><div className="batch-kill-actions"><button disabled={!matched.length} onClick={() => onApply(matched.map((question) => question.id), true)}><Scissors size={17} />确认批量斩题</button><button disabled={!matched.length} onClick={() => onApply(matched.map((question) => question.id), false)}><RotateCcw size={17} />恢复这些题</button></div></div></section></div>;
}

function QuestionCorrectionModal({ question, bankQuestions = [], creating = false, onSave, onClose }: {
  question: QuizQuestion;
  bankQuestions?: QuizQuestion[];
  creating?: boolean;
  onSave: (question: QuizQuestion, children?: QuizQuestion[], labels?: OptionLabelMap) => Promise<void>;
  onClose: () => void;
}) {
  const [stem, setStem] = useState(() => removeSharedPrefix(question.stem, question.sharedStem ?? "") || question.stem);
  const [sharedStem, setSharedStem] = useState(question.sharedStem ?? "");
  const [category, setCategory] = useState(question.category);
  const [addedChildren, setAddedChildren] = useState<string[]>([]);
  const [childStems, setChildStems] = useState<Record<string, string>>({});
  const [options, setOptions] = useState(question.options.map((option) => ({ ...option, originalLabel: option.label as string | undefined })));
  const [answer, setAnswer] = useState([...question.answer]);
  const originalType = editableQuestionType(question);
  const [medicalType, setMedicalType] = useState<MedicalQuestionType>(originalType);
  const [typeManuallySelected, setTypeManuallySelected] = useState(question.medicalTypeManual === true);
  const [explanation, setExplanation] = useState(question.explanation ?? "");
  const [answerVisible, setAnswerVisible] = useState(creating || question.answer.length === 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const allowMultiple = medicalType === "X";
  const sharedCase = medicalType === "A3" || medicalType === "A4";
  const declaredMembers = declaredSharedStemMembers(question, bankQuestions);
  const separateStem = sharedCase || (medicalType === originalType && ["A2", "B1", "C"].includes(medicalType)
    && Boolean(question.sharedStem || question.sharedStemGroup || question.sharedOptionGroup));
  const individualStem = separateStem ? removeSharedPrefix(stem, sharedStem) : stem.trim();
  const automaticChildren = sharedCase && sharedStem.trim()
    ? medicalType === originalType && declaredMembers.length ? declaredMembers
      : sharedCaseDraft({ ...question, sharedStem }, bankQuestions).children.filter(q => q.id !== question.id && q.examYear === question.examYear && !q.multiple && !q.sharedOptionGroup)
    : [];
  const siblingIds = new Set([...automaticChildren.map(q => q.id), ...addedChildren]);
  const siblings = bankQuestions.filter(q => siblingIds.has(q.id));
  const childStem = (q: QuizQuestion) => childStems[q.id] ?? removeSharedPrefix(q.stem, q.sharedStem || question.sharedStem || sharedStem);
  const nextChild = bankQuestions.slice(bankQuestions.findIndex(q => q.id === question.id) + 1)
    .find(q => q.category === question.category && q.examYear === question.examYear && !siblingIds.has(q.id) && !q.multiple && !q.sharedOptionGroup && !q.sharedStemGroup);
  const medicalTypes: MedicalQuestionType[] = [
    "A1",
    "A2",
    "A3",
    "A4",
    "B1",
    "C",
    "X",
  ];
  const normalizedOriginalAnswer = [...question.answer].sort().join("");
  const answerChanged = answer.map(label => options.find(option => option.label === label)?.originalLabel ?? "_").sort().join("") !== normalizedOriginalAnswer
    || medicalType !== originalType;
  const valid = Boolean(
    individualStem.trim()
    && (!sharedCase || (sharedStem.trim() && siblings.every(q => childStem(q).trim())))
    && options.length >= 2
    && options.every((option) => option.text.trim() || option.images?.length || option.sourceImages?.length)
    && (!creating || answer.length > 0)
    && answer.every((label) => options.some((option) => option.label === label)),
  );

  const toggleAnswer = (label: string) => {
    if (allowMultiple) {
      setAnswer((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label]);
    } else {
      setAnswer([label]);
    }
  };

  const changeMedicalType = (nextType: MedicalQuestionType) => {
    setTypeManuallySelected(true);
    setMedicalType(nextType);
    if (nextType === "A3" || nextType === "A4") {
      const draft = sharedCaseDraft({ ...question, stem, sharedStem }, bankQuestions);
      setSharedStem(draft.sharedStem);
      if (draft.sharedStem) setStem(removeSharedPrefix(stem, draft.sharedStem));
    } else if (separateStem) {
      setStem([sharedStem.trim(), stem.trim()].filter(Boolean).join("\n"));
      setSharedStem("");
      setAddedChildren([]);
    }
    if (nextType !== "X") setAnswer((current) => current.slice(0, 1));
  };

  const addOption = () => {
    const label = "ABCDEFG"[options.length];
    if (!label) return;
    setOptions((current) => [...current, { label, text: "", originalLabel: undefined }]);
  };

  const applyOptionOrder = (items: typeof options) => {
    const relabeled = relabelOptions(items);
    setOptions(relabeled.items);
    setAnswer(current => remapOptionLabels(current, relabeled.labels));
  };

  const moveOption = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= options.length) return;
    const next = [...options];
    [next[index], next[target]] = [next[target], next[index]];
    applyOptionOrder(next);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    applyOptionOrder(options.filter((_, optionIndex) => optionIndex !== index));
  };

  const clearOption = (index: number) => setOptions((current) => current.map((item, i) => i === index ? { ...item, text: "" } : item));
  const cutOption = async (index: number) => {
    const originalText = options[index].text;
    try {
      await navigator.clipboard.writeText(originalText);
      setOptions((current) => current.map((item, i) => i === index && item.text === originalText ? { ...item, text: "" } : item));
      setError("");
    } catch { setError("无法访问剪贴板，选项内容已保留；请手动复制或剪切。📋"); }
  };

  const save = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError("");
    try {
      const labels = new Map<string, string>();
      for (const option of options) if (option.originalLabel) labels.set(option.originalLabel, option.label);
      const labelsChanged = !creating && question.options.some(option => labels.get(option.label) !== option.label);
      await onSave({
        ...question,
        stem: individualStem.trim(),
        category,
        options: options.map(({ label, text, sourceImages, images }) => ({ label, text: text.trim(), sourceImages, images })),
        draftAnswer: labelsChanged && question.draftAnswer ? remapOptionLabels(question.draftAnswer, labels) : question.draftAnswer,
        answer: [...answer].sort(),
        answerPending: answer.length === 0,
        multiple: medicalType === "X",
        questionType: medicalType === "B1" ? "B" : medicalType === "C" ? "C" : medicalType === "X" ? "X" : "A",
        medicalQuestionType: medicalType,
        medicalTypeManual: typeManuallySelected || undefined,
        sharedStem: separateStem ? sharedStem.trim() || undefined : undefined,
        sharedStemGroup: separateStem ? question.sharedStemGroup : undefined,
        sharedOptionGroup: medicalType === originalType ? question.sharedOptionGroup : undefined,
        explanation: explanation.trim() || undefined,
      }, sharedCase ? siblings.map(q => ({ ...q, stem: childStem(q).trim(), sharedStem: sharedStem.trim(), medicalQuestionType: medicalType, questionType: "A", multiple: false })) : [], labelsChanged ? labels : undefined);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "暂时无法保存修订，请稍后重试");
      setBusy(false);
    }
  };

  return <div className="modal-layer question-edit-layer" onMouseDown={() => !busy && onClose()}>
    <section className={`question-edit-modal ${creating ? "creating" : "editing"}`} role="dialog" aria-modal="true" aria-labelledby="question-edit-title" onMouseDown={(event) => event.stopPropagation()}>
      <header><div><h2 id="question-edit-title">{creating ? "在当前题后新增一道题" : "修订题目与标准答案"}</h2></div><button onClick={onClose} disabled={busy} aria-label={creating ? "关闭新增题目" : "关闭纠错编辑"}><X /></button></header>
      <div className="question-edit-scroll">
        <section className="question-type-edit-section"><header><strong>医学题型</strong></header><div>{medicalTypes.map((type) => <button key={type} className={medicalType === type ? "active" : ""} aria-pressed={medicalType === type} onClick={() => changeMedicalType(type)}><b>{type}</b></button>)}</div></section>
        <label className="question-edit-field"><span>移动到章节</span><select aria-label="移动到章节" value={category} onChange={event => setCategory(event.target.value)}>{[...new Set([question.category, ...bankQuestions.map(q => q.category)])].map(c => <option key={c} value={c}>{c}</option>)}</select></label>
        {separateStem && <section className="shared-case-editor"><label className="question-edit-field"><span>共用题干</span><AutoSizeTextarea aria-label="共用题干" value={sharedStem} rows={4} onChange={event => setSharedStem(event.target.value)} /></label>{sharedCase && !sharedStem.trim() && <button type="button" className="ghost-action" onClick={() => { setSharedStem(stem); setStem(""); }}>将现有题干移到共用题干 📋</button>}</section>}
        <label className="question-edit-field"><span>{separateStem ? `小题 ${question.sourceNumber} · 单独问题` : "题干"}</span><AutoSizeTextarea aria-label={separateStem ? "当前小题问题" : "题干"} value={stem} rows={separateStem ? 2 : 4} onChange={(event) => setStem(event.target.value)} /></label>
        {sharedCase && <section className="shared-case-children"><header><strong>同组小题 · {siblings.length + 1} 题</strong>{!creating && nextChild && <button type="button" className="ghost-action" onClick={() => setAddedChildren(ids => [...ids, nextChild.id])}>＋ 加入后一题 {nextChild.sourceNumber}</button>}</header>{siblings.map(q => <label key={q.id} className="question-edit-field"><span>小题 {q.sourceNumber} · 单独问题{addedChildren.includes(q.id) && <button type="button" onClick={() => setAddedChildren(ids => ids.filter(id => id !== q.id))}>移出</button>}</span><AutoSizeTextarea aria-label={`小题 ${q.sourceNumber} 的问题`} rows={2} value={childStem(q)} onChange={event => setChildStems(values => ({ ...values, [q.id]: event.target.value }))} /></label>)}</section>}
        <section className="option-edit-section"><div><span><strong>题目选项</strong></span><button className="add-option-button" onClick={addOption} disabled={options.length >= 7}>＋ 添加选项</button></div>{options.map((option, index) => <label key={`${option.label}-${index}`}><b>{option.label}</b><AutoSizeTextarea aria-label={`选项 ${option.label}`} rows={1} value={option.text} onChange={(event) => setOptions((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, text: event.target.value } : item))} /><span className="option-edit-tools"><button type="button" onClick={() => moveOption(index, -1)} title={`上移选项 ${option.label}`} aria-label={`上移选项 ${option.label}`} disabled={index === 0 || busy}><ArrowUp size={15} /></button><button type="button" onClick={() => moveOption(index, 1)} title={`下移选项 ${option.label}`} aria-label={`下移选项 ${option.label}`} disabled={index === options.length - 1 || busy}><ArrowDown size={15} /></button><button type="button" onClick={() => clearOption(index)} title={`清空 ${option.label} 选项内容`} aria-label={`清空 ${option.label} 选项内容`}><RotateCcw size={15} /></button><button type="button" onClick={() => void cutOption(index)} title={`剪切 ${option.label} 选项内容`} aria-label={`剪切 ${option.label} 选项内容`} disabled={!option.text}><Scissors size={15} /></button><button className="remove-option-button" onClick={() => removeOption(index)} disabled={options.length <= 2} aria-label={`删除 ${option.label} 选项`}><Trash2 size={16} /></button></span></label>)}</section>
        <section className={`answer-edit-section ${answerVisible ? "revealed" : "concealed"}`}><header><div><strong>标准答案</strong></div></header>{answerVisible ? <div className="answer-edit-choices">{options.map((option) => <button key={option.label} className={answer.includes(option.label) ? "active" : ""} onClick={() => toggleAnswer(option.label)} aria-pressed={answer.includes(option.label)}><i>{answer.includes(option.label) && <Check size={15} />}</i><b>{option.label}</b><span>{option.text || "待补充选项文字"}</span></button>)}</div> : <div className="answer-edit-mask"><div className="answer-blur-preview" aria-hidden="true">{options.slice(0, 4).map((option) => <span key={option.label}><i /><b>{option.label}</b><em>{option.text}</em></span>)}</div><div className="answer-reveal-panel"><button onClick={() => setAnswerVisible(true)}><Eye size={17} />显示并修订答案</button></div></div>}</section>
        <label className="question-edit-field explanation-edit-field"><span>原题解析（可选）</span><AutoSizeTextarea value={explanation} rows={4} onChange={(event) => setExplanation(event.target.value)} /></label>
        {!creating && answerChanged && <div className="answer-revision-warning"><AlertCircle /><strong>请核对新答案再保存。</strong></div>}
        {error && <p className="question-edit-error"><AlertCircle size={17} />{error}</p>}
      </div>
      <footer><button className="ghost-action" onClick={onClose} disabled={busy}>取消</button><button className="primary-action" onClick={() => void save()} disabled={!valid || busy}><CheckCircle2 />{busy ? "正在保存…" : creating ? "插入这道题" : "保存修订"}</button></footer>
    </section>
  </div>;
}

function LearningPanel({ onFlashcard, bankName, current, submitted, note, onSearchNotes, knownNoteTags, aiMode, aiTexts, aiLoading, account, comments, onNote, onAi, onSaveAiExplanation, sourceExportBusy, onSourceExportChoice, onComment, onLikeComment, onReportComment, onDeleteComment, onRequireLogin }: {
  bankName: string; current: QuizQuestion; onFlashcard?: (content?:string)=>void; submitted: boolean; note: string; onSearchNotes: () => void; knownNoteTags: string[]; aiMode: AiMode;
  aiTexts: Partial<Record<AiMode, string>>; aiLoading: boolean; account: AccountSession | null;
  onNote: (value: string) => void; onAi: (mode: AiMode) => void;
  comments: SharedComment[]; onSaveAiExplanation: (text: string) => Promise<void>; sourceExportBusy: boolean; onSourceExportChoice: (value: boolean) => void;
  onComment: (text: string, parentId?: string) => Promise<void>; onLikeComment: (id: string) => Promise<void>;
  onReportComment: (id: string) => Promise<void>; onDeleteComment: (id: string) => Promise<void>;
  onRequireLogin: () => void;
}) {
  const [tagDraft, setTagDraft] = useState("");
  const [notePreview, setNotePreview] = useState(true);
  const [expandedPreview, setExpandedPreview] = useState(false);
  const [noteExpanded, setNoteExpanded] = useState(false);
  const previousNote = useRef({ id: current.id, note });
  useEffect(() => {
    const previous = previousNote.current;
    if (previous.id !== current.id) setNoteExpanded(false);
    else if (previous.note !== note && note.trim()) setNoteExpanded(true);
    previousNote.current = { id: current.id, note };
  }, [current.id, note]);
  const [noteMessage, setNoteMessage] = useState("");
  const [commentDraft, setCommentDraft] = useState("");
  const commentField = useRef<HTMLTextAreaElement>(null);
  const [reply, setReply] = useState<{ id: string; nickname: string; questionId: string } | null>(null);
  const replying = reply?.questionId === current.id ? reply : null;
  const [commentBusy, setCommentBusy] = useState(false);
  const [commentMessage, setCommentMessage] = useState("");
  const [savingExplanation, setSavingExplanation] = useState(false);
  const explanationIsAi = /AI/i.test(current.explanationSource ?? "");
  const modes: Array<{ id: AiMode; label: string; displayLabel?: string; icon: React.ReactNode }> = [
    { id: "summary", label: "AI 解析", icon: <BrainCircuit size={16} /> },
    { id: "pitfall", label: "原题解析", displayLabel: explanationIsAi ? "AI 解析存档" : "原题解析", icon: explanationIsAi ? <BrainCircuit size={16} /> : <FileText size={16} /> },
    { id: "companion", label: "同类考点", icon: <Library size={16} /> },
  ];
  const activeMode = modes.find((mode) => mode.id === aiMode);
  const activeModeLabel = activeMode?.displayLabel ?? activeMode?.label ?? "AI 整理";
  const originalExplanation = current.personalExplanation?.trim() || current.explanation?.trim() || "";
  const generatedText = aiMode === "pitfall" ? undefined : (aiMode === "summary" ? current.aiExplanation || aiTexts[aiMode] : aiTexts[aiMode]);
  const writableAiText = aiMode === "pitfall" ? originalExplanation : generatedText;
  const writeAiNote = () => {
    if (!writableAiText) return;
    const next = appendAiToNote(note, current, activeModeLabel, writableAiText);
    onNote(next);
    setNoteExpanded(true);
    setNoteMessage(next === note ? "这段内容已经在笔记里了" : "AI 内容已写入 Markdown 笔记 ✨");
    window.setTimeout(() => setNoteMessage(""), 1_600);
  };
  const addTag = () => {
    const next = appendTagToNote(note, tagDraft, current);
    if (next !== note) onNote(next);
    setTagDraft("");
  };
  const addKnownTag = (tag: string) => {
    const next = appendTagToNote(note, tag, current);
    if (next !== note) onNote(next);
  };
  const currentTags = parseNoteTags(note);
  const suggestedTags = knownNoteTags.filter((tag) => !currentTags.includes(tag)).slice(0, 16);
  const saveGeneratedExplanation = async () => {
    if (!generatedText || originalExplanation || savingExplanation) return;
    setSavingExplanation(true);
    try {
      await onSaveAiExplanation(generatedText);
      setNoteMessage("已写入原题解析，并随题库同步 ✨");
    } finally {
      setSavingExplanation(false);
    }
  };
  const publishComment = async () => {
    if (!commentDraft.trim() || commentBusy) return;
    setCommentBusy(true);
    setCommentMessage("");
    try {
      await onComment(commentDraft.trim(), replying?.id);
      setReply(null);
      setCommentDraft("");
    } catch (error) {
      setCommentMessage(error instanceof Error ? error.message : "评论发布失败");
    } finally {
      setCommentBusy(false);
    }
  };
  const runCommentAction = async (action: () => Promise<void>) => {
    setCommentMessage("");
    try { await action(); } catch (error) { setCommentMessage(error instanceof Error ? error.message : "操作失败"); }
  };
  return <aside className="learning-panel"><div className="learning-heading"><h2>解析与考点</h2><button className="note-search-trigger" onClick={onSearchNotes}><Search size={16} />搜索笔记</button></div><div className="learning-tabs">{modes.map((mode) => <button key={mode.id} className={aiMode === mode.id ? "active" : ""} onClick={() => onAi(mode.id)}>{mode.icon}{mode.displayLabel ?? mode.label}</button>)}</div>
    <div className="discussion-card"><div className="comment-author"><span className={`comment-avatar ${aiMode}`}><Sparkles size={16} /></span><div><strong>{activeModeLabel}</strong></div></div>{!submitted ? <div className="discussion-placeholder"><CircleHelp size={24} /><p>确认答案后查看解析。</p></div> : aiMode === "pitfall" ? <>{originalExplanation ? <div className={`original-explanation-panel ${explanationIsAi ? "ai-saved" : "source-saved"}`}><MarkdownNotePreview value={originalExplanation} /><small>来源：{current.explanationSource || (current.answerSource === "file" ? "导入文件自带解析" : "当前题库解析")}</small><SourceExportChoice question={current} busy={sourceExportBusy} onChange={onSourceExportChoice} /></div> : <div className="discussion-placeholder"><FileText size={24} /><p>原文件没有附带解析；可切换到“AI 解析”或“同类考点”让 AI 协助整理。</p></div>}{writableAiText && <button className="write-note-button" onClick={writeAiNote}><NotebookPen size={15} />写入笔记</button>}</> : <>{generatedText && <div className="ai-copy"><MarkdownNotePreview value={generatedText} /></div>}{writableAiText && <div className="ai-save-actions"><button className="write-note-button" onClick={writeAiNote}><NotebookPen size={15} />写入笔记</button>{!originalExplanation && <button className="save-original-explanation-button" onClick={() => void saveGeneratedExplanation()} disabled={savingExplanation}><FileText size={15} />{savingExplanation ? "正在保存…" : "录入解析"}</button>}</div>}{aiLoading ? <div className="thinking"><i /><i /><i /><span>正在独立解题</span></div> : !generatedText && <><p className="discussion-intro">{aiMode === "summary" ? "从原题独立作答；记忆题直接给答案，分析题按选项顺序辨析。" : "从当前知识点延伸 3–5 个常一起考、容易混淆或需要联动掌握的考点。"}</p><button className="generate-button" onClick={() => onAi(aiMode)}><Sparkles size={16} />生成解析</button></>}</>}</div>
    {submitted && <details className="optional-ai-dialogue"><summary>追问 AI</summary><AiDialogue onFlashcard={onFlashcard} key={`${account?.id ?? "guest"}:${current.id}`} accountId={account?.id} question={current} renderMarkdown={text => <MarkdownNotePreview value={text} />} onSave={(text) => onNote(appendAiToNote(note, current, "追问 AI", text))} /></details>}
    <details className="note-card collapsible-note-card" open={noteExpanded} onToggle={(event) => setNoteExpanded(event.currentTarget.open)}><summary className="note-card-heading"><NotebookPen size={17} /><strong>我的笔记</strong>{onFlashcard && <button type="button" disabled={!note.trim()} onClick={e=>{e.preventDefault();e.stopPropagation();onFlashcard(note);}}>⚡ 制成闪卡</button>}<button className="note-header-preview" type="button" aria-expanded={notePreview && noteExpanded} disabled={!note.trim()} onClick={event => { event.preventDefault(); event.stopPropagation(); if (notePreview && noteExpanded) setNotePreview(false); else { setNotePreview(true); setNoteExpanded(true); } }}>{notePreview && noteExpanded ? "MD 收起笔记" : "MD 显示笔记"}</button><span>{account ? "自动参与多端同步" : "当前保存在本机"}</span></summary>{notePreview && Boolean(note.trim()) && <section className="note-preview-compact"><header>Markdown 显示效果<button type="button" onClick={() => setExpandedPreview(true)} aria-label="放大笔记预览"><ExternalLink size={14}/>放大查看</button></header><MarkdownNotePreview value={note} /></section>}<div className="note-editor-body"><div className="note-source-line"><FileText size={13} />来源：{noteSource(current)}</div><div className="note-editor-toolbar"><button disabled={!note.trim()} onClick={() => { if (window.confirm("确定清除本题的全部笔记、批注和手绘内容吗？清除会同步至其他设备。")) onNote(""); }}>清除本题笔记</button></div><textarea aria-label="Markdown 编辑" value={note.replace(/```elapse-ink\n[^`]+\n```\n?/g, "").replace(/!\[[^\]]*\]\(data:image\/jpeg;base64,[A-Za-z0-9+/=]+\)/g, "")} onChange={(event) => onNote(`${event.target.value.trimEnd()}\n${noteImageMarkdown(note).join("\n")}${note.match(/```elapse-ink\n[^`]+\n```/)?.[0] ? `\n${note.match(/```elapse-ink\n[^`]+\n```/)![0]}` : ""}`.trim())} placeholder={"# 题目笔记\n\n- 判断依据\n- 易错提醒\n\n> 标签：#待复盘"} /><NoteImages note={note} onNote={onNote} />{currentTags.length > 0 && <div className="note-tag-list">{currentTags.map((tag) => <button key={tag} title={`删除标签 ${tag}`} onClick={() => onNote(removeNoteTag(note, tag))}>#{tag}<X size={12} /></button>)}</div>}<div className="note-tag-entry"><input value={tagDraft} onChange={(event) => setTagDraft(event.target.value)} onKeyDown={(event) => event.key === "Enter" && addTag()} placeholder="添加标签，如：心血管" /><button onClick={addTag} disabled={!tagDraft.trim()}>添加</button></div>{suggestedTags.length > 0 && <div className="note-tag-suggestions"><small>已存标签</small><div>{suggestedTags.map((tag) => <button key={tag} onClick={() => addKnownTag(tag)}>+ #{tag}</button>)}</div></div>}<div className="note-save-state"><span>{noteMessage}</span><small><Send size={14} />已自动保存</small></div><InkNote note={note} onNote={onNote} /></div></details>
    <details className="community-card"><summary className="community-title"><MessageCircle size={17} /><strong>同学讨论</strong><span>{bankName} · {comments.length} 条</span></summary><div className="community-body"><p className="comment-scope-note">当前题库独立讨论 · 原题号 {current.sourceNumber}</p>{account ? <div className="comment-identity"><UserRound size={15} /><span>{account.nickname}</span></div> : <button className="comment-login" onClick={onRequireLogin}><UserRound size={15} />登录后参与讨论</button>}<div className="comment-form">{replying && <div className="comment-reply-target">回复 {replying.nickname}<button type="button" onClick={() => setReply(null)}>取消</button></div>}<textarea ref={commentField} aria-label={replying ? `回复 ${replying.nickname}` : "发表讨论"} value={commentDraft} onChange={(event) => setCommentDraft(event.target.value.slice(0, 300))} placeholder="写下你的判断依据、易错点或疑问…" disabled={!account || commentBusy} /><button onClick={() => void publishComment()} disabled={!account || commentBusy || commentDraft.trim().length < 2}><Send size={14} />{commentBusy ? "发布中…" : "发布"}</button></div>{commentMessage && <p className="comment-message">{commentMessage}</p>}<div className="local-comments">{comments.length ? comments.map((comment) => <article key={comment.id}><div><b>{comment.nickname}{comment.replyTo && <> · 回复 {comment.replyTo}</>}</b><time>{new Date(comment.createdAt).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</time></div><p>{comment.text}</p><div className="comment-tools"><button onClick={() => void runCommentAction(() => onLikeComment(comment.id))}><ThumbsUp size={13} />{comment.likes || "赞"}</button>{comment.status === "published" && !comment.own && <button type="button" onClick={() => { if (!account) { onRequireLogin(); return; } setReply({ id: comment.id, nickname: comment.nickname, questionId: current.id }); commentField.current?.focus(); }}><MessageCircle size={13} />回复</button>}<button onClick={() => void runCommentAction(() => onReportComment(comment.id))}><Flag size={13} />举报</button>{comment.own && <button onClick={() => void runCommentAction(() => onDeleteComment(comment.id))}><Trash2 size={13} />删除</button>}</div></article>) : <p className="empty-comments">暂无讨论。</p>}</div></div></details>
    {expandedPreview && <NotePreviewDialog onClose={() => setExpandedPreview(false)}><MarkdownNotePreview value={note}/></NotePreviewDialog>}
  </aside>;
}

function SettingsModal({ settings, counts, typeCounts, western306SubjectCounts, showWestern306Subjects, onChange, onClose, onStart }: {
  settings: Settings;
  counts: Record<Scope, number>;
  typeCounts: Record<QuestionTypeScope, number>;
  western306SubjectCounts: Record<Western306SubjectScope, number>;
  showWestern306Subjects: boolean;
  onChange: (settings: Settings) => void;
  onClose: () => void;
  onStart: () => void;
}) {
  const update = <K extends keyof Settings>(key: K, value: Settings[K]) => onChange({ ...settings, [key]: value });
  return <div className="modal-layer" onMouseDown={onClose}><section className="settings-modal" onMouseDown={(event) => event.stopPropagation()}><header><div><h2>设置你的练习方式</h2></div><button onClick={onClose}><X /></button></header><div className="setting-section study-mode-section"><label>刷题模式</label><div className="study-mode-grid"><button className={settings.studyMode === "standard" ? "active" : ""} onClick={() => update("studyMode", "standard")}><Target size={19} /><strong>标准练习</strong></button><button className={settings.studyMode === "blind" ? "active" : ""} onClick={() => update("studyMode", "blind")}><EyeOff size={19} /><strong>盲刷</strong></button><button className={settings.studyMode === "memorize" ? "active" : ""} onClick={() => update("studyMode", "memorize")}><Eye size={19} /><strong>背题</strong></button></div></div><div className="setting-section"><label>题目范围</label><div className="choice-grid">{([
    ["all", "全部题目", Library], ["unanswered", "未练题目", Zap], ["wrong", "错题复盘", RotateCcw], ["favorite", "精选题", Star],
  ] as Array<[Scope, string, typeof Library]>).map(([value, label, Icon]) => <button key={value} className={settings.scope === value ? "active" : ""} onClick={() => update("scope", value)}><Icon size={18} /><span>{label}</span><em>{counts[value]}</em></button>)}</div></div>{showWestern306Subjects && <div className="setting-section western306-subject-section"><label>西综 306 · 只练某一科</label><div className="western306-subject-grid"><button className={settings.western306Subject === "all" ? "active" : ""} onClick={() => update("western306Subject", "all")}><strong>全部科目</strong><em>{western306SubjectCounts.all} 道</em></button>{WESTERN_306_SUBJECTS.map((subject) => <button key={subject.id} className={settings.western306Subject === subject.id ? "active" : ""} onClick={() => update("western306Subject", subject.id)}><strong>{subject.label}</strong><em>{western306SubjectCounts[subject.id]} 道</em></button>)}</div></div>}<div className="setting-section"><label>题型范围</label><div className="segmented type-segmented"><button className={settings.questionTypes === "single" ? "active" : ""} aria-pressed={settings.questionTypes === "single"} onClick={() => update("questionTypes", "single")}><CheckCircle2 size={17} /><span>只做非 X 型</span><em>{typeCounts.single} 道</em></button><button className={settings.questionTypes === "cases" ? "active" : ""} aria-pressed={settings.questionTypes === "cases"} onClick={() => update("questionTypes", "cases")}><BookOpen size={17} /><span>只做病例</span><em>{typeCounts.cases} 道</em></button><button className={settings.questionTypes === "all" ? "active" : ""} aria-pressed={settings.questionTypes === "all"} onClick={() => update("questionTypes", "all")}><ListChecks size={17} /><span>全部题型</span><em>{typeCounts.all} 道</em></button></div></div><div className="setting-section"><label>题目顺序</label><div className="segmented"><button className={settings.questionOrder === "sequential" ? "active" : ""} onClick={() => update("questionOrder", "sequential")}><BookOpen size={17} />顺序练习</button><button className={settings.questionOrder === "random" ? "active" : ""} onClick={() => update("questionOrder", "random")}><Shuffle size={17} />随机练习</button></div></div><div className="setting-section"><label>界面主题</label><div className="segmented theme-segmented"><button className={settings.themeMode === "auto" ? "active" : ""} aria-pressed={settings.themeMode === "auto"} title="23:00 至次日 06:00 为夜间" onClick={() => onChange({ ...settings, themeMode: "auto", darkMode: false })}><Clock3 size={17} />自动昼夜</button><button className={settings.themeMode === "system" ? "active" : ""} onClick={() => onChange({ ...settings, themeMode: "system", darkMode: false })}><Settings2 size={17} />跟随设备</button><button className={settings.themeMode === "light" ? "active" : ""} onClick={() => onChange({ ...settings, themeMode: "light", darkMode: false })}><Sun size={17} />日间</button><button className={settings.themeMode === "dark" ? "active" : ""} onClick={() => onChange({ ...settings, themeMode: "dark", darkMode: true })}><Moon size={17} />夜间</button></div></div><div className="switch-list"><SwitchRow label="选项随机" value={settings.shuffleOptions} onChange={(value) => update("shuffleOptions", value)} /><SwitchRow label="点击选项即确认" value={settings.confirmOnOptionClick} onChange={(value) => update("confirmOnOptionClick", value)} /><SwitchRow label="答对自动下一题" value={settings.autoNext} onChange={(value) => update("autoNext", value)} /><SwitchRow label="返回上一题时显示答案" value={settings.showAnswerOnReturn} onChange={(value) => update("showAnswerOnReturn", value)} /><SwitchRow label="错题自动收藏" value={settings.autoFavoriteWrong} onChange={(value) => update("autoFavoriteWrong", value)} /></div><button className="start-button" onClick={onStart} disabled={!counts[settings.scope]}><Play size={17} fill="currentColor" />{counts[settings.scope] ? "开始练习" : "当前筛选没有题目"} <span>{counts[settings.scope]} 道</span></button></section></div>;
}

function SwitchRow({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return <button type="button" className="switch-row" aria-pressed={value} onClick={() => onChange(!value)}><div><strong>{label}</strong></div><i className={value ? "on" : ""}><b /></i></button>;
}

function AnswerSheet({ questions, examPins, progress, favorites, favoriteStars, notes, killed, answerSelections, currentIndex, onBatchAnswers, onDeleteKilled, onUpdateKilled, onJump, onClose }: { questions: QuizQuestion[]; examPins?: readonly string[]; progress: Progress; favorites: string[]; favoriteStars: Record<string, number>; notes: Record<string, string>; killed: string[]; answerSelections: Record<string, string[]>; currentIndex: number; onBatchAnswers: (entries: BatchAnswerEntry[]) => Promise<void>; onDeleteKilled?: () => Promise<void>; onUpdateKilled: (ids: string[], killed: boolean) => void; onJump: (index: number) => void; onClose: () => void }) {
  const favoriteIds = new Set(favorites);
  const killedIds = new Set(killed);
  const [pinOnly, setPinOnly] = useState(false);
  const markedIds = new Set(examPins);
  const [batchOpen, setBatchOpen] = useState(false);
  const [killOpen, setKillOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const currentButtonRef = useRef<HTMLButtonElement | null>(null);
  const pendingCount = pendingAnswerQuestions(questions).length;
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => currentButtonRef.current?.scrollIntoView({ block: "center", inline: "center" }));
    return () => window.cancelAnimationFrame(frame);
  }, [currentIndex]);
  return <><div className="modal-layer answer-layer" onMouseDown={onClose}><section className="answer-sheet" onMouseDown={(event) => event.stopPropagation()}><header><div><h2>答题卡</h2></div><div className="answer-sheet-actions">{examPins && <button className="batch-answer-trigger exam-pin-filter" aria-pressed={pinOnly} title="只看考试中标记的题目" onClick={() => setPinOnly(value => !value)}><Pin size={16} />只看标记 <em>{markedIds.size}</em></button>}{onDeleteKilled && questions.some(q => killedIds.has(q.id)) && <button className="batch-answer-trigger" disabled={deleting} onClick={async () => { if (!window.confirm("确认删除？")) return; setDeleting(true); try { await onDeleteKilled(); onClose(); } catch(e) { setDeleteError(e instanceof Error ? e.message : "删除失败"); } finally { setDeleting(false); } }}><Trash2 size={16}/>{deleting ? "清理中…" : "删除全部已斩"}</button>}{!examPins && <button className="batch-answer-trigger" onClick={() => setKillOpen(true)}><Scissors size={16} />斩题</button>}{!examPins && pendingCount > 0 && <button className="batch-answer-trigger" onClick={() => setBatchOpen(true)}><Plus size={16} />补答案 <em>{pendingCount}</em></button>}<button onClick={onClose} aria-label="关闭答题卡"><X /></button></div></header>{deleteError && <p role="alert">{deleteError}</p>}<div className="answer-legend compact-answer-legend" aria-label="标记图例"><span><i className="done" />正确</span><span><i className="wrong" />错误</span><span title="已选择，尚未核对"><i className="pending" />已选</span><span title="本题待补标准答案"><i className="no-answer">?</i>待补</span><span><i className="killed" />已斩</span><span>✎ 批注</span><span><NotebookPen size={14} aria-hidden="true" /> 笔记</span><span><i className="explanation-lamp" aria-hidden="true" />解析</span><span>★ 精选</span><span><i className="current" />当前</span><span><i />未答</span>{examPins && <span className="exam-pin-legend"><Pin size={14} />标记</span>}</div>{pinOnly && !markedIds.size && <p className="exam-pin-empty">暂无标记题。</p>}<div className="number-grid">{questions.map((question, index) => { const pinned = markedIds.has(question.id); if (pinOnly && !pinned) return null; const isKilled = killedIds.has(question.id); const answerMissing = !question.answer.length; const note = notes[question.id] ?? ""; const annotated = hasOptionAnnotation(note); const hasNote = hasQuestionNote(note); const hasExplanation = hasQuestionExplanation(question); return <button ref={index === currentIndex ? currentButtonRef : undefined} aria-current={index === currentIndex ? "true" : undefined} key={`${question.id}-${index}`} aria-label={`第 ${index + 1} 题${isKilled ? "，已斩" : answerMissing ? "，待答案" : favoriteIds.has(question.id) ? `，精选 ${favoriteStars[question.id] ?? 1} 星` : ""}${annotated ? "，有批注" : ""}${hasNote ? "，有笔记" : ""}${hasExplanation ? "，有解析" : ""}${pinned ? "，考试已标记" : ""}`} className={`${isKilled ? "killed" : answerMissing ? "no-answer" : progress[question.id] ?? (answerSelections[question.id]?.length ? "pending" : "")} ${index === currentIndex ? "current" : ""}`} onClick={() => onJump(index)}>{isKilled ? <span className="sheet-slash">／</span> : index + 1}{pinned && <Pin className="exam-sheet-pin" size={13} fill="currentColor" aria-hidden="true" />}{!isKilled && annotated && <span className="sheet-annotation">✎</span>}{hasNote && <NotebookPen className="sheet-note" size={13} aria-hidden="true" />}{!isKilled && answerMissing && <span className="sheet-answer-missing">?</span>}{hasExplanation && <i className="sheet-explanation-lamp explanation-lamp" title="有解析" aria-hidden="true" />}{favoriteIds.has(question.id) && <span className="sheet-star">★{favoriteStars[question.id] ?? 1}</span>}</button>; })}</div></section></div>{killOpen && <KillQuestionsModal questions={questions} onApply={(ids, killed) => { onUpdateKilled(ids, killed); setKillOpen(false); }} onClose={() => setKillOpen(false)} />}{batchOpen && <BatchAnswerModal questions={questions} onSave={onBatchAnswers} onClose={() => setBatchOpen(false)} />}</>;
}

function BatchAnswerModal({ questions, onSave, onClose }: { questions: QuizQuestion[]; onSave: (entries: BatchAnswerEntry[]) => Promise<void>; onClose: () => void }) {
  const [lockedQuestions] = useState(() => questions);
  const sheetNumbers = useMemo(() => new Map(lockedQuestions.map((question, index) => [question.id, index + 1])), [lockedQuestions]);
  const [pendingIds, setPendingIds] = useState(() => pendingAnswerQuestions(lockedQuestions).map((question) => question.id));
  const [offset, setOffset] = useState(0);
  const [jumpValue, setJumpValue] = useState("");
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const currentBatch = pendingIds.slice(offset, offset + 10).map((id) => lockedQuestions.find((question) => question.id === id)).filter((question): question is QuizQuestion => Boolean(question));
  const selectedEntries = currentBatch.filter((question) => answers[question.id]?.length).map((question) => ({ questionId: question.id, answer: answers[question.id] }));
  const complete = selectedEntries.length > 0;
  const toggle = (question: QuizQuestion, label: string) => setAnswers((current) => {
    const selected = current[question.id] ?? [];
    const multiple = question.questionType === "X" || question.multiple;
    const next = multiple ? selected.includes(label) ? selected.filter((item) => item !== label) : [...selected, label] : [label];
    return { ...current, [question.id]: next };
  });
  const save = async () => {
    if (!complete || busy) return;
    setBusy(true); setError("");
    try {
      await onSave(selectedEntries);
      const savedIds = new Set(selectedEntries.map((entry) => entry.questionId));
      const nextPending = pendingIds.filter((id) => !savedIds.has(id));
      setPendingIds(nextPending);
      setAnswers((current) => Object.fromEntries(Object.entries(current).filter(([id]) => !savedIds.has(id))));
      if (!nextPending.length) onClose();
      else setOffset((value) => Math.min(value, Math.max(0, nextPending.length - 1)));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "答案暂时无法保存，请重试");
    } finally { setBusy(false); }
  };
  const jumpToQuestion = () => {
    const target = jumpValue.trim();
    if (!target) return;
    const answerSheetIndex = Number(target) - 1;
    const targetQuestion = Number.isInteger(answerSheetIndex) && answerSheetIndex >= 0 ? lockedQuestions[answerSheetIndex] : undefined;
    const index = targetQuestion ? pendingIds.indexOf(targetQuestion.id) : -1;
    if (index < 0) return setError(`答题卡第 ${target} 题不存在或已经有答案`);
    setOffset(index); setError("");
  };
  return <div className="modal-layer batch-answer-layer" onMouseDown={() => !busy && onClose()}><section className="batch-answer-modal" role="dialog" aria-modal="true" aria-label="批量补录答案" onMouseDown={(event) => event.stopPropagation()}>
    <header><div><span>BATCH ANSWER · 任意起点</span><h2>批量补答案</h2><p>题号格式：答题卡号 / 原卷号，如 195/01。跳转请输入答题卡号。</p></div><button onClick={onClose} disabled={busy}><X /></button></header>
    <div className="batch-answer-jump"><label htmlFor="batch-answer-start">从答题卡题号开始</label><input id="batch-answer-start" value={jumpValue} onChange={(event) => setJumpValue(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") jumpToQuestion(); }} placeholder="如 137" /><button type="button" onClick={jumpToQuestion}>跳转</button></div>
    <div className="batch-answer-progress"><span>当前显示第 {offset + 1}–{offset + currentBatch.length} 个待答案题 · 已选 {selectedEntries.length} 题</span><i><b style={{ width: `${Math.round(offset / Math.max(1, pendingIds.length) * 100)}%` }} /></i></div>
    <div className="batch-answer-list">{currentBatch.map((question) => { const answerSheetNumber = sheetNumbers.get(question.id) ?? 0; const originalNumber = batchOriginalQuestionNumber(question.sourceNumber); return <article key={question.id}><header><b aria-label={`答题卡第 ${answerSheetNumber} 题${originalNumber ? `，原卷第 ${originalNumber} 题` : ""}`} title={originalNumber ? `答题卡 ${answerSheetNumber} · 原卷 ${originalNumber}` : `答题卡 ${answerSheetNumber}`}>{answerSheetNumber}{originalNumber && <span className="batch-original-number">/{originalNumber}</span>}</b><span>{question.medicalQuestionType || (question.multiple ? "多选题" : "单选题")}</span></header><p>{question.stem}</p><div>{["A", "B", "C", "D", "E"].map((label) => <button key={label} aria-label={`答题卡第 ${answerSheetNumber} 题选择 ${label}`} className={answers[question.id]?.includes(label) ? "active" : ""} onClick={() => toggle(question, label)}><b>{label}</b></button>)}</div></article>; })}</div>
    {error && <p className="batch-answer-error"><AlertCircle size={16} />{error}</p>}<footer><button onClick={onClose} disabled={busy}>稍后再补</button><button className="primary-action" onClick={() => void save()} disabled={!complete || busy}><CheckCircle2 />{busy ? "正在保存…" : `保存已选 ${selectedEntries.length} 题`}</button></footer>
  </section></div>;
}

function BankReplacementModal({ prompt, onChoose }: { prompt: BankReplacementPrompt; onChoose: (choice: BankReplacementChoice) => void }) {
  return <div className="modal-layer bank-replacement-layer"><section className="bank-replacement-modal" role="dialog" aria-modal="true" aria-label="选择同主键题库的更新方式"><header><div><span>SAME QUESTION BANK KEY</span><h2>检测到同一份题库</h2></div><button onClick={() => onChoose("cancel")} aria-label="取消导入"><X /></button></header><div className="bank-replacement-summary"><Database /><div><strong>{prompt.existing.name}</strong><p>现有 {prompt.existing.questions.length} 题 · 新版 {prompt.incoming.questions.length} 题</p></div></div><p>请选择新版题库的写入方式。保留记录时会按原题号沿用进度、首次评分、精选和笔记；完全替换会清空旧题对应的学习记录。</p><footer><button className="ghost-action" onClick={() => onChoose("cancel")}>取消导入</button><button className="replacement-danger" onClick={() => onChoose("replace")}><RotateCcw />完全替换</button><button className="primary-action" onClick={() => onChoose("preserve")}><ShieldCheck />保留刷题记录</button></footer></section></div>;
}

function ImportModal({ state, busy, error, dragActive, reports, fileRef, aiSourceFiles, onExportAiSource, onClose, onFiles, onCancel, onDrag, onDocuments, onMineru, on306, onFlashcards }: { state: ImportUpdate; busy: boolean; error: string; dragActive: boolean; reports: ImportReport[]; fileRef: React.RefObject<HTMLInputElement | null>; aiSourceFiles: AiFallbackFile[]; onExportAiSource: (file: AiFallbackFile) => void; onClose: () => void; onFiles: (files: File[]) => void; onCancel: () => void; onDrag: (value: boolean) => void; onDocuments: (file?: File) => void; onMineru: () => void; onFlashcards: () => void; on306: () => void }) {
  const [promptCopied, setPromptCopied] = useState(false);
  const importStage = state.progress >= 90 ? 4 : state.progress >= 58 ? 3 : state.progress > 0 ? 2 : 1;
  const stages = ["文件准备", "本地提取", "结构识别", "审校保存"];
  return <div className="modal-layer" onMouseDown={() => !busy && onClose()}><section className="import-modal spatial-import-modal" onMouseDown={(event) => event.stopPropagation()}><header><div><span>IMPORT WORKBENCH · JSON FIRST</span><h2>选择最快的题库导入方式</h2><p>红豆与常见普通题库 JSON 均可直接导入；Word / PDF 请先识别。不自动调用 AI。</p></div><button onClick={onClose} disabled={busy} aria-label="关闭导入工作台"><X /></button></header>
    <ol className="import-stage-strip" aria-label="导入流程">{stages.map((label, index) => { const number = index + 1; return <li className={number < importStage ? "done" : number === importStage ? "active" : ""} key={label}><i>{number < importStage ? <Check size={14} /> : number}</i><span>{label}</span></li>; })}</ol>
    <div className="import-workbench-grid">
      <div className={`drop-zone ${dragActive ? "drag" : ""}`} onDragOver={(event) => { event.preventDefault(); onDrag(true); }} onDragLeave={() => onDrag(false)} onDrop={(event) => { event.preventDefault(); onDrag(false); const files = Array.from(event.dataTransfer.files); if (files.some((file) => /\.(doc|docx|pdf)$/i.test(file.name))) onDocuments(files.find((file) => /\.(doc|docx|pdf)$/i.test(file.name))); else if (files.length) onFiles(files); }}><span className="upload-art"><Upload /></span><strong>拖入题库 JSON</strong><p>红豆、三段考 fdata、KQ / 三此主义及常见题目数组自动识别。无法识别时再使用下方 AI 整理示例。</p><button onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? "正在逐个导入…" : "选择 JSON 文件"}</button><input ref={fileRef} type="file" multiple accept=".json,application/json" hidden onChange={(event) => { const files = Array.from(event.target.files ?? []); if (files.length) onFiles(files); event.currentTarget.value = ""; }} /></div>
      <aside className="import-capability-panel"><button type="button" className="mineru-entry" onClick={onMineru} disabled={busy}><ScanText /><span><strong>MinerU 题库工作台</strong><small>多份 Hybrid JSON 合并、重复页清理、公式排版与一键入库</small></span><ArrowRight /></button><button type="button" className="western306-entry" onClick={on306} disabled={busy}><Target /><span><strong>西综 306 标准化工作台</strong><small>2017 年起 165 题、A/B/X 型、A-D 四选项与答案配套校验</small></span><ArrowRight /></button><button type="button" className="document-entry" onClick={() => onDocuments()} disabled={busy}><FileText /><span><strong>Word / PDF 识别工作台</strong><small>Word 优先；PDF 仅文字提取与 OCR，预览确认后入库</small></span><ArrowRight /></button></aside>
    </div>
    {(busy || state.progress > 0) && <div className="import-progress"><div><span>{state.phase}</span><b>{state.progress}%</b></div><i><b style={{ width: `${state.progress}%` }} /></i><p>{state.detail}</p>{busy && <button type="button" className="import-cancel" onClick={onCancel}><X />取消当前导入</button>}</div>}{reports.length > 0 && <div className="import-report-list">{reports.map((report) => { const source = aiSourceFiles.find((file) => file.id === report.id); return <div className={report.status} key={report.id}>{report.status === "success" ? <CheckCircle2 /> : report.status === "failed" ? <AlertCircle /> : report.status === "cancelled" ? <X /> : report.status === "ai-ready" ? <FileText /> : <Clock3 />}<span><strong>{report.name}</strong><small>{report.detail}</small></span>{source && <button type="button" onClick={() => onExportAiSource(source)}><Download size={16} />下载供 AI 整理的 JSON</button>}</div>; })}</div>}{error && <div className="import-error"><AlertCircle />{error}</div>}<div className="ai-json-guide"><div><strong>让外部 AI 规范题库 JSON</strong><p>先在 Word / PDF 工作台开始识别，再下载「供 AI 整理.json」。也可直接将其他 JSON 与标准示例交给 AI。要求原题解析写入题目顶层 explanation；无解析、无答案按标准留空。</p></div><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(AI_SOURCE_CONVERSION_PROMPT); setPromptCopied(true); } catch { setPromptCopied(false); } }}>{promptCopied ? "已复制" : "复制提示词"}</button><button type="button" onClick={downloadHongdouExample}><Download size={16}/>下载标准示例</button><button type="button" className="ai-source-entry" disabled={busy} onClick={() => onDocuments()}><FileText size={16} />前往提取 Word / PDF</button><details><summary>查看完整提示词</summary><p className="ai-json-prompt-text">{AI_SOURCE_CONVERSION_PROMPT}</p></details></div><FlashcardGuide onImport={onFlashcards} onExtract={() => onDocuments()} disabled={busy} /><p className="privacy-note">JSON 在浏览器本地解析，不会自动调用 AI。Word / PDF 请进入识别工作台；.docx 与 PDF 默认本地提取，旧版 .doc 会临时发送本站服务器内存处理。PDF OCR 效果不佳时，请先制作红豆题库 JSON 再导入。</p></section></div>;
}

function Western306Workbench({ onClose, onSave }: {
  onClose: () => void;
  onSave: (name: string, questions: QuizQuestion[], report: Western306ImportReport) => Promise<void>;
}) {
  const sourceRef = useRef<HTMLInputElement>(null);
  const answerRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [answerFile, setAnswerFile] = useState<File | null>(null);
  const [state, setState] = useState<ImportUpdate>({ phase: "等待原卷", progress: 0, detail: "建议优先使用 OCR 后的 DOCX；扫描 PDF 会在本机先做 OCR" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [report, setReport] = useState<Western306ImportReport | null>(null);
  const [sourceForAi, setSourceForAi] = useState("");
  const [promptCopied, setPromptCopied] = useState(false);

  useEffect(() => () => controllerRef.current?.abort(), []);

  async function standardize() {
    if (!sourceFile || busy) return;
    const controller = new AbortController();
    controllerRef.current = controller;
    setBusy(true);
    setError("");
    setQuestions([]);
    setReport(null);
    setSourceForAi("");
    try {
      const sourceIsJson = /\.json$/i.test(sourceFile.name);
      const sourceJson = sourceIsJson ? await sourceFile.text() : "";
      const sourceQuestions = sourceIsJson ? parseSharedQuestionBankPackage(JSON.parse(sourceJson) as unknown).questions : null;
      const source = sourceIsJson
        ? { text: `${sourceFile.name}\n共165题 满分300` }
        : await extractQuestionFileText(sourceFile, (update) => setState({ ...update, detail: `原卷 · ${update.detail}` }), controller.signal);
      setSourceForAi(sourceJson || source.text);
      const blueprint = detectWestern306Blueprint(sourceFile.name, source.text);
      if (blueprint.format !== "modern-165") throw new Error("306 工作台仅处理 2017 年及以后固定 165 题的新卷（A/B/X 型、A-D 四选项）；更早试卷请使用普通导入。");
      let answerText = "";
      let companionQuestions: QuizQuestion[] = [];
      if (answerFile) {
        if (/\.json$/i.test(answerFile.name)) {
          setState({ phase: "读取答案解析包", progress: 46, detail: `答案 · ${answerFile.name}` });
          const payload = JSON.parse(await answerFile.text()) as unknown;
          companionQuestions = parseSharedQuestionBankPackage(payload).questions;
        } else {
          const answer = await extractQuestionFileText(answerFile, (update) => setState({ ...update, detail: `答案 · ${update.detail}` }), controller.signal);
          answerText = answer.text;
          setSourceForAi(`${sourceJson || source.text}\n\n参考答案文件：\n${answerText}`);
        }
      }
      setState({ phase: "本地结构校验", progress: 68, detail: "正在检查原题号、选项与题后明确答案；标准卷无需重复交给 AI" });
      const locallyParsed = sourceQuestions ?? parseModernWestern306Questions(source.text, sourceFile.name.replace(/\.(doc|docx|pdf|json)$/i, ""));
      let localStandardization = standardizeParsedWestern306Questions(sourceFile.name, source.text, locallyParsed);
      if (companionQuestions.length) {
        const merged = mergeWestern306CompanionQuestions(localStandardization.questions, companionQuestions, blueprint);
        localStandardization = standardizeParsedWestern306Questions(sourceFile.name, source.text, merged.questions);
        localStandardization.report.reconciledAnswerCount = merged.matchedAnswers;
        localStandardization.report.reconciledExplanationCount = merged.matchedExplanations;
        localStandardization.report.oneToOneVerified = localStandardization.report.missingSourceNumbers.length < 10
          && localStandardization.report.pendingAnswerCount === 0;
      } else if (answerText) {
        const reconciliation = reconcileMedicalQuestionsWithSourceAnswers(localStandardization.questions, `${source.text}\n${answerText}`, 165);
        localStandardization = standardizeParsedWestern306Questions(sourceFile.name, source.text, reconciliation.questions);
        localStandardization.report.reconciledAnswerCount = reconciliation.reconciledCount;
        localStandardization.report.oneToOneVerified = reconciliation.oneToOneVerified;
      }
      if (localStandardization.usable) {
        setQuestions(localStandardization.questions);
        setReport(localStandardization.report);
        setState({
          phase: "标准化完成",
          progress: 100,
          detail: `本地确定性识别 ${localStandardization.questions.length}${localStandardization.report.expectedQuestionCount ? ` / ${localStandardization.report.expectedQuestionCount}` : ""} 题 · 已有答案 ${localStandardization.report.answeredCount} 题`,
        });
        return;
      }
      setState({ phase: "本地识别未达保存标准", progress: 100, detail: `识别 ${localStandardization.questions.length} 题；请下载提取文字 JSON 交给 AI 整理，再导入生成的红豆题库 JSON` });
      setError("本地识别未达到 306 的保存标准。请下载源 JSON 交给 AI 整理，再导入生成的红豆题库 JSON；不会在网页内自动调用 AI。");
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") setError("本次标准化已取消，未保存半成品。");
      else setError(caught instanceof Error ? caught.message : "306 标准化失败，请检查文件后重试。");
    } finally {
      controllerRef.current = null;
      setBusy(false);
    }
  }

  function exportStandardFile() {
    if (!questions.length || !report) return;
    const payload = {
      format: "avecove-western-306",
      version: 1,
      generatedAt: new Date().toISOString(),
      source: sourceFile?.name,
      report,
      bank: {
        name: sourceFile?.name.replace(/\.(doc|docx|pdf)$/i, "") || "西医综合 306",
        description: `西医综合 306 标准化题库；识别 ${questions.length}${report.expectedQuestionCount ? `/${report.expectedQuestionCount}` : ""} 题。`,
        questions,
      },
    };
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }));
    link.download = `${sourceFile?.name.replace(/\.(doc|docx|pdf)$/i, "") || "western-306"}-standard.json`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const counts = report?.typeCounts ?? {};
  const missing = report?.missingSourceNumbers ?? [];
  return <div className="modal-layer western306-layer" onMouseDown={() => !busy && onClose()}>
    <section className="western306-modal" onMouseDown={(event) => event.stopPropagation()}>
      <header><div><span>WESTERN MEDICINE 306 · STANDARDIZER</span><h2>西综 306 标准化工作台</h2><p>仅处理 2017 年及以后固定 165 题 / 300 分结构：A、B、X 型，每题 A-D 四个选项。</p></div><button onClick={onClose} disabled={busy}><X /></button></header>
      <div className="western306-file-grid">
        <button onClick={() => sourceRef.current?.click()} className={sourceFile ? "selected" : ""} disabled={busy}><FileText /><span><strong>{sourceFile?.name || "选择题目原卷（必选）"}</strong><small>红豆 JSON / PDF / DOCX / DOC；扫描 PDF 会先 OCR</small></span><input ref={sourceRef} hidden type="file" accept=".doc,.docx,.pdf,.json,application/msword,application/json" onChange={(event) => { setSourceFile(event.target.files?.[0] ?? null); setQuestions([]); setReport(null); setSourceForAi(""); }} /></button>
        <button onClick={() => answerRef.current?.click()} className={answerFile ? "selected" : ""} disabled={busy}><ListChecks /><span><strong>{answerFile?.name || "选择答案或解析（可选）"}</strong><small>PDF / DOCX / 红豆 JSON；按原题号关联答案与解析</small></span><input ref={answerRef} hidden type="file" accept=".doc,.docx,.pdf,.json,application/msword,application/json" onChange={(event) => { setAnswerFile(event.target.files?.[0] ?? null); setQuestions([]); setReport(null); }} /></button>
      </div>
      <div className="western306-rules"><ShieldCheck /><div><strong>跨页接缝 + 双层校验</strong><p>在本地按题号、选项与原文答案确定性整理；未达保存标准时导出源 JSON，交给自选 AI 整理后再导入，不在网页内自动调用 AI。</p></div></div>
      {(busy || state.progress > 0) && <div className="import-progress"><div><span>{state.phase}</span><b>{state.progress}%</b></div><i><b style={{ width: `${state.progress}%` }} /></i><p>{state.detail}</p>{busy && <button type="button" className="import-cancel" onClick={() => controllerRef.current?.abort()}><X />取消本次标准化</button>}</div>}
      {report && <div className="western306-report"><div className="western306-report-head"><span><strong>{report.examYear || "年份待核对"}</strong><small>现代 165 题结构</small></span><span><strong>{questions.length}{report.expectedQuestionCount ? ` / ${report.expectedQuestionCount}` : ""}</strong><small>有效题目</small></span><span><strong>{report.totalPoints ? `${report.totalPoints} 分` : "依原卷"}</strong><small>总分规则</small></span></div><div className="western306-type-counts">{["A", "B", "X"].map((type) => <span key={type}><b>{type}</b>{counts[type] ?? 0} 题</span>)}</div>{report.recognitionMode === "deterministic" && <p className="complete">题干、选项与题后答案已在本机一一核对，本次未调用 AI，也不会因网关超时中断。</p>}<p className={missing.length ? "warning" : "complete"}>{missing.length ? `原文件缺少 ${missing.length} 个完整原题号：${missing.slice(0, 30).join("、")}${missing.length > 30 ? "…" : ""}。系统不会凭空补题。` : "题号连续性检查通过，可以开始抽查题干与答案。"}</p>{report.oneToOneVerified && <p className="complete">原题与答案已完成一一对应校验；即使原卷少于标准题数 10 题以内，也会按普通模式保存。</p>}{(report.reconciledAnswerCount ?? 0) > 0 && <p className="complete">已按原题号关联 {report.reconciledAnswerCount} 题答案。</p>}{(report.reconciledExplanationCount ?? 0) > 0 && <p className="complete">已保留 {report.reconciledExplanationCount} 题原题解析与来源。</p>}{(report.warnings?.length ?? 0) > 0 && <p className="warning">{report.warnings?.length} 个片段未完成，已保留其他有效题，建议补传缺题页。</p>}</div>}
      {error && <div className="import-error"><AlertCircle />{error}</div>}
      <footer><button className="ghost-action" onClick={questions.length ? exportStandardFile : sourceForAi && sourceFile ? () => downloadAiSourcePackage(sourceFile.name, sourceForAi) : onClose} disabled={busy}>{questions.length ? <><Download />导出标准 JSON</> : sourceForAi ? <><Download />下载源 JSON 给 AI</> : "取消"}</button>{sourceForAi && !questions.length && <button className="ghost-action" disabled={busy} onClick={async () => { try { await navigator.clipboard.writeText(AI_SOURCE_CONVERSION_PROMPT); setPromptCopied(true); } catch { setError("无法自动复制，请从普通导入页查看并手动复制提示词。"); } }}>{promptCopied ? "提示词已复制" : "复制 AI 提示词"}</button>}{questions.length && report ? <button className="primary-action" onClick={() => void onSave(sourceFile?.name.replace(/\.(doc|docx|pdf|json)$/i, "") || "西医综合 306", questions, report)}><CheckCircle2 />保存为我的题库</button> : <button className="primary-action" onClick={() => void standardize()} disabled={!sourceFile || busy}><Sparkles />{busy ? "正在标准化…" : "开始标准化"}</button>}</footer>
    </section>
  </div>;
}

function AnswerImportModal({ bank, onMerge, onClose }: {
  bank: SavedQuestionBank;
  onMerge: (bank: SavedQuestionBank, file: File, onUpdate: (update: ImportUpdate) => void) => Promise<{ matched: number; checkedDrafts: number; remaining: number }>;
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<ImportUpdate>({ phase: "等待答案文件", progress: 0, detail: "支持 .doc、.docx、文字 PDF 与扫描 PDF" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [complete, setComplete] = useState(false);
  const pendingCount = bank.questions.filter((question) => !question.answer.length).length;
  const draftCount = bank.questions.filter((question) => question.draftAnswer?.length).length;

  async function begin() {
    if (!file || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await onMerge(bank, file, setState);
      setComplete(true);
      setState({
        phase: "答案关联完成",
        progress: 100,
        detail: `匹配 ${result.matched} 题${result.checkedDrafts ? ` · 自动核对 ${result.checkedDrafts} 份作答` : ""} · 仍待答案 ${result.remaining} 题`,
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "答案文件关联失败，请检查文件后重试。");
    } finally {
      setBusy(false);
    }
  }

  return <div className="modal-layer answer-import-layer" onMouseDown={() => !busy && onClose()}><section className="answer-import-modal" onMouseDown={(event) => event.stopPropagation()}><header><div><span>ANSWER PAIRING · TEST MODE</span><h2>{complete ? "答案已经合入题库" : "是否继续导入答案？"}</h2></div><button onClick={onClose} disabled={busy}><X /></button></header><div className="answer-import-summary"><ListChecks /><div><strong>{bank.name}</strong><p>共 {bank.questions.length} 题 · 待答案 {pendingCount} 题{draftCount ? ` · 已有 ${draftCount} 份测试作答待核对` : ""}</p></div></div><div className="answer-import-note"><ShieldCheck /><p>答案文件只用于按原题号匹配答案与原文解析。AI 不得凭医学常识补答案；匹配后仍建议抽查 A/B/C/X 分区、B 型共用选项与 C 型两陈述判定。</p></div>{!complete && <button className={`answer-file-picker ${file ? "selected" : ""}`} onClick={() => inputRef.current?.click()} disabled={busy}><Upload /><span><strong>{file?.name || "选择配套答案或解析文件"}</strong><small>{file ? `${Math.max(1, Math.round(file.size / 1024))} KB · 点击可更换` : "支持 Word / PDF；扫描件会先 OCR"}</small></span><input ref={inputRef} type="file" accept=".doc,.docx,.pdf,application/msword" hidden onChange={(event) => { setFile(event.target.files?.[0] ?? null); setError(""); }} /></button>}{(busy || state.progress > 0) && <div className="import-progress answer-import-progress"><div><span>{state.phase}</span><b>{state.progress}%</b></div><i><b style={{ width: `${state.progress}%` }} /></i><p>{state.detail}</p></div>}{error && <div className="import-error"><AlertCircle />{error}</div>}<footer><button className="ghost-action" onClick={onClose} disabled={busy}>{complete ? "完成并关闭" : "稍后再导入"}</button>{!complete && <button className="primary-action" onClick={() => void begin()} disabled={!file || busy}><Sparkles />{busy ? "正在关联答案…" : "AI 关联并一键对答案"}</button>}</footer></section></div>;
}

function AccountModal({ account, syncStatus, syncFiles, syncing, nickname: initialNickname, onClose, onAuthenticated, onNickname, onLogout, onDelete, onSync, onExport, onImport }: {
  account: AccountSession | null; syncStatus: string; syncFiles: SyncFileChange[]; syncing: boolean; nickname: string; onClose: () => void;
  onAuthenticated: (user: AccountSession) => Promise<void>; onNickname: (user: AccountSession) => void; onLogout: () => Promise<void>; onDelete: () => Promise<void>;
  onSync: () => Promise<void>; onExport: () => void; onImport: (file: File) => Promise<void>;
}) {
  const [studentId, setStudentId] = useState("");
  const [nickname, setNickname] = useState(initialNickname);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);

  async function savePublicNickname() {
    if (busy || !nickname.trim()) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nickname: nickname.trim() }) });
      const result = await response.json() as { user?: AccountSession; error?: string };
      if (!response.ok || !result.user) throw new Error(result.error || "昵称保存失败");
      onNickname(result.user);
      setMessage("公开昵称已更新，藏经阁历史上传也会显示这个名字 🏷️");
    } catch (error) { setMessage(error instanceof Error ? error.message : "昵称暂时无法保存"); }
    finally { setBusy(false); }
  }

  async function sendCode() {
    if (!email.trim()) return setMessage("请先填写邮箱地址。");
    setBusy(true);
    try {
      const response = await fetch("/api/auth/email-code", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      const result = await response.json() as { error?: string; message?: string; debugCode?: string };
      setMessage(result.debugCode ? `${result.message} 本地开发验证码：${result.debugCode}` : result.message ?? result.error ?? "验证码发送失败。");
    } catch {
      setMessage("邮箱服务暂时不可用。");
    } finally {
      setBusy(false);
    }
  }

  async function login(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/auth/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ studentId, nickname, email, code }) });
      const result = await response.json() as { error?: string; user?: AccountSession };
      if (!response.ok || !result.user) return setMessage(result.error ?? "暂时无法登录。");
      await onAuthenticated(result.user);
    } catch {
      setMessage("同步服务暂时不可用，本机刷题不受影响。");
    } finally {
      setBusy(false);
    }
  }

  return <div className="modal-layer account-layer" onMouseDown={onClose}><section className="account-modal" onMouseDown={(event) => event.stopPropagation()}><header><div><span>轻量身份 · 多端同步</span><h2>{account ? "管理同步身份" : "把学习进度稳稳接上"}</h2></div><button onClick={onClose} aria-label="关闭同步窗口"><X /></button></header>{account ? <div className="account-signed"><div className="account-badge"><span><AccountAvatar slot={account.avatarSlot} /></span><div><strong>{account.nickname}</strong><p>{account.email ?? "未绑定邮箱"}</p></div><ShieldCheck /></div><form className="public-nickname-form" onSubmit={event => { event.preventDefault(); void savePublicNickname(); }}><label>🏷️ 公开昵称<input aria-label="公开昵称" value={nickname} maxLength={20} onChange={event => setNickname(event.target.value)} /></label><button disabled={busy || !nickname.trim() || nickname.trim() === account.nickname}>{busy ? "保存中…" : "保存昵称"}</button><small>用于藏经阁和讨论区；不会显示学号或邮箱。</small>{message && <p role="status">{message}</p>}</form><div className="sync-state"><Cloud /><div><strong>多端同步已开启</strong><p>{syncStatus}</p></div></div><SyncFileList files={syncFiles} syncing={syncing} onSync={onSync} /><div className="sync-coverage"><span><Database />已导入中文题库</span><span><BookOpen />英文 Test Library</span><span><CheckCircle2 />答题记录与写作草稿</span><span><NotebookPen />收藏、错题与笔记</span></div><p className="sync-privacy-copy">原始 Word、PDF 不会上传；解析后的题库、内嵌题图、笔记图片和学习记录会压缩同步。请只同步你有权使用的资料。</p><div className="record-actions"><button onClick={onSync}><RefreshCw />立即同步</button><button onClick={onExport}><Download />导出学习记录</button><button onClick={() => importRef.current?.click()}><Upload />导入学习记录</button><input ref={importRef} hidden type="file" accept="application/json,.json" onChange={(event) => event.target.files?.[0] && onImport(event.target.files[0])} /></div><div className="account-danger"><button onClick={onLogout}>退出当前设备</button><button onClick={onDelete}><Trash2 />注销云端身份</button></div></div> : <form className="account-form" onSubmit={login}><div className="privacy-banner"><span className="privacy-icon"><ShieldCheck /></span><div><strong>放心同步 <span aria-hidden="true">🔐☁️</span></strong><p>学号只生成不可逆的同步标识，服务器不保存原始学号。登录后可同步解析后的中英文题库与学习记录；原始文件仍只留在你的设备。</p><div className="privacy-tags"><span>🔒 不存原始学号</span><span>📚 同步题库与记录</span><span>📮 邮箱按需使用</span></div></div></div><label><span>学号 <em>同步主键</em></span><input value={studentId} onChange={(event) => setStudentId(event.target.value)} placeholder="首次使用请填写学号" autoComplete="username" /></label><label><span>昵称 <em>评论区显示</em></span><input value={nickname} onChange={(event) => setNickname(event.target.value.slice(0, 20))} placeholder="例如：红豆同学" /></label><label><span>邮箱 <em>可选 · 登录与身份保护</em></span><div className="code-field"><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="绑定时需验证码" autoComplete="email" /><button type="button" onClick={sendCode} disabled={busy || !email.trim()}>发送验证码</button></div></label>{email && <label><span>邮箱验证码</span><input value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="6 位验证码" /></label>}<p className="email-login-hint">已有绑定邮箱？学号留空，填写邮箱与验证码即可登录 📮</p>{message && <p className="account-message">{message}</p>}<button className="account-submit" disabled={busy || (!studentId.trim() && !email.trim())}><Cloud />{busy ? "正在连接…" : "开启安全同步"}</button></form>}</section></div>;
}

function SearchModal({ banks, returnToQuiz = false, onOpen, onClose }: { banks: SavedQuestionBank[]; returnToQuiz?: boolean; onOpen: (bank: SavedQuestionBank, id: string) => Promise<void> | void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<QuestionSearchScope>("all");
  const [bankScope, setBankScope] = useState<QuestionSearchBankScope>(returnToQuiz ? "current" : "all");
  const [regex, setRegex] = useState(false);
  const search = useMemo(() => {
    try { if (regex && query.trim()) compileSearchRegex(query); return { results: query.trim() ? searchQuestionBanks(selectQuestionSearchBanks(banks, bankScope), query, 60, scope, regex) : [], error: "" }; }
    catch (error) { return { results: [], error: error instanceof Error ? error.message : "正则无效" }; }
  }, [banks, bankScope, query, scope, regex]);
  const { results } = search;
  return <div className="modal-layer" onMouseDown={onClose}><section className="search-modal" onMouseDown={(event) => event.stopPropagation()}><header><div><h2>搜索题目</h2></div><button onClick={onClose} aria-label={returnToQuiz ? "关闭搜索并返回当前题目" : "关闭搜索"}><X /></button></header>{returnToQuiz && <button className="search-return-strip" onClick={onClose}><ChevronLeft size={16} /><strong>返回练习</strong></button>}<div className="search-bank-scope" role="group" aria-label="题库范围"><button type="button" aria-pressed={bankScope === "current"} onClick={() => setBankScope("current")}>本题库</button><button type="button" aria-pressed={bankScope === "all"} onClick={() => setBankScope("all")}>全部题库</button>{bankScope === "current" && <span title={banks[0]?.name}>{banks[0]?.name}</span>}</div><label className="search-field"><Search size={18} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="题干或选项关键词" /><kbd>{results.length}</kbd></label><label className="search-field"><span>检索范围</span><select aria-label="检索范围" value={scope} onChange={event => setScope(event.target.value as QuestionSearchScope)}><option value="all">全部内容</option><option value="stem">只搜题干</option><option value="options">只搜选项</option></select></label><label className="search-field"><input type="checkbox" checked={regex} onChange={event => setRegex(event.target.checked)} />正则 .* </label>{search.error && <p role="alert">{search.error}</p>}<div className="search-results">{query.trim() ? results.length ? results.map(({ bank, question, matchedFields, matchedOption }) => <button key={`${bank.id}-${question.id}`} onClick={() => void onOpen(bank, question.id)}><span>{question.multiple ? "多选" : "单选"}</span><div><strong><HighlightMatches text={question.stem} query={query} /></strong><small className="search-result-location"><Database size={13} />题库：<b><HighlightMatches text={bank.name} query={query} /></b> · {question.category} · 原题号 {question.sourceNumber}</small>{matchedOption && <p className="search-match-snippet">命中选项：<HighlightMatches text={matchedOption} query={query} /></p>}<em className="search-match-fields">命中 {matchedFields.join("、")}</em></div><ChevronRight size={17} /></button>) : <div className="search-empty"><CircleHelp /><p>没有匹配题目</p></div> : null}</div></section></div>;
}

function NotesPage({ language, killedQuestions, archives, onDeleteArchive, banks, progress, favorites, favoriteStars, notes, tagCatalog, onGroupNotes, onManageTag, onOpen, onBack }: {
  language: UiLanguage;
  archives: ArchivedBankNotes[];
  killedQuestions: string[];
  onDeleteArchive: (archive: ArchivedBankNotes) => Promise<void>;
  banks: SavedQuestionBank[];
  progress: Progress;
  favorites: string[];
  favoriteStars: Record<string, number>;
  notes: Record<string, string>;
  tagCatalog: string[];
  onGroupNotes: (ids: string[], tag: string) => void;
  onManageTag: (action: TagAction, tag: string, replacement?: string) => void;
  onOpen: (bank: SavedQuestionBank, questionId: string) => Promise<void> | void;
  onBack: () => void;
}) {
  const [query, setQuery] = useState("");
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [matchAllTags, setMatchAllTags] = useState(true);
  const [tagQuery, setTagQuery] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const [archiveMessage, setArchiveMessage] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [groupDraft, setGroupDraft] = useState("");
  const [deletingArchive, setDeletingArchive] = useState<string | null>(null);
  const [tagAction, setTagAction] = useState<{ action: TagAction; tag: string } | null>(null);
  const [tagName, setTagName] = useState("");
  const [tagError, setTagError] = useState("");
  const allEntries = useMemo(() => banks.flatMap((bank) => bank.questions.flatMap((question) => {
    const markdown = notes[question.id]?.trim() ?? "";
    return markdown || hasExportableExternalExplanation(question) ? [{ bank, question, markdown, tags: parseNoteTags(markdown) }] : [];
  })), [banks, notes]);
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>(tagCatalog.map(tag => [tag, 0]));
    allEntries.forEach((entry) => entry.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1)));
    return [...counts.entries()].sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0], "zh-CN"));
  }, [allEntries, tagCatalog]);
  const visibleTags = useMemo(() => tagCounts.filter(([tag]) => tag.toLocaleLowerCase().includes(tagQuery.trim().toLocaleLowerCase())), [tagCounts, tagQuery]);
  const entries = useMemo(() => {
    const terms = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return allEntries.filter((entry) => {
      const tagMatch = !activeTags.length || (matchAllTags
        ? activeTags.every((tag) => entry.tags.includes(tag))
        : activeTags.some((tag) => entry.tags.includes(tag)));
      if (!tagMatch) return false;
      const searchable = `${entry.bank.name} ${entry.question.stem} ${parseNoteSource(entry.markdown, entry.question)} ${entry.markdown}`.toLocaleLowerCase();
      return terms.every((term) => searchable.includes(term));
    });
  }, [activeTags, allEntries, matchAllTags, query]);
  const visibleBankNotes = useMemo(() => groupBankNotes(entries), [entries]);
  const allBankNotes = useMemo(() => {
    const excluded = new Set(killedQuestions);
    return new Map(groupBankNotes(allEntries.filter(entry => !excluded.has(entry.question.id) && (Boolean(exportableNoteMarkdown(entry.markdown)) || hasExportableExternalExplanation(entry.question)))).map(group => [group.bank.id, group.entries]));
  }, [allEntries, killedQuestions]);
  const exportBankNotes = (bank: SavedQuestionBank) => {
    const saved = allBankNotes.get(bank.id);
    if (!saved?.length) return;
    try {
      downloadBankNoteArchive({
        name: bank.name,
        questions: saved.map(entry => entry.question),
        notes: Object.fromEntries(saved.map(entry => [entry.question.id, entry.markdown])),
      });
      setExportMessage(`已开始下载「${bank.name}」的 ${saved.length} 条笔记（HTML）`);
    } catch (caught) {
      setExportMessage(caught instanceof Error ? caught.message : "暂时无法导出笔记");
    }
  };
  const allQuestions = useMemo(() => banks.flatMap((bank) => bank.questions), [banks]);
  const exportSections = useMemo(() => collectNoteExportSections(allQuestions, progress, favorites, notes, favoriteStars, killedQuestions), [favoriteStars, allQuestions, favorites, notes, progress, killedQuestions]);
  const exportCount = exportSections.reduce((sum, section) => sum + section.questions.length, 0);
  const wrongNotes = allEntries.filter((entry) => progress[entry.question.id] === "wrong").length;
  const featuredNotes = allEntries.filter((entry) => favorites.includes(entry.question.id)).length;
  const toggleTag = (tag: string) => setActiveTags((current) => current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]);
  const openTagAction = (action: TagAction, tag = "") => { setTagAction({action,tag}); setTagName(action === "rename" ? tag : ""); setTagError(""); };
  const submitTagAction = () => {
    if (!tagAction) return;
    try {
      onManageTag(tagAction.action, tagAction.action === "add" ? tagName : tagAction.tag, tagName);
      setActiveTags(current => [...new Set(current.flatMap(tag => tag !== tagAction.tag ? [tag] : tagAction.action === "rename" ? [cleanNoteTag(tagName)] : []))]);
      setTagAction(null);
    } catch (error) { setTagError(error instanceof Error ? error.message : "标签暂时无法修改。"); }
  };
  const exportPdf = () => {
    setExportMessage("");
    try {
      if (!exportCount) throw new Error("还没有可导出的精选题或带批注题");
      printNotePdf("全部题库", exportSections, notes, killedQuestions);
      setExportMessage("已打开打印版，请在系统打印面板选择“存储为 PDF”");
    } catch (caught) { setExportMessage(caught instanceof Error ? caught.message : "暂时无法导出 PDF"); }
  };
  const t = uiText(language);
  return <div className="notes-page">
    <header className="notes-page-header"><button className="icon-button" onClick={onBack} aria-label={t.home}><ChevronLeft /></button><Brand compact /><div><h1>{t.notes}</h1></div><button className="notes-pdf-export" onClick={exportPdf} disabled={!exportCount}><Download size={16} />导出 PDF <em>{exportCount}</em></button></header>
    {exportMessage && <p className="notes-export-message notes-page-message">{exportMessage}</p>}
    <section className="note-archives-panel" aria-labelledby="note-archives-title">
      <h2 id="note-archives-title">📓 已归档笔记 <span>{archives.length} 份</span></h2>
      {archives.length ? <>
        <div className="note-archive-list">{archives.map(archive => <article key={archive.id}>
          <div><strong>{archive.name}</strong><p>{archive.questions.length} 题 · {new Date(archive.archivedAt).toLocaleDateString()}</p></div>
          <div className="note-archive-actions">
            <button type="button" className="ghost-action" onClick={() => downloadBankNoteArchive(archive, killedQuestions)}><Download size={16} />下载 HTML</button>
            <button type="button" className="ghost-action archive-delete" aria-label={`删除归档 ${archive.name}`} disabled={deletingArchive !== null} onClick={async () => {
              if (!window.confirm(`🗑️ 确定删除“${archive.name}”的本机归档？删除后无法恢复，不影响当前题库和笔记。`)) return;
              setDeletingArchive(archive.id); setArchiveMessage("");
              try { await onDeleteArchive(archive); setArchiveMessage("归档已删除。"); }
              catch (error) { setArchiveMessage(error instanceof Error ? error.message : "归档删除失败，请重试。"); }
              finally { setDeletingArchive(null); }
            }}><Trash2 size={16} />{deletingArchive === archive.id ? "正在删除…" : "删除归档"}</button>
          </div>
        </article>)}</div>
        <InfoNotice title="归档说明">归档仅保存在本机。删除前可先下载 HTML，不影响当前题库、在线笔记和其他账号。</InfoNotice>
      </> : <p>暂无归档。</p>}
      {archiveMessage && <p role="status">{archiveMessage}</p>}
    </section>
    <section className="notes-dashboard" aria-label="笔记概览"><article><NotebookPen /><div><strong>{allEntries.length}</strong><span>笔记</span></div></article><article><Link2 /><div><strong>{tagCounts.length}</strong><span>标签</span></div></article><article><AlertCircle /><div><strong>{wrongNotes}</strong><span>错题笔记</span></div></article><article><Star /><div><strong>{featuredNotes}</strong><span>精选笔记</span></div></article></section>
    <div className="notes-page-workspace">
      <aside className="notes-tag-library"><div className="notes-tag-library-heading"><div><span>标签组合</span><strong>{activeTags.length ? `已选 ${activeTags.length} 个` : "全部标签"}</strong></div>{activeTags.length > 0 && <button onClick={() => setActiveTags([])}>清空</button>}</div><label><Search size={14} /><input value={tagQuery} onChange={(event) => setTagQuery(event.target.value)} placeholder={`查找 ${tagCounts.length} 个标签`} /></label>{activeTags.length > 1 && <div className="notes-tag-logic"><button className={matchAllTags ? "active" : ""} onClick={() => setMatchAllTags(true)}>同时包含</button><button className={!matchAllTags ? "active" : ""} onClick={() => setMatchAllTags(false)}>任一标签</button></div>}<button className="notes-tag-add" type="button" onClick={()=>openTagAction("add")}><Plus size={15}/>添加标签</button><div className="notes-tag-cloud">{visibleTags.map(([tag, count]) => <div className="notes-tag-row" key={tag}><button type="button" className={activeTags.includes(tag) ? "active" : ""} onClick={() => toggleTag(tag)}><span>#{tag}</span><em>{count}</em></button><button type="button" aria-label={"改名标签 "+tag} title="改名" onClick={()=>openTagAction("rename",tag)}><Pencil size={14}/></button><button type="button" aria-label={"删除标签 "+tag} title="删除标签，保留笔记" onClick={()=>openTagAction("delete",tag)}><Trash2 size={14}/></button></div>)}{!visibleTags.length&&<p className="notes-tag-empty">{tagCounts.length ? "没有匹配的标签" : "添加标签，方便整理笔记 🏷️"}</p>}</div></aside>
      <main className="notes-library-main"><label className="notes-page-search"><Search size={19} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索题库、题目、笔记正文、来源或标签" /><kbd>{entries.length}</kbd></label>{activeTags.length > 0 && <div className="notes-active-tags"><span>{matchAllTags ? "同时包含" : "包含任一"}</span>{activeTags.map((tag) => <button key={tag} onClick={() => toggleTag(tag)}>#{tag}<X size={12} /></button>)}</div>}<div className="notes-batch-tools"><button onClick={() => setPicked(entries.map(e => e.question.id))}>选择当前结果</button><button onClick={() => setPicked([])}>清空选择</button><input aria-label="笔记分组名称" placeholder="分组名称（标签）" value={groupDraft} onChange={e => setGroupDraft(e.target.value)} /><button disabled={!picked.length || !groupDraft.trim()} onClick={() => { try { onGroupNotes(picked, groupDraft); setPicked([]); setGroupDraft(""); } catch(e) { setExportMessage(e instanceof Error ? e.message : "分组失败"); } }}>归入分组 {picked.length}</button><button disabled={!entries.length} onClick={() => { const groups = collectNoteExportSections(entries.map(e => e.question), progress, favorites, notes, favoriteStars, killedQuestions); if (groups.length) printNotePdf("当前笔记分组", groups, notes, killedQuestions); }}>导出当前分组</button></div>
        <div className="notes-bank-list">{visibleBankNotes.map(({ bank, entries: bankEntries }) => <section className="notes-bank-group" key={bank.id}>
          <button type="button" className="notes-bank-download" title="下载本库笔记（离线 HTML，不含已斩题）"
            disabled={!allBankNotes.has(bank.id)} aria-label={`导出 ${bank.name} 的笔记`} onClick={() => exportBankNotes(bank)}><Download size={16} />导出本库</button>
          <details open={visibleBankNotes.length === 1 || Boolean(query.trim() || activeTags.length)}>
            <summary><Library size={18} /><strong>{bank.name}</strong><span>{bankEntries.length} 条</span><ChevronDown size={16} /></summary>
            <div className="notes-card-grid">{bankEntries.map(({ question, markdown, tags }) => <article className="notes-library-card" key={question.id}>
              <header><input type="checkbox" aria-label={`选择笔记 ${question.sourceNumber}`} checked={picked.includes(question.id)} onChange={e => setPicked(ids => e.target.checked ? [...ids, question.id] : ids.filter(id => id !== question.id))} /><span>{question.medicalQuestionType || (question.multiple ? "多选" : "单选")}</span><small>{question.category} · {question.sourceNumber}</small></header>
              <button className="notes-card-open" onClick={() => void onOpen(bank, question.id)}><strong>{question.stem || `原题号 ${question.sourceNumber}`}</strong><p>{markdownSummary(markdown)}</p></button>
              <footer aria-label="笔记标签">{tags.length === 0 && <span className="notes-card-tags-empty">未添加标签</span>}{tags.map((tag) => <button key={tag} className={activeTags.includes(tag) ? "active" : ""} onClick={() => toggleTag(tag)}>#{tag}</button>)}</footer>
            </article>)}</div>
          </details>
        </section>)}
        {!entries.length && <div className="notes-page-empty"><NotebookPen /><h3>{allEntries.length ? "没有匹配的笔记" : "这里还没有笔记"}</h3></div>}</div>
      </main>
    </div>
    {tagAction && <div className="modal-layer" onClick={() => setTagAction(null)}><section className="note-tag-dialog" role="dialog" aria-modal="true" aria-labelledby="note-tag-dialog-title" onClick={event => event.stopPropagation()}><header><h2 id="note-tag-dialog-title">{tagAction.action === "add" ? "🏷️ 添加标签" : tagAction.action === "rename" ? "✏️ 标签改名" : "🗑️ 删除标签"}</h2><button className="icon-button" aria-label="关闭标签编辑" onClick={() => setTagAction(null)}><X /></button></header>{tagAction.action === "delete" ? <p>删除 #{tagAction.tag}，仅移除笔记中的这个标签，正文和图片都会保留。此修改会参与多端同步。</p> : <label>标签名称<input autoFocus aria-label="标签名称" value={tagName} maxLength={24} onChange={event => setTagName(event.target.value)} onKeyDown={event => { if (event.key === "Enter") submitTagAction(); }} placeholder="例如：传染病、易错点" /><small>支持中文、英文、数字、_ 和 -；改名会更新所有相关笔记。</small></label>}{tagError && <p role="alert" className="note-tag-error">{tagError}</p>}<footer><button className="secondary-action" onClick={() => setTagAction(null)}>取消</button><button className="primary-action" onClick={submitTagAction}>{tagAction.action === "delete" ? "确认移除标签" : "保存标签"}</button></footer></section></div>}
  </div>;
}

function NotesModal({ bankName, killedQuestions, questions, progress, favorites, favoriteStars, notes, onOpen, onClose }: { bankName: string; killedQuestions: string[]; questions: QuizQuestion[]; progress: Progress; favorites: string[]; favoriteStars: Record<string, number>; notes: Record<string, string>; onOpen: (id: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [activeTag, setActiveTag] = useState("");
  const [tagQuery, setTagQuery] = useState("");
  const [exportMessage, setExportMessage] = useState("");
  const allEntries = useMemo(() => questions.filter((question) => notes[question.id]?.trim()), [questions, notes]);
  const exportSections = useMemo(() => collectNoteExportSections(questions, progress, favorites, notes, favoriteStars, killedQuestions), [favoriteStars, favorites, notes, progress, questions, killedQuestions]);
  const exportCount = exportSections.reduce((sum, section) => sum + section.questions.length, 0);
  const tags = useMemo(() => [...new Set(allEntries.flatMap((question) => parseNoteTags(notes[question.id] ?? "")))].sort(), [allEntries, notes]);
  const visibleTags = useMemo(() => tags.filter((tag) => tag.toLocaleLowerCase().includes(tagQuery.trim().toLocaleLowerCase())), [tagQuery, tags]);
  const entries = useMemo(() => {
    const terms = query.toLocaleLowerCase().split(/\s+/).filter(Boolean);
    return allEntries.filter((question) => {
      const markdown = notes[question.id] ?? "";
      if (activeTag && !parseNoteTags(markdown).includes(activeTag)) return false;
      const searchable = `${question.stem} ${parseNoteSource(markdown, question)} ${markdown}`.toLocaleLowerCase();
      return terms.every((term) => searchable.includes(term));
    });
  }, [activeTag, allEntries, notes, query]);
  const exportPdf = () => {
    setExportMessage("");
    try {
      if (!exportCount) throw new Error("当前题库还没有可导出的精选题或带批注题");
      printNotePdf(bankName, exportSections, notes, killedQuestions);
      setExportMessage("已打开打印版，请在系统打印面板选择“存储为 PDF”");
    } catch (caught) { setExportMessage(caught instanceof Error ? caught.message : "暂时无法导出 PDF"); }
  };
  return <div className="modal-layer" onMouseDown={onClose}><section className="search-modal notes-modal" onMouseDown={(event) => event.stopPropagation()}><header><div><span>Markdown 知识库 · 个人复盘</span><h2>我的笔记</h2></div><div className="notes-modal-actions"><button className="notes-pdf-export" onClick={exportPdf} disabled={!exportCount}><Download size={16} />导出 PDF <em>{exportCount}</em></button><button onClick={onClose} aria-label="关闭我的笔记"><X /></button></div></header>{exportMessage && <p className="notes-export-message">{exportMessage}</p>}<label className="search-field note-search-field"><Search size={18} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索题目、来源、笔记正文或标签" /><kbd>{entries.length}</kbd></label>{tags.length > 0 && <><label className="notes-tag-search"><Search size={14} /><input value={tagQuery} onChange={(event) => setTagQuery(event.target.value)} placeholder={`查找 ${tags.length} 个已存标签`} /></label><div className="notes-tag-filter"><button className={!activeTag ? "active" : ""} onClick={() => setActiveTag("")}>全部</button>{visibleTags.map((tag) => <button key={tag} className={activeTag === tag ? "active" : ""} onClick={() => setActiveTag(tag)}>#{tag}</button>)}</div></>}<div className="notes-list">{entries.length ? entries.map((question) => { const markdown = notes[question.id] ?? ""; return <button key={question.id} onClick={() => onOpen(question.id)}><NotebookPen size={17} /><div><strong>{question.stem}</strong><small><FileText size={12} />{parseNoteSource(markdown, question)}</small>{parseNoteTags(markdown).length > 0 && <div className="notes-entry-tags">{parseNoteTags(markdown).map((tag) => <span key={tag}>#{tag}</span>)}</div>}<p>{markdownSummary(markdown)}</p></div><ChevronRight size={17} /></button>; }) : <div className="search-empty"><NotebookPen /><p>{allEntries.length ? "没有找到匹配的笔记，请更换关键词或标签。" : "还没有笔记。答题时写下判断依据，或把 AI 整理快速写入，会自动汇总到这里。"}</p></div>}</div></section></div>;
}

function SuccessToast({ message, onClose }: { message: string; onClose: () => void }) {
  const imported = message.startsWith("题库已就位");
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);
  useEffect(() => {
    const timer = window.setTimeout(() => closeRef.current(), 1_000);
    return () => window.clearTimeout(timer);
  }, [message]);
  return <div className="success-toast" role="status"><span><CheckCircle2 /></span><div><strong>{imported ? "题库导入成功 🎉" : "红豆提醒"}</strong><p>{message}</p></div><button onClick={onClose} aria-label="关闭提示"><X size={16} /></button></div>;
}

function CopyrightPage({ bankName, onHome, onRestoreDemo }: { bankName: string; onHome: () => void; onRestoreDemo: () => void }) {
  return (
    <div className="copyright-page">
      <header>
        <button className="icon-button" onClick={onHome} aria-label="返回首页"><ChevronLeft /></button>
        <Brand />
        <span>版权、免责声明与用户协议</span>
      </header>
      <main>
        <span className="overline"><FileText size={15} /> COPYRIGHT · DISCLAIMER · TERMS</span>
        <h1>让知识被认真对待，<br />也让边界清晰可见。</h1>
        <p className="copyright-lead">“红豆生南国”是一款面向医学学习场景的题库训练工具。当前题库：{bankName}。本页说明使用本产品时必须遵守的版权、隐私、医学与行为边界。</p>

        <section className="legal-alert" aria-labelledby="legal-alert-title">
          <span className="legal-alert-icon"><AlertCircle /></span>
          <div>
            <span>使用前请特别阅读</span>
            <h2 id="legal-alert-title">重要免责声明与权利义务提示</h2>
            <p><strong>题库内容的授权责任、患者隐私保护、AI 与医学信息的使用限制、违规内容处理及责任边界</strong>与你的权益直接相关。继续导入、分享、评论或调用 AI 前，请完整阅读以下协议；如不同意，请停止使用对应功能。</p>
          </div>
        </section>

        <section className="copyright-grid" aria-label="核心使用边界">
          <article><b>01</b><h2>产品与品牌</h2><p>Elapse · 红豆生南国由 Sifortonzh 创作与维护。公开源码不代表开放授权，未经许可不得照搬代码、页面或视觉资产。获书面许可复用时，须保留原作者、版权声明及原项目链接；二开或同构部署须使用独立名称并标明修改，不得冒充官方。仅署名或改名不等于已获授权；第三方题库及依赖仍归原权利人。</p></article>
          <article><b>02</b><h2>题库内容</h2><p>演示题仅用于功能展示。用户导入或分享的 Word、PDF、JSON、教材与课程内容版权归原权利人所有；你应在操作前确认拥有合法的学习、整理、复制与传播权限。</p></article>
          <article><b>03</b><h2>医学与 AI 声明</h2><p>题目答案、AI 总结与讨论内容可能存在错误、遗漏或时效差异，仅用于学习辅助，不构成医疗服务，不能替代现行教材、指南、执业判断、诊断或治疗建议。</p></article>
          <article><b>04</b><h2>隐私与数据</h2><p>原始学号只用于生成不可逆同步标识。普通题库导入不自动调用 AI；识别失败时，可自行下载提取文字 JSON 并决定是否交给外部 AI。严禁导入可识别患者身份的资料。</p></article>
        </section>

        <p>当前头像由设备的 Emoji 字体显示。<a href="/avatars/ATTRIBUTION.txt">旧版 Twemoji 资源署名</a>。</p>

        <section className="terms-section" aria-labelledby="terms-title">
          <header className="terms-head">
            <div><span>TERMS OF RESPONSIBLE USE</span><h2 id="terms-title">免责声明与使用协议</h2></div>
            <p>版本 1.0 · 生效日期 2026-07-22</p>
          </header>
          <div className="terms-list">
            <article>
              <b>01 · 接受与适用范围</b>
              <p>本协议适用于题库导入、练习、同步、AI、评论与分享等功能。你实际使用相应功能，即表示已阅读并同意与该功能相关的条款；如不同意，请停止使用。未成年人应在监护人知情和指导下使用。</p>
            </article>
            <article className="terms-emphasis">
              <b>02 · 内容权利保证与版权保护</b>
              <p><strong>你保证对上传、导入、发布或分享的内容拥有合法权利或充分授权。</strong>不得擅自传播教材、课程、付费题库、试卷或他人的整理成果，不得转售、公开建库或规避权利人的技术保护。收到具备初步证明的侵权通知后，运营者可先行限制访问、下架或删除相关内容，并通知相关用户依法处理。</p>
            </article>
            <article>
              <b>03 · 禁止行为</b>
              <p>不得发布违法、有害、歧视、欺诈或侵权内容；不得冒用他人身份、骚扰他人、批量抓取数据、攻击或干扰服务、绕过安全措施、恶意消耗 AI 或邮件资源，也不得利用本产品组织作弊、盗版传播或其他违法活动。</p>
            </article>
            <article className="terms-emphasis">
              <b>04 · 患者隐私与个人信息</b>
              <p><strong>不得导入患者姓名、住院号、身份证号、联系方式、面部影像、原始检查资料或其他可识别个人的信息。</strong>使用者必须先完成去标识化，并确认具备合法处理依据。邮箱、学号、密钥等也不得写入题目、评论或公开分享文件。</p>
            </article>
            <article className="terms-emphasis">
              <b>05 · 医学与 AI 使用边界</b>
              <p><strong>本产品不是医疗机构，也不提供诊断、处方、治疗或急救意见。</strong>AI 可能生成不准确、过时或虚构内容，题库答案也可能存在争议。请结合权威教材、最新指南和教师意见复核，严禁直接据此对患者作出临床决定；紧急情况应联系正规医疗机构。</p>
            </article>
            <article>
              <b>06 · 第三方服务与可用性</b>
              <p>AI、邮箱、云存储等第三方服务同时受其自身条款、隐私政策、额度和可用性约束。运营者会在合理范围内维护服务，但不承诺永不中断、完全无错或适合所有特定目的。重要题库与学习记录请自行保留备份。</p>
            </article>
            <article className="terms-emphasis">
              <b>07 · 责任边界</b>
              <p>因用户无权导入或传播内容、泄露个人信息、违规使用 AI 或违反本协议产生的责任，由实施相应行为者依法承担。运营者仅在法律规定范围内承担责任；<strong>本协议不排除或限制依法不得排除的责任，包括因故意或重大过失造成的人身损害或财产损失。</strong></p>
            </article>
            <article>
              <b>08 · 举报、侵权通知与协议更新</b>
              <p>权利人可向具体部署站点公布的运营者渠道提交身份证明、权属材料、涉嫌侵权内容位置及真实联系方式。运营者核验后依法采取措施。正式上线前，站点运营者必须公布有效的版权与隐私联系邮箱。协议有重大更新时，应以醒目方式提示，并在依法需要时重新取得同意。</p>
            </article>
          </div>
          <div className="legal-reference">
            <ShieldCheck />
            <div>
              <strong>法律参考与效力边界</strong>
              <p>本页依据中华人民共和国现行民事、著作权、个人信息保护及生成式 AI 相关规则整理。它用于清晰说明产品边界，不构成针对具体争议的法律意见；公网运营、商业收费或大规模开放前，建议由中国执业律师结合运营主体、服务器所在地和实际数据流进行复核。</p>
              <nav aria-label="法律参考">
                <a href="https://gongbao.court.gov.cn/Details/dfe439fb9450f0525bd7e7b50a6242.html" target="_blank" rel="noreferrer">《中华人民共和国民法典》</a>
                <a href="https://flk.npc.gov.cn/detail?fileId=&id=ff808081752b7d430175e4766bab1557&title=%E4%B8%AD%E5%8D%8E%E4%BA%BA%E6%B0%91%E5%85%B1%E5%92%8C%E5%9B%BD%E8%91%97%E4%BD%9C%E6%9D%83%E6%B3%95&type=" target="_blank" rel="noreferrer">《中华人民共和国著作权法》</a>
                <a href="https://www.samr.gov.cn/wljys/gzzd/art/2023/art_3ef1e889c1e644d4b65b5f5c7f432386.html" target="_blank" rel="noreferrer">《中华人民共和国个人信息保护法》</a>
                <a href="https://www.cac.gov.cn/2023-07/13/c_1690898327029107.htm" target="_blank" rel="noreferrer">《生成式人工智能服务管理暂行办法》</a>
              </nav>
            </div>
          </div>
        </section>

        <div className="copyright-actions">
          <button className="primary-action" onClick={onHome}>我已了解，返回学习</button>
          <button className="ghost-action" onClick={onRestoreDemo}>恢复演示题库</button>
        </div>
        <footer><span>© 2026 红豆生南国 · 保留相关权利</span><span><a href="https://avecrouge.top/" target="_blank" rel="noreferrer">avecrouge.top · 作者博客</a> · AveCove Elapse v1.0.1</span></footer>
      </main>
    </div>
  );
}

function EmptySession({ onHome }: { onHome: () => void }) {
  return <div className="empty-session"><span><Check /></span><h1>这一组暂时没有题目</h1><p>可以调整练习范围，或者返回首页导入新的题库。</p><button className="primary-action" onClick={onHome}>返回首页</button></div>;
}
