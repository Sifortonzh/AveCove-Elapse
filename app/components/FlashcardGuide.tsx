"use client";
import { useState } from "react";
import { Clipboard, Download, FileText, Upload } from "lucide-react";
import { FLASHCARD_EXAMPLE, FLASHCARD_LEARNING_PROMPT } from "../lib/flashcards";

export default function FlashcardGuide({ onImport, onExtract, disabled }: { onImport?: () => void; onExtract?: () => void; disabled?: boolean }) {
  const [message, setMessage] = useState("");
  return <section className="ai-json-guide flashcard-guide">
    <div className="flashcard-guide-heading"><h3>⚡ 用 AI 制作闪卡</h3>{onImport && <button className="primary-action" type="button" disabled={disabled} onClick={onImport}><Upload size={16} />导入闪卡 JSON</button>}</div>
    <ol className="flashcard-guide-steps">
      <li><strong>准备资料</strong><p>原资料可直接交给 AI；也可从 Word / PDF 提取「供 AI 整理.json」。</p>{onExtract && <button className="outline-action" type="button" disabled={disabled} onClick={onExtract}><FileText size={16} />提取 Word / PDF</button>}</li>
      <li><strong>生成闪卡</strong><p>把资料和提示词交给自己的 AI，一张卡只记一个要点。</p><button className="outline-action" type="button" onClick={async () => { try { await navigator.clipboard.writeText(FLASHCARD_LEARNING_PROMPT); setMessage("已复制闪卡提示词"); } catch { setMessage("请展开提示词手动复制"); } }}><Clipboard size={16} />复制闪卡提示词</button></li>
      <li><strong>核对并导入</strong><p>检查正面、答案和章节，再导入生成的闪卡 JSON。</p><a className="outline-action" href={`data:application/json;charset=utf-8,${encodeURIComponent(JSON.stringify(FLASHCARD_EXAMPLE, null, 2))}`} download="红豆闪卡示例.json"><Download size={16} />下载示例闪卡</a></li>
    </ol>
    <details><summary>查看完整提示词</summary><p className="ai-json-prompt-text">{FLASHCARD_LEARNING_PROMPT}</p></details>
    {message && <p role="status">{message}</p>}
  </section>;
}
