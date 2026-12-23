import type { QuizQuestion } from "./question-parser";
import { normalizeQuestionBankGroup, suggestQuestionBankGroup } from "./bank-grouping";
import { groupIdenticalOptions, groupSharedCases, inferMedicalQuestionTypes, prepareImportedA3Cases } from "./shared-case";
import { isXQuestion } from "./practice-stats";
import { normalizePavilionRevision, type PavilionRevision } from "./pavilion-revision";

export type SavedQuestionBank = {
  pavilion?: PavilionRevision;
  id: string;
  name: string;
  description: string;
  sourceTitle: string;
  edition: string;
  author: string;
  copyrightNotice: string;
  groupName: string;
  featured: boolean;
  questions: QuizQuestion[];
  importedAt: string;
  updatedAt: string;
};

export type QuestionBankInput = {
  pavilion?: PavilionRevision;
  id?: string;
  name: string;
  description?: string;
  sourceTitle?: string;
  edition?: string;
  author?: string;
  copyrightNotice?: string;
  groupName?: string;
  featured?: boolean;
  questions: QuizQuestion[];
  importedAt: string;
  updatedAt?: string;
};

export type PavilionQuestionBank = {
  flashcards?: boolean;
  id: string;
  sourceBankId: string;
  name: string;
  questionCount: number;
  singleCount?: number;
  multipleCount?: number;
  groupName: string;
  studyStage: PavilionStudyStage;
  uploadedAt: string;
  package?: SharedQuestionBankPackage;
  uploaderNickname?: string;
  annotation?: string;
  rating?: number | null;
  own?: boolean;
};

export const PAVILION_STUDY_STAGES = ["大一", "大二", "大三", "大四", "大五", "考研", "执医", "主治", "副高", "其他"] as const;
export type PavilionStudyStage = typeof PAVILION_STUDY_STAGES[number];

const CLINICAL_STAGE_KEYWORDS: Record<Exclude<PavilionStudyStage, "考研" | "执医" | "主治" | "副高" | "其他">, string[]> = {
  大一: ["系统解剖", "组织学", "胚胎学", "医学细胞", "基础化学", "有机化学", "医学物理", "医学史", "早期临床"],
  大二: ["生理学", "局部解剖", "医学遗传", "生物化学", "医学微生物", "医学伦理", "病理生理", "医学免疫", "病理学", "医学寄生虫", "医学心理"],
  大三: ["中医学基础", "实验诊断", "临床诊断", "诊断学", "手术学基础", "基础外科", "医学统计", "药理", "基础护理", "临床技能", "内科", "外科", "医学影像"],
  大四: ["口腔", "皮肤性病", "皮肤病", "急救", "急诊", "传染病", "眼科", "全科", "神经精神", "神经病", "精神病", "儿科", "康复", "妇产", "耳鼻咽喉", "耳鼻喉", "头颈外科"],
  大五: ["卫生法", "流行病学", "卫生经济", "循证医学", "临床科研", "卫生事业管理", "卫生学", "毕业实践", "毕业理论"],
};

export function inferPavilionStudyStage(name: string, groupName = ""): PavilionStudyStage {
  const text = `${name} ${groupName}`.replace(/\s+/g, "").toLocaleLowerCase("zh-CN");
  const explicit = PAVILION_STUDY_STAGES.find((stage) => stage !== "其他" && text.includes(stage.toLocaleLowerCase("zh-CN")));
  if (explicit) return explicit;
  if (/(306|西综|考研)/i.test(text)) return "考研";
  if (/(执业医师|执医|医师资格)/i.test(text)) return "执医";
  if (/(主治|中级职称)/i.test(text)) return "主治";
  if (/(副高|副主任医师|高级职称)/i.test(text)) return "副高";
  for (const stage of ["大四", "大三", "大二", "大一", "大五"] as const) {
    if (CLINICAL_STAGE_KEYWORDS[stage].some((keyword) => text.includes(keyword.toLocaleLowerCase("zh-CN")))) return stage;
  }
  return "其他";
}

export type SharedQuestionBankPackage = {
  format: "hongdou-question-bank";
  version: 1;
  exportedAt: string;
  provenance?: { software: string; softwareAuthor: string; homepage: string; repository: string; notice: string };
  bank: {
    id?: string;
    name: string;
    description?: string;
    sourceTitle?: string;
    edition?: string;
    author?: string;
    copyrightNotice?: string;
    groupName?: string;
    questions: QuizQuestion[];
  };
};

export type Western306StandardPackage = {
  format: "avecove-western-306";
  version: 1;
  generatedAt: string;
  source?: string;
  report?: Record<string, unknown>;
  bank: {
    name: string;
    description?: string;
    sourceTitle?: string;
    edition?: string;
    author?: string;
    copyrightNotice?: string;
    groupName?: string;
    questions: QuizQuestion[];
  };
};

export type QuestionBankSyncBundle = {
  version: 1 | 2;
  activeBankId: string | null;
  banks: SavedQuestionBank[];
  groupOrder?: string[];
  groupDescriptions?: Record<string, string>;
  bankOrder?: string[];
  sortMode?: QuestionBankSortMode;
  deletedBanks?: Record<string, string>;
  preferencesUpdatedAt?: string;
};

export type QuestionBankSortMode = "custom" | "imported-desc" | "imported-asc" | "name-asc" | "name-desc";

const DB_NAME = "hongdou-local-data";
const STORE_NAME = "question-banks";
const LEGACY_ACTIVE_KEY = "active-bank";
const ACTIVE_ID_KEY = "active-bank-id";
const GROUP_ORDER_KEY = "question-bank-group-order";
const BANK_ORDER_KEY = "question-bank-order";
const SORT_MODE_KEY = "question-bank-sort-mode";
const DELETED_BANKS_KEY = "question-bank-deletions";
const PREFERENCES_UPDATED_AT_KEY = "question-bank-preferences-updated-at";
const BANK_KEY_PREFIX = "bank:";
const PAVILION_KEY_PREFIX = "pavilion:";
const LEARNING_RECORDS_KEY = "learning-records:v1";
const ANSWER_SELECTIONS_KEY = "answer-selections:v1";
const LEARNING_OWNER_KEY = "learning-owner:v1";
export type ArchivedBankNotes = { id: string; name: string; archivedAt: string; questions: QuizQuestion[]; notes: Record<string, string> };

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("无法打开本地题库"));
  });
}

function createBankId() {
  return globalThis.crypto?.randomUUID?.() ?? `bank-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function bankKey(id: string) {
  return `${BANK_KEY_PREFIX}${id}`;
}

function notifySyncChange() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("avecove-sync-change"));
}

function normalizeQuestion(question: QuizQuestion, fallbackId: string): QuizQuestion {
  const answer = [...new Set((question.answer ?? []).map((item) => String(item).toUpperCase()))];
  const rawQuestionType = String(question.questionType ?? "").normalize("NFKC").trim().toUpperCase();
  const rawMedicalType = String(question.medicalQuestionType ?? "").normalize("NFKC").trim().toUpperCase();
  const questionType = (isXQuestion({ ...question, answer })
    ? "X"
    : rawQuestionType === "单" || rawQuestionType === "单选"
      ? "A"
      : ["A", "B", "C", "X"].includes(rawQuestionType) ? rawQuestionType : undefined) as QuizQuestion["questionType"];
  const medicalQuestionType = (questionType === "X"
    ? "X"
    : rawQuestionType === "单" || rawQuestionType === "单选"
      ? "A1"
      : ["A1", "A2", "A3", "A4", "B1", "C", "X"].includes(rawMedicalType) ? rawMedicalType : undefined) as QuizQuestion["medicalQuestionType"];
  return {
    ...question,
    id: question.id || fallbackId,
    answer,
    questionType: questionType ?? (answer.length > 1 ? "X" : "A"),
    medicalQuestionType: medicalQuestionType ?? (answer.length > 1 ? "X" : "A1"),
    multiple: questionType === "X",
  };
}

function normalizeBank(input: QuestionBankInput): SavedQuestionBank {
  const isNew = !input.id;
  const id = input.id ?? createBankId();
  const now = new Date().toISOString();
  const name = input.name.trim() || "未命名题库";
  const questions = groupIdenticalOptions(groupSharedCases(inferMedicalQuestionTypes(input.questions.map((question, index) => normalizeQuestion({
    ...question,
    id: isNew ? `${id}:${index + 1}` : question.id,
  }, `${id}:${index + 1}`)))));
  const storedGroupName = normalizeQuestionBankGroup(input.groupName);
  return {
    id,
    name,
    pavilion: normalizePavilionRevision(input.pavilion),
    description: typeof input.description === "string" ? input.description.trim().slice(0, 4_000) : "",
    sourceTitle: typeof input.sourceTitle === "string" ? input.sourceTitle.trim().slice(0, 160) : "",
    edition: typeof input.edition === "string" ? input.edition.trim().slice(0, 80) : "",
    author: typeof input.author === "string" ? input.author.trim().slice(0, 120) : "",
    copyrightNotice: typeof input.copyrightNotice === "string" ? input.copyrightNotice.trim().slice(0, 500) : "",
    groupName: storedGroupName || (input.groupName === undefined ? suggestQuestionBankGroup(name, questions) : ""),
    featured: input.featured === true,
    questions,
    importedAt: input.importedAt || now,
    updatedAt: input.updatedAt || now,
  };
}

async function readValue<T>(key: IDBValidKey): Promise<T | undefined> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error ?? new Error("读取本地题库失败"));
    transaction.oncomplete = () => database.close();
  });
}

async function writeValues(entries: Array<[IDBValidKey, unknown]>, notify = true): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    for (const [key, value] of entries) store.put(value, key);
    transaction.oncomplete = () => {
      database.close();
      if (notify) notifySyncChange();
      resolve();
    };
    transaction.onerror = () => reject(transaction.error ?? new Error("保存题库设置失败"));
  });
}

// Keep growing practice records in IndexedDB, alongside question banks. Unlike
// localStorage, this does not impose the tiny per-origin string quota on users.
let learningWriteQueue: Promise<void> = Promise.resolve();

export function loadLocalLearningRecords<T>(): Promise<T | undefined> {
  return readValue<T>(LEARNING_RECORDS_KEY);
}

export function loadLocalAnswerSelections<T>(): Promise<T | undefined> {
  return readValue<T>(ANSWER_SELECTIONS_KEY);
}

export function saveLocalLearningRecords(records: unknown): Promise<void> {
  const write = learningWriteQueue.catch(() => undefined).then(() => writeValues([[LEARNING_RECORDS_KEY, records]], false));
  learningWriteQueue = write;
  return write;
}

export function saveLocalAnswerSelections(selections: unknown): Promise<void> {
  const write = learningWriteQueue.catch(() => undefined).then(() => writeValues([[ANSWER_SELECTIONS_KEY, selections]], false));
  learningWriteQueue = write;
  return write;
}

export async function switchLocalLearningAccount(owner: string) {
  await learningWriteQueue.catch(() => undefined);
  const previous = await readValue<string>(LEARNING_OWNER_KEY);
  const records = await readValue<unknown>(LEARNING_RECORDS_KEY);
  const selections = await readValue<Record<string, string[]>>(ANSWER_SELECTIONS_KEY) ?? {};
  if (!previous || previous === owner) {
    await writeValues([[LEARNING_OWNER_KEY, owner]], false);
    return { records, selections };
  }
  type PersonalExplanation = Pick<QuizQuestion, "explanation" | "explanationSource" | "explanationImages" | "aiExplanation" | "personalExplanation" | "aiExplanationExport" | "personalExplanationExport">;
  const next = await readValue<{ records: unknown; selections: Record<string, string[]>; explanations?: Record<string, PersonalExplanation> }>(`learning-account:${owner}`);
  const banks = await listQuestionBanks();
  const explanations: Record<string, PersonalExplanation> = {};
  const scopedBanks = banks.map(bank => ({ ...bank, questions: bank.questions.map(question => {
    const base = { ...question };
    if (/AI|手动保存|个人笔记/i.test(question.explanationSource ?? "")) {
      explanations[question.id] = { explanation: question.explanation, explanationSource: question.explanationSource, explanationImages: question.explanationImages };
      delete base.explanation; delete base.explanationSource; delete base.explanationImages;
    }
    if (question.aiExplanation !== undefined) {
      explanations[question.id] = { ...explanations[question.id], aiExplanation: question.aiExplanation, aiExplanationExport: question.aiExplanationExport };
      delete base.aiExplanation; delete base.aiExplanationExport;
    }
    if (question.personalExplanation !== undefined || question.personalExplanationExport !== undefined) {
      explanations[question.id] = { ...explanations[question.id], personalExplanation: question.personalExplanation, personalExplanationExport: question.personalExplanationExport };
      delete base.personalExplanation; delete base.personalExplanationExport;
    }
    return next?.explanations?.[question.id] ? { ...base, ...next.explanations[question.id] } : base;
  }) }));
  await writeValues([
    [`learning-account:${previous}`, { records, selections, explanations }],
    ...scopedBanks.map(bank => [bankKey(bank.id), bank] as [IDBValidKey, unknown]),
    [LEARNING_OWNER_KEY, owner], [LEARNING_RECORDS_KEY, next?.records ?? {}],
    [ANSWER_SELECTIONS_KEY, next?.selections ?? {}],
  ], false);
  return { records: next?.records ?? {}, selections: next?.selections ?? {} };
}

export async function archiveBankNotes(bank: SavedQuestionBank, notes: Record<string, string>, favorites: string[]) {
  const owner = await readValue<string>(LEARNING_OWNER_KEY) ?? "guest";
  const selected = new Set(favorites);
  const questions = bank.questions.filter(q => notes[q.id]?.trim() || selected.has(q.id) || q.aiExplanation?.trim() || q.personalExplanation?.trim() || (q.explanation?.trim() && /AI/i.test(q.explanationSource ?? "")) || (q.personalExplanationExport === true && (q.explanation?.trim() || q.explanationImages?.length)));
  const archive: ArchivedBankNotes = { id: bank.id, name: bank.name, archivedAt: new Date().toISOString(), questions,
    notes: Object.fromEntries(questions.filter(q => notes[q.id]).map(q => [q.id, notes[q.id]])) };
  await writeValues([[`note-archive:${owner}:${bank.id}`, archive]], false);
  return archive;
}

export async function listArchivedBankNotes(): Promise<ArchivedBankNotes[]> {
  const owner = await readValue<string>(LEARNING_OWNER_KEY) ?? "guest";
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const entries: ArchivedBankNotes[] = [];
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).openCursor();
    request.onsuccess = () => { const cursor = request.result; if (!cursor) return; if (String(cursor.key).startsWith(`note-archive:${owner}:`)) entries.push(cursor.value as ArchivedBankNotes); cursor.continue(); };
    transaction.oncomplete = () => { database.close(); resolve(entries.sort((a,b) => b.archivedAt.localeCompare(a.archivedAt))); };
    transaction.onerror = () => { database.close(); reject(transaction.error); };
  });
}

export async function deleteArchivedBankNotes(archive: Pick<ArchivedBankNotes, "id" | "archivedAt">, expectedOwner: string): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    let reason: Error | undefined;
    const cancel = (message: string) => { reason = new Error(message); transaction.abort(); };
    transaction.oncomplete = () => { database.close(); resolve(); };
    transaction.onabort = () => { database.close(); reject(reason ?? transaction.error ?? new Error("归档删除失败，请重试。")); };
    const ownerRequest = store.get(LEARNING_OWNER_KEY);
    ownerRequest.onsuccess = () => {
      const owner = ownerRequest.result ?? "guest";
      if (owner !== expectedOwner) { cancel("同步身份已变更，请重新打开笔记页面。"); return; }
      const key = `note-archive:${owner}:${archive.id}`;
      const lookup = store.get(key);
      lookup.onsuccess = () => {
        const current = lookup.result as ArchivedBankNotes | undefined;
        if (!current) return;
        if (current.archivedAt !== archive.archivedAt) { cancel("归档已有新版本，请刷新列表后重试。"); return; }
        store.delete(key);
      };
    };
  });
}

function normalizeBankOrder(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((entry): entry is string => typeof entry === "string" && entry.length > 0 && entry.length <= 160))].slice(0, 200);
}

function normalizeSortMode(value: unknown): QuestionBankSortMode {
  return value === "custom" || value === "imported-asc" || value === "name-asc" || value === "name-desc" ? value : "imported-desc";
}

function normalizeDeletedBanks(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, string> = {};
  for (const [id, deletedAt] of Object.entries(value)) {
    if (!id || id.length > 160 || typeof deletedAt !== "string" || Number.isNaN(Date.parse(deletedAt))) continue;
    result[id] = deletedAt;
    if (Object.keys(result).length >= 200) break;
  }
  return result;
}

async function touchQuestionBankPreferences(entries: Array<[IDBValidKey, unknown]>) {
  await writeValues([...entries, [PREFERENCES_UPDATED_AT_KEY, new Date().toISOString()]]);
}

function normalizeGroupOrder(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    const normalized = entry === "未分组题库" ? entry : normalizeQuestionBankGroup(entry);
    if (!normalized || result.includes(normalized)) continue;
    result.push(normalized.slice(0, 60));
    if (result.length >= 80) break;
  }
  return result;
}

export async function loadQuestionBankGroupOrder(): Promise<string[]> {
  return normalizeGroupOrder(await readValue<unknown>(GROUP_ORDER_KEY));
}

function normalizeGroupDescriptions(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).slice(0, 80).filter(([, v]) => typeof v === "string").map(([k, v]) => [k.slice(0, 60), (v as string).slice(0, 1000)]));
}

export async function loadQuestionBankGroupDescriptions() {
  return normalizeGroupDescriptions(await readValue<unknown>("group-descriptions"));
}

export async function editQuestionBankGroup(previous: string, name: string, description: string, memberIds: readonly string[], visibleGroups: readonly string[]) {
  const groupName = normalizeQuestionBankGroup(name.trim());
  if (!groupName || groupName.length > 60) throw new Error("分组名称需为 1–60 字。");
  const renaming = previous !== groupName;
  const banks = await listQuestionBanks();
  const ids = new Set(memberIds);
  const members = banks.filter(bank => ids.has(bank.id)
    && (bank.groupName === previous || (!bank.groupName && (previous === "未分组题库" || bank.name === previous))));
  if (!members.length || members.length !== ids.size) throw new Error("分组成员已变化，请刷新题库后重试。");
  if (renaming && (groupName === "未分组题库" || visibleGroups.includes(groupName) || banks.some(b => b.groupName === groupName))) {
    throw new Error("分组名称已被使用，请换个名称。");
  }
  const previousStillUsed = banks.some(bank => !ids.has(bank.id) && (bank.groupName || "未分组题库") === previous);
  const descriptions = await loadQuestionBankGroupDescriptions();
  const order = (await loadQuestionBankGroupOrder()).flatMap(n => renaming && n === previous
    ? previousStillUsed ? [previous, groupName] : [groupName]
    : [n]);
  const nextDescriptions = Object.fromEntries([
    ...Object.entries(descriptions).filter(([key]) => key !== groupName && (key !== previous || previousStillUsed)),
    [groupName, description.trim().slice(0, 1000)],
  ]);
  const updatedAt = new Date().toISOString();
  await writeValues([
    ...(renaming ? members : []).map(b => [bankKey(b.id), { ...b, groupName, updatedAt }] as [IDBValidKey, unknown]),
    ["group-descriptions", nextDescriptions], [GROUP_ORDER_KEY, normalizeGroupOrder(order)], [PREFERENCES_UPDATED_AT_KEY, updatedAt],
  ]);
  return groupName;
}

export async function saveQuestionBankGroupOrder(order: string[]): Promise<string[]> {
  const normalized = normalizeGroupOrder(order);
  await touchQuestionBankPreferences([[GROUP_ORDER_KEY, normalized]]);
  return normalized;
}

export async function loadQuestionBankOrder(): Promise<string[]> {
  return normalizeBankOrder(await readValue<unknown>(BANK_ORDER_KEY));
}

export async function saveQuestionBankOrder(order: string[]): Promise<string[]> {
  const normalized = normalizeBankOrder(order);
  await touchQuestionBankPreferences([[BANK_ORDER_KEY, normalized]]);
  return normalized;
}

export async function loadQuestionBankSortMode(): Promise<QuestionBankSortMode> {
  return normalizeSortMode(await readValue<unknown>(SORT_MODE_KEY));
}

export async function saveQuestionBankSortMode(mode: QuestionBankSortMode): Promise<QuestionBankSortMode> {
  const normalized = normalizeSortMode(mode);
  await touchQuestionBankPreferences([[SORT_MODE_KEY, normalized]]);
  return normalized;
}

export async function listQuestionBanks(): Promise<SavedQuestionBank[]> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const banks: SavedQuestionBank[] = [];
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      if (typeof cursor.key === "string" && cursor.key.startsWith(BANK_KEY_PREFIX)) {
        const raw = cursor.value as QuestionBankInput;
        banks.push(normalizeBank({ ...raw, id: raw.id ?? cursor.key.slice(BANK_KEY_PREFIX.length) }));
      }
      cursor.continue();
    };
    request.onerror = () => reject(request.error ?? new Error("读取题库列表失败"));
    transaction.oncomplete = () => {
      database.close();
      resolve(banks.sort((left, right) => right.importedAt.localeCompare(left.importedAt)));
    };
  });
}

export async function listPavilionQuestionBanks(): Promise<PavilionQuestionBank[]> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const entries: PavilionQuestionBank[] = [];
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      if (typeof cursor.key === "string" && cursor.key.startsWith(PAVILION_KEY_PREFIX)) {
        const value = cursor.value as PavilionQuestionBank;
        if (value?.package?.format === "hongdou-question-bank" && value.package.bank?.questions?.length) {
          entries.push({ ...value, studyStage: inferPavilionStudyStage(value.name, value.groupName) });
        }
      }
      cursor.continue();
    };
    request.onerror = () => reject(request.error ?? new Error("读取藏经阁失败"));
    transaction.oncomplete = () => {
      database.close();
      resolve(entries.sort((left, right) => right.uploadedAt.localeCompare(left.uploadedAt)));
    };
  });
}

export async function savePavilionQuestionBanks(banks: SavedQuestionBank[]): Promise<PavilionQuestionBank[]> {
  const uploadedAt = new Date().toISOString();
  const entries = banks.map((bank): PavilionQuestionBank => ({
    id: bank.id,
    sourceBankId: bank.id,
    name: bank.name,
    questionCount: bank.questions.length,
    groupName: bank.groupName,
    studyStage: inferPavilionStudyStage(bank.name, bank.groupName),
    uploadedAt,
    package: createSharedQuestionBankPackage(bank),
  }));
  await writeValues(entries.map((entry) => [`${PAVILION_KEY_PREFIX}${entry.id}`, entry]));
  return entries;
}

export async function deletePavilionQuestionBank(id: string): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).delete(`${PAVILION_KEY_PREFIX}${id}`);
    transaction.oncomplete = () => { database.close(); notifySyncChange(); resolve(); };
    transaction.onerror = () => reject(transaction.error ?? new Error("移出藏经阁失败"));
  });
}

export async function loadQuestionBank(id: string): Promise<SavedQuestionBank | null> {
  const value = await readValue<QuestionBankInput>(bankKey(id));
  return value ? normalizeBank({ ...value, id }) : null;
}

export async function loadActiveBank(): Promise<SavedQuestionBank | null> {
  const activeId = await readValue<string>(ACTIVE_ID_KEY);
  if (activeId) return loadQuestionBank(activeId);

  // Transparently migrate the single-bank format used by earlier versions.
  const legacy = await readValue<Omit<QuestionBankInput, "id">>(LEGACY_ACTIVE_KEY);
  if (!legacy?.questions?.length) return null;
  return saveActiveBank({ ...legacy, id: createBankId() });
}

export async function saveQuestionBank(input: QuestionBankInput, makeActive = false): Promise<SavedQuestionBank> {
  const bank = normalizeBank(input);
  const deletions = normalizeDeletedBanks(await readValue<unknown>(DELETED_BANKS_KEY));
  if (deletions[bank.id] && bank.updatedAt > deletions[bank.id]) delete deletions[bank.id];
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.put(bank, bankKey(bank.id));
    store.put(deletions, DELETED_BANKS_KEY);
    if (makeActive) store.put(bank.id, ACTIVE_ID_KEY);
    store.delete(LEGACY_ACTIVE_KEY);
    transaction.oncomplete = () => { database.close(); notifySyncChange(); resolve(bank); };
    transaction.onerror = () => reject(transaction.error ?? new Error("保存本地题库失败"));
  });
}

export async function saveActiveBank(bank: QuestionBankInput): Promise<SavedQuestionBank> {
  return saveQuestionBank(bank, true);
}

export async function activateQuestionBank(id: string): Promise<SavedQuestionBank> {
  const bank = await loadQuestionBank(id);
  if (!bank) throw new Error("找不到这份题库，它可能已被删除");
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    transaction.objectStore(STORE_NAME).put(id, ACTIVE_ID_KEY);
    transaction.oncomplete = () => { database.close(); notifySyncChange(); resolve(bank); };
    transaction.onerror = () => reject(transaction.error ?? new Error("切换题库失败"));
  });
}

export async function renameQuestionBank(id: string, name: string): Promise<SavedQuestionBank> {
  return updateQuestionBankDetails(id, { name });
}

export async function updateQuestionBankDetails(
  id: string,
  details: { name?: string; description?: string; sourceTitle?: string; edition?: string; author?: string; copyrightNotice?: string; groupName?: string; featured?: boolean },
): Promise<SavedQuestionBank> {
  const bank = await loadQuestionBank(id);
  if (!bank) throw new Error("找不到要编辑的题库");
  return saveQuestionBank({
    ...bank,
    name: details.name ?? bank.name,
    description: details.description ?? bank.description,
    sourceTitle: details.sourceTitle ?? bank.sourceTitle,
    edition: details.edition ?? bank.edition,
    author: details.author ?? bank.author,
    copyrightNotice: details.copyrightNotice ?? bank.copyrightNotice,
    groupName: details.groupName ?? bank.groupName,
    featured: details.featured ?? bank.featured,
    updatedAt: new Date().toISOString(),
  });
}

export async function deleteQuestionBank(id: string): Promise<void> {
  const deletions = normalizeDeletedBanks(await readValue<unknown>(DELETED_BANKS_KEY));
  deletions[id] = new Date().toISOString();
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.delete(bankKey(id));
    store.put(deletions, DELETED_BANKS_KEY);
    const activeRequest = store.get(ACTIVE_ID_KEY);
    activeRequest.onsuccess = () => {
      if (activeRequest.result === id) store.delete(ACTIVE_ID_KEY);
    };
    transaction.oncomplete = () => { database.close(); notifySyncChange(); resolve(); };
    transaction.onerror = () => reject(transaction.error ?? new Error("删除题库失败"));
  });
}

export async function clearActiveBank(): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const store = transaction.objectStore(STORE_NAME);
    store.delete(ACTIVE_ID_KEY);
    store.delete(LEGACY_ACTIVE_KEY);
    transaction.oncomplete = () => { database.close(); notifySyncChange(); resolve(); };
    transaction.onerror = () => reject(transaction.error ?? new Error("恢复演示题库失败"));
  });
}

export async function exportQuestionBankSyncBundle(): Promise<QuestionBankSyncBundle> {
  return {
    version: 2,
    activeBankId: await readValue<string>(ACTIVE_ID_KEY) ?? null,
    banks: await listQuestionBanks(),
    groupOrder: await loadQuestionBankGroupOrder(),
    groupDescriptions: await loadQuestionBankGroupDescriptions(),
    bankOrder: await loadQuestionBankOrder(),
    sortMode: await loadQuestionBankSortMode(),
    deletedBanks: normalizeDeletedBanks(await readValue<unknown>(DELETED_BANKS_KEY)),
    preferencesUpdatedAt: await readValue<string>(PREFERENCES_UPDATED_AT_KEY) ?? new Date(0).toISOString(),
  };
}

export async function mergeQuestionBankSyncBundle(value: unknown): Promise<{ merged: number; activeBankId: string | null }> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return { merged: 0, activeBankId: null };
  const bundle = value as Partial<QuestionBankSyncBundle>;
  if ((bundle.version !== 1 && bundle.version !== 2) || !Array.isArray(bundle.banks)) return { merged: 0, activeBankId: null };
  const local = new Map((await listQuestionBanks()).map((bank) => [bank.id, bank]));
  const localDeletions = normalizeDeletedBanks(await readValue<unknown>(DELETED_BANKS_KEY));
  const remoteDeletions = normalizeDeletedBanks(bundle.deletedBanks);
  const mergedDeletions = { ...localDeletions };
  for (const [id, deletedAt] of Object.entries(remoteDeletions)) {
    if (!mergedDeletions[id] || deletedAt > mergedDeletions[id]) mergedDeletions[id] = deletedAt;
  }
  let merged = 0;
  for (const [id, deletedAt] of Object.entries(mergedDeletions)) {
    const current = local.get(id);
    if (current && deletedAt >= current.updatedAt) {
      await deleteQuestionBank(id);
      // Keep the newest local tombstone. deleteQuestionBank intentionally
      // refreshes it so a device that has just learned about the deletion can
      // never upload the removed bank again with an older timestamp.
      mergedDeletions[id] = new Date().toISOString();
      local.delete(id);
      merged += 1;
    }
  }
  for (const candidate of bundle.banks.slice(0, 40)) {
    if (!candidate || typeof candidate.id !== "string" || candidate.id.length > 160 || !Array.isArray(candidate.questions) || !candidate.questions.length) continue;
    if (candidate.questions.length > 25_000) continue;
    const current = local.get(candidate.id);
    const candidateUpdatedAt = typeof candidate.updatedAt === "string" && !Number.isNaN(Date.parse(candidate.updatedAt))
      ? candidate.updatedAt
      : new Date(0).toISOString();
    if (mergedDeletions[candidate.id] && mergedDeletions[candidate.id] >= candidateUpdatedAt) continue;
    if (current?.updatedAt && (!candidate.updatedAt || current.updatedAt >= candidate.updatedAt)) continue;
    await saveQuestionBank({
      id: candidate.id,
      pavilion: normalizePavilionRevision(candidate.pavilion) ?? current?.pavilion,
      name: typeof candidate.name === "string" ? candidate.name.slice(0, 160) : "同步题库",
      description: typeof candidate.description === "string" ? candidate.description.slice(0, 4_000) : "",
      sourceTitle: typeof candidate.sourceTitle === "string" ? candidate.sourceTitle.slice(0, 160) : "",
      edition: typeof candidate.edition === "string" ? candidate.edition.slice(0, 80) : "",
      author: typeof candidate.author === "string" ? candidate.author.slice(0, 120) : "",
      copyrightNotice: typeof candidate.copyrightNotice === "string" ? candidate.copyrightNotice.slice(0, 500) : "",
      groupName: typeof candidate.groupName === "string" ? candidate.groupName : "",
      featured: candidate.featured === true,
      questions: candidate.questions,
      importedAt: typeof candidate.importedAt === "string" ? candidate.importedAt : new Date().toISOString(),
      updatedAt: typeof candidate.updatedAt === "string" ? candidate.updatedAt : new Date().toISOString(),
    });
    merged += 1;
  }
  await writeValues([[DELETED_BANKS_KEY, mergedDeletions]], false);
  const localActiveBankId = await readValue<string>(ACTIVE_ID_KEY) ?? null;
  // Navigation belongs to this device. A delayed sync must not reopen the
  // bank another device last used, or undo a switch made during the download.
  const activeBankId = localActiveBankId && await loadQuestionBank(localActiveBankId) ? localActiveBankId
    : typeof bundle.activeBankId === "string" && (await loadQuestionBank(bundle.activeBankId)) ? bundle.activeBankId : null;
  if (activeBankId && activeBankId !== localActiveBankId) await activateQuestionBank(activeBankId);
  const localPreferencesUpdatedAt = await readValue<string>(PREFERENCES_UPDATED_AT_KEY) ?? new Date(0).toISOString();
  const remotePreferencesUpdatedAt = typeof bundle.preferencesUpdatedAt === "string" ? bundle.preferencesUpdatedAt : new Date(0).toISOString();
  if (remotePreferencesUpdatedAt > localPreferencesUpdatedAt) {
    await writeValues([
      [GROUP_ORDER_KEY, normalizeGroupOrder(bundle.groupOrder)],
      ...("groupDescriptions" in bundle ? [["group-descriptions", normalizeGroupDescriptions(bundle.groupDescriptions)] as [IDBValidKey, unknown]] : []),
      [BANK_ORDER_KEY, normalizeBankOrder(bundle.bankOrder)],
      [SORT_MODE_KEY, normalizeSortMode(bundle.sortMode)],
      [PREFERENCES_UPDATED_AT_KEY, remotePreferencesUpdatedAt],
    ]);
  }
  return { merged, activeBankId };
}

// Public banks contain source material, never an uploader's personal study state.
export function publicQuestion(question: QuizQuestion): QuizQuestion {
  const keys: Array<keyof QuizQuestion> = ["id", "sourceNumber", "category", "stem", "answer", "answerPending", "multiple", "examProfile", "examYear", "examFormat", "questionType", "medicalQuestionType", "medicalTypeManual", "points", "sharedStem", "sharedStemGroup", "sharedOptionGroup", "answerSource", "sourceImages", "images", "sharedStemImages", "imagePending", "imageSourceMissing"];
  keys.push("flashcardAnswer", "flashcardSourceId");
  const result = Object.fromEntries(keys.filter(key => question[key] !== undefined).map(key => [key, question[key]])) as QuizQuestion;
  result.options = question.options.map(option => ({ label: option.label, text: option.text, ...(option.sourceImages ? { sourceImages: option.sourceImages } : {}), ...(option.images ? { images: option.images } : {}) }));
  if (!/AI|手动保存|个人笔记/i.test(question.explanationSource ?? "")) {
    if (question.explanation !== undefined) result.explanation = question.explanation;
    if (question.explanationSource !== undefined) result.explanationSource = question.explanationSource;
    if (question.explanationImages !== undefined) result.explanationImages = question.explanationImages;
  }
  return result;
}

export function sanitizeSharedQuestionBankPackage(value: unknown): SharedQuestionBankPackage {
  const bank = parseSharedQuestionBankPackage(value, { repairA3: false });
  return createSharedQuestionBankPackage(bank);
}

export function createSharedQuestionBankPackage(bank: QuestionBankInput): SharedQuestionBankPackage {
  return {
    format: "hongdou-question-bank",
    version: 1,
    exportedAt: new Date().toISOString(),
    provenance: { software: "Elapse · 红豆生南国", softwareAuthor: "Sifortonzh", homepage: "https://avecove.com/projects/elapse/", repository: "https://github.com/Sifortonzh/AveCove-Elapse", notice: "本署名标识软件与导出工具来源，不替代题目原作者、教材编者及题库整理者的版权。请保留 bank.author、sourceTitle 与 copyrightNotice。" },
    bank: {
      id: bank.id,
      name: bank.name,
      description: bank.description,
      sourceTitle: bank.sourceTitle,
      edition: bank.edition,
      author: bank.author,
      copyrightNotice: bank.copyrightNotice,
      groupName: bank.groupName,
      questions: bank.questions.map(publicQuestion),
    },
  };
}

export function parseSharedQuestionBankPackage(value: unknown, { repairA3 = true } = {}): QuestionBankInput {
  const payload = value as Partial<SharedQuestionBankPackage | Western306StandardPackage>;
  if ((payload?.format !== "hongdou-question-bank" && payload?.format !== "avecove-western-306") || payload.version !== 1 || !payload.bank || !Array.isArray(payload.bank.questions)) {
    throw new Error("这不是可识别的红豆题库分享文件");
  }
  const questions = payload.bank.questions.filter((question): question is QuizQuestion => Boolean(
    question && typeof question.stem === "string" && Array.isArray(question.options) && Array.isArray(question.answer),
  ));
  if (!questions.length) throw new Error("分享文件中没有可用题目");
  const packageBank = payload.bank as typeof payload.bank & { id?: unknown };
  return {
    id: typeof packageBank.id === "string" && packageBank.id.length <= 160 ? packageBank.id : undefined,
    name: typeof payload.bank.name === "string" ? payload.bank.name : "分享题库",
    description: typeof payload.bank.description === "string" ? payload.bank.description.slice(0, 4_000) : "",
    sourceTitle: typeof payload.bank.sourceTitle === "string" ? payload.bank.sourceTitle.slice(0, 160) : "",
    edition: typeof payload.bank.edition === "string" ? payload.bank.edition.slice(0, 80) : "",
    author: typeof payload.bank.author === "string" ? payload.bank.author.slice(0, 120) : "",
    copyrightNotice: typeof payload.bank.copyrightNotice === "string" ? payload.bank.copyrightNotice.slice(0, 500) : "",
    groupName: typeof payload.bank.groupName === "string" ? payload.bank.groupName : "",
    questions: repairA3 && payload.format === "hongdou-question-bank" ? prepareImportedA3Cases(questions) : questions,
    importedAt: new Date().toISOString(),
  };
}
