import type { SavedQuestionBank } from "./local-bank";
import type { QuizQuestion } from "./question-parser";

export type QuestionSearchMatch = {
  bank: SavedQuestionBank;
  question: QuizQuestion;
  score: number;
  matchedFields: Array<"题库" | "分组" | "分类" | "题干" | "选项" | "题号">;
  matchedOption?: string;
};

function normalize(value: string, joinChinese = false) {
  const text = value.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();
  return joinChinese ? text.replace(/(?<=[\p{Script=Han}]) (?=[\p{Script=Han}])/gu, "") : text;
}

export type QuestionSearchScope = "all" | "stem" | "options";
export type QuestionSearchBankScope = "current" | "all";

// The active bank is deliberately first, including the built-in demo.
export function selectQuestionSearchBanks<Bank>(banks: Bank[], scope: QuestionSearchBankScope) {
  return scope === "current" ? banks.slice(0, 1) : banks;
}

export function compileSearchRegex(query: string) {
  if (query.length > 300) throw new Error("正则最多 300 个字符。");
  const literal = query.match(/^\/(.*)\/([iu]*)$/);
  const source = literal ? literal[1] : query;
  // Keep the synchronous search bounded: reject quantified groups, backreferences,
  // lookarounds and multiple unbounded repetitions rather than freezing an iPad.
  if (/\\[1-9]|\(\?|\)[*+{]/.test(source) || (source.match(/(?<!\\)[*+]|\{\d+,\}/g)?.length ?? 0) > 1) throw new Error("请简化正则：不支持回溯引用、特殊分组或多重无限重复。");
  try { return new RegExp(source, literal?.[2] || "iu"); }
  catch { throw new Error("正则格式无效，请检查括号、字符组及标志。"); }
}

export function getSearchTerms(query: string) {
  return [...new Set(normalize(query).split(" ").filter(Boolean))].slice(0, 8);
}

export function searchQuestionBanks(banks: SavedQuestionBank[], query: string, limit = 100, scope: QuestionSearchScope = "all", regex = false): QuestionSearchMatch[] {
  if (regex) {
    const pattern = compileSearchRegex(query);
    const results: QuestionSearchMatch[] = [];
    for (const bank of banks) for (const question of bank.questions) {
      const fields: Array<[QuestionSearchMatch["matchedFields"][number], string]> = scope === "all" ? [["题库", bank.name], ["分组", bank.groupName], ["分类", question.category], ["题号", question.sourceNumber]] : [];
      if (scope !== "options") fields.push(["题干", `${question.sharedStem ?? ""}\n${question.stem}`]);
      const option = scope !== "stem" ? question.options.find(o => pattern.test(o.text.slice(0, 2048))) : undefined;
      const matchedFields = fields.filter(([, value]) => pattern.test(value.slice(0, 2048))).map(([field]) => field);
      if (option) matchedFields.push("选项");
      if (matchedFields.length) results.push({ bank, question, score: 1, matchedFields, matchedOption: option ? `${option.label}. ${option.text}` : undefined });
      if (results.length >= limit) return results;
    }
    return results;
  }
  const terms = getSearchTerms(query);
  if (!terms.length) return [];
  const fullQuery = normalize(query);
  const matches: QuestionSearchMatch[] = [];

  for (const bank of banks) {
    const bankName = normalize(bank.name);
    const groupName = normalize(bank.groupName);
    for (const question of bank.questions) {
      const category = normalize(question.category);
      const stem = normalize(`${question.sharedStem ?? ""} ${question.stem}`, true);
      const sourceNumber = normalize(String(question.sourceNumber));
      const options = question.options.map((option) => ({ label: option.label, text: normalize(option.text, true), raw: option.text }));
      const matchedFields = new Set<QuestionSearchMatch["matchedFields"][number]>();
      let score = 0;
      let rejected = false;

      const scopedText = scope === "options" ? options.map(option => option.text).join(" ") : stem;
      if (scope !== "all" && !terms.every(term => scopedText.includes(term))) continue;

      for (const term of terms) {
        let best = 0;
        if (bankName.includes(term)) { best = bankName === term ? 220 : 130; matchedFields.add("题库"); }
        if (groupName.includes(term) && best < 120) { best = groupName === term ? 150 : 120; matchedFields.add("分组"); }
        if (category.includes(term) && best < 105) { best = category === term ? 125 : 105; matchedFields.add("分类"); }
        if (stem.includes(term) && best < 95) { best = stem === term ? 130 : stem.startsWith(term) ? 115 : 95; matchedFields.add("题干"); }
        if (options.some((option) => option.text.includes(term))) { best = Math.max(best, 55); matchedFields.add("选项"); }
        if (sourceNumber === term && best < 80) { best = 80; matchedFields.add("题号"); }
        if (!best) { rejected = true; break; }
        score += best;
      }
      if (rejected) continue;

      if (fullQuery && bankName === fullQuery) score += 180;
      else if (fullQuery && groupName === fullQuery) score += 120;
      else if (fullQuery && stem.includes(fullQuery)) score += 90;
      else if (fullQuery && category.includes(fullQuery)) score += 70;

      const optionHit = options.find((option) => terms.some((term) => option.text.includes(term)));
      matches.push({
        bank,
        question,
        score,
        matchedFields: [...matchedFields],
        matchedOption: optionHit ? `${optionHit.label}. ${optionHit.raw}` : undefined,
      });
    }
  }

  return matches
    .sort((left, right) => right.score - left.score || left.bank.name.localeCompare(right.bank.name, "zh-CN") || String(left.question.sourceNumber).localeCompare(String(right.question.sourceNumber), "zh-CN", { numeric: true }))
    .slice(0, limit);
}
