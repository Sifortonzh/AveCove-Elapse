"use client";
import {useEffect, useMemo, useRef, useState, type ReactNode} from "react";
import type {SavedQuestionBank} from "../lib/local-bank";
import {createSharedQuestionBankPackage} from "../lib/local-bank";
import {AiDialogue, ChapterDirectory} from "./PracticeExtras";
import NotePreviewDialog from "./NotePreviewDialog";
import FlashcardKnowledgeTree from "./FlashcardKnowledgeTree";
import {ArrowLeft, ChevronLeft, ChevronRight, Layers, Star, NotebookPen, Eye, EyeOff, Pencil, Shuffle, Download, Printer, Scissors, RotateCcw} from "lucide-react";
import "./FlashcardStudy.css";
import {QuestionImages} from "./QuestionImages";
import type {QuizQuestion} from "../lib/question-parser";
import FlashcardGuide from "./FlashcardGuide";
import {parseFlashcards, partitionFlashcardReview} from "../lib/flashcards";
import {printNotePdf} from "../lib/note-pdf-export";

export function FlashcardImport({onSave,onClose,onExtract}:{onSave:(bank:ReturnType<typeof parseFlashcards>)=>Promise<void>;onClose:()=>void;onExtract?:()=>void}){
 const [error,setError]=useState("");const [busy,setBusy]=useState(false);
 return <div className="modal-layer"><section className="settings-modal"><header><h2>⚡ 红豆闪卡导入</h2><button onClick={onClose} disabled={busy}>关闭</button></header><input type="file" accept=".json,application/json" disabled={busy} onChange={async e=>{const f=e.target.files?.[0];if(!f)return;setBusy(true);setError("");try{if(f.size>24000000)throw Error("请选择小于 24 MB 的 JSON");await onSave(parseFlashcards(JSON.parse(await f.text())));onClose();}catch(err){setError(err instanceof Error?err.message:"导入失败");}finally{setBusy(false);}}}/><FlashcardGuide onExtract={onExtract} disabled={busy} />{error&&<p role="alert">{error}</p>}</section></div>;
}

// Study layout follows the ordinary practice shell.
type FlashcardStudyProps = {
 bank: SavedQuestionBank; notes: Record<string,string>; favorites: string[]; accountId?: string; defaultQuick?: boolean;
 slashedIds: ReadonlySet<string>; onSlash: (ids:string[],slashed:boolean)=>void;
 onNote: (id:string,text:string)=>void; onStar:(id:string)=>void; onSave:(bank:SavedQuestionBank)=>Promise<void>;
 onBack:()=>void; renderMarkdown:(value:string)=>ReactNode;
};

export default function FlashcardStudy({bank,notes,favorites,slashedIds,onSlash,accountId,defaultQuick=false,onNote,onStar,onSave,onBack,renderMarkdown}:FlashcardStudyProps) {
 const [cardId,setCardId]=useState<string>(), [revealedId,setRevealedId]=useState<string>(), [quick,setQuick]=useState(defaultQuick);
 const [editingId,setEditingId]=useState<string>(), [error,setError]=useState(""), [busy,setBusy]=useState(false);
 const [retry,setRetry]=useState<string[]>([]), [remembered,setRemembered]=useState<string[]>([]);
 const [front,setFront]=useState(""), [back,setBack]=useState("");
 const [chapters,setChapters]=useState(false), [sheet,setSheet]=useState(false), [preview,setPreview]=useState(false), [notesOpen,setNotesOpen]=useState(false);
 const currentButton=useRef<HTMLButtonElement>(null), noteEditor=useRef<HTMLTextAreaElement>(null);
 const { cards, slashed } = useMemo(() => partitionFlashcardReview(bank.questions, slashedIds), [bank.questions, slashedIds]);
 const index = Math.max(0, cards.findIndex(card => card.id === cardId));
 useEffect(()=>{ if(sheet) currentButton.current?.scrollIntoView({block:"center"}); },[sheet,index]);
 const q=cards[index];
 const restore=()=>onSlash(slashed.map(card=>card.id),false);
 const resetFace=()=>{setRevealedId(undefined);setEditingId(undefined);setNotesOpen(false);setPreview(false);setError("");};
 if(!q) return <div className="quiz-shell flashcard-review"><header className="quiz-header"><button className="icon-button" onClick={onBack} aria-label="返回闪卡库"><ArrowLeft/></button><strong>{bank.name}</strong></header><section className="flashcard-tool-card flashcard-slash-empty"><h2>没有待复习的闪卡</h2>{slashed.length > 0 && <button type="button" className="secondary-action" onClick={restore}><RotateCcw size={16}/>恢复已斩 {slashed.length} 张</button>}</section></div>;
 const revealed=revealedId===q.id;
 const editing=editingId===q.id;
 const move=(n:number)=>{setCardId(cards[Math.max(0,Math.min(n,cards.length-1))]?.id);resetFace();};
 const open=(id:string)=>{const next=cards.findIndex(card=>card.id===id);if(next>=0)move(next);};
 const next=()=>move(index+1);
 const flip=()=>setRevealedId(revealed?undefined:q.id);
 const slash=()=>{
   setCardId((cards[index+1]??cards[index-1])?.id);
   resetFace();
   onSlash([q.id],true);
   setRetry(ids=>ids.filter(id=>id!==q.id));
   setRemembered(ids=>ids.filter(id=>id!==q.id));
 };
 const activeRetry=retry.filter(id=>!slashedIds.has(id));
 const exportDeck=()=>{
   const payload={format:"hongdou-flashcards",version:1,bank:{name:bank.name,groupName:bank.groupName,description:bank.description,cards:bank.questions.map(q=>({id:q.id,front:q.stem,back:q.flashcardAnswer,category:q.category}))},provenance:createSharedQuestionBankPackage(bank).provenance};
   const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:"application/json"}));const a=document.createElement("a");a.href=url;a.download=`${bank.name}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 const note=notes[q.id]??"";
 return <div className="quiz-shell flashcard-review">
  <header className="quiz-header"><button className="icon-button" onClick={onBack} aria-label="返回闪卡库"><ArrowLeft/></button><strong className="flashcard-brand">唯快不破</strong><div className="quiz-header-progress"><button className="chapter-trigger" onClick={()=>setChapters(true)}>{bank.name} · {q.category} ▾</button><div><i style={{width:`${(index+1)/cards.length*100}%`}}/></div><b>{index+1}/{cards.length} · 本轮记住 {remembered.filter(id=>!slashedIds.has(id)).length}</b></div></header>
  <div className="quiz-workspace flashcard-workspace"><section className="question-pane flashcard-question-pane">
   <div className="question-topline"><span className="question-kind">{index+1} · 闪卡</span><span>{q.sourceNumber}</span></div>
   <article className="question-body"><div className="flashcard-front">{renderMarkdown(q.stem)}</div><QuestionImages images={q.sourceImages} extraImages={q.images}/>
    <div className={`flashcard-face ${revealed?"revealed":"concealed"}`} role="button" tabIndex={0} aria-label={revealed?(quick?"下一张":"遮蔽答案"):"显示闪卡答案"} aria-expanded={revealed} onClick={event=>{if((event.target as HTMLElement).closest("a,button,input,textarea,select"))return;if(revealed&&quick)next();else flip();}} onKeyDown={event=>{if(event.target!==event.currentTarget)return;if(event.key==="Enter"||event.key===" "){event.preventDefault();if(revealed&&quick)next();else flip();}}}>
     {revealed?<div className="flashcard-answer">{renderMarkdown(q.flashcardAnswer??"")}</div>:<><div className="flashcard-shadow-lines" aria-hidden="true"><i/><i/><i/></div><span className="flashcard-cover"><Eye size={22}/>点击显示答案</span></>}
    </div>
   </article>
   <div className="quiz-actions"><button className="subtle-button" disabled={index===0} onClick={()=>move(index-1)}><ChevronLeft/>上一张</button><button className="primary-action" onClick={flip}>{revealed?<EyeOff/>:<Eye/>}{revealed?"遮蔽闪卡":"显示闪卡"}</button><button disabled={index===cards.length-1} onClick={next}>下一张<ChevronRight/></button></div>
   <details className="note-card flashcard-notes" open={notesOpen} onToggle={event=>setNotesOpen(event.currentTarget.open)}><summary><NotebookPen size={20}/><strong>批注与笔记</strong>{note.trim()&&<span>●</span>}<button type="button" disabled={!note.trim()} onClick={event=>{event.preventDefault();setPreview(true);}}>MD 放大查看</button></summary><div className="flashcard-note-body">{note.trim()&&<div className="note-preview-compact">{renderMarkdown(note)}</div>}<textarea ref={noteEditor} aria-label="闪卡笔记" placeholder="支持 Markdown、批注与笔记" value={note} onChange={event=>onNote(q.id,event.target.value)}/></div></details>
   {revealed&&<FlashcardKnowledgeTree key={q.id} card={q} deck={cards} accountId={accountId} renderMarkdown={renderMarkdown} onSave={text=>{onNote(q.id,[notes[q.id],text].filter(Boolean).join("\n\n"));setNotesOpen(true);}}/>}
   {editing&&<form className="flashcard-edit" onSubmit={async event=>{event.preventDefault();setBusy(true);try{await onSave({...bank,questions:bank.questions.map(x=>x.id===q.id?{...x,stem:front.trim(),flashcardAnswer:back.trim(),options:[{label:"A",text:back.trim()}]}:x)});setEditingId(undefined);}catch{setError("保存失败，请重试");}finally{setBusy(false);}}}><label>正面<textarea value={front} onChange={e=>setFront(e.target.value)}/></label><label>反面<textarea value={back} onChange={e=>setBack(e.target.value)}/></label><button disabled={busy||!front.trim()||!back.trim()}>保存</button><button type="button" onClick={()=>setEditingId(undefined)}>取消</button></form>}
   {error&&<p role="alert">{error}</p>}
  </section>
  <aside className="flashcard-tools"><section className="flashcard-tool-card"><h2>闪卡操作</h2><div className="flashcard-tool-grid">
   <button onClick={()=>onStar(q.id)} aria-pressed={favorites.includes(q.id)}><Star fill={favorites.includes(q.id)?"currentColor":"none"}/>{favorites.includes(q.id)?"已精选":"精选"}</button><button onClick={()=>setSheet(true)}><Layers/>答题卡</button>
   <button className="flashcard-slash" aria-label="斩掉当前闪卡" onClick={slash}><Scissors/>斩</button><button onClick={()=>{setNotesOpen(true);requestAnimationFrame(()=>{noteEditor.current?.scrollIntoView({block:"center",behavior:"smooth"});noteEditor.current?.focus();});}}><NotebookPen/>笔记</button>
   <button onClick={()=>{setFront(q.stem);setBack(q.flashcardAnswer??"");setEditingId(q.id);}}><Pencil/>改</button><button onClick={()=>move(Math.floor(Math.random()*cards.length))}><Shuffle/>随机</button>
   <button onClick={exportDeck}><Download/>JSON</button><button onClick={()=>{try{printNotePdf(bank.name,[{title:"闪卡",questions:cards}],notes);}catch{setError("请允许浏览器打开打印窗口");}}}><Printer/>学习笔记</button>
  </div>{slashed.length > 0 && <button type="button" className="flashcard-retry" onClick={restore}><RotateCcw size={16}/>恢复已斩 {slashed.length} 张</button>}<label className="flashcard-quick"><input type="checkbox" checked={quick} onChange={e=>setQuick(e.target.checked)}/>揭示后点击下一张</label>
   {revealed&&<div className="flashcard-recall"><button onClick={()=>{setRetry(ids=>ids.includes(q.id)?ids:[...ids,q.id]);setRemembered(ids=>ids.filter(id=>id!==q.id));next();}}>再练</button><button onClick={()=>{setRemembered(ids=>ids.includes(q.id)?ids:[...ids,q.id]);setRetry(ids=>ids.filter(id=>id!==q.id));next();}}>记住了</button></div>}
   <button className="flashcard-retry" disabled={!activeRetry.length} onClick={()=>{open(activeRetry[0]);setRetry(ids=>ids.filter(id=>id!==activeRetry[0]));}}>重练 {activeRetry.length}</button>
  </section>{revealed&&<section className="flashcard-tool-card"><AiDialogue key={q.id} question={q as QuizQuestion} accountId={accountId} renderMarkdown={renderMarkdown} onSave={text=>{onNote(q.id,[notes[q.id],text].filter(Boolean).join("\n\n"));setNotesOpen(true);}}/></section>}</aside></div>
  {chapters&&<ChapterDirectory cardMode questions={cards} progress={{}} currentQuestionId={q.id} onOpen={open} onClose={()=>setChapters(false)}/>}
  {sheet&&<div className="modal-layer" onMouseDown={()=>setSheet(false)}><section className="search-modal flashcard-sheet" role="dialog" aria-modal="true" aria-label="闪卡答题卡" onMouseDown={e=>e.stopPropagation()}><header><h2>答题卡 · {cards.length} 张</h2><button onClick={()=>setSheet(false)}>关闭</button></header><div className="number-grid">{cards.map((card,i)=><button ref={card.id===q.id?currentButton:undefined} key={card.id} className={`${card.id===q.id?"current":""} ${remembered.includes(card.id)?"remembered":""}`} aria-current={card.id===q.id?"true":undefined} aria-label={`第 ${i+1} 张${favorites.includes(card.id)?"，精选":""}${notes[card.id]?.trim()?"，有笔记":""}`} onClick={()=>{move(i);setSheet(false);}}>{i+1}{favorites.includes(card.id)&&<Star size={12}/>} {notes[card.id]?.trim()&&<NotebookPen size={12}/>} {retry.includes(card.id)&&<span>↻</span>}</button>)}</div></section></div>}
  {preview&&<NotePreviewDialog onClose={()=>setPreview(false)}>{renderMarkdown(note)}</NotePreviewDialog>}
 </div>;
}
