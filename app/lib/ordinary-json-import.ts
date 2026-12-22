import type { MedicalQuestionType, QuizImage, QuizOption, QuizQuestion } from "./question-parser";

type Row = Record<string, unknown>;
const object = (value: unknown): Row | undefined => value !== null && typeof value === "object" && !Array.isArray(value) ? value as Row : undefined;
const string = (value: unknown) => typeof value === "string" ? value.trim() : typeof value === "number" && Number.isFinite(value) ? String(value) : "";
const first = (row: Row, keys: string[]) => keys.map(key => row[key]).find(value => value !== undefined && value !== null && value !== "");
const read = (row: Row, ...keys: string[]) => string(first(row, keys));
const labels = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const label = (value: unknown) => string(value).normalize("NFKC").toUpperCase();
const validLabel = (value: string) => /^[A-Z]$/.test(value);
const hash = (value: string) => {
  let result = 2166136261;
  for (let i = 0; i < value.length; i++) result = Math.imul(result ^ value.charCodeAt(i), 16777619);
  return (result >>> 0).toString(36);
};

export function isStandardQuestionBankJson(value: unknown) {
  const format = object(value)?.format;
  return format === "hongdou-question-bank" || format === "avecove-western-306";
}

function images(value: unknown): QuizImage[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const result = value.flatMap(item => {
    if (typeof item === "string" && item.trim()) return [{ src: item.trim() }];
    const row = object(item);
    if (!row) return [];
    const image = Object.fromEntries(["name", "dataUrl", "url", "src", "alt", "caption"].filter(key => typeof row[key] === "string").map(key => [key, row[key]])) as QuizImage;
    return image.dataUrl || image.url || image.src ? [image] : [];
  });
  return result.length ? result : undefined;
}

function choices(row: Row, judgement: boolean): QuizOption[] {
  const value = first(row, ["options", "opts", "o", "choices", "选项"]);
  const map = object(value) ?? (value === undefined ? Object.fromEntries(Object.entries(row).filter(([key]) => validLabel(label(key)) && /^[A-ZＡ-Ｚ]$/.test(key))) : undefined);
  const entries: [string, unknown][] = Array.isArray(value) ? value.map((item, index) => [labels[index] ?? "", item]) : map ? Object.entries(map).map(([key, item]): [string, unknown] => [label(key), item]).sort(([a], [b]) => a.localeCompare(b)) : [];
  if (!entries.length && judgement) return [{ label: "A", text: "正确" }, { label: "B", text: "错误" }];
  if (entries.length < 2 || entries.length > labels.length) throw new Error("选项不足或无法识别");
  const options = entries.map(([fallback, item]) => {
    const option = object(item);
    const key = option ? label(first(option, ["label", "key", "letter", "optionLabel"]) ?? fallback) : fallback;
    const content = option ? first(option, ["text", "content", "value", "option", "选项"]) : item;
    const sourceImages = option ? images(option.sourceImages ?? option.images) : undefined;
    if (!validLabel(key) || (content !== undefined && content !== null && typeof content !== "string" && typeof content !== "number")) throw new Error("选项字段不符合字母与文字结构");
    return { label: key, text: string(content) || (sourceImages?.length ? "" : "（原资料缺失）"), ...(sourceImages ? { sourceImages } : {}) };
  });
  if (new Set(options.map(option => option.label)).size !== options.length) throw new Error("选项字母重复");
  return options;
}

function answerLetters(value: unknown, options: QuizOption[], judgement: boolean): string[] {
  if (value === undefined || value === null || value === "") return [];
  const values = Array.isArray(value) ? value : [value];
  const answer: string[] = [];
  for (const item of values) {
    if (judgement && (typeof item === "boolean" || /^(正确|错误|对|错|是|否|true|false)$/i.test(string(item)))) {
      const correct = item === true || /^(正确|对|是|true)$/i.test(string(item));
      const matching = options.find(option => correct ? /^(正确|对|是|true)$/i.test(option.text) : /^(错误|错|否|false)$/i.test(option.text));
      if (!matching) return [];
      answer.push(matching.label);
      continue;
    }
    // Numeric answer conventions differ by exporter; only map unambiguous original text or letters.
    const raw = string(item);
    const compact = label(raw).replace(/[\s,，、;；/|]+/g, "");
    if (/^[A-Z]+$/.test(compact) && [...compact].every(letter => options.some(option => option.label === letter))) answer.push(...compact);
    else {
      const matching = options.filter(option => option.text === raw && raw);
      if (matching.length !== 1 || typeof item !== "string") return [];
      answer.push(matching[0].label);
    }
  }
  return [...new Set(answer)].sort((a, b) => options.findIndex(option => option.label === a) - options.findIndex(option => option.label === b));
}

// Local-file adapter only. The share/cloud parser keeps its strict canonical contract.
export function convertOrdinaryQuestionBank(value: unknown, fileName: string) {
  const root = object(value) ?? {};
  if (typeof root.format === "string" && /^(hongdou-|avecove-|elapse-)/i.test(root.format)) throw new Error("此 JSON 不是普通客观题题库，请使用对应的导入入口");
  const container = object(root.bank) ?? object(root.data) ?? root;
  const rows = Array.isArray(value) ? value : first(container, ["questions", "fdata", "items", "list", "题目", "data"]);
  if (!Array.isArray(rows) || !rows.length) throw new Error("未识别出题目数组（questions / fdata / data）。请使用标准示例整理 JSON 后再导入。");
  const name = read(container, "name", "title", "题库名称") || read(root, "name", "title") || fileName.replace(/(?:\.hongdou)?\.json$/i, "") || "普通 JSON 题库";
  const schema = read(root, "schema", "format");
  const identity = (item: unknown) => { const row = object(item) ?? {}; return read(row, "id", "orig_id", "stem", "s", "question", "题干", "题目"); };
  const bankId = `json-bank-${hash(JSON.stringify([name, schema, read(container, "id"), ...rows.slice(0, 3).map(identity)]))}`;
  const curriculum = object(root.lecture)?.chapters;
  const chapterNames = new Map<string, string>();
  if (Array.isArray(curriculum)) for (const item of curriculum) {
    const chapter = object(item);
    if (chapter && read(chapter, "short") && read(chapter, "name")) chapterNames.set(read(chapter, "short"), read(chapter, "name"));
  }
  const usedIds = new Set<string>();
  const sourceCounts = new Map<string, number>();
  let incomplete = 0, conflicts = 0;
  const questions = rows.map((item, index): QuizQuestion & Row => {
    try {
      const row = object(item);
      if (!row) throw new Error("不是题目对象");
      const stem = read(row, "stem", "s", "question", "questionText", "question_text", "content", "题干", "题目");
      if (!stem) throw new Error("缺少题干");
      const rawType = read(row, "medicalQuestionType", "type", "questionType", "kind", "k", "题型").normalize("NFKC").toUpperCase().replace(/[\s_-]+/g, "");
      const compactKind = row.k !== undefined && row.s !== undefined ? string(row.k) : "";
      if (["3", "5", "6"].includes(compactKind) || /填空|问答|简答|论述|任选|SHORTANSWER|FILLINTHEBLANK|ESSAY/.test(rawType)) throw new Error("此题型不能安全转换为客观题");
      const judgement = compactKind === "4" || /判断|TRUEFALSE|JUDG(E)?MENT|BOOLEAN/.test(rawType);
      const explicitMultiple = row.multiple === true || compactKind === "2" || /^(X|X型题?|多选题?|MULTIPLE|MULTIPLECHOICE|MULTISELECT)$/.test(rawType);
      const explicitSingle = row.multiple === false || judgement || compactKind === "1" || /^(A[1-4]?|B1?|C|单选题?|SINGLE|SINGLECHOICE)$/.test(rawType);
      const options = choices(row, judgement);
      const rawAnswer = first(row, ["answer", "ans", "a", "correctAnswer", "correct_answer", "答案", "正确答案"]);
      const missingLabels = Array.isArray(row.missing) ? row.missing.map(label) : [];
      const missing = options.filter(option => option.text === "（原资料缺失）" || missingLabels.includes(option.label));
      if (missing.length) incomplete++;
      if (row.conflict_with || row.conflictWith) conflicts++;
      const parsed = answerLetters(rawAnswer, options, judgement);
      const multiple = explicitMultiple || (!explicitSingle && parsed.length > 1);
      const answer = row.noans === true || row.answerPending === true || (!multiple && parsed.length > 1) || parsed.some(key => missing.some(option => key === option.label)) ? [] : parsed;
      const source = read(row, "source", "source_title", "sourceTitle", "来源") || name;
      sourceCounts.set(source, (sourceCounts.get(source) ?? 0) + 1);
      const explanation = read(row, "explanation", "explain", "e", "analysis", "解析", "答案解析", "原题解析");
      const category = read(row, "category", "chapter", "chapterName", "section", "章节") || "未分类";
      const sourceNumber = read(row, "sourceNumber", "label", "in_paper_no", "no", "n", "i", "number", "题号");
      let id = `${bankId}:${hash(read(row, "id", "orig_id") || JSON.stringify([source, sourceNumber, stem]))}`;
      while (usedIds.has(id)) id += `:${index + 1}`;
      usedIds.add(id);
      const medicalType = read(row, "medicalQuestionType", "type", "questionType").toUpperCase().replace(/型题?$/, "");
      const medicalQuestionType = (multiple ? "X" : ["A1", "A2", "A3", "A4", "B1", "C"].includes(medicalType) ? medicalType : undefined) as MedicalQuestionType | undefined;
      const sharedStem = read(row, "sharedStem", "material", "m", "共用题干");
      return {
        id, sourceNumber, category: chapterNames.get(category) ?? category, stem, options, answer, multiple,
        answerPending: !answer.length,
        ...(medicalQuestionType ? { medicalQuestionType } : {}),
        ...(row.medicalTypeManual === true ? { medicalTypeManual: true } : {}),
        ...(sharedStem ? { sharedStem } : {}),
        ...(read(row, "sharedStemGroup") ? { sharedStemGroup: `${bankId}:${read(row, "sharedStemGroup")}` } : {}),
        ...(read(row, "sharedOptionGroup") ? { sharedOptionGroup: `${bankId}:${read(row, "sharedOptionGroup")}` } : {}),
        ...(images(row.sourceImages ?? row.images) ? { sourceImages: images(row.sourceImages ?? row.images) } : {}),
        ...(images(row.sharedStemImages) ? { sharedStemImages: images(row.sharedStemImages) } : {}),
        ...(images(row.explanationImages) ? { explanationImages: images(row.explanationImages) } : {}),
        explanation, explanationSource: explanation ? read(row, "explanationSource") || `${source}（原题解析）` : "",
        answerSource: answer.length ? read(row, "answerSource") || source : "",
        source, batch: read(row, "batch", "section", "section_id"), difficulty: first(row, ["difficulty", "diff", "d"]) ?? null,
        trap: first(row, ["trap", "f"]) ?? "", note: read(row, "note", "备注"),
        ...(missing.length ? { missingOptions: missing.map(option => option.label) } : {}),
        originalMetadata: row,
      };
    } catch (error) {
      throw new Error(`第 ${index + 1} 条：${error instanceof Error ? error.message : "题目结构无法识别"}。未保存本文件；请按标准示例整理后重试。`);
    }
  });
  const ranges: string[] = [];
  for (let start = 0; start < questions.length;) {
    let end = start + 1;
    while (end < questions.length && questions[end].category === questions[start].category) end++;
    ranges.push(`${start + 1}${end > start + 1 ? `–${end}` : ""}：${questions[start].category}`);
    start = end;
  }
  const pending = questions.filter(question => question.answerPending).length;
  const description = [read(container, "description", "note", "备注"), `共 ${questions.length} 题，${pending} 道待答案；${incomplete} 道选项缺损、${conflicts} 道原资料标记冲突（请核对）。原卷题号与来源保留，未猜补答案。`, `来源：${[...sourceCounts].map(([source, count]) => `${source} ${count} 题`).join("；")}`, `答题卡章节范围：\n${ranges.join("\n")}`].filter(Boolean).join("\n\n");
  const rootMetadata = Object.fromEntries(Object.entries(root).filter(([, item]) => item !== rows && item !== container));
  const containerMetadata = Object.fromEntries(Object.entries(container).filter(([, item]) => item !== rows));
  return {
    format: "hongdou-question-bank" as const, version: 1 as const,
    bank: { id: bankId, name, description, sourceTitle: read(container, "sourceTitle", "title", "name") || name, edition: read(container, "edition"), author: read(container, "author", "owner"), copyrightNotice: read(container, "copyrightNotice", "watermark"), groupName: read(container, "groupName", "subject", "学科"), questions },
    sourceMetadata: { ...rootMetadata, ...containerMetadata },
    counts: { total: questions.length, pending, incomplete, conflicts },
  };
}
