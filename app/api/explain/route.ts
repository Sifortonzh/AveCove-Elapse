import { generateAiText, publicAiErrorMessage } from "@/app/lib/server/ai-providers";
import { loadRequestAiConfig } from "@/app/lib/server/account-ai";
import { FOLLOW_UP_SYSTEM_PROMPT } from "@/app/lib/ai-follow-up";
import { KNOWLEDGE_TREE_SYSTEM_PROMPT } from "@/app/lib/knowledge-tree";
import { buildIndependentExplanation, type ExplanationQuestion } from "@/app/lib/ai-explanation";

export async function POST(request: Request) {
  const aiConfig = await loadRequestAiConfig(request);
  if (aiConfig instanceof Response) return aiConfig;
  const body = await request.json() as {
    question?: ExplanationQuestion;
    mode?: "summary" | "pitfall" | "companion" | "knowledge-tree";
    related?: unknown;
    followUp?: string;
    history?: Array<{ role?: "user" | "assistant"; text?: string }>;
  };

  const question = body.question;
  if (!question?.stem || !question.options?.length) {
    return Response.json({ error: "题目信息不完整。" }, { status: 400 });
  }

  const followUp = typeof body.followUp === "string" ? body.followUp.trim().slice(0, 500) : "";
  const tree = body.mode === "knowledge-tree";
  const independent = !tree && !followUp && body.mode !== "pitfall"
    ? buildIndependentExplanation(question, body.mode === "companion" ? "companion" : "summary") : null;
  const systemPrompt = tree ? KNOWLEDGE_TREE_SYSTEM_PROMPT : followUp ? FOLLOW_UP_SYSTEM_PROMPT : independent?.systemPrompt;
  const related = Array.isArray(body.related) ? body.related.slice(0, 5).filter((value): value is string => typeof value === "string").map(value => value.slice(0, 300)) : [];
  const prompt = independent ? independent.prompt : tree ? JSON.stringify({ anchor: String(question.stem).slice(0, 2000), answer: String(question.options[0]?.text ?? "").slice(0, 4000), keyword: followUp.slice(0, 60), related }) : [
    ...(followUp ? [] : [
      "你是一名谨慎、清晰的医学考试辅导老师。请用简体中文解析下面的医学题目。",
      "以“原题解析校对”的形式：只校对并梳理随原文件导入的解析依据，不要把 AI 推断冒充原文；没有原文解析时明确说明。",
      "优先以人民卫生出版社第十版医学教材的知识体系、术语与常见考试口径作为校对框架。",
      "如果你无法确认具体的第十版教材原文、章节或版本差异，必须明确提醒学习者以手中的第十版人卫教材核对；不得伪造教材引文、页码、章节或声称已经检索教材。",
      "题库答案仅作原文出处对照；若题目或答案可能陈旧、有歧义或与现行指南不一致，必须明确指出。",
      question.explanation ? "下面还提供了导入资料自带的历史解析。它只作为对照材料，不代表最新结论；如与第十版教材框架或现行知识不一致，请分开说明差异。" : "",
      "内容仅用于学习，不给出针对个人的诊断或治疗建议。回答控制在 500 字以内，结构清楚。",
    ]),
    `题目来源：${question.category || "导入题库"} · 原题号 ${question.sourceNumber || "未知"}`,
    question.sharedStem ? `共用题干：${question.sharedStem}` : "",
    `题目：${question.stem}`,
    ...question.options.map((option) => `${option.label}. ${option.text}`),
    question.answer?.length ? `题库答案（仅供对照）：${question.answer.join("、")}` : "",
    question.explanation ? `原资料解析：${question.explanation.slice(0, 3_000)}` : "",
    question.answerSource ? `原解析来源：${question.answerSource.slice(0, 300)}` : "",
    ...(body.history ?? []).slice(-6).map((message) => `${message.role === "assistant" ? "学习助理" : "学习者"}：${String(message.text ?? "").slice(0, 500)}`),
    followUp ? `学习者继续追问：${followUp}` : "",
  ].join("\n");

  const controller = new AbortController();
  // DeepSeek can keep an accepted request queued for over 45 seconds.
  // Keep a bounded deadline without aborting valid queued generations early.
  const timeoutMs = aiConfig.provider === "deepseek" ? 120_000 : 45_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let explanation = await generateAiText(aiConfig, prompt, { maxTokens: 2_400, signal: controller.signal, systemPrompt });
    if (!explanation) {
      explanation = await generateAiText(aiConfig, `${prompt}\n请跳过内部推理过程，只输出可直接展示给学习者的最终解析正文。`, { maxTokens: 3_200, temperature: 0.1, signal: controller.signal, systemPrompt });
    }
    if (!explanation) throw new Error("AI 厂商本次未返回正文，请重新生成");
    return Response.json({ explanation });
  } catch (error) {
    return Response.json({ error: `AI 解析失败：${publicAiErrorMessage(error, aiConfig.apiKey)}` }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
