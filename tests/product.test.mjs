import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const root = new URL("../", import.meta.url);

test("ordinary KQ, compact fdata and generic question JSON share a conservative local adapter", async () => {
  const source = ts.transpileModule(await text("app/lib/ordinary-json-import.ts"), {compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {convertOrdinaryQuestionBank: convert, isStandardQuestionBankJson} = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  const raw = {schema:"kf-quiz-pack-v2",title:"康复测试",owner:"编者",lecture:{chapters:[{short:"概论",name:"第一章 康复医学概论"}]},questions:[
    {id:"1",label:"1k·16",chapter:"概论",stem:"单选",opts:["甲","乙"],ans:"A",type:"单选",note:"来源备注"},
    {id:"2",chapter:"概论",stem:"多选",opts:{C:"丙",A:"甲",B:"乙"},ans:"A,C",type:"多选",explain:"原文解析"},
    {id:"3",stem:"缺答案",opts:["甲","乙"],ans:"B",noans:true},
    {id:"2",stem:"缺选项",opts:["甲","……"],ans:"B",missing:["B"]},
    {id:"5",stem:"判断",type:"判断",answer:false},
  ]};
  const before=structuredClone(raw), pack=convert(raw,"test.json"), qs=pack.bank.questions;
  assert.deepEqual(raw,before);
  assert.equal(pack.format,"hongdou-question-bank");
  assert.equal(pack.bank.author,"编者");
  assert.deepEqual(qs.map(q=>q.answer),[["A"],["A","C"],[],[],["B"]]);
  assert.deepEqual(qs[1].options.map(o=>o.label),["A","B","C"]);
  assert.equal(qs[0].category,"第一章 康复医学概论");
  assert.equal(qs[0].sourceNumber,"1k·16");
  assert.equal(qs[0].explanation,"");
  assert.equal(qs[1].explanation,"原文解析");
  assert.equal(qs[0].originalMetadata.note,"来源备注");
  assert.equal(qs[3].originalMetadata.ans,"B");
  assert.deepEqual(pack.counts,{total:5,pending:2,incomplete:1,conflicts:0});
  assert.equal(new Set(qs.map(q=>q.id)).size,5);
  assert.deepEqual(pack,convert(raw,"renamed.json"));
  const compact=convert({fhint:999,fdata:[{i:1,s:"题干",o:["一","二"],a:"B",f:"A",d:3,e:"原解析",k:1}]},"compact.json");
  assert.equal(compact.sourceMetadata.fhint,999);
  assert.deepEqual(compact.bank.questions[0].answer,["B"]);
  assert.equal(compact.bank.questions[0].trap,"A");
  assert.equal(compact.bank.questions[0].explanation,"原解析");
  const generic=convert([{question:"普通题",choices:[{key:"A",content:"一"},{key:"B",content:"二"}],correctAnswer:"二"},{question:"索引含义未知",options:["一","二"],answer:0}],"generic.json");
  assert.deepEqual(generic.bank.questions.map(q=>q.answer),[["B"],[]]);
  assert.throws(()=>convert({fdata:[{s:"主观题",k:6,o:["甲","乙"]}]},"test.json"),/第 1 条/);
  assert.throws(()=>convert([raw.questions[0],{unrelated:"oops"}],"test.json"),/第 2 条/);
  assert.throws(()=>convert({format:"elapse-ai-source",questions:raw.questions},"test.json"),/对应的导入入口/);
  assert.ok(isStandardQuestionBankJson(pack));
  const page=await text("app/page.tsx");
  assert.match(page,/parseSharedQuestionBankPackage\(ordinaryJson \? convertOrdinaryQuestionBank\(rawJson, file.name\) : rawJson\)/);
});

test("knowledge flowchart sits after notes and question editor shows type codes without secondary explanations", async () => {
  const [study, tree, css, page] = await Promise.all([text("app/components/FlashcardStudy.tsx"), text("app/components/FlashcardKnowledgeTree.tsx"), text("app/components/FlashcardStudy.css"), text("app/page.tsx")]);
  assert.match(study, /flashcard-notes[^\n]*<\/details>\s*\{revealed&&<FlashcardKnowledgeTree/);
  assert.ok(study.indexOf("<FlashcardKnowledgeTree") < study.indexOf('<aside className="flashcard-tools"'));
  assert.match(tree, /knowledge-flow-node/);
  assert.match(tree, /<code>\{result\}<\/code>/);
  assert.match(css, /knowledge-flow-branches>li::after/);
  const editor = page.slice(page.indexOf("function QuestionCorrectionModal("), page.indexOf("function LearningPanel("));
  assert.match(editor, /aria-pressed=\{medicalType === type\}[^\n]*<b>\{type\}<\/b>/);
  assert.doesNotMatch(editor, /type\.detail|question-edit-impact|可手动纠正|X 型题可选择多个正确选项/);
  assert.match(editor, /setAnswerVisible\(true\)/);
});

test("flashcard refinement reuses practice directory and preview while concealing answer content", async () => {
 const source=await text("app/components/FlashcardStudy.tsx");
 assert.match(source, /ChapterDirectory cardMode/);
 assert.match(source, /NotePreviewDialog/);
 assert.match(source, /revealed\?<div className="flashcard-answer"/);
 assert.match(source, /flashcard-shadow-lines/);
 assert.match(source, /aria-current/);
 assert.match(source, /notes\[card.id\]/);
 assert.match(source, /card.id===q.id\?currentButton/);
 assert.doesNotMatch(source, /trackStudyAnswer|stampLearningRecord/);
 const page=await text("app/page.tsx");
 assert.match(page, /const sourceName = .*sourceBankNames\.get\(activeBankId\)/);
 const css=await text("app/components/FlashcardStudy.css");
 assert.match(css, /max-width:850px/);
 assert.match(css, /safe-area-inset-bottom/);
});

test("chapter movement keeps identities and sorts destination by source number", async () => {
  const source = ts.transpileModule(await text("app/lib/question-edit.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { moveQuestionChapter } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  const items = [{id:"a",category:"one",sourceNumber:"11"},{id:"b",category:"two",sourceNumber:"20"},{id:"c",category:"two",sourceNumber:"2"}];
  const moved = moveQuestionChapter(items,"a","two");
  assert.deepEqual(moved.map(q=>q.sourceNumber),["2","11","20"]);
  assert.equal(items[0].category,"one");
  assert.equal(moved.find(q=>q.id==="a").category,"two");
  const interleaved = [...items.slice(0,2), {id:"d",category:"three",sourceNumber:"3"}, items[2]];
  assert.deepEqual(moveQuestionChapter(interleaved,"a","two").map(q=>q.id), ["c","a","b","d"]);
});

test("Pavilion revisions are scoped to the publication and preserve only matching records", async () => {
  const source = ts.transpileModule(await text("app/lib/pavilion-revision.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { newerPavilionEntry, preservePavilionRecordIds, normalizePavilionRevision } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  const bank = {id:"local", pavilion:{id:"real",revision:"2026-11-19T10:00:00Z"}};
  const real = {id:"real",uploadedAt:"2026-11-20T10:00:00Z"};
  assert.equal(newerPavilionEntry(bank,[{...real,id:"copy"}]), undefined);
  assert.equal(newerPavilionEntry(bank,[real]),real);
  assert.equal(newerPavilionEntry(bank,[{...real,uploadedAt:bank.pavilion.revision}]),undefined);
  assert.equal(normalizePavilionRevision({id:"bad#id",revision:real.uploadedAt}),undefined);
  const old = {id:"old",sourceNumber:"1",category:"一",stem:"同一道题",options:[{label:"A",text:"甲"}]};
  const update = {...old,id:"remote",sourceNumber:"20",category:"二"};
  let n=0;
  assert.deepEqual(preservePavilionRecordIds([old],[{...old,stem:"全新题"},update],()=>`new-${++n}`).map(q=>q.id),["new-1","old"]);
  assert.deepEqual(preservePavilionRecordIds([old],[{...update,options:[{label:"B",text:"甲"}]}],()=>"fresh").map(q=>q.id),["fresh"]);
  assert.equal(old.category,"一");
});

test("flashcard knowledge outline nests Markdown and limits context to relevant stems", async () => {
  const source = ts.transpileModule(await text("app/lib/knowledge-tree.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const {parseKnowledgeOutline, relatedFlashcardStems}=await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  assert.deepEqual(parseKnowledgeOutline("- 锚点\n  - **相关**\n    - 区分\n  - 另一支"),[{text:"锚点",children:[{text:"**相关**",children:[{text:"区分",children:[]}]},{text:"另一支",children:[]}]}]);
  const anchor={id:"a",stem:"主动回忆的步骤",category:"学习"};
  assert.deepEqual(relatedFlashcardStems(anchor,[anchor,{id:"b",stem:"主动回忆的方法",category:"学习",flashcardAnswer:"私有答案"},{id:"c",stem:"南北地理"}],"回忆"),["主动回忆的方法"]);
});

test("regex search finds raw stems and options and rejects unsafe or malformed patterns", async () => {
  const source = ts.transpileModule(await text("app/lib/question-search.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const {searchQuestionBanks,compileSearchRegex,selectQuestionSearchBanks} = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  const bank = {name:"bank",groupName:"group",questions:[{id:"a",category:"chapter",sourceNumber:"1",stem:"Hepatitis A",options:[{label:"A",text:"RNA"}]}]};
  assert.equal(searchQuestionBanks([bank],"hepatitis [AB]",60,"stem",true).length,1);
  assert.equal(searchQuestionBanks([bank],"^RNA$",60,"options",true)[0].matchedOption,"A. RNA");
  const other = {...bank, name:"other", questions:[{...bank.questions[0], id:"b"}]};
  assert.equal(searchQuestionBanks(selectQuestionSearchBanks([bank,other],"current"),"RNA").length,1);
  assert.equal(searchQuestionBanks(selectQuestionSearchBanks([bank,other],"all"),"RNA").length,2);
  assert.throws(()=>compileSearchRegex("["));
  assert.throws(()=>compileSearchRegex("(a+)+$"));
  assert.throws(()=>compileSearchRegex("a*a*a*"));
});

test("flashcards validate source answers and preserve chapters without changing scoring", async () => {
  const output=ts.transpileModule(await text("app/lib/flashcards.ts"),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {parseFlashcards,questionFlashcard,isFlashcardBank,flashcardSourceBankName,sourceFlashcardDeckId,partitionFlashcardReview}=await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const input={format:"hongdou-flashcards",version:1,bank:{name:"测试",cards:[{front:"正面",back:"反面",category:"章节"}]}};
  const before=structuredClone(input);const bank=parseFlashcards(input);
  assert.ok(isFlashcardBank(bank));assert.equal(bank.questions[0].category,"章节");assert.equal(bank.questions[0].flashcardAnswer,"反面");assert.deepEqual(input,before);
  const sourceNames = new Map([["a", "眼科人卫"], ["b", "眼科军医"]]);
  const legacy = {id:sourceFlashcardDeckId("a"),name:"旧名 · 闪卡",groupName:"同一科目"};
  assert.equal(flashcardSourceBankName(legacy,sourceNames), "眼科人卫");
  assert.equal(flashcardSourceBankName({...legacy,id:sourceFlashcardDeckId("b")},sourceNames), "眼科军医");
  assert.equal(flashcardSourceBankName(legacy,new Map()), "旧名");
  assert.equal(flashcardSourceBankName({...legacy,id:"imported"},sourceNames), undefined);
  const cards = ["a","b","c"].map(id=>({id}));
  assert.deepEqual(partitionFlashcardReview(cards,new Set(["b","outside"])),{cards:[cards[0],cards[2]],slashed:[cards[1]]});
  assert.deepEqual(partitionFlashcardReview(cards,new Set()).cards,cards);
  assert.throws(()=>parseFlashcards({...input,version:2}));assert.throws(()=>parseFlashcards({...input,bank:{cards:[{front:"题目",back:""}]}}));
  const q={id:"one",stem:"小题",sharedStem:"病例",category:"章节",options:[{label:"A",text:"正确"},{label:"B",text:"错误"}],answer:["A"],multiple:false};
  const card=questionFlashcard(q);assert.equal(card.stem,"病例\n小题");assert.match(card.flashcardAnswer,/正确/);assert.doesNotMatch(card.flashcardAnswer,/错误/);
  assert.throws(()=>questionFlashcard({...q,answer:[]}));assert.equal(questionFlashcard(q,"笔记内容").flashcardAnswer,"笔记内容");
  const page=await text("app/page.tsx");assert.match(page,/唯快不破/);assert.match(page,/view === "flashcards" \? isFlashcardBank\(bank\) : !isFlashcardBank\(bank\)/);
  assert.match(await text("app/lib/local-bank.ts"),/keys.push\("flashcardAnswer", "flashcardSourceId"\)/);
  assert.doesNotMatch(await text("app/components/FlashcardStudy.tsx"),/trackStudyAnswer|stampLearningRecord/);
});

test("device preferences resolve languages, theme fallback boundaries and daily verses", async () => {
  const source = (await text("app/lib/ui-preferences.ts")).replace('import bannerQuotes from "../data/banner-quotes.json";', `const bannerQuotes = ${await text("app/data/banner-quotes.json")};`);
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { resolveUiLanguage, resolveClockDark, resolveSystemDark, nextTheme, dailyQuoteIndex, homeQuotes, uiLanguages, uiText } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  assert.equal(resolveUiLanguage("system", ["de", "zh-Hant-HK"]), "zh-TW");
  assert.equal(resolveUiLanguage("system", ["ja-JP", "zh-CN"]), "ja");
  assert.equal(resolveUiLanguage("system", ["ko-KR"]), "ko");
  assert.equal(resolveUiLanguage("system", ["en-GB"]), "en");
  assert.equal(resolveUiLanguage("system", ["zh-Hans-SG"]), "zh-CN");
  assert.equal(resolveUiLanguage("en", ["zh-TW"]), "en");
  assert.equal(resolveSystemDark(false, false, 23), true);
  assert.equal(resolveSystemDark(false, false, 5), true);
  assert.equal(resolveSystemDark(false, false, 6), false);
  assert.equal(resolveSystemDark(false, true, 23), false);
  assert.equal(resolveSystemDark(true, false, 12), true);
  assert.equal(resolveClockDark(19), false);
  assert.equal(resolveClockDark(22), false);
  assert.equal(resolveClockDark(23), true);
  assert.equal(resolveClockDark(0), true);
  assert.equal(resolveClockDark(5), true);
  assert.equal(resolveClockDark(6), false);
  assert.equal(nextTheme("dark"), "system");
  assert.equal(nextTheme("system"), "auto");
  assert.equal(nextTheme("auto"), "light");
  assert.equal(new Set(Array.from({ length: 7 }, (_, i) => dailyQuoteIndex(new Date(2026, 10, i + 1, 13)))).size, 7);
  assert.ok(homeQuotes.every(item => item.title && item.source));
  assert.ok(homeQuotes.length >= 1000);
  assert.equal(dailyQuoteIndex(new Date("2026-11-17T03:59:59+08:00")), dailyQuoteIndex(new Date("2026-11-17T00:00:00+08:00")));
  const before = dailyQuoteIndex(new Date("2026-11-17T03:59:59+08:00"));
  assert.equal(dailyQuoteIndex(new Date("2026-11-17T04:00:00+08:00")), (before + 1) % homeQuotes.length);
  assert.equal(dailyQuoteIndex(new Date("2026-11-17T20:00:00+08:00")), dailyQuoteIndex(new Date("2026-11-17T12:00:00Z")));
  assert.ok(homeQuotes.every(item => item.author && item.work && item.url.startsWith("https://www.gushiwenku.cn/mingju/")));
  assert.equal(new Set(uiLanguages.map(language => uiText(language).banks)).size, 5);
  for (const language of uiLanguages) assert.equal(Object.values(uiText(language)).filter(Boolean).length, Object.keys(uiText("zh-CN")).length);
});

test("account avatars precede the language selector and use fixed native emoji slots", async () => {
  const [page, avatar, migration, auth, account, attribution] = await Promise.all([
    text("app/page.tsx"), text("app/components/AccountAvatar.tsx"), text("db/user-avatars.sql"),
    text("app/api/auth/session/route.ts"), text("app/api/account/route.ts"), text("public/avatars/ATTRIBUTION.txt"),
  ]);
  assert.match(page, /className="profile"[^\n]*<AccountAvatar slot=\{account\?\.avatarSlot\}[^\n]*<select className="home-language-select"/);
  const pool = avatar.match(/const accountEmojis = \[([\s\S]+?)\] as const/)[1];
  const assets = JSON.parse(`[${pool}]`);
  assert.equal(new Set(assets).size, 16);
  assert.ok(assets.every(value => /\p{Extended_Pictographic}/u.test(value)));
  assert.match(await text("app/globals.css"), /Apple Color Emoji/);
  assert.match(migration, /WHERE avatar_slot IS NULL/);
  assert.match(migration, /ORDER BY count\(u\.id\), slots\.slot LIMIT 1/);
  assert.match(auth, /SELECT avatar_slot FROM users WHERE id = \$1/);
  assert.match(account, /RETURNING avatar_slot/);
  assert.match(attribution, /CC BY 4\.0/);
});

test("notifications are private, bounded and based on real replies and likes", async () => {
  const [route, comments, component, schema, page] = await Promise.all([
    text("app/api/notifications/route.ts"), text("app/api/comments/route.ts"),
    text("app/components/HomeNotifications.tsx"), text("db/sync-v3.sql"), text("app/page.tsx"),
  ]);
  assert.match(route, /status: 401/);
  assert.match(route, /private, no-store/);
  assert.match(route, /r\.parent_id = c\.id/);
  assert.match(route, /c\.user_id = \$1 AND r\.user_id <> \$1/);
  assert.match(route, /c\.user_id = \$1 AND l\.user_id <> \$1/);
  assert.match(route, /created_at >= \$1/);
  assert.match(comments, /id = \$8 AND question_id = \$3 AND status = 'published'/);
  assert.match(schema, /REFERENCES comments\(id\) ON DELETE SET NULL/);
  assert.match(component, /\.slice\(0, 5\)/);
  assert.match(component, /elapse-notifications-seen:/);
  assert.match(page, /nameOrder\.compare\(a\.name, b\.name\)/);
});

test("homepage toolbar wraps when space is tight and keeps language names concise", async () => {
  const [page, css, preferences] = await Promise.all([text("app/page.tsx"), text("app/home-glass.css"), text("app/lib/ui-preferences.ts")]);
  assert.match(css, /\.home-shell \.home-topbar\s*\{\s*display: flex;\s*flex-wrap: wrap/);
  assert.match(css, /\.home-topbar \.home-quote\s*\{\s*flex: 1 1 18rem/);
  assert.match(page, /<option value="system">\{systemLanguageNames\[language\]\}<\/option>/);
  assert.match(page, /<option key=\{value\} value=\{value\}>\{languageNames\[value\]\}<\/option>/);
  assert.match(preferences, /systemLanguageNames[^\n]*"zh-CN": "跟随系统"/);
});

test("mock exam clock uses wall time, clamps countdown, and retains indexed review pins", async () => {
  const [source, page, timer] = await Promise.all([text("app/lib/mock-exam.ts"), text("app/page.tsx"), text("app/components/MockExamTimer.tsx")]);
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { mockExamClock, formatMockExamTime } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  assert.deepEqual(mockExamClock(1_000, 66_980, 2), { elapsed: 65, remaining: 55 });
  assert.deepEqual(mockExamClock(1_000, 182_000, 1), { elapsed: 181, remaining: 0 });
  assert.deepEqual(mockExamClock(1_000, 999, 1), { elapsed: 0, remaining: 60 });
  assert.equal(formatMockExamTime(3_665), "01:01:05");
  assert.match(timer, /finishedAt \?\? now/);
  assert.match(page, /setExamPins\(\[\]\)/);
  assert.match(page, /const pinned = markedIds\.has\(question\.id\); if \(pinOnly && !pinned\) return null/);
  assert.match(page, /onClick=\{\(\) => onJump\(index\)\}/);
});

test("pavilion annotation edits only update the uploader's metadata", async () => {
  const [route, page] = await Promise.all([text("app/api/pavilion/route.ts"), text("app/page.tsx")]);
  const patch = route.slice(route.indexOf("export async function PATCH"), route.indexOf("export async function DELETE"));
  assert.match(patch, /readSession\(request\)/);
  assert.match(patch, /Array\.from\(annotation\)\.length > 50/);
  assert.match(patch, /SET annotation = COALESCE\(\$3, annotation\), rating = COALESCE\(\$4, rating\) WHERE id = \$1 AND user_id = \$2 RETURNING annotation, rating/);
  assert.doesNotMatch(patch, /SET payload|updated_at/);
  assert.match(page, /entry\.own && <button type="button" className="pavilion-note-edit"/);
});

test("blind exams always expose submission and final Next opens grading confirmation", async () => {
  const page=await text("app/page.tsx"),css=await text("app/globals.css");
  assert.match(page,/examActive \? props.onSubmit : submitted/);
  assert.match(page,/examActive && <button className="exam-submit-top"/);
  assert.match(page,/lastExamQuestion \? "交卷评分" : t\.next/);
  assert.match(css,/\.quiz-shell \.tablet-quiz-action\.exam-submit-floating\{display:flex;position:fixed/);
  assert.match(page,/questionOrder: "random" \}, 20, true\)/);
  const next=page.slice(page.indexOf("  function goNextQuestion()"),page.indexOf("  function updateKilledQuestions"));
  const fixture=`export function run(examFinished){const currentIndex=0,sessionQuestions=[{id:"one"}],killedIds=new Set(),sessionIsExam=true;let finish=0,toast=0;const finishMockExam=()=>finish++,setToast=()=>toast++;${next};goNextQuestion();return {finish,toast};}`;
  const output=ts.transpileModule(fixture,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {run}=await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  assert.deepEqual(run(false),{finish:1,toast:0});assert.deepEqual(run(true),{finish:0,toast:1});
});

test("search finds option-only phrases, OCR line breaks and shared stems", async () => {
  const output=ts.transpileModule(await text("app/lib/question-search.ts"),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {searchQuestionBanks,getSearchTerms}=await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const bank={name:"检验",groupName:"甲",questions:[{id:"option",stem:"甲题",category:"章",sourceNumber:"1",options:[{label:"A",text:"合成\n选项"}]},{id:"stem",stem:"合成选项",category:"章",sourceNumber:"2",options:[{label:"B",text:"乙"}]},{id:"shared",stem:"子问题",sharedStem:"共用材料",category:"章",sourceNumber:"3",options:[]}]};
  assert.deepEqual(searchQuestionBanks([bank],"合成选项",60,"options").map(x=>x.question.id),["option"]);
  assert.deepEqual(searchQuestionBanks([bank],"合成选项",60,"stem").map(x=>x.question.id),["stem"]);
  assert.equal(searchQuestionBanks([bank],"共用材料")[0].question.id,"shared");
  assert.deepEqual(getSearchTerms("合成 选项"),["合成","选项"]);
  const hit=searchQuestionBanks([{...bank,name:"合成选项"}],"合成选项").find(x=>x.question.id==="option");
  assert.ok(hit.matchedFields.includes("选项"));assert.ok(hit.matchedOption.includes("A."));
});

test("SMTP validates missing configuration and selects TLS by port without weakening verification", async () => {
  const output=ts.transpileModule(await text("app/lib/server/smtp-config.ts"),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {smtpConfig}=await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const e={SMTP_HOST:" smtp.example.test ",SMTP_USER:" me@example.test ",SMTP_PASS:"secret"};
  assert.throws(()=>smtpConfig({}),/SMTP_HOST/);
  assert.equal(smtpConfig(e).secure,true);assert.equal(smtpConfig({...e,SMTP_PORT:"587"}).secure,false);
  assert.equal(smtpConfig({...e,SMTP_PORT:"587"}).requireTLS,true);
  assert.equal(smtpConfig(e).host,"smtp.example.test");
  assert.throws(()=>smtpConfig({...e,SMTP_PORT:"NaN"}),/SMTP_PORT/);
  assert.throws(()=>smtpConfig({...e,SMTP_SECURE:"typo"}),/SMTP_SECURE/);
  assert.equal(smtpConfig(e).tls.minVersion,"TLSv1.2");
});

test("library cards use compact three-column rows with safe tablet and phone fallbacks", async () => {
  const css=await text("app/globals.css");
  assert.match(css,/\.bank-page \.bank-card-grid\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css,/\.bank-page \.bank-card\{display:flex;flex-direction:column/);
  assert.match(css,/@media\(max-width:899px\)\{\.bank-page \.bank-card-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css,/@media\(max-width:619px\)\{\.bank-page \.bank-card-grid\{grid-template-columns:minmax\(0,1fr\)/);
  assert.doesNotMatch(css,/\.bank-card:has\(\.bank-description\)/);
});

test("exam goal countdown uses Beijing wall time, updates by actual seconds and clamps after the goal", async () => {
  const output=ts.transpileModule(await text("app/lib/exam-countdown.ts"), {compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {DEFAULT_EXAM_TARGET, examTargetTimestamp, examCountdownParts}=await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  assert.equal(DEFAULT_EXAM_TARGET,"2027-12-18T08:30");
  const target=examTargetTimestamp(DEFAULT_EXAM_TARGET);
  assert.equal(target, Date.parse("2027-12-18T00:30:00Z"));
  assert.equal(examTargetTimestamp("2027-02-30T08:30"),null);
  assert.equal(examTargetTimestamp("not a date"),null);
  assert.deepEqual(examCountdownParts(target,target-90062000),{days:1,hours:1,minutes:1,seconds:2});
  assert.deepEqual(examCountdownParts(target,target-1),{days:0,hours:0,minutes:0,seconds:1});
  assert.deepEqual(examCountdownParts(target,target+1),{days:0,hours:0,minutes:0,seconds:0});
  const page=await text("app/page.tsx"), css=await text("app/home-glass.css"), component=await text("app/components/ExamCountdown.tsx");
  assert.match(page,/<\/header>\s*<ExamCountdown[^>]*\/>\s*<section className="home-verse-banner"/);
  assert.match(component,/距离打一场漂亮仗还有：/);
  assert.match(component,/localStorage.setItem\(storageKey, draft\)/);
  assert.match(css,/\.dark \.exam-goal-unit.seconds/);
});

test("mock exam grades isolated choices only after submission and preserves source records", async () => {
  const output=ts.transpileModule(await text("app/lib/mock-exam.ts"),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {gradeMockExam}=await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const questions=[{id:"a",answer:["A"]},{id:"b",answer:["B","C"],points:2},{id:"c",answer:["D"]},{id:"p",answer:[]}];
  const choices={a:["A"],b:["B"],p:["A"]}; const original=structuredClone({questions,choices});
  const result=gradeMockExam(questions,choices);
  assert.deepEqual([result.correct,result.wrong,result.unanswered,result.pending,result.earned,result.maximum],[1,1,1,1,1,4]);
  assert.deepEqual({questions,choices},original);assert.deepEqual(result.progress,{a:"correct",b:"wrong"});
  assert.equal(gradeMockExam(questions,{b:["C","B"]}).progress.b,"correct");
  const page=await text("app/page.tsx");
  const finish=page.slice(page.indexOf("  function finishMockExam"),page.indexOf("  function submitAnswer"));
  assert.doesNotMatch(finish,/persistLearningRecords|setQuestions|setAnswerSelections/);
  assert.match(page,/sessionIsExam \|\| sessionScope/);assert.match(page,/if \(sessionIsExam\) \{ finishMockExam\(\); return; \}/);
  const bank=await text("app/lib/local-bank.ts");assert.match(bank,/softwareAuthor: "Sifortonzh"/);assert.match(bank,/author: bank.author/);
});

test("exam sampling allocates exact chapter shares without duplicates or mutation", async () => {
  const output = ts.transpileModule(await text("app/lib/exam-sampling.ts"), {compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {sampleExamByChapter} = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const questions=Array.from({length:200},(_,i)=>({id:String(i),category:i<120?"甲":i<180?"乙":"丙"}));
  const before=structuredClone(questions);
  const result=sampleExamByChapter(questions,100,()=>0.42);
  assert.equal(result.length,100); assert.equal(new Set(result.map(q=>q.id)).size,100);
  assert.deepEqual(["甲","乙","丙"].map(c=>result.filter(q=>q.category===c).length),[60,30,10]);
  assert.deepEqual(questions,before);
  assert.equal(sampleExamByChapter(questions.slice(0,8),100).length,8);
  assert.equal(sampleExamByChapter([],100).length,0);
  assert.equal(sampleExamByChapter(questions,0).length,0);
  assert.equal(sampleExamByChapter([questions[0],questions[0]],100).length,1);
  for(let count=1;count<100;count++) {
    const sample=sampleExamByChapter(questions,count);
    assert.equal(sample.length,count);
    for(const [c,share] of [["甲",.6],["乙",.3],["丙",.1]]) assert.ok(Math.abs(sample.filter(q=>q.category===c).length-count*share)<1.00001);
  }
  const page=await text("app/page.tsx");
  assert.match(page,/sampleExamByChapter\(completedPracticeQuestions\(pool, progress\)/);
  assert.match(page,/100, true\)/);
});

test("mock exams choose highest stars within quotas and quick confirmation does not grade", async () => {
  const output = ts.transpileModule(await text("app/lib/exam-sampling.ts"), { compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022} }).outputText;
  const { sampleExamByChapter } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const cards = [{id:"a1",category:"甲"},{id:"a2",category:"甲"},{id:"a3",category:"甲"},{id:"b1",category:"乙"},{id:"b2",category:"乙"},{id:"b3",category:"乙"}];
  const stars = {a1:1,a3:3,b2:2};
  const before = structuredClone(cards);
  const sample = sampleExamByChapter(cards,2,()=>0.42,stars);
  assert.deepEqual(sample.map(q=>q.id).sort(), ["a3","b2"]);
  assert.deepEqual(cards,before);
  const page = await text("app/page.tsx");
  assert.match(page, /sessionIsExam \? !examFinished : sessionStudyMode === "standard"/);
  const toggle = page.slice(page.indexOf("function toggleOption"),page.indexOf("function toggleExcludedOption"));
  const exam = toggle.slice(toggle.indexOf("if (sessionIsExam)"),toggle.indexOf("} else {"));
  assert.match(exam, /setReviewSelections/);
  assert.match(exam, /if \(currentIndex < sessionQuestions.length - 1\) resetQuestion\(currentIndex \+ 1\)/);
  assert.doesNotMatch(exam, /confirmPracticeAnswer|finishMockExam|setAnswerSelections/);
});

test("mock exams exclude unconfirmed selections, drafts and unanswered questions", async () => {
  const output=ts.transpileModule(await text("app/lib/exam-sampling.ts"),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {completedPracticeQuestions,sampleExamByChapter}=await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const questions=[{id:"right",category:"甲",answer:["A"]},{id:"wrong",category:"乙",answer:["A"]},{id:"selected",category:"甲",answer:["A"]},{id:"draft",category:"甲",answer:[],draftAnswer:["A"]},{id:"new",category:"乙",answer:["A"]},{id:"pending",category:"乙",answer:["A"],answerPending:true}];
  const progress={right:"correct",wrong:"wrong",selected:undefined,draft:"correct",pending:"correct"};
  const original=structuredClone({questions,progress});
  const eligible=completedPracticeQuestions(questions,progress);
  assert.deepEqual(eligible.map(q=>q.id),["right","wrong"]);
  assert.equal(sampleExamByChapter(eligible,100).length,2);
  assert.deepEqual(completedPracticeQuestions(questions,{}),[]);
  assert.deepEqual({questions,progress},original);
  const page=await text("app/page.tsx");
  const build=page.slice(page.indexOf("  function buildSession"),page.indexOf("  function openPractice"));
  assert.ok(build.indexOf("if (!pool.length)") < build.indexOf("setSessionIsExam"));
});

test("pending-answer locks advance immediately and queued drafts cannot overwrite new answers", async () => {
  const page=await text("app/page.tsx");
  const submit=page.slice(page.indexOf("  function submitAnswer()"),page.indexOf("  function toggleFavorite()"));
  const pending=submit.slice(submit.indexOf("    if (!current.answer.length)"),submit.indexOf("    const result ="));
  assert.match(pending,/goNextQuestion\(\)/);
  assert.match(pending,/draftSaveQueueRef.current = draftSaveQueueRef.current.then/);
  assert.match(pending,/await loadQuestionBank\(bankId\)/);
  assert.doesNotMatch(pending,/persistLearningRecords|, true\)/);
  const batch=page.slice(page.indexOf("  async function saveBatchAnswerEntries"),page.indexOf("  async function insertQuestionAfterCurrent"));
  assert.ok(batch.indexOf("await draftSaveQueueRef.current") < batch.indexOf("applyBatchAnswers"));
  assert.match(batch,/nextProgress\[question.id\] = status/);
});

test("V4.1 model names canonicalize only DeepSeek Flash aliases", async () => {
  const output=ts.transpileModule(await text("app/lib/ai-catalog.ts"),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {currentProviderModel}=await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  for(const model of ["deepseek-flash","deepseek-v4.1-flash","deepseek-v4.1-flash-1017","deepseek-v4-flash","deepseek-v4-flash-vision-exp"])assert.equal(currentProviderModel("deepseek",model),"deepseek-flash");
  assert.equal(currentProviderModel("deepseek","deepseek-v4-pro"),"deepseek-v4-pro");
  assert.equal(currentProviderModel("openai","deepseek-v4.1-flash"),"deepseek-v4.1-flash");
});

test("pavilion uploader ratings are bounded and preview uses the native top layer", async () => {
  const route=await text("app/api/pavilion/route.ts"),page=await text("app/page.tsx"),dialog=await text("app/components/NotePreviewDialog.tsx"),css=await text("app/globals.css");
  assert.match(route,/rating BETWEEN 1 AND 5/); assert.match(route,/!Number.isInteger\(rating\)/);
  assert.match(route,/rating < 1 \|\| rating > 5/);
  assert.match(route,/rating = COALESCE\(EXCLUDED.rating, pavilion_question_banks.rating\)/);
  assert.match(page,/rating: uploadRating/); assert.match(page,/上传者自评/);
  assert.match(dialog,/dialog\?\.showModal\(\)/);assert.match(dialog,/onClose=\{onClose\}/);
  assert.match(dialog,/放大笔记字号/);assert.match(css,/height:calc\(100dvh - 16px\)/);
});

test("public pavilion annotations are limited and isolated from private notes", async () => {
  const route = await text("app/api/pavilion/route.ts"), page = await text("app/page.tsx");
  assert.match(route, /Array.from\(annotation\).length > 50/);
  assert.match(route, /annotation = EXCLUDED.annotation/);
  assert.match(route, /ADD COLUMN IF NOT EXISTS annotation/);
  assert.match(page, /Array.from\(event.target.value\).slice\(0, 50\)/);
  assert.match(page, /annotation: uploadAnnotation.trim\(\)/);
  assert.match(page, /entry.annotation &&/);
});

test("sync retains device navigation and batch answer entry reveals grading immediately", async () => {
  const bank = await text("app/lib/local-bank.ts"), page = await text("app/page.tsx");
  assert.match(bank, /const activeBankId = localActiveBankId && await loadQuestionBank\(localActiveBankId\) \? localActiveBankId/);
  assert.match(page, /navigation !== bankNavigationRef.current\) return/);
  const save = page.slice(page.indexOf("  async function saveBatchAnswerEntries"),page.indexOf("  async function insertQuestionAfterCurrent"));
  assert.match(save, /const lockedSelections/);
  assert.match(save, /setSubmitted\(true\)/);
  assert.match(save, /setRevealedAnswers/);
  assert.match(save, /normalizeLearningRecords\(latestRecordsRef.current\)/);
  assert.match(page, /const \[lockedQuestions\] = useState\(\(\) => questions\)/);
  const { applyBatchAnswers } = await loadBatchAnswer();
  const q={id:"pending",sourceNumber:"1",category:"test",stem:"test",options:[{label:"A",text:"甲"},{label:"B",text:"乙"}],answer:[],multiple:false,draftAnswer:["B"]};
  const known={...q,id:"known",answer:["A"]};
  const result=applyBatchAnswers([q,known],[{questionId:q.id,answer:["B"]},{questionId:known.id,answer:["B"]}]);
  assert.equal(result.updatedCount,1); assert.deepEqual(result.questions[1].answer,["A"]); assert.deepEqual(result.questions[0].draftAnswer,["B"]);
});

test("DeepSeek interactive requests disable thinking without changing other providers", async () => {
  const source=await text("app/lib/server/ai-providers.ts");
  assert.match(source, /config.provider === "deepseek" \? \{ thinking: \{ type: "disabled" \} \} : \{\}/);
  assert.doesNotMatch(source, /apiKey.*console\.log/);
  for (const file of ["app/api/explain/route.ts", "app/api/ai-test/route.ts", "app/api/admin/ai-config/route.ts"]) {
    assert.match(await text(file), /provider === "deepseek" \? 120_000 :/);
  }
  assert.match(await text("app/lib/ai-catalog.ts"), /model: "deepseek-flash"/);
});

test("note exports rank stars before chapter order without mutating source banks", async () => {
  const { collectNoteExportSections } = await loadNotePdfExport();
  const questions = [{id:"low",category:"第一章"},{id:"high",category:"第二章"},{id:"tie2",category:"第二章"},{id:"tie1",category:"第一章"},{id:"plain2",category:"第二章"},{id:"plain1",category:"第一章"}];
  const before = structuredClone(questions);
  const notes = {plain2:"> 选项 A 批注：二章",plain1:"> 选项 A 批注：一章"};
  const sections = collectNoteExportSections(questions, {}, ["low","high","tie2","tie1"], notes, {low:1,high:4,tie2:2,tie1:2});
  assert.deepEqual(sections[0].questions.map(q=>q.id), ["high","tie1","tie2","low"]);
  assert.deepEqual(sections[1].questions.map(q=>q.id), ["plain1","plain2"]);
  assert.deepEqual(questions, before);
});

test("killed questions never enter printed notes or archive payloads", async () => {
  const { collectNoteExportSections, buildNotePdfHtml, buildNoteArchiveHtml } = await loadNotePdfExport();
  const question = { id:"keep", sourceNumber:"1", category:"章节", stem:"保留题干", options:[{label:"A",text:"选项"}], answer:["A"], multiple:false };
  const killed = { ...question, id:"killed", stem:"不应导出的题干" };
  const notes = {keep:"保留笔记", killed:"> 选项 A 批注：不应导出的批注\n\n不应导出的笔记"};
  const rows = [question, killed];
  const before = structuredClone({ rows, notes });
  const sections = collectNoteExportSections(rows, {}, ["keep","killed"], notes, {killed:5}, ["killed"]);
  assert.deepEqual(sections.flatMap(section => section.questions.map(q => q.id)), ["keep"]);
  const direct = buildNotePdfHtml("测试", [{ title:"直接传入", questions:rows }], notes, ["killed"]);
  const archive = buildNoteArchiveHtml({name:"测试",questions:rows,notes}, ["killed"]);
  for (const html of [direct, archive]) {
    assert.match(html,/保留题干/);
    assert.doesNotMatch(html,/不应导出/);
  }
  const snapshot = JSON.parse(archive.match(/id="elapse-note-archive">([^<]+)<\/script>/)[1]);
  assert.deepEqual(snapshot.questions.map(q => q.id), ["keep"]);
  assert.deepEqual(snapshot.notes, {keep:"保留笔记"});
  assert.deepEqual({rows,notes},before);
});

test("notes outline anchors and flashcard answer blocks preserve safe, isolated content", async () => {
  const { buildNotePdfHtml } = await loadNotePdfExport();
  const card = {id:"flash",sourceNumber:"1",category:"第一章 <例>",stem:"**正面**",flashcardAnswer:"**反面**",options:[],answer:["A"],multiple:false};
  const sections = [{title:"闪卡",questions:[card,{...card,id:"cut",category:"不可见章节"}]}];
  const html = buildNotePdfHtml("Deck",sections,{flash:"> 选项 A 批注：保留这条"},["cut"]);
  assert.match(html, /学习大纲/);
  assert.match(html, /href="#notes-1-1">第一章 &lt;例&gt;/);
  assert.match(html, /id="notes-1-1">第一章 &lt;例&gt;/);
  assert.match(html, /class="cloze-front".*正面.*class="cloze-blank".*class="cloze-answer".*反面/);
  assert.match(html, /保留这条/);
  assert.doesNotMatch(html, /不可见章节/);
});

test("bank notes are grouped by stable bank ID and export their own images and detached notes", async () => {
  const { groupBankNotes, buildNoteArchiveHtml } = await loadNotePdfExport();
  const a = {id:"bank-a",name:"同名题库"}, b = {id:"bank-b",name:"同名题库"};
  const question = {id:"one",sourceNumber:"1",category:"章节",stem:"第一题",options:[],answer:[],multiple:false};
  const groups = groupBankNotes([
    {bank:a,question,markdown:"![笔记图片](data:image/jpeg;base64,QUJDRA==)"},
    {bank:b,question:{...question,id:"foreign"},markdown:"别库私有笔记"},
    {bank:a,question:{...question,id:"two"},markdown:"不受当前筛选的笔记"},
  ]);
  assert.deepEqual(groups.map(group => [group.bank.id, group.entries.length]), [["bank-a",2],["bank-b",1]]);
  const entries = groups[0].entries;
  const html = buildNoteArchiveHtml({name:a.name,questions:entries.map(entry=>entry.question),notes:Object.fromEntries(entries.map(entry=>[entry.question.id,entry.markdown]))});
  assert.match(html, /<img src="data:image\/jpeg;base64,QUJDRA=="/);
  assert.match(html, /不受当前筛选的笔记/);
  assert.doesNotMatch(html, /别库私有笔记/);
});

test("study controls stay above long notes and AI replies with concise disease fields", async () => {
  const [page, extras, prompt] = await Promise.all([text("app/page.tsx"), text("app/components/PracticeExtras.tsx"), text("app/lib/ai-follow-up.ts")]);
  assert.match(page, /className="note-header-preview"/);
  const panel = page.slice(page.indexOf('function LearningPanel('), page.indexOf('function SettingsModal('));
  assert.ok(panel.indexOf('className="note-preview-compact"') < panel.indexOf('className="note-editor-body"'));
  const reply = extras.slice(extras.indexOf('{messages.map('), extras.indexOf('<textarea aria-label="追问 AI"'));
  assert.ok(reply.indexOf('写入笔记') < reply.indexOf('renderMarkdown(message.text)'));
  assert.match(prompt,/疾病名称、英文扩展、症状、体征/);
  assert.match(prompt,/英文全称/);
  const cleanup = page.slice(page.indexOf('async function deleteKilledQuestions()'), page.indexOf('async function removeSavedBank('));
  assert.doesNotMatch(cleanup,/exportLearningRecord/);
  assert.match(page,/window.confirm\("确认删除？"\)/);
});

test("wrong review excludes stronger starred questions, shuffles, and shows confirmed library totals", async () => {
  const page = await text("app/page.tsx");
  assert.match(page, /if \(active.scope === "wrong"\) return progress\[question.id\] === "wrong" && \(!favorites.includes\(question.id\) \|\| \(favoriteStars\[question.id\] \?\? 1\) <= 1\)/);
  assert.match(page, /wrong: typedQuestions.filter\([^\n]*favoriteStars\[question.id\][^\n]*<= 1/);
  assert.match(page, /active.scope === "wrong" \|\| active.scope === "favorite"\) pool = shuffle\(pool\)/);
  assert.match(page, /全库 \{libraryStats.answered\}\/\{libraryStats.total\}/);
  assert.match(page, /const libraryStats = practiceStats\(props.bankQuestions, props.chapterProgress, false, props.killedQuestions\)/);
  assert.match(page, /const \[noteExpanded, setNoteExpanded\] = useState\(false\)/);
  assert.match(page, /previous.id !== current.id\) setNoteExpanded\(false\)/);
  assert.match(page, /previous.note !== note && note.trim\(\)\) setNoteExpanded\(true\)/);
  assert.match(page, /<details className="note-card collapsible-note-card" open=\{noteExpanded\}/);
  const predicate = (q, progress, favorites, stars) => progress[q.id] === "wrong" && (!favorites.includes(q.id) || (stars[q.id] ?? 1) <= 1);
  assert.ok(predicate({id:"one"},{one:"wrong"},["one"],{one:1}));
  assert.ok(!predicate({id:"two"},{two:"wrong"},["two"],{two:2}));
  assert.ok(!predicate({id:"pending"},{},[],{}));
});

test("direct slash skip and answer-sheet batch ranges use visible numbers only", async () => {
  const page = await text("app/page.tsx");
  assert.match(page, /onClick=\{\(\) => props.onUpdateKilled\(\[current.id\], !props.killed\)\}/);
  assert.doesNotMatch(page, /setShowKillQuestions/);
  assert.match(page, /onUpdateKilled=\{updateKilledQuestions\}/);
  assert.match(page, /questions.filter\(\(_, index\) => requested.has\(index \+ 1\)\)/);
  assert.match(page, /恢复这些题/);
  const source = page.slice(page.indexOf("function parseKillNumberSpec("), page.indexOf("function KillQuestionsModal("));
  const compiled = ts.transpileModule(source + "\nexport {parseKillNumberSpec}", {compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const { parseKillNumberSpec } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  assert.deepEqual([...parseKillNumberSpec("1-3，5，7-8")], [1,2,3,5,7,8]);
  assert.deepEqual([...parseKillNumberSpec("8-3,abc,-1,1-9999")], []);
  const numbered = [{ id:"a", sourceNumber:"25-S-005" }, { id:"b", sourceNumber:"1" }, { id:"c", sourceNumber:"04-117" }];
  const requested = parseKillNumberSpec("2-3");
  assert.deepEqual(numbered.filter((_,index)=>requested.has(index+1)).map(q=>q.id), ["b","c"]);
});

test("Pavilion import reuses guarded private-bank storage and chapter heading stays pinned", async () => {
  const page = await text("app/page.tsx"), css = await text("app/globals.css"), extras = await text("app/components/PracticeExtras.tsx");
  assert.match(page, /onImport=\{importPavilionBank\}/);
  assert.match(page, /await onImport\(parseSharedQuestionBankPackage\(result.package\), entry, result.revision/);
  assert.match(page, /async function importPavilionBank[^]*?preservePavilionRecordIds[^]*?await saveQuestionBank/);
  assert.match(page, /aria-label="搜索已收录题库"/);
  assert.match(page, /collectionSearchRef.current\?\.focus\(\{ preventScroll: true \}\)/);
  const importer = page.slice(page.indexOf("  async function importPavilionBank("),page.indexOf("  async function handleFiles("));
  assert.doesNotMatch(importer, /DELETE|fetch\(/);
  assert.match(extras, /className=\{containsCurrent \? "current-chapter" : ""\}/);
  assert.match(css, /\.chapter-directory \.current-chapter>summary\{position:sticky;top:0/);
  assert.match(css, /\.chapter-directory-list\{min-height:0;overflow-y:auto/);
});

test("wrong review raises existing Featured stars and desktop confirmation is inline", async () => {
  const page = await text("app/page.tsx"), css = await text("app/globals.css");
  assert.match(page, /raiseReviewStars = sessionScope === "wrong" && result === "wrong" && favorites.includes\(current.id\)/);
  assert.match(page, /Math.min\(99, Math.max\(1, favoriteStars\[current.id\] \?\? 1\) \+ 1\)/);
  assert.match(page, /raiseReviewStars \|\| lowerReviewStars \|\| shouldFavorite \? \{ favoriteStars: nextStars \}/);
  assert.match(page, /favoriteStars: nextFavoriteStars, notes, ledger: nextLedger/);
  assert.match(page, /lowerReviewStars \? Math.max\(1, \(favoriteStars\[current.id\] \?\? 1\) - 1\)/);
  assert.match(css, /@media \(min-width:621px\)\{[^\n]*\.tablet-quiz-action\{position:fixed/);
  assert.match(css, /\.tablet-quiz-action:not\(\.exam-submit-floating\) \{ display:none \}/);
  assert.match(page, /\}\)\}<\/div><\/article>\s*<div className=\{`quiz-actions/);
  const submit = page.slice(page.indexOf("  function submitAnswer()"), page.indexOf("  function toggleFavorite()"));
  const fixture = `export function run(sessionScope, answer, favorites, favoriteStars) {
    const current = { id: "q", answer: ["A"] }, selected = [answer];
    const sessionIsExam = false, isolatedReviewSession = false, sessionStudyMode = "standard", settings = { autoNext: false, autoFavoriteWrong: false };
    const progress = { q: "wrong" }, firstProgress = { q: "wrong" }, notes = {}, recordLedger = {};
    let saved; const trackStudyAnswer = () => {}; const setAnswerSelections = () => {}, setSubmitted = () => {}, setToast = () => {};
    const stampLearningRecord = (ledger, id, patch) => ({ [id]: patch });
    const persistLearningRecords = records => { saved = records; };
    ${submit}
    submitAnswer(); return saved;
  }`;
  const output = ts.transpileModule(fixture, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { run } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  assert.equal(run("wrong", "B", ["q"], { q: 2 }).favoriteStars.q, 3);
  assert.equal(run("wrong", "B", ["q"], {}).favoriteStars.q, 2);
  assert.equal(run("wrong", "B", ["q"], { q: 99 }).favoriteStars.q, 99);
  assert.equal(run("wrong", "B", [], {}).favoriteStars.q, 1);
  assert.equal(run("all", "B", ["q"], { q: 2 }).favoriteStars.q, 2);
  assert.deepEqual(run("wrong", "A", ["q"], { q: 2 }).favorites, ["q"]);
  assert.equal(run("wrong", "A", ["q"], { q: 2 }).favoriteStars.q, 1);
  assert.equal(run("wrong", "A", ["q"], { q: 1 }).favoriteStars.q, 1);
  const featured = run("favorite", "B", ["q"], { q: 2 });
  assert.equal(featured.favoriteStars.q, 3); assert.deepEqual(featured.progress, { q: "wrong" });
});

test("note library uses equal card slots across tag filters and keeps tag overflow reachable", async () => {
  const css = await text("app/globals.css"), page = await text("app/page.tsx");
  assert.match(css, /\.notes-library-card\{height:14rem;display:flex;flex-direction:column/);
  assert.match(css, /\.notes-card-open strong\{height:2\.8rem;min-height:2\.8rem/);
  assert.match(css, /\.notes-library-card>footer\{height:2rem;min-height:2rem;[^}]*overflow-x:auto/);
  assert.match(page, /<footer aria-label="笔记标签">\{tags.length === 0/);
  assert.match(page, /notes-card-tags-empty">未添加标签/);
});

test("note tags support add rename and removal while retaining notes and other tags", async () => {
  const output = ts.transpileModule(await text("app/lib/note-tags.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { changeNoteTags, noteTagCatalog } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const notes = { a: "判断依据\n#传染病 #传染病学\n![图](https://example.test/x.png)", b: "#传染病 #易错点", c: "无标签正文" };
  const original = structuredClone(notes);
  const added = changeNoteTags(notes, [], "add", "#待复习");
  assert.deepEqual(added.notes, notes); assert.ok(added.catalog.includes("待复习")); assert.deepEqual(added.changedIds, []);
  const renamed = changeNoteTags(notes, added.catalog, "rename", "传染病", "感染");
  assert.match(renamed.notes.a, /#感染 #传染病学/); assert.match(renamed.notes.a, /!\[图\]/);
  assert.deepEqual(renamed.changedIds, ["a", "b"]); assert.equal(renamed.notes.c, notes.c);
  const removed = changeNoteTags(renamed.notes, renamed.catalog, "delete", "感染");
  assert.match(removed.notes.a, /判断依据/); assert.match(removed.notes.a, /#传染病学/); assert.doesNotMatch(removed.notes.a, /#感染/);
  assert.ok(!removed.catalog.includes("感染")); assert.ok(removed.catalog.includes("待复习")); assert.deepEqual(notes, original);
  assert.throws(() => changeNoteTags(notes, [], "add", " # "), /标签名称/);
  assert.deepEqual(noteTagCatalog(["#感染", "感染", null]), ["感染"]);
  const page = await text("app/page.tsx");
  assert.match(page, /aria-label="搜索待上传题库"/); assert.match(page, /全选搜索结果/);
  assert.match(page, /visibleSources\.map/); assert.match(page, /stampLearningRecord\(ledger, id, \{ note:/);
});

test("A3 correction separates shared cases and groups children without losing answers", async () => {
  const output = ts.transpileModule(await text("app/lib/shared-case.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { sharedCaseDraft, reviseSharedCase, groupSharedCases } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const shared = "25岁妇女，肛周扁平丘疹半个月，无痛痒。查体：肛周分布6个直径3～5mm大小扁平丘疹，皮肤色，少许分泌物。既往患者有2个性伴。";
  const base = { category:"皮肤",options:[{label:"A",text:"甲"},{label:"B",text:"乙"}],answer:["B"],multiple:false,explanation:"**原解析**",sourceImages:[{url:"https://example.test/image.png"}] };
  const bank = [{...base,id:"q1",sourceNumber:"11",stem:shared+"最可能的诊断？"},{...base,id:"q2",sourceNumber:"12",stem:shared+"应选择何种检查？"},{...base,id:"q3",sourceNumber:"13",category:"另一章",stem:shared+"怎样治疗？"},{...base,id:"q4",sourceNumber:"14",stem:"另一个患者的诊断？"}];
  const untouched=structuredClone(bank);
  const draft=sharedCaseDraft(bank[0],bank);
  assert.equal(draft.sharedStem,shared);assert.equal(draft.children.length,2);assert.equal(draft.children[0].stem,"最可能的诊断？");
  const updated=reviseSharedCase(bank,{...bank[0],medicalQuestionType:"A3",questionType:"A",sharedStem:shared,stem:"最可能的诊断？"});
  assert.equal(updated[1].stem,"应选择何种检查？");assert.equal(updated[0].sharedStemGroup,updated[1].sharedStemGroup);
  assert.deepEqual(updated[1].answer,bank[1].answer);assert.deepEqual(updated[1].options,bank[1].options);assert.deepEqual(updated[1].sourceImages,bank[1].sourceImages);assert.equal(updated[1].explanation,bank[1].explanation);
  assert.deepEqual(updated.map(q=>q.id),bank.map(q=>q.id));assert.deepEqual(updated[2],bank[2]);assert.deepEqual(updated[3],bank[3]);assert.deepEqual(bank,untouched);
  const edit=reviseSharedCase(updated,{...updated[0],sharedStem:shared+"补充病史。"},[{...updated[1],stem:"修改后的小题问题？"}]);
  assert.equal(edit[1].sharedStem,shared+"补充病史。");assert.equal(edit[1].stem,"修改后的小题问题？");
  const groups=groupSharedCases([{...updated[0],sharedStemGroup:"same"},{...updated[1],sharedStemGroup:"other"},{...updated[0],id:"other-chapter",category:"另一章",sharedStemGroup:"same"}]);
  assert.equal(groups[0].sharedStemGroup,groups[1].sharedStemGroup);assert.notEqual(groups[0].sharedStemGroup,groups[2].sharedStemGroup);
  const withoutGroup=reviseSharedCase(updated,{...updated[0],medicalQuestionType:"A1",sharedStem:undefined,sharedStemGroup:undefined,stem:shared+"最可能的诊断？"});
  assert.equal(withoutGroup[0].sharedStem,undefined);assert.deepEqual(withoutGroup[1],updated[1]);
  const page=await text("app/page.tsx");assert.match(page,/aria-label="共用题干"/);assert.match(page,/同组小题 ·/);assert.match(page,/setQuestions\(saved.questions\)/);
});

test("shared-stem revisions propagate by declared group without changing children or other papers", async () => {
  const output = ts.transpileModule(await text("app/lib/shared-case.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { declaredSharedStemMembers, reviseSharedCase } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  for (const [medicalQuestionType, questionType, groupField] of [
    ["A2","A","sharedStemGroup"], ["A3","A","sharedStemGroup"], ["A4","A","sharedStemGroup"],
    ["B1","B","sharedOptionGroup"], ["C","C","sharedOptionGroup"],
  ]) {
    const base = { category:"皮肤", examYear:2024, medicalQuestionType, questionType, [groupField]:"group", sharedStem:"共用材料", options:[{label:"A",text:"甲"}], answer:["A"] };
    const bank = [{...base,id:"a",stem:"第一小题"},{...base,id:"b",stem:"共用材料第二小题",explanation:"独立解析"},{...base,id:"c",stem:"别组", [groupField]:"other"},{...base,id:"d",stem:"另一年",examYear:2025}];
    assert.deepEqual(declaredSharedStemMembers(bank[0],bank).map(q=>q.id),["b"]);
    const revised = reviseSharedCase(bank,{...bank[0],sharedStem:"修订材料",stem:"只改当前小题"});
    assert.deepEqual(revised[1],{...bank[1],stem:"第二小题",sharedStem:"修订材料"});
    assert.deepEqual(revised.slice(2),bank.slice(2));
  }
});

test("Hongdou import groups nonadjacent A3 cases and removes only equivalent duplicates", async () => {
  const compile = source => `data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText).toString("base64")}`;
  const grouping = compile(await text("app/lib/bank-grouping.ts"));
  const cases = compile(await text("app/lib/shared-case.ts"));
  const source = (await text("app/lib/local-bank.ts")).replace("./bank-grouping", grouping).replace("./shared-case", cases).replace("./practice-stats", compile(await text("app/lib/practice-stats.ts"))).replace("./pavilion-revision", compile(await text("app/lib/pavilion-revision.ts")));
  const { parseSharedQuestionBankPackage, sanitizeSharedQuestionBankPackage } = await import(compile(source));
  const { pavilionSubject } = await import(grouping);
  assert.equal(pavilionSubject("眼科主治题库", "主治"), "眼科学");
  assert.equal(pavilionSubject("练习试卷", "眼科专项"), "眼科专项");
  assert.equal(pavilionSubject("练习试卷", "", "第九版传染病学"), "传染病学");
  assert.equal(pavilionSubject("无科目线索", "大四"), "未分组");
  const history = "患者男，62岁，右眼视物模糊半年，近两周加重，无眼痛，无外伤史。查体：右眼矫正视力0.5，眼压18mmHg，结膜无充血，前房深度正常，晶状体混浊。";
  const make = (id, stem, extra = {}) => ({ id, sourceNumber: id, category: "眼科学", medicalQuestionType: "A3", stem, multiple: false,
    options: [{ label: "A", text: "甲" }, { label: "B", text: "乙" }], answer: ["A"], ...extra });
  const unrelated = make("plain", "普通题目", { medicalQuestionType: "A1" });
  const first = make("one", history + "最可能的诊断？");
  const second = make("two", history + "首选何种检查？");
  const rows = [
    first, unrelated, second,
    make("duplicate", "最可能的诊断？", { sharedStem: history.replace("62", "６２") }),
    make("typography", "最适宜的处理？", { sharedStem: history.replace("查体", "査体").replace("晶状体混浊", "晶状体的混浊") }),
    make("conflict", "最可能的诊断？", { sharedStem: history, answer: ["B"] }),
    make("image", "最可能的诊断？", { sharedStem: history, sourceImages: [{ url: "https://example.test/eye.png" }] }),
    make("changed", "另一个病例？", { sharedStem: history.replace("0.5", "0.05") }),
    make("other-chapter", "另一个章节？", { sharedStem: history, category: "另一章" }),
  ];
  const pack = { format: "hongdou-question-bank", version: 1, bank: { name: "合成眼科主治题", questions: rows } };
  const before = structuredClone(pack);
  const { questions } = parseSharedQuestionBankPackage(pack);
  assert.deepEqual(questions.map(q => q.id), ["one", "plain", "two", "typography", "conflict", "image", "changed", "other-chapter"]);
  assert.equal(questions[0].stem, "最可能的诊断？");
  assert.equal(questions[0].sharedStem, history);
  assert.equal(questions[2].sharedStemGroup, questions[0].sharedStemGroup);
  assert.equal(questions[3].sharedStemGroup, questions[0].sharedStemGroup);
  assert.notEqual(questions[6].sharedStemGroup, questions[0].sharedStemGroup);
  assert.notEqual(questions[7].sharedStemGroup, questions[0].sharedStemGroup);
  assert.deepEqual(questions[4].answer, ["B"]);
  assert.equal(questions[5].sourceImages.length, 1);
  assert.equal(sanitizeSharedQuestionBankPackage(pack).bank.questions.length, rows.length);
  assert.deepEqual(pack, before);
});

test("filtered progress, chapter totals and newer settings share one contract", async () => {
  const output = ts.transpileModule(await text("app/lib/practice-stats.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { practiceStats, filterPracticeQuestionTypes, newerPreferences } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const questions = [{id:"s",multiple:false,answer:["A"]},{id:"x",multiple:false,medicalQuestionType:"X",answer:["A"]},{id:"k",multiple:false,answer:[]}];
  assert.equal(practiceStats(questions,{s:"correct"},true,["k"]).percent,100);
  assert.ok(Math.abs(practiceStats(questions,{s:"correct"},false,["k"]).percent - 200/3) < 0.0001);
  assert.equal(practiceStats(questions,{},true,["s","k"]).percent,100);
  const mixed = [...questions, {id:"legacy",questionType:"Ｘ型",answer:["A"]}, {id:"multiple",multiple:true,answer:[]}, {id:"multi-answer",answer:["A","B"]}, {id:"b",questionType:"B",answer:["C"]}];
  assert.deepEqual(filterPracticeQuestionTypes(mixed,true).map(q => q.id), ["s", "k", "b"]);
  assert.equal(filterPracticeQuestionTypes(mixed,false), mixed);
  const cases = [...mixed, ...["A1","A2","A3","A4","B1","C","X"].map(id => ({id,medicalQuestionType:id,answer:["A"]})), {id:"ambiguous",medicalQuestionType:"A2",multiple:true,answer:["A","B"]}];
  assert.deepEqual(filterPracticeQuestionTypes(cases,"cases").map(q=>q.id),["b","A2","A3","A4","B1","C"]);
  assert.equal(practiceStats(cases,{A2:"correct"},"cases",["A3"]).answered,2);
  assert.equal(newerPreferences({updatedAt:20,scope:"all"},{updatedAt:10,scope:"wrong"}).scope,"all");
  assert.equal(newerPreferences({updatedAt:20},{updatedAt:30,questionTypes:"single"}).questionTypes,"single");
  const page = await text("app/page.tsx");
  assert.match(page,/章节 \{chapterStats.answered\}\/\{chapterStats.total\}/);
  assert.match(page,/单选 \{entry.singleCount/);
  assert.match(page,/MarkdownNotePreview value=\{current.explanation\}/);
  assert.match(page,/scope: "all",\s+questionTypes: "single",/);
  assert.match(page,/replaceSessionQuestions\(next: QuizQuestion\[\]\)\s*\{\s*const pool = filterPracticeQuestionTypes\(next, sessionTypeScope\)/);
  assert.match(await text("app/components/PracticeExtras.tsx"),/"✅" : "❌"/);
});

test("labels X stems once without mutating source text and exposes whole-group disclosure", async () => {
  const source = await text("app/lib/practice-stats.ts");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { questionStemTypeMarker } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const question = Object.freeze({ stem: "示例题", medicalQuestionType: "X", answer: ["A"] });
  assert.equal(questionStemTypeMarker(question), "【X】");
  assert.equal(question.stem, "示例题");
  assert.equal(questionStemTypeMarker({ ...question, stem: "示例题【X】  " }), "");
  assert.equal(questionStemTypeMarker({ stem: "普通题", answer: ["A"] }), "");
  assert.equal(questionStemTypeMarker({ stem: "旧格式多选", answer: ["A","B"] }), "【X】");
  const page = await text("app/page.tsx");
  assert.match(page, /aria-expanded=\{!groupCollapsed\} aria-controls=\{contentId\}/);
  assert.match(page, /id=\{contentId\} hidden=\{groupCollapsed\}/);
  assert.match(page, /function locateOriginalBank[\s\S]*?setCollapsedGroups/);
  assert.match(page, /banks\.filter\(bank => displayGroups\.get\(bank\.id\) === previous\)/);
});

test("groups only adjacent compatible identical-option questions without changing identities or answers", async () => {
  const output = ts.transpileModule(await text("app/lib/shared-case.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { groupIdenticalOptions, declaredSharedStemMembers } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const make = (id, category = "章一", patch = {}) => ({ id, category, sourceNumber:id, stem:"题目"+id, options:[{label:"A",text:"甲"},{label:"B",text:"乙"},{label:"C",text:"丙"}], answer:["B"], multiple:false, medicalQuestionType:"A1", ...patch });
  const input = [make("1"), make("2"), make("3","章二"), make("4","章二",{multiple:true}), make("5","章一"), make("6","章一",{sharedStem:"病例",medicalQuestionType:"A3"}), make("7","章三",{options:[{label:"A",text:"正确"},{label:"B",text:"错误"}]}), make("8","章三",{options:[{label:"A",text:"正确"},{label:"B",text:"错误"}]})];
  const next = groupIdenticalOptions(input);
  assert.deepEqual(next.map(q=>q.id),input.map(q=>q.id));
  assert.deepEqual(next.map(q=>q.answer),input.map(q=>q.answer));
  assert.equal(next[0].medicalQuestionType,"B1");
  assert.equal(next[0].sharedOptionGroup,next[1].sharedOptionGroup);
  assert.equal(declaredSharedStemMembers(next[0],next)[0].id,"2");
  assert.deepEqual(next.slice(2),input.slice(2));
  assert.deepEqual(groupIdenticalOptions(next),next);
});

test("infers A2 only when length and clinical terms both match, preserving manual and shared cases", async () => {
  const result = ts.transpileModule(await text("app/lib/shared-case.ts"), { compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022} }).outputText;
  const { inferMedicalQuestionTypes, CASE_STEM_MIN_LENGTH }=await import(`data:text/javascript;base64,${Buffer.from(result).toString("base64")}`);
  const q=(id,stem,extra={})=>({id,sourceNumber:id,category:"章",stem,answer:["A"],options:[{label:"A",text:"甲"}],medicalQuestionType:"A1",multiple:false,...extra});
  const input=[q("1","普通题"),q("2","长".repeat(CASE_STEM_MIN_LENGTH),{medicalQuestionType:"A2"}),q("3","患者入院，下一步检查？",{medicalQuestionType:"A2"}),q("4","患者入院"+"长".repeat(CASE_STEM_MIN_LENGTH)),q("5","诊断？",{sharedStem:"共用病例",sharedStemGroup:"g"}),q("6","治疗后出现发热",{sharedStem:"共用病例",sharedStemGroup:"g"}),q("8","诊断？",{sharedStem:"另一病例"}),q("9","患者入院",{medicalTypeManual:true,medicalQuestionType:"A2"}),q("10","患者入院",{multiple:true,medicalQuestionType:"X"}),q("11","患者入院",{medicalQuestionType:"B1",questionType:"B"})];
  const next=inferMedicalQuestionTypes(input);
  assert.deepEqual(next.map(q=>q.medicalQuestionType),["A1","A1","A1","A2","A4","A4","A3","A2","X","B1"]);
  assert.deepEqual(next.map(q=>q.id),input.map(q=>q.id));
  assert.deepEqual(next.map(q=>q.answer),input.map(q=>q.answer));
  assert.deepEqual(next.map(q=>q.stem),input.map(q=>q.stem));
  assert.deepEqual(inferMedicalQuestionTypes(next),next);
});

test("production workflow syncs verified stable layers without rebuilding on the server", async () => {
  const workflow=await text(".github/workflows/deploy.yml");
  assert.match(workflow,/rsync -az --checksum --no-whole-file/);
  assert.match(workflow,/runtime\/deploy-layer-cache-v1/);
  assert.match(workflow,/python3 scripts\/prepare-deploy-image.py runtime\/deploy-layer-cache-v1/);
  assert.match(workflow,/docker load/);
  assert.match(workflow,/docker compose up -d --no-build/);
  assert.doesNotMatch(workflow,/scp -i/);
});

test("split sync isolates bank writes and retries only temporary failures", async () => {
  const route = await text("app/api/sync/route.ts");
  const store = await text("app/lib/server/sync-store.ts");
  assert.match(store, /legacy snapshot is deliberately retained/);
  assert.doesNotMatch(store, /DELETE FROM learning_states|UPDATE learning_states/);
  assert.match(route, /!changedBanks.length && serialized === JSON.stringify\(currentPayload\)/);
  assert.match(route, /sum\(content_bytes\)/);
  const output = ts.transpileModule(await text("app/lib/sync-request.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { fetchSync } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const originalFetch = globalThis.fetch, originalTimer = globalThis.setTimeout;
  let calls = 0;
  try {
    globalThis.setTimeout = (callback) => originalTimer(callback, 0);
    globalThis.fetch = async () => new Response("{}", { status: ++calls < 3 ? 503 : 200 });
    assert.equal((await fetchSync("http://sync.test")).status, 200);
    assert.equal(calls, 3);
    calls = 0;
    globalThis.fetch = async () => { calls++; return new Response("{}", { status: 401 }); };
    assert.equal((await fetchSync("http://sync.test")).status, 401);
    assert.equal(calls, 1);
    calls = 0;
    globalThis.fetch = async () => { calls++; return new Response("{}", { status: 503 }); };
    assert.equal((await fetchSync("http://sync.test")).status, 503);
    assert.equal(calls, 3);
  } finally { globalThis.fetch = originalFetch; globalThis.setTimeout = originalTimer; }
});

test("v2.3.9 sync feedback does not classify success as failed and preserves actionable errors", async () => {
  const source = ts.transpileModule(await text("app/lib/sync-feedback.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { syncHasProblem, syncErrorMessage } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  assert.equal(syncHasProblem("题库与记录已同步 · 12:54"), false);
  assert.equal(syncHasProblem("failed"), true);
  assert.equal(syncHasProblem("同步等待超时，本机记录保留"), true);
  assert.equal(syncHasProblem("failed", true), false);
  assert.equal(syncHasProblem("已同步，先前 failed"), false);
  assert.doesNotMatch(syncErrorMessage(new Error("Failed to fetch")), /failed/i);
  assert.match(syncErrorMessage(new DOMException("timeout", "TimeoutError")), /超时/);
  assert.match(syncErrorMessage(new Error("读取云端失败（HTTP 503）")), /503/);
  const page = await text("app/page.tsx");
  const pull = page.slice(page.indexOf("async function pullRemoteState"), page.indexOf("async function finishAuthentication"));
  assert.match(pull, /syncInFlightRef.current = true/);
  assert.match(pull, /finally[\s\S]*syncInFlightRef.current = false/);
  assert.match(page, /SyncFileList files=\{syncFiles\}/);
  assert.match(page, /uploadConfirmed \? `云端已同步/);
  assert.match(page, /navigator.clipboard.writeText\(originalText\)/);
  assert.match(page, /await navigator.clipboard.writeText[\s\S]*setOptions/);
  assert.match(page, /MarkdownNotePreview value=\{generatedText\}/);
  assert.match(page, /chapterProgress=\{sessionIsExam \? reviewProgress : progress\}/);
  assert.match(await text("app/components/PracticeExtras.tsx"), /已做对[\s\S]*已做错/);
});

test("incremental sync sends only missing or newer banks without modifying source data", async () => {
  const source = ts.transpileModule(await text("app/lib/sync-revisions.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { bankRevisions, banksNeedingTransfer } = await import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  const banks = [{ id: "same", updatedAt: "2026-10-01", questions: ["original"] }, { id: "edit", updatedAt: "2026-10-09" }, { id: "missing", updatedAt: "2026-09-01" }, { id: "older", updatedAt: "2026-09-01" }];
  const snapshot = structuredClone(banks);
  const known = { same: "2026-10-01", edit: "2026-10-08", older: "2026-10-02" };
  assert.deepEqual(banksNeedingTransfer(banks, known).map((bank) => bank.id), ["edit", "missing"]);
  assert.equal(bankRevisions(banks).same, "2026-10-01");
  assert.deepEqual(banks, snapshot);
  assert.deepEqual(banksNeedingTransfer([{ id: "legacy" }], {}), [{ id: "legacy" }]);
  const route = await text("app/api/sync/route.ts");
  assert.doesNotMatch(route, /RETURNING payload/);
  assert.match(route, /SET LOCAL lock_timeout/);
  assert.match(route, /learning_sync_states/);
  assert.match(route, /saveChangedSyncBanks/);
  assert.doesNotMatch(route, /INSERT INTO learning_states/);
  assert.match(route, /favoriteStars: records.favoriteStars/);
  assert.match(route, /killedQuestions: records.killed/);
});

test("lossless compressed sync accepts libraries over the old limit and bounds decompression", async () => {
  const compile = (source) => `data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText).toString("base64")}`;
  const clientUrl = compile(await text("app/lib/sync-transfer.ts"));
  const { encodeSyncRequest } = await import(clientUrl);
  const serverSource = (await text("app/lib/server/sync-transfer.ts")).replace('from "../sync-transfer"', `from "${clientUrl}"`);
  const { readSyncRequest, syncJsonResponse } = await import(compile(serverSource));
  const { gzipSync, gunzipSync } = await import("node:zlib");
  const state = { state: { notes: { a: "说明与图片引用保持不变" }, questionBanks: { banks: [{ id: "large", text: "x".repeat(24_100_000) }] } } };
  const transfer = await encodeSyncRequest(state);
  assert.ok(transfer.originalBytes > 24_000_000);
  assert.ok(transfer.transferBytes < 100_000);
  const request = new Request("http://localhost/api/sync", { method: "PUT", headers: transfer.headers, body: transfer.body });
  assert.deepEqual(JSON.parse(await readSyncRequest(request)), state);
  assert.equal(await readSyncRequest(new Request("http://localhost", { method: "PUT", body: '{"state":{}}' })), '{"state":{}}');
  await assert.rejects(readSyncRequest(new Request("http://localhost", { method: "PUT", headers: { "X-Elapse-Sync-Encoding": "gzip" }, body: new Uint8Array(gzipSync("x".repeat(4000))) }), 1000, 500), (error) => error.status === 413);
  await assert.rejects(readSyncRequest(new Request("http://localhost", { method: "PUT", headers: { "X-Elapse-Sync-Encoding": "gzip" }, body: "bad gzip" })), (error) => error.status === 400);
  await assert.rejects(readSyncRequest(new Request("http://localhost", { method: "PUT", body: "x".repeat(101) }), 100), (error) => error.status === 413);
  const response = await syncJsonResponse({ ok: true, notes: "原文" }, new Request("http://localhost", { headers: { "X-Elapse-Sync-Accept": "gzip" } }));
  assert.equal(response.headers.get("content-encoding"), "gzip");
  assert.deepEqual(JSON.parse(gunzipSync(Buffer.from(await response.arrayBuffer())).toString()), { ok: true, notes: "原文" });
});

test("compact question labels preserve source data and distinguish merged exam years", async () => {
  const output = ts.transpileModule(await text("app/lib/question-number.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { compactQuestionNumbers } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const questions = [
    { id: "plain", sourceNumber: "147", points: 2, examProfile: "western-medicine-306" },
    { id: "04", sourceNumber: "04年考题-117" },
    { id: "05", sourceNumber: "2005年考题：第117题" },
    { id: "a", sourceNumber: "文件甲-12" },
    { id: "b", sourceNumber: "文件乙-12" },
    { id: "added", sourceNumber: "147+1" },
  ];
  const original = structuredClone(questions);
  const labels = compactQuestionNumbers(questions, "2025年306真题");
  assert.equal(labels.get("plain").label, "147");
  assert.match(labels.get("plain").details, /2 分/);
  assert.equal(labels.get("04").label, "04-117");
  assert.equal(labels.get("05").label, "05-117");
  assert.notEqual(labels.get("a").label, labels.get("b").label);
  assert.equal(labels.get("added").label, "147+1");
  assert.equal(compactQuestionNumbers([{ id: "bank-year", sourceNumber: "117" }], "04年考题").get("bank-year").label, "04-117");
  assert.deepEqual(questions, original);
});

test("question images keep portable sources through the real importer and share exporter", async () => {
  const compile = (source) => `data:text/javascript;base64,${Buffer.from(ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 },
  }).outputText).toString("base64")}`;
  const groupingUrl = compile(await text("app/lib/bank-grouping.ts"));
  const sharedOutput = ts.transpileModule(await text("app/lib/shared-case.ts"), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const sharedUrl = `data:text/javascript;base64,${Buffer.from(sharedOutput).toString("base64")}`;
  const bankSource = (await text("app/lib/local-bank.ts")).replace(/from "\.\/bank-grouping"/g, `from "${groupingUrl}"`).replace(/from "\.\/shared-case"/g, `from "${sharedUrl}"`).replace("./practice-stats", compile(await text("app/lib/practice-stats.ts"))).replace("./pavilion-revision", compile(await text("app/lib/pavilion-revision.ts")));
  const { parseSharedQuestionBankPackage, createSharedQuestionBankPackage } = await import(compile(bankSource));
  const { normalizeQuestionImages } = await import(compile(await text("app/lib/question-images.ts")));
  const image = { name: "image1.png", dataUrl: "data:image/png;base64,iVBORw0KGgo=", caption: "示意图" };
  const question = { id: "image-question", sourceNumber: "47", category: "妇产科", stem: "如图，选择正确答案", sourceImages: [image],
    options: [{ label: "A", text: "图 A", sourceImages: [image] }, { label: "B", text: "图 B" }], answer: ["A"], multiple: false };
  const input = parseSharedQuestionBankPackage({ format: "hongdou-question-bank", version: 1, bank: { name: "含图题库", questions: [question] } });
  const exported = createSharedQuestionBankPackage({ ...input, id: "bank", updatedAt: new Date().toISOString() });
  assert.deepEqual(exported.bank.questions[0].sourceImages, [image]);
  assert.deepEqual(exported.bank.questions[0].options[0].sourceImages, [image]);
  const flashcard = { ...question, flashcardAnswer:"核心答案", flashcardSourceId:"原题ID" };
  const sharedFlashcard = createSharedQuestionBankPackage({ ...input, questions:[flashcard] });
  const restoredFlashcard = parseSharedQuestionBankPackage(sharedFlashcard);
  assert.equal(restoredFlashcard.questions[0].flashcardAnswer, "核心答案");
  assert.equal(restoredFlashcard.questions[0].flashcardSourceId, "原题ID");
  assert.equal(normalizeQuestionImages([image], [image]).length, 1);
  assert.equal(normalizeQuestionImages([{ url: "https://example.org/figure.png" }]).length, 1);
  assert.equal(normalizeQuestionImages([{ url: "javascript:alert(1)" }, { dataUrl: "data:text/html;base64,AAAA" }, { url: "file:///private/image.png" }]).length, 0);
  assert.equal(normalizeQuestionImages([null, "image.png", { url: 42 }]).length, 0);
});

async function text(path) {
  return readFile(new URL(path, root), "utf8");
}

async function loadEnglishParser() {
  const source = (await text("app/lib/english-test.ts")).replace(/^import .*?;\n/, "");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadEnglishAiImport() {
  const source = (await text("app/lib/english-ai-import.ts")).replace(/^import type \{[\s\S]*?\} from "\.\/english-test";\n/, "");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadRecordSync() {
  const source = await text("app/lib/record-sync.ts");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadMedicalAiImport() {
  const parserSource = await text("app/lib/question-parser.ts");
  const medicalSource = (await text("app/lib/medical-ai-import.ts"))
    .replace(/^import \{[\s\S]*?\} from "\.\/question-parser";\n/, "");
  const source = `${parserSource}\n${medicalSource}`;
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadBankGrouping() {
  const source = (await text("app/lib/bank-grouping.ts")).replace(/^import type .*?;\n/, "");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadQuestionParser() {
  const source = await text("app/lib/question-parser.ts");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadQuestionEdit() {
  const source = (await text("app/lib/question-edit.ts")).replace(/^import type .*?;\n/, "");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadBatchAnswer() {
  const source = (await text("app/lib/batch-answer.ts")).replace(/^import type .*?;\n/, "");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadNoteAnnotations() {
  const source = await text("app/lib/note-annotations.ts");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadNotePdfExport() {
  const annotations = await text("app/lib/note-annotations.ts");
  const markdown = await text("app/lib/markdown-table.ts");
  const exportSource = (await text("app/lib/note-pdf-export.ts"))
    .replace(/^import type .*?;\n/, "")
    .replace(/^import \{.*?\} from "\.\/note-annotations";\n/, "")
    .replace(/^import \{.*?\} from "\.\/markdown-table";\n/m, "");
  const output = ts.transpileModule(`${annotations}\n${markdown}\n${exportSource}`, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadPdfAnswerHighlights() {
  const source = await text("app/lib/pdf-answer-highlights.ts");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

async function loadMineruImport() {
  const source = (await text("app/lib/mineru-import.ts")).replace(/^import .*?;\n/, "");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
}

test("recovers medical questions from partially malformed AI JSON and applies 306 scoring", async () => {
  const {
    detectMedicalExamProfile,
    parseMedicalAiResponse,
    western306Metadata,
    western306Score,
  } = await loadMedicalAiImport();
  const malformed = `{"questions":[
    {"sourceNumber":"1","stem":"完整 A 型题","options":[{"label":"A","text":"甲"},{"label":"B","text":"乙"}],"answer":["A"]},
    {"sourceNumber":"2","stem":"损坏题","options":[{"label":"A","text":"甲"} "answer":["A"]},
    {"sourceNumber":"116","stem":"完整 B 型题","options":[{"label":"A","text":"甲"},{"label":"B","text":"乙"}],"answer":["B"],"sharedOptionGroup":"116-117"}
  ]}`;
  const profile = detectMedicalExamProfile("2025西综306考研真题+参考答案.pdf");
  const parsed = parseMedicalAiResponse(malformed, "西医综合", profile);

  assert.equal(profile, "western-medicine-306");
  assert.equal(parsed.questions.length, 2);
  assert.deepEqual(parsed.questions.map((question) => question.questionType), ["A", "B"]);
  assert.deepEqual(western306Metadata("136"), { questionType: "X", points: 2, multiple: true });
  const score = western306Score(parsed.questions, {
    [parsed.questions[0].id]: "correct",
    [parsed.questions[1].id]: "wrong",
  });
  assert.equal(score.earned, 1.5);
  assert.equal(score.total, 3);
  const lockedScore = western306Score(
    parsed.questions,
    { [parsed.questions[0].id]: "correct" },
    { [parsed.questions[0].id]: "wrong" },
  );
  assert.equal(lockedScore.earned, 0);
  assert.equal(lockedScore.answeredMaximum, 1.5);
  const fullPaper = Array.from({ length: 165 }, (_, index) => {
    const sourceNumber = String(index + 1);
    const metadata = western306Metadata(sourceNumber);
    return { id: sourceNumber, sourceNumber, answer: ["A"], options: [], stem: "", category: "", ...metadata };
  });
  assert.equal(western306Score(fullPaper, {}).total, 300);
});

test("maps every modern 306 question to the five subject-only practice ranges", async () => {
  const { WESTERN_306_SUBJECTS, western306SubjectForQuestion } = await loadMedicalAiImport();
  const expected = {
    physiology: 26,
    biochemistry: 22,
    pathology: 22,
    "internal-medicine": 51,
    surgery: 36,
  };
  const counts = Object.fromEntries(WESTERN_306_SUBJECTS.map((subject) => [subject.id, 0]));
  for (let sourceNumber = 1; sourceNumber <= 165; sourceNumber += 1) {
    const subject = western306SubjectForQuestion({
      sourceNumber: String(sourceNumber),
      examProfile: "western-medicine-306",
      examFormat: "modern-165",
    });
    if (subject) counts[subject] += 1;
  }

  assert.deepEqual(counts, expected);
  assert.equal(Object.values(counts).reduce((sum, value) => sum + value, 0), 157);
  assert.equal(western306SubjectForQuestion({ sourceNumber: "108", examProfile: "western-medicine-306", examFormat: "modern-165" }), undefined);
  assert.equal(western306SubjectForQuestion({ sourceNumber: "115", examProfile: "western-medicine-306", examFormat: "modern-165" }), undefined);
  assert.equal(western306SubjectForQuestion({ sourceNumber: "1", examProfile: "general", examFormat: "modern-165" }), undefined);
});

test("understands modern and legacy 306 layouts without swallowing the 2024 stem", async () => {
  const { parseQuestionText } = await loadQuestionParser();
  const { detectWestern306Blueprint, parseMedicalAiResponse, western306Metadata } = await loadMedicalAiImport();
  const parsed = parseQuestionText(`2024N1A.在人体的自动控制系统中，由受控部分发出，到达控制部分的信息是
A.偏差信息
B.前馈信息
C.反馈信息
D.干扰信息
答案：C`, "2024年西医综合");
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].sourceNumber, "1");
  assert.equal(parsed[0].stem, "在人体的自动控制系统中，由受控部分发出，到达控制部分的信息是");
  assert.equal(parsed[0].options.length, 4);
  assert.equal(parsed[0].options[0].text, "偏差信息");
  assert.equal(parsed[0].questionType, "A");
  assert.equal(parsed[0].examYear, 2024);
  assert.equal(parsed[0].points, 1.5);

  const legacy = detectWestern306Blueprint("1994年考研西医综合真题_OCR.docx", "A型题 1-92\nB型题 93-118\nC型题 119-138\nX型题 139-160");
  assert.equal(legacy.format, "legacy-c-type");
  assert.equal(legacy.expectedQuestionCount, 160);
  assert.deepEqual(western306Metadata("120", legacy), { questionType: "C", points: undefined, multiple: false });
  const cType = parseMedicalAiResponse(
    `{"type":"question","sourceNumber":"120","questionType":"C","stem":"A.陈述甲；B.陈述乙","options":[{"label":"A","text":"仅A正确"},{"label":"B","text":"仅B正确"},{"label":"C","text":"两者均正确"},{"label":"D","text":"两者均不正确"}],"answer":["C"]}`,
    "1994西综",
    "western-medicine-306",
    { blueprint: legacy },
  );
  assert.equal(cType.questions[0].questionType, "C");
  assert.equal(cType.questions[0].multiple, false);
  assert.equal(cType.questions[0].examFormat, "legacy-c-type");
});

test("keeps yellow-highlighted PDF answers and option-suffix answer marks", async () => {
  const { greenAnswerTableFromPdfItems, pdfPageTextWithHighlightedAnswers } = await loadPdfAnswerHighlights();
  const { parseQuestionText } = await loadQuestionParser();
  const text = pdfPageTextWithHighlightedAnswers(
    [
      { str: "1、洗胃最有效的时间是", width: 130, height: 12, transform: [12, 0, 0, 12, 50, 600], hasEOL: true },
      { str: "A、24 小时", width: 70, height: 12, transform: [12, 0, 0, 12, 70, 580], hasEOL: true },
      { str: "B、4～6 小时", width: 85, height: 12, transform: [12, 0, 0, 12, 70, 560], hasEOL: true },
    ],
    {
      fnArray: [1, 2],
      argsArray: [["#ffff00"], [22, [], new Float32Array([70, 557, 155, 575])]],
    },
    { setFillRGBColor: 1, constructPath: 2 },
  );
  assert.match(text, /B、4～6 小时 答案：B/);
  const highlighted = parseQuestionText(text, "急诊医学");
  assert.equal(highlighted.length, 1);
  assert.deepEqual(highlighted[0].answer, ["B"]);

  const suffix = parseQuestionText(`2、正确的急救方法是\nA、甲\nB、乙【答案】\nC、丙`, "急诊医学");
  assert.equal(suffix.length, 1);
  assert.deepEqual(suffix[0].answer, ["B"]);
  assert.equal(suffix[0].options[1].text, "乙");

  const pixels = new Uint8ClampedArray(80 * 60 * 4).fill(255);
  for (let y = 30; y <= 41; y += 1) for (let x = 50; x <= 60; x += 1) {
    const offset = (y * 80 + x) * 4;
    pixels.set([0, 128, 0, 255], offset);
  }
  assert.equal(greenAnswerTableFromPdfItems(
    [{ str: "1. ABCD", width: 60, height: 10, transform: [10, 0, 0, 10, 0, 40] }],
    pixels,
    80,
    60,
    { transform: [1, 0, 0, 1, 0, 0] },
  ), "1.D");
});

test("joins cross-page 306 seams, reconciles explicit source answers, and suggests bank groups", async () => {
  const { reconcileMedicalQuestionsWithSourceAnswers, splitWestern306SourceText } = await loadMedicalAiImport();
  const { suggestQuestionBankGroup } = await loadBankGrouping();
  const filler = "其他页内内容\n".repeat(1_200);
  const source = `[[PAGE 1]]
${filler}
137.属于生理性抗凝物质的有
[[PAGE 2]]
A.蛋白质C
B.组织因子途径抑制物
C.纤溶酶原激活物抑制物-1
D.肝素
【答案】ABD
138.下一题
A.甲
B.乙
【答案】A`;
  const chunks = splitWestern306SourceText(source, 7_200, 20);
  const seam = chunks.find((chunk) => chunk.includes("CROSS_PAGE_SEAM"));
  assert.ok(seam);
  assert.match(seam, /137\.属于生理性抗凝物质/);
  assert.match(seam, /【答案】ABD/);

  const question = {
    id: "q137",
    sourceNumber: "137",
    category: "2023西综306",
    stem: "属于生理性抗凝物质的有",
    options: ["A", "B", "C", "D"].map((label) => ({ label, text: label })),
    answer: [],
    multiple: true,
    questionType: "X",
  };
  const reconciled = reconcileMedicalQuestionsWithSourceAnswers([question], source);
  assert.deepEqual(reconciled.questions[0].answer, ["A", "B", "D"]);
  assert.equal(reconciled.reconciledCount, 1);
  assert.equal(suggestQuestionBankGroup("2025西综306考研真题", [question]), "考研西综306");
});

test("standardizes a nearly complete inline-answer 306 paper locally without AI", async () => {
  const { standardizeParsedWestern306Questions } = await loadMedicalAiImport();
  const missing = new Set([80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 163, 164, 165]);
  const parsed = Array.from({ length: 165 }, (_, index) => index + 1)
    .filter((number) => !missing.has(number))
    .map((number) => ({
      id: `q-${number}`,
      sourceNumber: String(number),
      category: "2025年306真题",
      stem: `第 ${number} 题`,
      options: ["A", "B", "C", "D"].map((label) => ({ label, text: `${label} 选项` })),
      answer: number >= 136 ? ["A", "C"] : ["B"],
      multiple: number >= 136,
    }));
  const result = standardizeParsedWestern306Questions(
    "2025年306真题.pdf",
    "2025年研究生考试（306西医综合）\nA型题 1-115\nB型题 116-135\nX型题 136-165",
    parsed,
  );

  assert.equal(result.usable, true);
  assert.equal(result.questions.length, 152);
  assert.equal(result.report.answeredCount, 152);
  assert.deepEqual(result.report.missingSourceNumbers, [...missing].map(String));
  assert.deepEqual(result.report.typeCounts, { A: 105, B: 20, X: 27 });
  assert.equal(result.questions.find((question) => question.sourceNumber === "136")?.multiple, true);
});

test("parses the fixed post-2017 306 B section as paired A-D questions without a C gap", async () => {
  const { detectWestern306Blueprint, parseModernWestern306Questions } = await loadMedicalAiImport();
  const source = `2017年全国硕士研究生招生考试西医综合试题
二、B 型题：116～135小题。A、B、C、D 是其下两道小题的备选项
A.甲 B.乙 C.丙 D.丁
116.第一道共用选项题
117.第二道共用选项题
A.戊 B.己 C.庚 D.辛
118.第三道共用选项题
119.第四道共用选项题
三、X 型题：136～165小题`;
  const blueprint = detectWestern306Blueprint("2017年考研西医综合真题.pdf", `${source}\nC型题广告噪声`);
  const questions = parseModernWestern306Questions(source, "2017 西综").filter((question) => Number(question.sourceNumber) >= 116);
  assert.equal(blueprint.format, "modern-165");
  assert.deepEqual(questions.map((question) => question.sourceNumber), ["116", "117", "118", "119"]);
  assert.ok(questions.every((question) => question.options.map((option) => option.label).join("") === "ABCD"));
  assert.deepEqual(questions.slice(0, 2).map((question) => question.sharedOptionGroup), ["modern-306-b-116-117", "modern-306-b-116-117"]);
});

test("merges a structured 2017 answer-and-explanation companion into its 306 paper", async () => {
  const { detectWestern306Blueprint, mergeWestern306CompanionQuestions } = await loadMedicalAiImport();
  const source = [{
    id: "paper-1",
    sourceNumber: "1",
    category: "2017 西综真题",
    stem: "维持血糖稳定的主要激素是",
    options: ["A", "B", "C", "D"].map((label) => ({ label, text: `${label} 选项正文` })),
    answer: [],
    multiple: false,
  }];
  const companion = [{
    id: "answer-1",
    sourceNumber: "1",
    category: "2017 西综真题解析",
    stem: "",
    options: ["A", "B", "C", "D"].map((label) => ({ label, text: "" })),
    answer: ["D"],
    multiple: false,
    explanation: "原题解析正文",
    answerSource: "《2017年考研西医综合真题解析》绿色标注答案及原题解析",
  }];
  const blueprint = detectWestern306Blueprint("2017年考研西医综合真题.pdf", "2017 306 西医综合 165题");
  const result = mergeWestern306CompanionQuestions(source, companion, blueprint);

  assert.equal(result.matchedAnswers, 1);
  assert.equal(result.matchedExplanations, 1);
  assert.equal(result.questions[0].stem, source[0].stem);
  assert.equal(result.questions[0].options[3].text, "D 选项正文");
  assert.deepEqual(result.questions[0].answer, ["D"]);
  assert.equal(result.questions[0].explanation, "原题解析正文");
  assert.match(result.questions[0].explanationSource, /2017年考研西医综合真题解析/);
});

test("imports inline-answer Word banks and chapter-scoped medical answer tables", async () => {
  const { parseQuestionText } = await loadQuestionParser();
  const inlineWord = parseQuestionText(`一、单选题
1．全科医学学科是：A
A 自二十世纪起源的临床专业
B 各专科的简单相加
C 仅提供住院服务
D 仅提供急诊服务
E 仅提供公共卫生服务
2．全科医疗的基本特征不包括：E
A 连续性服务
B 以人为中心
C 以社区为基础
D 以家庭为单位
E 仅提供家庭病床
判断题：
1．连续性照顾贯穿健康与疾病全过程。√
四、填空题
1．请填写概念____
六、问答题
1．请论述全科服务。`, "全科期末");
  assert.equal(inlineWord.length, 3);
  assert.deepEqual(inlineWord.map((question) => question.answer), [["A"], ["E"], ["A"]]);
  assert.deepEqual(inlineWord[2].options.map((option) => option.text), ["正确", "错误"]);

  const chapterBank = parseQuestionText(`第一章 总论
一、单选题（每题仅一个最佳答案）
1、正常范围是（ ）
A、0、2～0、4cm
B、0、5～0、8cm
C、1、0～1、5cm
D、1、6～2、0cm
2、首选检查是（ ）
A、CT
B、MRI
C、DR
D、DSA
二、多选题
1、属于数字影像的是（ ）
A、CT
B、MRI
C、DSA
D、CR
三、判断题
1、MRI使用电离辐射。（ ）
四、填空题
1、检查参数是____
六、问答题
1、简述检查原则。
总论 答案
一、单选题
1、A 2、B
二、多选题
1、ABCD
三、判断题
1、×`, "影像精品");
  assert.equal(chapterBank.length, 4);
  assert.deepEqual(chapterBank.map((question) => question.answer), [["A"], ["B"], ["A", "B", "C", "D"], ["B"]]);
  assert.equal(chapterBank[2].multiple, true);
  assert.equal(chapterBank[3].stem, "MRI使用电离辐射。");
  assert.ok(chapterBank.every((question) => question.answerSource?.includes("总论")));

  const dermatologyBank = parseQuestionText(`第一章：皮肤的结构
三 选择题
【A型题】
1. 皮肤内的排泄器官有＿＿。C
A. 真皮的基质
B. 毛囊
C. 小汗腺
D. 淋巴管
E. 胶原纤维
【B型题】
A. 角质层 B. 透明层 C. 颗粒层 D. 棘层 E. 基底层
2. 正常情况下不断增殖的生发层＿＿。E
A. ANA B. dsDNA C. 狼疮细胞 D. CPK E. 以上都不是
3. 硬皮病特异性较高的是＿＿。E
【X型题】
4. 皮肤附属器包括＿＿。AC
A. 毛发
B. 淋巴管
C. 指甲
D. 神经
E. 血管
五 问答题
1. 试述皮肤结构。
1. 答：A. 表皮；B. 真皮。
参考答案
三 选择题
1.C 2.E 3.E 4.AC`, "皮肤性病学");
  assert.equal(dermatologyBank.length, 4);
  assert.deepEqual(dermatologyBank.map((question) => question.questionType), ["A", "B", "B", "X"]);
  assert.deepEqual(dermatologyBank.map((question) => question.answer), [["C"], ["E"], ["E"], ["A", "C"]]);
  assert.ok(dermatologyBank.every((question) => question.category === "皮肤的结构"));
  assert.equal(dermatologyBank[2].options[0].text, "ANA");

  const legacyWordWithoutListLabels = parseQuestionText(`第一章 皮肤的结构
【A型题】
皮肤内的排泄器官有＿＿。C
真皮的基质
毛囊
小汗腺
淋巴管
胶原纤维
表皮最厚的一层是＿＿。C
颗粒层
角质层
棘细胞层
透明层
基底层
【B型题】
A. 角质层 B. 透明层 C. 颗粒层 D. 棘层 E. 基底层
正常情况下不断增殖的生发层＿＿。E
【C型题】
A. 掌跖部 B. 背部 C. 两者均是 D. 两者均不是
无皮脂腺分布的部位＿＿。A
【X型题】
皮肤附属器包括＿＿。AC
毛发
淋巴管
指甲
神经
血管
五 问答题
试述皮肤结构。`, "皮肤性病学");
  assert.equal(legacyWordWithoutListLabels.length, 5);
  assert.deepEqual(legacyWordWithoutListLabels.map((question) => question.answer), [["C"], ["C"], ["E"], ["A"], ["A", "C"]]);
  assert.deepEqual(legacyWordWithoutListLabels.map((question) => question.sourceNumber), ["1", "2", "3", "4", "5"]);
});

test("keeps every structured Word objective question even when answers are missing", async () => {
  const { parseQuestionText } = await loadQuestionParser();
  const questions = parseQuestionText(`临床客观题练习
1. 首道题没有答案，但题干和选项完整
A. 选项甲
B. 选项乙
C. 选项丙
D. 选项丁
2. 第二道题也留待导入后核对
A. 方案甲
B. 方案乙
C. 方案丙
D. 方案丁`, "Word 待核对题库");

  assert.equal(questions.length, 2);
  assert.deepEqual(questions.map((question) => question.answer), [[], []]);
  assert.ok(questions.every((question) => question.answerPending));
  assert.deepEqual(questions.map((question) => question.options.length), [4, 4]);
});

test("does not let MinerU cross-page option text pollute chapter names", async () => {
  const { parseQuestionText } = await loadQuestionParser();
  const questions = parseQuestionText(`第八章 妊娠合并内外科疾病C.重度子痫或子痫 D.估计胎儿体重 $>4500\\mathrm{g}$ E.胎儿窘迫
一、单项选择题
64. 不属于该病终止妊娠指征的是
A. 尿糖持续阳性
B. 酮症酸中毒
C. 低血糖
D. 感染
答案：B`, "妇产科学");

  const sourceQuestion = questions.find((question) => question.sourceNumber === "64");
  assert.ok(sourceQuestion);
  assert.equal(sourceQuestion.category, "妊娠合并内外科疾病");
});

test("recognizes official MinerU Hybrid JSON and keeps page reading order", async () => {
  const { extractMineruHybridText, isMineruHybridJson } = await loadMineruImport();
  const payload = {
    pdf_info: [{ para_blocks: [{ lines: [{ bbox: [0, 20], spans: [{ bbox: [20, 20], content: "题干" }, { bbox: [0, 20], content: "1. " }] }] }] }],
  };
  assert.equal(isMineruHybridJson(payload), true);
  assert.equal(extractMineruHybridText(payload), "[[PAGE 1]]\n1. 题干");

  const source = await text("app/lib/mineru-import.ts");
  assert.match(source, /parseEnt\(pages\)/);
  assert.match(source, /parseDermatology\(pages\.join\("\\n"\)\)/);
  assert.match(source, /原文此选项 OCR 缺失，可在纠错中补录/);
});

test("merges split MinerU results, removes duplicate pages and preserves formulas", async () => {
  const { extractMineruHybridText, mergeMineruHybridDocuments } = await loadMineruImport();
  const formulaPage = {
    page_idx: 0,
    para_blocks: [{ type: "text", lines: [{ bbox: [0, 0], spans: [
      { bbox: [0, 0], type: "text", content: "C. " },
      { bbox: [20, 0], type: "inline_equation", content: "10 \\\\sim 13^{+6}" },
      { bbox: [80, 0], type: "text", content: " 周" },
    ] }] }],
  };
  const secondPage = {
    page_idx: 0,
    para_blocks: [{ type: "text", lines: [{ bbox: [0, 0], spans: [{ bbox: [0, 0], type: "text", content: "2. 下一页" }] }] }],
  };
  const merged = mergeMineruHybridDocuments([
    { pdf_info: [formulaPage] },
    { pdf_info: [formulaPage, secondPage] },
  ]);

  assert.equal(merged.pdf_info.length, 2);
  assert.equal(merged._elapse_merge.inputPageCount, 3);
  assert.equal(merged._elapse_merge.duplicatePageCount, 1);
  assert.deepEqual(merged.pdf_info.map((page) => page.page_idx), [0, 1]);
  assert.match(extractMineruHybridText(merged), /\$10 \\\\sim 13\^\{\+6\}\$/);
});

test("ships the Elapse 2.1 MinerU workbench and KaTeX rendering", async () => {
  const [page, workbench, math, layout, manifest] = await Promise.all([
    text("app/page.tsx"),
    text("app/components/MinerUWorkbench.tsx"),
    text("app/components/MathText.tsx"),
    text("app/layout.tsx"),
    text("package.json"),
  ]);
  assert.match(page, /MinerU 题库工作台/);
  assert.match(page, /showMineruWorkbench/);
  assert.match(workbench, /mergeMineruHybridDocuments/);
  assert.match(workbench, /一键保存并开始刷题/);
  assert.match(workbench, /不会调用 AI 或消耗 AI 额度/);
  assert.match(math, /katex\.renderToString/);
  assert.match(layout, /katex\/dist\/katex\.min\.css/);
  assert.equal(JSON.parse(manifest).version, "2.7.6.11");
});

test("keeps the dedicated two-column dermatology MinerU converter available", async () => {
  const [converter, genericConverter, medicalConverter] = await Promise.all([
    text("forge/tools/build_dermatology_bank_from_mineru.py"),
    text("forge/tools/build_elapse_bank_from_mineru_markdown.py"),
    text("forge/tools/build_mineru_medical_bank.py"),
  ]);

  assert.match(converter, /Move MinerU's cross-page look-ahead spans onto the following page/);
  assert.match(converter, /Sequential association is accepted only when the section counts match/);
  assert.match(converter, /皮肤性病学习题集（张学军）· 客观题整理版/);
  assert.match(genericConverter, /"dermatology-xuejun": BuildProfile/);
  assert.match(medicalConverter, /ent-junyi/);
  assert.match(medicalConverter, /dermatology-renwei/);
  assert.match(medicalConverter, /answerPending/);
});

test("ships a small, clearly labelled demo bank", async () => {
  const questions = JSON.parse(await text("app/questions.json"));

  assert.equal(questions.length, 18);
  assert.ok(questions.every((question) => question.category === "演示题库"));
  assert.ok(questions.every((question) => question.id.startsWith("demo-")));
  assert.ok(questions.some((question) => question.multiple === false));
  assert.ok(questions.some((question) => question.multiple === true));
  assert.equal(questions.filter(question => question.answerPending && !question.answer.length).length, 10);
  assert.equal(questions.filter(question => question.answer.length > 0).length, 8);
});

test("external explanations honor export flags in visible PDF and embedded HTML archive", async () => {
  const { buildNotePdfHtml, buildNoteArchiveHtml, collectNoteExportSections, markNoteExportBlock, hasQuestionExplanation, hasExportableExternalExplanation } = await loadNotePdfExport();
  const q = {id:"q",category:"章",sourceNumber:"1",stem:"题干",options:[{label:"A",text:"选项"}],answer:["A"],multiple:false,explanation:"原文",personalExplanation:"DO_NOT_EXPORT_SOURCE",personalExplanationExport:false,aiExplanation:"ALLOW_AI",aiExplanationExport:true,originalMetadata:{e:"RAW_HIDDEN_EXPLANATION"}};
  const notes = {q:"保留笔记\n"+markNoteExportBlock("DO_NOT_EXPORT_NOTE",false)+"\n"+markNoteExportBlock("ALLOW_NOTE",true)};
  const sections = collectNoteExportSections([q],{},[],notes);
  for (const html of [buildNotePdfHtml("题库",sections,notes),buildNoteArchiveHtml({name:"题库",questions:[q],notes})]) {
    assert.doesNotMatch(html,/DO_NOT_EXPORT_SOURCE|DO_NOT_EXPORT_NOTE|原文|RAW_HIDDEN_EXPLANATION/);
    assert.match(html,/ALLOW_AI/);
    assert.match(html,/ALLOW_NOTE/);
  }
  const excluded = {...q,aiExplanation:"DO_NOT_EXPORT_AI",aiExplanationExport:false};
  assert.doesNotMatch(buildNoteArchiveHtml({name:"题库",questions:[excluded],notes}),/DO_NOT_EXPORT_AI/);
  const original = {...q,personalExplanation:undefined,personalExplanationExport:undefined,aiExplanation:undefined,explanation:"ORIGINAL_NOT_OPTED_IN"};
  assert.equal(hasQuestionExplanation(original),true);
  assert.equal(hasExportableExternalExplanation(original),false);
  assert.equal(collectNoteExportSections([original],{},[],{}).length,0);
  assert.doesNotMatch(buildNoteArchiveHtml({name:"题库",questions:[original],notes}),/ORIGINAL_NOT_OPTED_IN|RAW_HIDDEN_EXPLANATION/);
  const optedIn = {...original,personalExplanationExport:true};
  assert.equal(hasExportableExternalExplanation(optedIn),true);
  assert.match(buildNotePdfHtml("题库",collectNoteExportSections([optedIn],{},[],{}),{}),/ORIGINAL_NOT_OPTED_IN/);
  assert.match(buildNoteArchiveHtml({name:"题库",questions:[optedIn],notes}),/ORIGINAL_NOT_OPTED_IN/);
});

test("X selection toggles all labels without grading, with selectable option text and explanation lamps", async () => {
  const output=ts.transpileModule(await text("app/lib/practice-stats.ts"),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {toggleAllQuestionOptions}=await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const q={multiple:true,answer:["A","C"],options:["A","B","C","D","E"].map(label=>({label,text:label}))};
  assert.deepEqual(toggleAllQuestionOptions(q,["C"]),["A","B","C","D","E"]);
  assert.deepEqual(toggleAllQuestionOptions(q,["A","B","C","D","E"]),[]);
  assert.deepEqual(toggleAllQuestionOptions({...q,multiple:false,answer:["A"]},["A"]),["A"]);
  const [page,css]=await Promise.all([text("app/page.tsx"),text("app/globals.css")]);
  assert.match(page,/className="question-select-all"/);
  assert.match(page,/onToggleAllOptions=\{toggleAllOptions\}/);
  const selectAll=page.slice(page.indexOf("function toggleAllOptions()"),page.indexOf("function toggleExcludedOption("));
  assert.match(selectAll,/setReviewSelections/);assert.match(selectAll,/setAnswerSelections/);assert.doesNotMatch(selectAll,/confirmPracticeAnswer|submitAnswer/);
  assert.match(page,/hasOptionTextSelection\(event.currentTarget\)/);
  assert.match(css,/\.answer-option-text[^\n]*user-select:text/);
  assert.match(page,/className="sheet-explanation-lamp explanation-lamp"/);
  assert.match(page,/checked=\{question.personalExplanationExport === true\}/);
});

test("includes the requested product flows and copy", async () => {
  const [page, layout, styles, explainRoute, auth] = await Promise.all([
    text("app/page.tsx"),
    text("app/layout.tsx"),
    text("app/globals.css"),
    text("app/api/explain/route.ts"),
    text("app/lib/server/auth.ts"),
  ]);

  assert.match(layout, /title: "红豆生南国——练你所念，思你所想",/);
  assert.match(layout, /export const dynamic = "force-dynamic"/);
  assert.match(layout, /export const revalidate = 0/);
  assert.match(page, /题库已就位 🎉 此刻就是新起点，题海有岸，胜利正在装进口袋/);
  assert.match(page, /function SearchModal/);
  assert.match(page, /noteCount=\{Object\.values\(notes\)\.filter\(\(note\) => note\.trim\(\)\.length > 0\)\.length\}/);
  assert.match(page, /葵花宝典" : t\.notes\}<\/span>\{noteCount > 0 && <em>\{noteCount\}<\/em>\}/);
  assert.match(page, /版权、免责声明与用户协议/);
  assert.match(page, /重要免责声明与权利义务提示/);
  assert.match(page, /你保证对上传、导入、发布或分享的内容拥有合法权利或充分授权/);
  assert.match(page, /不得导入患者姓名、住院号、身份证号/);
  assert.match(page, /本协议不排除或限制依法不得排除的责任/);
  assert.match(page, /正式上线前，站点运营者必须公布有效的版权与隐私联系邮箱/);
  assert.match(styles, /Copyright, disclaimer, and responsible-use agreement/);
  assert.match(page, /className="community-card"/);
  assert.match(page, /当前题库独立讨论/);
  assert.match(await text("app/lib/ui-preferences.ts"), /AI 学习工作台/);
  assert.match(page, /学号只生成不可逆的同步标识/);
  assert.match(page, /邮箱验证码/);
  assert.match(page, /导出学习记录/);
  assert.match(page, /label: "原题解析"/);
  assert.match(page, /label: "同类考点"/);
  assert.match(page, /正确率 \{props\.accuracy\.toFixed\(2\)\}%/);
  assert.match(page, /answer-state-label correct-label/);
  assert.match(page, /answer-state-label wrong-label/);
  assert.match(styles, /iPad judging states/);
  assert.match(styles, /"Times New Roman","Songti SC","STSong","SimSun",serif/);
  assert.doesNotMatch(page, /红豆伴学/);
  assert.doesNotMatch(page, /AI我在/);
  assert.match(await text("app/lib/ui-preferences.ts"), /export const homeQuotes/);
  assert.match(page, /不存原始学号/);
  assert.match(page, /aria-label=\{t\.customAi\}/);
  assert.match(page, /\.docx 与 PDF 默认本地提取，旧版 \.doc 会临时发送本站服务器内存处理/);
  assert.match(page, /function QuestionBankPage/);
  assert.match(page, /function ResetBankProgressModal/);
  assert.match(page, /请谨慎操作：清空后无法撤销/);
  assert.match(page, /题库本身仍然保留/);
  assert.match(page, /编辑题库名称与简介/);
  assert.match(page, /题库简介/);
  assert.match(page, /展开全文/);
  assert.match(page, /搜索题库名称、分组、简介或来源/);
  assert.match(page, /这里只搜索题库名称、分组、简介和来源/);
  assert.match(page, /featured-bank-title-link/);
  assert.match(page, /locateOriginalBank/);
  assert.match(page, /进度 \{progressLabel\}% · 正确率/);
  assert.match(page, /分享之前，请先确认版权与隐私边界/);
  assert.match(page, /只做非 X 型/);
  assert.match(page, /全部题型/);
  assert.match(page, /filterPracticeQuestionTypes\(subjectQuestions, active.questionTypes\)/);
  assert.match(page, /只做病例/);
  assert.match(await text("app/lib/practice-stats.ts"), /question\.medicalQuestionType === "X"/);
  assert.match(page, /multiple accept="\.json,application\/json"/);
  assert.match(page, /DocumentImportWorkbench/);
  assert.match(page, /下载提取文字 JSON/);
  assert.doesNotMatch(page, /function AiImportFallbackModal/);
  assert.match(page, /label="答对自动下一题" value=\{settings.autoNext\}/);
  assert.match(styles, /Independent desktop scroll regions/);
  assert.match(styles, /\.home-sidebar\{[^}]*overflow-y:auto/);
  assert.match(styles, /\.home-quote\{[^}]*backdrop-filter:blur/);
  assert.match(styles, /--type-serif:serif/);
  assert.match(styles, /--text-base:14pt/);
  assert.match(styles, /font-family:var\(--type-serif\)!important/);
  assert.match(styles, /\.top-actions \.profile\{[^}]*background:var\(--green\)/);
  assert.match(explainRoute, /followUp/);
  assert.match(explainRoute, /history/);
  assert.doesNotMatch(explainRoute, /AI_DAILY_LIMIT|INSERT INTO ai_usage/);
  assert.match(auth, /createHmac/);
  assert.doesNotMatch(auth, /studentId.*INSERT/i);
});

test("supports legacy Word, batch imports, timeouts, and separate answer recognition", async () => {
  const [page, english, englishStore, fileImport, docRoute, search, aiImportRoute, medicalAiImport, emailRoute, styles] = await Promise.all([
    text("app/page.tsx"),
    text("app/components/EnglishLearningView.tsx"),
    text("app/lib/english-test.ts"),
    text("app/lib/file-import.ts"),
    text("app/api/extract-doc/route.ts"),
    text("app/lib/question-search.ts"),
    text("app/api/import-ai/route.ts"),
    text("app/lib/medical-ai-import.ts"),
    text("app/api/auth/email-code/route.ts"),
    text("app/globals.css"),
  ]);

  assert.match(fileImport, /class QuestionRecognitionError/);
  assert.match(fileImport, /extractedText/);
  assert.match(fileImport, /extension === "doc"/);
  assert.match(fileImport, /fetch\("\/api\/extract-doc"/);
  assert.match(fileImport, /pagesToOcr/);
  assert.match(fileImport, /pdfPageNeedsOcr/);
  assert.match(fileImport, /enhanceOcrCanvas/);
  assert.match(fileImport, /chi_sim", "eng/);
  assert.match(fileImport, /user_defined_dpi: "300"/);
  assert.match(fileImport, /rotateAuto: !hasGreenAnswerKeys/);
  assert.match(fileImport, /signal\?: AbortSignal/);
  assert.match(fileImport, /mergedTexts\[pageNumber - 1\]/);
  assert.match(page, /取消当前导入/);
  assert.match(page, /importAbortRef/);
  assert.match(page, /onTimeout: \(\) => fileController\.abort\(\)/);
  assert.match(page, /status: "cancelled"/);
  assert.match(english, /Cancel/);
  assert.match(english, /importControllerRef/);
  assert.match(english, /timedOut = true/);
  assert.match(englishStore, /extractEnglishTestFile\(file: File, onUpdate: \(update: ImportUpdate\) => void, signal\?: AbortSignal\)/);
  assert.match(docRoute, /OLE_SIGNATURE/);
  assert.match(docRoute, /MAX_DOC_BYTES/);
  assert.match(docRoute, /word-extractor/);
  assert.match(docRoute, /"Cache-Control": "no-store"/);
  assert.match(search, /export function searchQuestionBanks/);
  assert.match(search, /bankName === term \? 220 : 130/);
  assert.match(search, /options\.some/);
  assert.match(styles, /\.search-highlight/);
  assert.match(styles, /\.search-result-location/);
  assert.match(medicalAiImport, /不得根据医学常识猜答案、改答案或补题/);
  assert.match(medicalAiImport, /答案表/);
  assert.match(medicalAiImport, /splitWestern306SourceText/);
  assert.match(medicalAiImport, /C 型题的 A\/B 是两条来源陈述/);
  assert.match(page, /西综 306 标准化工作台/);
  assert.match(page, /本地确定性识别/);
  assert.match(page, /下载源 JSON 给 AI/);
  assert.match(page, /sourceIsJson \? parseSharedQuestionBankPackage\(JSON\.parse\(sourceJson\)/);
  assert.doesNotMatch(page, /fetch\("\/api\/import-ai"/);
  assert.match(page, /固定 165 题 \/ 300 分结构/);
  assert.match(aiImportRoute, /Promise\.allSettled/);
  assert.match(aiImportRoute, /480_000/);
  assert.match(emailRoute, /垃圾邮件 \/ Spam 文件夹/);
});

test("tests personal and public AI connections without exposing saved keys", async () => {
  const [personalPage, adminPage, personalRoute, adminRoute, providers, styles] = await Promise.all([
    text("app/custom-ai/page.tsx"),
    text("app/admin/ai/page.tsx"),
    text("app/api/ai-test/route.ts"),
    text("app/api/admin/ai-config/route.ts"),
    text("app/lib/server/ai-providers.ts"),
    text("app/globals.css"),
  ]);

  assert.match(personalPage, /测试连接/);
  assert.match(personalPage, /\/api\/ai-test/);
  assert.match(adminPage, /测试连接/);
  assert.match(adminPage, /method: "POST"/);
  assert.match(personalRoute, /resolveAccountAiInput/);
  assert.match(personalRoute, /20_000/);
  assert.match(adminRoute, /export async function POST/);
  assert.match(adminRoute, /当前厂商没有可复用的已保存密钥/);
  assert.match(providers, /signal\?: AbortSignal/);
  assert.match(providers, /signal: options\.signal/);
  assert.match(styles, /\.personal-ai-test/);
  assert.match(styles, /\.dark \.privacy-icon/);
  assert.match(styles, /\.dark \.privacy-tags span/);
});

test("keeps multiple imported banks and portable share files", async () => {
  const [localBank, page, shareRoute, syncRoute, styles, schema] = await Promise.all([
    text("app/lib/local-bank.ts"),
    text("app/page.tsx"),
    text("app/api/share-bank/route.ts"),
    text("app/api/sync/route.ts"),
    text("app/globals.css"),
    text("db/init.sql"),
  ]);

  assert.match(localBank, /export async function listQuestionBanks/);
  assert.match(localBank, /export async function activateQuestionBank/);
  assert.match(localBank, /export async function renameQuestionBank/);
  assert.match(localBank, /export async function updateQuestionBankDetails/);
  assert.match(localBank, /export async function deleteQuestionBank/);
  assert.match(localBank, /description: typeof input\.description/);
  assert.match(localBank, /featured: input\.featured === true/);
  assert.match(localBank, /storedGroupName = normalizeQuestionBankGroup/);
  assert.match(localBank, /input\.groupName === undefined \? suggestQuestionBankGroup/);
  assert.match(localBank, /sourceTitle: bank\.sourceTitle/);
  assert.match(localBank, /edition: bank\.edition/);
  assert.match(localBank, /author: bank\.author/);
  assert.match(localBank, /copyrightNotice: bank\.copyrightNotice/);
  assert.match(localBank, /hongdou-question-bank/);
  assert.match(localBank, /avecove-western-306/);
  assert.match(localBank, /isXQuestion\(\{ \.\.\.question, answer \}\)/);
  assert.match(localBank, /multiple: questionType === "X"/);
  assert.match(localBank, /Transparently migrate the single-bank format/);
  assert.match(localBank, /export async function loadQuestionBankGroupOrder/);
  assert.match(localBank, /export async function saveQuestionBankGroupOrder/);
  assert.match(localBank, /groupOrder: await loadQuestionBankGroupOrder\(\)/);
  assert.match(localBank, /version: 2/);
  assert.match(localBank, /deletedBanks: normalizeDeletedBanks/);
  assert.match(localBank, /export async function loadQuestionBankOrder/);
  assert.match(localBank, /export async function saveQuestionBankSortMode/);
  assert.match(localBank, /mergedDeletions\[id\] = new Date\(\)\.toISOString\(\)/);
  assert.match(localBank, /featured: candidate\.featured === true/);
  assert.match(syncRoute, /function mergeQuestionBankBundles/);
  assert.match(syncRoute, /allowed\.questionBanks = mergeQuestionBankBundles/);
  assert.match(page, /reconcileQuestionBankGroupOrder/);
  assert.match(page, /reconcileQuestionBankOrder/);
  assert.match(page, /function toggleSavedBankFeatured/);
  assert.match(page, /精选试卷/);
  assert.match(page, /keyword \? homeDetails\[language\]\.bankResults : t\.banks/);
  assert.match(page, /filteredBanks\.length/);
  assert.match(page, /bank-request-page-title">藏经阁/);
  assert.doesNotMatch(page, /藏经阁 · Demo/);
  assert.match(page, /const BANK_REQUESTS_KEY = "hongdou-bank-requests-v1"/);
  assert.match(page, /打开并导入题库/);
  assert.match(page, /题库来源/);
  assert.match(page, /版权与使用说明/);
  assert.match(page, /className="featured-bank-section"/);
  assert.match(page, /aria-pressed=\{bank\.featured\}/);
  assert.match(page, /题库排序/);
  assert.match(page, /最近导入/);
  assert.match(page, /自定义排序/);
  assert.match(page, /groupVisibleLimit/);
  assert.match(page, /展开其余 \$\{hiddenCount\} 份题库/);
  assert.match(page, /draggable onDragStart/);
  assert.match(page, /上移分组/);
  assert.match(page, /上移题库/);
  assert.match(page, /生成导入链接/);
  assert.match(page, /importBank/);
  assert.match(page, /function IncomingBankShareModal/);
  assert.match(shareRoute, /randomBytes\(24\)/);
  assert.match(shareRoute, /7 \* 24 \* 60 \* 60_000/);
  assert.match(shareRoute, /parseSharedQuestionBankPackage/);
  assert.match(shareRoute, /sourceTitle: parsed\.sourceTitle/);
  assert.match(shareRoute, /copyrightNotice: parsed\.copyrightNotice/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS shared_question_banks/);
  assert.match(styles, /\.bank-group-order/);
  assert.match(styles, /\.bank-sort-control/);
  assert.match(styles, /\.bank-item-order/);
  assert.match(styles, /\.bank-group-toggle/);
  assert.match(styles, /\.featured-bank-grid/);
  assert.match(styles, /\.bank-source-summary/);
  assert.match(styles, /\.bank-request-page/);
  assert.match(styles, /\.bank-feature-toggle/);
  assert.match(styles, /\.share-link-result/);
  assert.match(styles, /\.incoming-share-modal/);
});

test("persists in-practice question corrections into sync and shared banks", async () => {
  const [page, localBank, styles] = await Promise.all([
    text("app/page.tsx"),
    text("app/lib/local-bank.ts"),
    text("app/globals.css"),
  ]);

  assert.match(page, /function QuestionCorrectionModal/);
  assert.match(page, /修订题目与标准答案/);
  assert.match(page, /显示并修订答案/);
  assert.match(page, /setAnswerVisible\] = useState\(creating \|\| question\.answer\.length === 0\)/);
  assert.match(page, /＋ 添加选项/);
  assert.match(page, /function insertQuestionAfterCurrent/);
  assert.match(page, /function deleteCurrentQuestion/);
  assert.match(page, /删除原题号/);
  assert.match(page, /本题及其作答、精选、笔记和斩题记录将删除/);
  assert.match(page, /在当前题后新增一道题/);
  assert.match(page, /原题解析（可选）/);
  assert.match(page, /questions: result\.questions/);
  assert.match(page, /请核对新答案再保存/);
  assert.match(page, /questions: replaceQuestion\(bank\.questions\)/);
  assert.match(page, /stampLearningRecord\(nextLedger, id, \{ progress: revisedResult \}\)/);
  assert.match(localBank, /questions: bank\.questions/);
  assert.match(styles, /\.question-edit-modal/);
  assert.match(styles, /\.answer-edit-mask/);
  assert.match(styles, /filter:blur\(7px\)/);
  assert.match(styles, /\.answer-revision-warning/);
  assert.match(styles, /\.question-type-edit-section/);
  assert.match(styles, /\.add-option-button/);
  assert.match(styles, /\.question-edit-modal\.editing \.option-edit-section>label/);
  assert.match(page, /rows=\{1\}/);
  assert.match(page, /录入解析/);
  assert.match(page, /explanationSource: "AI 生成解析 · 手动保存"/);
});

test("inserts a complete manual question and shifts the following continuous source numbers", async () => {
  const { insertQuestionAfter } = await loadQuestionEdit();
  const makeQuestion = (id, sourceNumber) => ({
    id, sourceNumber, category: "第一章", stem: id,
    options: [{ label: "A", text: "甲" }, { label: "B", text: "乙" }],
    answer: ["A"], multiple: false,
  });
  const draft = {
    ...makeQuestion("draft", "待自动编号"),
    stem: " 新增题干 ",
    options: [{ label: "A", text: " 选项甲 " }, { label: "B", text: "选项乙" }],
    answer: ["B"],
    explanation: " 可选解析 ",
    medicalQuestionType: "A2",
    questionType: "A",
  };
  const result = insertQuestionAfter(
    [makeQuestion("q11", "11"), makeQuestion("q12", "12"), makeQuestion("q13", "13")],
    "q11",
    draft,
    () => "manual-new",
  );

  assert.deepEqual(result.questions.map((question) => question.sourceNumber), ["11", "12", "13", "14"]);
  assert.equal(result.questions[1].id, "manual-new");
  assert.equal(result.questions[1].stem, "新增题干");
  assert.equal(result.questions[1].options[0].text, "选项甲");
  assert.deepEqual(result.questions[1].answer, ["B"]);
  assert.equal(result.questions[1].explanation, "可选解析");
  assert.equal(result.questions[1].answerSource, "manual");
});

test("deletes a question and closes the continuous source-number gap", async () => {
  const { deleteQuestionAndRenumber } = await loadQuestionEdit();
  const makeQuestion = (id, sourceNumber) => ({
    id, sourceNumber, category: "第一章", stem: id,
    options: [{ label: "A", text: "甲" }, { label: "B", text: "乙" }],
    answer: ["A"], multiple: false,
  });
  const result = deleteQuestionAndRenumber(
    [makeQuestion("q11", "11"), makeQuestion("q12", "12"), makeQuestion("q13", "13"), makeQuestion("appendix", "附1")],
    "q12",
  );

  assert.equal(result.deleted.id, "q12");
  assert.deepEqual(result.questions.map((question) => question.sourceNumber), ["11", "12", "附1"]);
  assert.throws(() => deleteQuestionAndRenumber([makeQuestion("only", "1")], "only"), /至少需要保留一道题/);
});

test("ships an isolated, responsive English learning demo", async () => {
  const [page, english, englishStore, englishPractice, styles, layout] = await Promise.all([
    text("app/page.tsx"),
    text("app/components/EnglishLearningView.tsx"),
    text("app/lib/english-test.ts"),
    text("app/lib/english-practice.ts"),
    text("app/globals.css"),
    text("app/layout.tsx"),
  ]);

  assert.match(page, /English Learning/);
  assert.match(page, /learningMode === "english"/);
  assert.match(page, /avecove-learning-mode/);
  assert.match(english, /CET-4 \/ CET-6/);
  assert.match(english, /National entrance exam/);
  assert.match(english, /IELTS/);
  assert.match(english, /TOEFL/);
  assert.match(english, /function ClozeExercise/);
  assert.match(english, /function MatchingExercise/);
  assert.match(english, /function TranslationExercise/);
  assert.match(english, /Submit listening answer/);
  assert.match(english, /All three answers are correct/);
  assert.match(english, /Compare reference/);
  assert.match(english, /function ImportedClozePractice/);
  assert.match(english, /function ImportedMatchingPractice/);
  assert.match(english, /Paragraph Matching · Answer Order/);
  assert.match(english, /The malformed OCR passage is hidden/);
  assert.match(english, /sanitizeEnglishPassage/);
  assert.match(english, /function ReadingExercise/);
  assert.match(english, /READING · PASSAGE A/);
  assert.doesNotMatch(english, /READING · PASSAGE 01/);
  assert.match(english, /function importedReadingLabel/);
  assert.match(english, /function ListeningExercise/);
  assert.match(english, /function WritingExercise/);
  assert.match(english, /AveCove Elapse/);
  assert.doesNotMatch(english, /<strong>Red Bean<\/strong>/);
  assert.match(english, /Click any English word for an instant meaning/);
  assert.match(english, /function InteractivePassage/);
  assert.match(english, /annotation-layer/);
  assert.match(english, /CLICK-TO-TRANSLATE/);
  assert.match(english, /Add to wordbook/);
  assert.match(english, /avecove-english-vocabulary-v1/);
  assert.match(english, /avecove-english-workspace-v1/);
  assert.match(english, /Your imported papers are still saved/);
  assert.match(english, /setStage\(storedStage \|\| items\[0\]\?\.stage \|\| "cet"\)/);
  assert.match(english, /Why B\?/);
  assert.match(english, /className="qr-detection-card"/);
  assert.match(english, /type="file" multiple/);
  assert.match(english, /Test Library/);
  assert.match(english, /const stageTests = tests\.filter/);
  assert.match(english, /setTask\("library"\)/);
  assert.match(english, /sidebarCollapsed/);
  assert.match(english, /PanelLeftClose/);
  assert.match(english, /href="\/custom-ai"/);
  assert.match(english, /Rename/);
  assert.match(english, /Reset practice record/);
  assert.match(english, /Respect copyright and protect privacy/);
  assert.match(englishPractice, /avecove-english-practice-v1/);
  assert.match(english, /format: "avecove-english-test-v1"/);
  assert.match(english, /extractEnglishTestFile/);
  assert.match(english, /hongdou-logo\.png/);
  assert.match(english, /openBlank === id/);
  assert.match(styles, /\.cloze-blank\.open:not\(\.answered\)/);
  assert.match(styles, /\.imported-cloze-card/);
  assert.match(styles, /\.test-library-grid/);
  assert.match(styles, /\.english-library-action-modal/);
  assert.match(styles, /\.english-shell\.sidebar-collapsed/);
  assert.match(styles, /\.imported-matching-practice/);
  assert.match(styles, /English PC\/Mac and iPad primary layout/);
  assert.match(styles, /iPhone and compact mobile layout/);
  assert.match(styles, /env\(safe-area-inset-bottom\)/);
  assert.match(layout, /viewportFit: "cover"/);
  assert.match(englishStore, /export async function renameEnglishTest/);
  assert.match(englishStore, /extension === "json"/);
});

test("uses AI to pair English source and answer papers with exam-aware structure", async () => {
  const [english, englishStore, route, styles] = await Promise.all([
    text("app/components/EnglishLearningView.tsx"),
    text("app/lib/english-test.ts"),
    text("app/api/import-english-ai/route.ts"),
    text("app/globals.css"),
  ]);
  const { buildEnglishImportPrompt, parseEnglishAiResponse } = await loadEnglishAiImport();
  const input = {
    sourceFileName: "2025.06六级真题第1套.pdf",
    sourceText: "Part III Reading Comprehension\\nSection A\\nCampus volunteers were 26 by an environmental project.",
    answerFileName: "2025.06英语六级解析第1套.pdf",
    answerText: "26. J) intrigued\\n语法判断：此处需要形容词。\\n语义判断：intrigued 符合语境。",
    usedOcr: true,
  };
  const prompt = buildEnglishImportPrompt(input);

  assert.match(prompt, /canonical token \[\[questionNumber\]\]/);
  assert.match(prompt, /Section A is kind=word-bank, questions 26-35/);
  assert.match(prompt, /Preserve paragraphs A-N/);
  assert.match(prompt, /Part III as 'Part ID'/);
  assert.match(prompt, /Never infer or guess an answer/);
  assert.match(prompt, /section\.directions field/);
  assert.match(prompt, /companion answer\/analysis file/);

  const parsed = parseEnglishAiResponse(JSON.stringify({
    name: "2025.06 CET-6",
    stage: "cet",
    examVariant: "CET-6",
    warnings: [],
    sections: [{
      kind: "word-bank",
      title: "Reading Section A",
      part: "Part III · Section A",
      directions: "Read the passage and select one word for each blank.",
      passage: "Campus volunteers were [[26]] by an environmental project.",
      questions: [{
        number: "26",
        stem: "Blank 26",
        options: [{ label: "J", text: "intrigued" }, { label: "K", text: "isolated" }],
        answer: "J",
        explanation: "The analysis explicitly identifies intrigued.",
      }],
    }],
  }), input);

  assert.equal(parsed.aiImported, true);
  assert.equal(parsed.answerSourceName, input.answerFileName);
  assert.equal(parsed.sections[0].directions, "Read the passage and select one word for each blank.");
  assert.equal(parsed.sections[0].passage, "Campus volunteers were [[26]] by an environmental project.");
  assert.equal(parsed.sections[0].questions[0].answer, "J");
  assert.match(route, /buildEnglishImportPrompt/);
  assert.match(route, /loadRequestAiConfig\(request\)/);
  assert.doesNotMatch(route, /personalAi/);
  assert.match(english, /Add the answer or analysis file\?/);
  assert.match(english, /No duplicate test/);
  assert.match(english, /replaceEnglishTestContent/);
  assert.match(english, /section\.kind === "cloze" \|\| section\.kind === "word-bank"/);
  assert.match(english, /hasCanonicalBlanks/);
  assert.match(english, /function DirectionsPanel/);
  assert.match(englishStore, /export async function extractEnglishSourceFile/);
  assert.match(englishStore, /export async function replaceEnglishTestContent/);
  assert.match(styles, /\.english-directions/);
  assert.match(styles, /\.english-answer-companion/);
});

test("syncs imported libraries and practice records with system theme and iPad-safe ink", async () => {
  const [page, route, localBank, englishStore, englishPractice, englishView, styles] = await Promise.all([
    text("app/page.tsx"),
    text("app/api/sync/route.ts"),
    text("app/lib/local-bank.ts"),
    text("app/lib/english-test.ts"),
    text("app/lib/english-practice.ts"),
    text("app/components/EnglishLearningView.tsx"),
    text("app/globals.css"),
  ]);

  assert.match(page, /questionBanks: questionBanksBundle/);
  assert.match(page, /englishPractice: exportEnglishPracticeSyncBundle/);
  assert.match(page, /matchMedia\("\(prefers-color-scheme: dark\)"\)/);
  assert.match(page, /themeMode: "system"/);
  assert.match(route, /"questionBanks", "englishTests", "englishPractice"/);
  assert.match(await text("app/lib/sync-transfer.ts"), /24_000_000/);
  assert.match(localBank, /exportQuestionBankSyncBundle/);
  assert.match(localBank, /mergeQuestionBankSyncBundle/);
  assert.match(englishStore, /exportEnglishTestSyncBundle/);
  assert.match(englishStore, /mergeEnglishTestSyncBundle/);
  assert.match(englishPractice, /exportEnglishPracticeSyncBundle/);
  assert.match(englishPractice, /mergeEnglishPracticeSyncBundle/);
  assert.match(englishView, /event\.pointerType === "touch"/);
  assert.match(styles, /\.annotation-layer\.active\{touch-action:pan-y pinch-zoom/);
  assert.match(styles, /\.top-actions \.profile\{display:grid!important/);
  assert.match(styles, /\.english-product\.dark/);
});

test("keeps published Pavilion snapshots when a private bank is deleted", async () => {
  const [page, localBank, pavilionRoute, documentWorkbench, aiSource] = await Promise.all([
    text("app/page.tsx"),
    text("app/lib/local-bank.ts"),
    text("app/api/pavilion/route.ts"),
    text("app/components/DocumentImportWorkbench.tsx"),
    text("app/lib/ai-source-export.ts"),
  ]);
  const privateDelete = localBank.slice(localBank.indexOf("export async function deleteQuestionBank"), localBank.indexOf("export async function clearActiveBank"));
  assert.match(privateDelete, /store\.delete\(bankKey\(id\)\)/);
  assert.doesNotMatch(privateDelete, /PAVILION_KEY_PREFIX|\/api\/pavilion/);
  assert.match(pavilionRoute, /payload JSONB NOT NULL/);
  assert.match(pavilionRoute, /JSON\.stringify\(payload\)/);
  assert.match(pavilionRoute, /DELETE FROM pavilion_question_banks WHERE id = \$1 AND user_id = \$2/);
  assert.match(page, /藏经阁已发布的公开副本保持独立/);
  assert.match(documentWorkbench, /questions\.slice\(0, 3\)/);
  assert.match(documentWorkbench, /downloadAiSourcePackage/);
  assert.match(documentWorkbench, /AI_SOURCE_CONVERSION_PROMPT/);
  assert.match(page, /复制提示词/);
  assert.match(aiSource, /hongdou-question-bank/);
});

test("shows original exam numbers without changing answer-sheet numbering", async () => {
  const { batchOriginalQuestionNumber } = await loadBatchAnswer();
  assert.equal(batchOriginalQuestionNumber("1"), "01");
  assert.equal(batchOriginalQuestionNumber(" 001 "), "001");
  assert.equal(batchOriginalQuestionNumber("04-117"), "04-117");
  assert.equal(batchOriginalQuestionNumber(""), "");
  const page = await text("app/page.tsx");
  assert.match(page, /lockedQuestions\.map\(\(question, index\) => \[question\.id, index \+ 1\]\)/);
  assert.match(page, /className="batch-original-number">\/\{originalNumber\}/);
  assert.match(page, /lockedQuestions\[answerSheetIndex\]/);
});

test("keeps all bank descriptions expandable and exposes AI source export after parsing", async () => {
  const [page, css, guide, workbench, fileImport] = await Promise.all([
    text("app/page.tsx"), text("app/globals.css"), text("app/components/FlashcardGuide.tsx"),
    text("app/components/DocumentImportWorkbench.tsx"), text("app/lib/file-import.ts"),
  ]);
  assert.match(page, /bank\.description && <section className="bank-description"><details><summary>/);
  assert.match(css, /details\[open\]\+\.bank-description-preview\{display:none\}/);
  assert.match(guide, /准备资料[\s\S]*生成闪卡[\s\S]*核对并导入/);
  assert.match(workbench, /setExtractedText\(result\.extractedText\)/);
  assert.match(workbench, /setExtractedText\(caught\.extractedText\)/);
  assert.match(fileImport, /rawLength: text\.length, extractedText: text/);
});

test("exports an external-AI source package without pretending it is already an importable bank", async () => {
  const source = await text("app/lib/ai-source-export.ts");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { createAiSourcePackage } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const packageData = createAiSourcePackage("习题.docx", "1. 题干\nA. 甲\nB. 乙");
  assert.equal(packageData.format, "elapse-ai-source");
  assert.equal(packageData.outputTemplate.format, "hongdou-question-bank");
  assert.equal(packageData.outputTemplate.bank.name, "习题");
  assert.equal(packageData.extractedText, "1. 题干\nA. 甲\nB. 乙");
  assert.equal(packageData.outputTemplate.bank.questions.length, 3);
  assert.equal(packageData.outputTemplate.bank.id,undefined);
  assert.deepEqual(packageData.outputTemplate.bank.questions.map(q=>q.answer),[["B"],["A","C"],[]]);
  assert.equal(packageData.outputTemplate.bank.questions.filter(q=>q.explanation.trim()).length,2);
  assert.equal(packageData.outputTemplate.bank.questions[2].answerPending,true);
  assert.equal(packageData.outputTemplate.bank.questions[2].explanation,"");
  assert.match(packageData.instruction,/e→explanation/);
  assert.match(packageData.instruction,/题目顶层 explanation/);
  assert.equal(packageData.outputTemplate.counts.withExplanation,2);
});

test("keeps sync quiet and gives iPhone separate answer confirmation, next navigation, and drawer closing", async () => {
  const [page, localBank, englishStore, styles] = await Promise.all([
    text("app/page.tsx"),
    text("app/lib/local-bank.ts"),
    text("app/lib/english-test.ts"),
    text("app/globals.css"),
  ]);

  assert.match(page, /syncInFlightRef/);
  assert.match(page, /syncInFlightRef.current = true;\s*setManualSyncing\(true\)/);
  assert.match(await text("app/components/SyncStatusNotice.tsx"), /aria-label="立即手动同步"/);
  assert.match(page, /mobile-submit-bar/);
  assert.match(page, /确认答案/);
  assert.match(page, /className="mobile-next"/);
  assert.doesNotMatch(page, /submitted \? <button className="mobile-next"/);
  assert.match(page, /aria-label="关闭学习区"/);
  assert.match(localBank, /current\.updatedAt >= candidate\.updatedAt/);
  assert.match(localBank, /activeBankId !== localActiveBankId/);
  assert.match(englishStore, /current\.updatedAt >= test\.updatedAt/);
  assert.match(styles, /\.sync-caption-row/);
  assert.match(styles, /\.mobile-submit-bar/);
  assert.match(styles, /\.quiz-bottom \.mobile-next/);
  assert.match(styles, /\.drawer-close\{position:fixed/);
  assert.match(styles, /env\(safe-area-inset-bottom\)/);
  assert.match(styles, /touch-action:manipulation/);
});

test("primary AI explanation never sees the answer key, past choices or old explanation", async () => {
  const source = await text("app/lib/ai-explanation.ts");
  const output = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { independentQuestionContext, buildIndependentExplanation, copyableQuestionText } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  const q = { stem: "例题不包括哪项", sharedStem: "病例信息", medicalQuestionType: "X", multiple: true, options: [{ label: "C", text: "丙" }, { label: "A", text: "甲", note: "PRIVATE_OPTION_NOTE" }, { label: "B", text: "乙" }], answer: ["OLD_ANSWER"], draftAnswer: ["OLD_SELECTION"], explanation: "OLD_EXPLANATION", answerSource: "OLD_SOURCE", notes: "PRIVATE_NOTE", images: [{ dataUrl: "PRIVATE_IMAGE" }] };
  const safe = independentQuestionContext(q);
  const blind = buildIndependentExplanation(q);
  for (const secret of ["OLD_ANSWER","OLD_SELECTION","OLD_EXPLANATION","OLD_SOURCE","PRIVATE_NOTE","PRIVATE_IMAGE","PRIVATE_OPTION_NOTE"]) {
    assert.doesNotMatch(JSON.stringify(safe), new RegExp(secret));
    assert.doesNotMatch(blind.prompt, new RegExp(secret));
    assert.doesNotMatch(copyableQuestionText(q), new RegExp(secret));
  }
  assert.match(blind.prompt, /共用题干：病例信息/);
  assert.match(blind.prompt, /原题：例题不包括哪项/);
  assert.match(blind.prompt, /A\. 甲\nB\. 乙\nC\. 丙/);
  assert.match(blind.prompt, /本题包含图像/);
  assert.match(blind.prompt, /直接记忆题/);
  assert.match(blind.prompt, /英文术语或缩写、专有名词/);
  assert.match(copyableQuestionText(q), /共用题干：病例信息\n题目：例题不包括哪项\nA\. 甲\nB\. 乙/);
  assert.match(blind.systemPrompt, /独立作答/);
  assert.equal(buildIndependentExplanation({ ...q, answer: ["OTHER_KEY"], explanation: "OTHER_EXPLANATION" }).prompt, blind.prompt);
  assert.doesNotMatch(buildIndependentExplanation(q, "companion").prompt, /OLD_ANSWER/);
  const page = await text("app/page.tsx"), route = await text("app/api/explain/route.ts");
  assert.match(page, /JSON.stringify\(\{ question: independentQuestionContext\(current\), mode \}\)/);
  assert.match(route, /const prompt = independent \? independent.prompt/);
});

test("keeps imported explanations separate and upgrades AI-assisted notes to searchable Markdown", async () => {
  const [page, explainRoute, medicalImport, styles] = await Promise.all([
    text("app/page.tsx"),
    text("app/api/explain/route.ts"),
    text("app/lib/medical-ai-import.ts"),
    text("app/globals.css"),
  ]);

  assert.match(page, /className="source-explanation"/);
  assert.match(page, /原题解析（可选）/);
  assert.match(page, /current\.answerSource/);
  assert.match(page, /写入笔记/);
  assert.match(page, /Markdown 编辑/);
  assert.match(page, /function MarkdownNotePreview/);
  assert.match(page, /parseNoteTags/);
  assert.match(page, /搜索题目、来源、笔记正文或标签/);
  assert.match(page, /参考框架：第十版 人卫教材/);
  assert.match(explainRoute, /人民卫生出版社第十版医学教材/);
  assert.match(explainRoute, /不得伪造教材引文、页码、章节/);
  assert.match(explainRoute, /原资料解析/);
  assert.match(explainRoute, /maxTokens: 2_400/);
  assert.match(explainRoute, /只输出可直接展示给学习者的最终解析正文/);
  assert.match(page, /可点击重新生成/);
  assert.match(medicalImport, /必须忠实提取并整理该题对应的原文解析/);
  assert.match(styles, /\.source-explanation/);
  assert.match(styles, /\.markdown-note-preview/);
  assert.match(styles, /\.notes-tag-filter/);
});

test("merges per-question practice records across devices without stale overwrites", async () => {
  const { learningRecordsEqual, mergeLearningRecords, stampLearningRecord } = await loadRecordSync();
  const ipadLedger = stampLearningRecord({}, "q-ipad", { progress: "wrong", favorite: true, favoriteStars: 3, note: "复盘重点", killed: true }, 200);
  const macLedger = stampLearningRecord({}, "q-mac", { progress: "correct" }, 300);
  const merged = mergeLearningRecords(
    { progress: { "q-ipad": "wrong" }, favorites: ["q-ipad"], notes: { "q-ipad": "复盘重点" }, ledger: ipadLedger },
    { progress: { "q-mac": "correct" }, favorites: [], notes: {}, ledger: macLedger },
  );

  assert.deepEqual(merged.progress, { "q-ipad": "wrong", "q-mac": "correct" });
  assert.deepEqual(merged.favorites, ["q-ipad"]);
  assert.deepEqual(merged.favoriteStars, { "q-ipad": 3 });
  assert.deepEqual(merged.notes, { "q-ipad": "复盘重点" });
  assert.deepEqual(merged.killed, ["q-ipad"]);
  assert.equal(learningRecordsEqual(merged, { ...merged, favorites: [...merged.favorites].reverse() }), true);

  const resetLedger = stampLearningRecord(merged.ledger, "q-ipad", { progress: null, favorite: false, favoriteStars: 0, note: null, killed: false }, 500);
  const afterReset = mergeLearningRecords(merged, { ledger: resetLedger });
  assert.deepEqual(afterReset.progress, { "q-mac": "correct" });
  assert.deepEqual(afterReset.favorites, []);
  assert.deepEqual(afterReset.favoriteStars, {});
  assert.deepEqual(afterReset.notes, {});
  assert.deepEqual(afterReset.killed, []);
  assert.equal(learningRecordsEqual(merged, afterReset), false);
});

test("locks the earliest 306 result while allowing current mastery to improve", async () => {
  const { mergeLearningRecords, normalizeLearningRecords, stampLearningRecord } = await loadRecordSync();
  const firstAttempt = stampLearningRecord({}, "q-306", { progress: "wrong", firstProgress: "wrong" }, 100);
  const reviewed = stampLearningRecord(firstAttempt, "q-306", { progress: "correct", firstProgress: "correct" }, 200);
  const local = normalizeLearningRecords({ ledger: reviewed });

  assert.equal(local.progress["q-306"], "correct");
  assert.equal(local.firstProgress["q-306"], "wrong");

  const otherDevice = stampLearningRecord({}, "q-306", { progress: "correct", firstProgress: "correct" }, 150);
  const merged = mergeLearningRecords(local, { ledger: otherDevice });
  assert.equal(merged.progress["q-306"], "correct");
  assert.equal(merged.firstProgress["q-306"], "wrong");
});

test("ships bounded random sessions, boundary reminders, and one-second toast dismissal", async () => {
  const [page, syncRoute, db] = await Promise.all([
    text("app/page.tsx"),
    text("app/api/sync/route.ts"),
    text("app/lib/server/db.ts"),
  ]);

  assert.match(page, /千里之行，始于足下/);
  assert.match(page, /完结撒花/);
  assert.match(page, /返回上一题时显示答案/);
  assert.match(page, /首次作答得分/);
  assert.match(page, /questionOrder: "random" \}, 20/);
  assert.match(page, /shuffleOptions: true \}, 100/);
  assert.match(page, /window\.setTimeout\(\(\) => closeRef\.current\(\), 1_000\)/);
  assert.doesNotMatch(page, /setTimeout\(\(\) => setToast\(""\)/);
  assert.match(syncRoute, /pg_advisory_xact_lock/);
  assert.match(syncRoute, /mergeLearningRecords/);
  assert.match(syncRoute, /recordLedger/);
  assert.match(db, /export async function withTransaction/);
});

test("ships blind review and answer-first memorization only in practice settings", async () => {
  const [page, styles] = await Promise.all([
    text("app/page.tsx"),
    text("app/globals.css"),
  ]);
  const homeView = page.slice(page.indexOf("function HomeView"), page.indexOf("function QuestionBankPage"));
  const settingsModal = page.slice(page.indexOf("function SettingsModal"), page.indexOf("function SwitchRow"));

  assert.match(page, /type StudyMode = "standard" \| "blind" \| "memorize"/);
  assert.match(settingsModal, /<strong>盲刷<\/strong>/);
  assert.match(settingsModal, /<strong>背题<\/strong>/);
  assert.doesNotMatch(settingsModal, /study-mode-note/);
  assert.doesNotMatch(homeView, /<strong>盲刷<\/strong>|<strong>背题<\/strong>/);
  assert.match(page, /sessionStudyMode === "blind"/);
  assert.match(page, /setSelected\(memorizing \? \[\.\.\.\(target\?\.answer \?\? \[\]\)\]/);
  assert.match(page, /sessionStudyMode === "standard" && \(advanceAfterCorrect \|\| settings\.autoNext\) && result === "correct"/);
  assert.match(page, /背题模式不会计入对错记录/);
  assert.match(page, /className="blind-check-action"/);
  assert.match(page, /answerSelections=\{displayedAnswerSelections\}/);
  assert.match(styles, /\.study-mode-grid/);
  assert.match(styles, /\.blind-check-action/);
  assert.match(styles, /\.number-grid button\.done/);
});

test("supports grouped medical questions and synchronized slash-skipping", async () => {
  const [page, styles, parser, medicalImport, recordSync, forgeParser] = await Promise.all([
    text("app/page.tsx"),
    text("app/globals.css"),
    text("app/lib/question-parser.ts"),
    text("app/lib/medical-ai-import.ts"),
    text("app/lib/record-sync.ts"),
    text("forge/src/elapse_forge/parser.py"),
  ]);

  assert.match(parser, /medicalQuestionType\?: MedicalQuestionType/);
  assert.match(parser, /sharedStemGroup\?: string/);
  assert.match(page, /className=\{`question-kill-trigger/);
  assert.match(page, /function parseKillNumberSpec/);
  assert.match(page, /className="shared-medical-stem"/);
  assert.match(page, /className="linked-question-group"/);
  assert.match(page, /className="sheet-slash">／/);
  assert.match(styles, /\.number-grid button\.killed/);
  assert.match(recordSync, /killed\?: TimedValue<boolean>/);
  assert.match(medicalImport, /A1、A2、A3、A4、B1、C、X/);
  assert.match(medicalImport, /全书所有题目之后统一出现的总答案表/);
  assert.match(forgeParser, /题共用\(题干\|备选答案\)/);
});

test("offers five-subject filtering only for modern Western Medicine 306 banks", async () => {
  const [page, styles] = await Promise.all([
    text("app/page.tsx"),
    text("app/globals.css"),
  ]);
  const settingsModal = page.slice(page.indexOf("function SettingsModal"), page.indexOf("function SwitchRow"));

  assert.match(page, /western306Subject: Western306SubjectScope/);
  assert.match(page, /western306SubjectForQuestion\(question\) === active\.western306Subject/);
  assert.match(settingsModal, /西综 306 · 只练某一科/);
  assert.doesNotMatch(settingsModal, /western306-subject-note/);
  assert.match(settingsModal, /showWestern306Subjects &&/);
  assert.match(styles, /\.western306-subject-grid/);
});

test("ships the current practice and library experience on the restrained Spatial Bento interface", async () => {
  const [page, styles, packageJson, readme, readmeZh, nextConfig, dockerfile] = await Promise.all([
    text("app/page.tsx"),
    text("app/globals.css"),
    text("package.json"),
    text("README.md"),
    text("README-zh.md"),
    text("next.config.ts"),
    text("Dockerfile"),
  ]);

  assert.equal(JSON.parse(packageJson).version, "2.7.6.11");
  assert.match(readme, /## Product map/);
  assert.match(readmeZh, /## 产品地图/);
  assert.match(page, /className="home-bento"/);
  assert.match(page, /className="hero-card bento-hero"/);
  assert.match(page, /className="bento-progress-card"/);
  assert.match(page, /className="bento-library-card"/);
  assert.match(page, /className="bank-card-progress"/);
  assert.match(page, /className="import-stage-strip"/);
  assert.match(page, /className="import-workbench-grid"/);
  assert.match(page, /onClick=\{on306\}/);
  assert.match(styles, /\.home-bento\{[^}]*grid-template-columns:repeat\(12/);
  assert.match(styles, /@media\(min-width:1121px\) and \(max-width:1400px\)\{[\s\S]*?\.bento-practice,\.bento-library-card\{grid-column:1\/-1\}/);
  assert.match(styles, /\.bento-practice \.mode-grid\{grid-template-columns:repeat\(2,minmax\(280px,1fr\)\)\}/);
  assert.match(styles, /\.bank-card-progress/);
  assert.match(styles, /\.spatial-import-modal/);
  assert.match(styles, /font-variant-numeric:tabular-nums lining-nums/);
  assert.match(styles, /@media\(prefers-reduced-motion:reduce\)/);
  assert.match(packageJson, /next build --webpack/);
  assert.match(nextConfig, /webpackMemoryOptimizations: true/);
  assert.match(dockerfile, /NODE_OPTIONS=--max-old-space-size=768/);
  assert.doesNotMatch(packageJson, /framer-motion|tailwind/);
});

test("reimports a portable English Test Library share file", async () => {
  const { extractEnglishTestFile } = await loadEnglishParser();
  const shared = {
    format: "avecove-english-test-v1",
    test: {
      name: "Shared CET reading",
      stage: "cet",
      examVariant: "CET-6",
      usedOcr: false,
      sections: [{ id: "reading-a", kind: "reading", title: "Text 1", passage: "A short passage.", questions: [] }],
    },
  };
  const parsed = await extractEnglishTestFile(new File([JSON.stringify(shared)], "shared.avecove-english.json", { type: "application/json" }), () => {});

  assert.equal(parsed.name, "Shared CET reading");
  assert.equal(parsed.examVariant, "CET-6");
  assert.equal(parsed.sourceFormat, "json");
  assert.equal(parsed.sections[0].kind, "reading");
});

test("classifies the current postgraduate English I paper structure", async () => {
  const { parseEnglishTestText, sanitizeEnglishPassage } = await loadEnglishParser();
  const sample = `2025年全国硕士研究生招生考试英语（一）真题
Section I Use of English
Directions: Read the text. The city is 1 to storms and 2 below the sea.
1 [A] alien [B] prone [C] late [D] quiet
2 [A] briefly [B] loudly [C] gradually [D] rarely
Section II Reading Comprehension
Part A
Text 1
The passage explains a research result.
21.What is the main idea?
[A] One [B] Two [C] Three [D] Four
Part B
Directions: For Questions 41-45, choose paragraphs A-G. Paragraph F and G have been placed.
[A] Paragraph alpha.
[B] Paragraph beta.
[C] Paragraph gamma.
[D] Paragraph delta.
[E] Paragraph epsilon.
[F] Paragraph fixed one.
[G] Paragraph fixed two.
Section III Translation
Directions: Translate the underlined segments.
(46) Citizen science creates wider participation.
Section IV Writing
Part A
51. Directions: Reply to your classmate.
Part B
52. Directions: Describe the chart.
2025年英语（一）真题解析
Section I Use of English
1.【答案】B
【解析】The context requires the phrase prone to.
2.【答案】C
【解析】The adverb describes a slow change.
21.【答案】D
【解析】The final option summarizes the passage.
41.【答案】A
42.【答案】B
43.【答案】C
44.【答案】D
45.【答案】E`;
  const parsed = parseEnglishTestText(sample, "2025-postgraduate-english-I.pdf");

  assert.equal(parsed.stage, "postgraduate");
  assert.deepEqual(parsed.sections.map((section) => section.kind), ["cloze", "reading", "matching", "translation", "writing", "writing"]);
  assert.equal(parsed.sections[0].questions.length, 2);
  assert.doesNotMatch(parsed.sections[0].passage, /Directions?:/i);
  assert.match(parsed.sections[0].passage, /The city is 1 to storms/);
  parsed.sections.filter((section) => section.kind !== "writing").forEach((section) => assert.doesNotMatch(section.passage, /Directions?:/i));
  assert.equal(parsed.sections[0].questions[0].answer, "B");
  assert.match(parsed.sections[0].questions[0].explanation, /prone to/);
  assert.equal(parsed.sections[1].questions[0].number, "21");
  assert.equal(parsed.sections[2].questions.length, 5);
  assert.deepEqual(parsed.sections[2].questions[0].options.map((option) => option.label), ["A", "B", "C", "D", "E"]);
  assert.equal(parsed.sections[3].questions[0].number, "46");
  assert.doesNotMatch(parsed.sections.at(-1).passage, /【答案】/);
  assert.equal(sanitizeEnglishPassage("Directions: Read the following text. Choose the best word and mark A, B, C or D on ANSWER SHEET 1. (10 points) Located below the sea."), "Located below the sea.");
});

test("classifies the current CET-6 writing, listening, reading, and translation structure", async () => {
  const { parseEnglishTestText } = await loadEnglishParser();
  const sample = `2025年6月六级真题
Part I Writing
Write an essay about career preparation.
Part II Listening Comprehension
Section A
Conversation One
M: A computer needs repair. [1]
1. What did the woman do?
A) She waited.
B) She left.
C) She called the company.
D) She repaired it.
解析：故选C
Part III Reading Comprehension
Section A
Campus volunteers were [26] by an environmental project.
A) aesthetic B) chronic C) emissions D) intrigued E) outlet
答案详解
26. D) intrigued
Section B
A) Libraries connect neighbours. [36]
B) Libraries provide free courses. [37]
答案详解
36. 题干译文 People build connections in libraries. 答案解析 A.
37. 题干译文 Libraries offer learning opportunities. 答案解析 B.
Section C
Passage One
Attendance reflects wider social problems.
46. What does chronic absence indicate?
A) A minor issue.
B) Wider hardship.
C) Better instruction.
D) More holidays.
解析：故选B
Part IV Translation
请将以下关于中国天宫空间站的段落译成英语。`;
  const parsed = parseEnglishTestText(sample, "2025.06-CET6.pdf");

  assert.equal(parsed.stage, "cet");
  assert.equal(parsed.examVariant, "CET-6");
  assert.deepEqual(parsed.sections.map((section) => section.kind), ["writing", "listening", "word-bank", "long-reading", "reading", "translation"]);
  assert.equal(parsed.sections[1].questions[0].answer, "C");
  assert.equal(parsed.sections[2].questions.length, 10);
  assert.equal(parsed.sections[2].questions[0].number, "26");
  assert.equal(parsed.sections[2].questions[0].answer, "D");
  assert.deepEqual(parsed.sections[2].questions[0].options.map((option) => option.label), ["A", "B", "C", "D", "E"]);
  assert.equal(parsed.sections[3].questions.length, 10);
  assert.equal(parsed.sections[3].questions[0].answer, "A");
  assert.doesNotMatch(parsed.sections[3].questions[0].stem, /^题干译文/);
  assert.equal(parsed.sections[4].questions[0].number, "46");
  assert.equal(parsed.sections[4].questions[0].answer, "B");
  assert.match(parsed.sections[5].title, /Chinese to English/);
});

test("gates every user AI route on the verified account and never falls back to the legacy key", async () => {
  const [page, personalPage, accountStore, accountRoute, auth, login, providers, schema, migration, ...routes] = await Promise.all([
    text("app/page.tsx"),
    text("app/custom-ai/page.tsx"),
    text("app/lib/server/account-ai.ts"),
    text("app/api/account/ai/route.ts"),
    text("app/lib/server/auth.ts"),
    text("app/api/auth/session/route.ts"),
    text("app/lib/server/ai-providers.ts"),
    text("db/init.sql"),
    text("db/sync-v3.sql"),
    ...["explain", "import-ai", "import-answers", "import-english-ai"].map(route => text(`app/api/${route}/route.ts`)),
  ]);
  assert.doesNotMatch(personalPage, /localStorage|adminKey/);
  assert.match(personalPage, /不需要管理员批准/);
  assert.match(personalPage, /保存到当前账号/);
  assert.match(page, /x-elapse-account-id/);
  assert.doesNotMatch(page, /readPersonalAiConfig|personalAi:/);
  assert.match(accountStore, /x-elapse-account-id/);
  assert.match(accountStore, /x-elapse-ai-scope/);
  assert.match(accountStore, /users\.email = settings\.verified_email/);
  assert.match(accountStore, /encryptSecret\(config\.apiKey\)/);
  assert.doesNotMatch(accountRoute, /apiKeyCipher|decryptSecret/);
  assert.match(auth, /session\?\.emailVerified !== true/);
  assert.match(login, /consumeEmailCode/);
  assert.match(login, /COALESCE\(users\.email, EXCLUDED\.email\)/);
  for (const sql of [schema, migration]) {
    assert.match(sql, /CREATE TABLE IF NOT EXISTS user_ai_settings/);
    assert.match(sql, /PRIMARY KEY \(user_id, verified_email\)/);
  }
  for (const route of routes) {
    assert.match(route, /loadRequestAiConfig\(request\)/);
    assert.doesNotMatch(route, /loadLegacyAdminAiConfig|loadActiveAiConfig|personalAi:|resolvePersonalAiConfig/);
  }
  assert.match(providers, /resolvePersonalAiConfig/);
  assert.match(providers, /publicAiErrorMessage/);
  assert.match(providers, /readProviderPayload/);
  assert.match(providers, /provider\.id === "custom"/);
  assert.match(routes[0], /45_000/);
});

test("option markers share double-click exclusion logic and preserve other selected answers", async () => {
  const [page, extras, styles] = await Promise.all([text("app/page.tsx"), text("app/components/PracticeExtras.tsx"), text("app/globals.css")]);
  assert.ok(extras.indexOf('className="option-exclude-toggle"') < extras.indexOf('className="option-annotation-toggle"'));
  assert.match(extras, /aria-pressed=\{excluded\}/);
  assert.match(styles, /\.option-choice-row>\.answer-option\{grid-area:1\/1\/2\/-1;[^}]*padding-inline-end:var\(--option-tools-space\)/);
  assert.match(styles, /\.option-choice-actions\{grid-area:1\/2;z-index:1/);
  assert.match(page, /onExclude=\{\(\) => props\.onExcludeOption\(option\.label\)\}/);
  const handler = page.slice(page.indexOf("  function toggleExcludedOption("), page.indexOf("  function finishMockExam("));
  const fixture = `export function run({ selected, excluded, beforeClick, isolatedReviewSession = false }) {
    const current = {id:"q"}, submitted = false;
    let state = { q: excluded }, standard = {q:selected}, review = {q:selected};
    const setSelected = next => { selected = next; };
    const setAnswerSelections = fn => { standard = fn(standard); };
    const setReviewSelections = fn => { review = fn(review); };
    const setExcludedOptions = fn => { state = fn(state); };
    ${handler}
    toggleExcludedOption("B", beforeClick);
    return { selected, excluded: state.q, saved: (isolatedReviewSession ? review : standard).q };
  }`;
  const output = ts.transpileModule(fixture, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { run } = await import(`data:text/javascript;base64,${Buffer.from(output).toString("base64")}`);
  assert.deepEqual(run({ selected: ["A", "B"], excluded: [] }), { selected: ["A"], excluded: ["B"], saved: ["A"] });
  assert.deepEqual(run({ selected: ["B"], excluded: [], beforeClick: { selected: ["A"], excluded: false } }), { selected: ["A"], excluded: ["B"], saved: ["A"] });
  assert.deepEqual(run({ selected: ["B"], excluded: [], beforeClick: { selected: ["A"], excluded: true }, isolatedReviewSession: true }), { selected: ["A"], excluded: [], saved: ["A"] });
});

test("keeps touch practice controls, in-quiz search, and reusable note tags discoverable", async () => {
  const [page, styles, annotations] = await Promise.all([text("app/page.tsx"), text("app/globals.css"), text("app/lib/note-annotations.ts")]);

  assert.match(page, /onDoubleClick=.*onExcludeOption/);
  assert.match(page, /单击选择或取消 · 双击排除干扰项/);
  assert.match(page, /tablet-quiz-action.*exam-submit-floating/);
  assert.doesNotMatch(page, /question-previous-top/);
  assert.match(page, /returnToQuiz=\{view === "quiz"/);
  assert.match(page, /<strong>返回练习<\/strong>/);
  assert.match(page, /已存标签/);
  assert.match(page, /Markdown 显示效果/);
  assert.match(styles, /pointer:coarse/);
  assert.doesNotMatch(styles, /\.question-previous-top/);
  assert.match(styles, /answer-option\.excluded/);
  assert.match(styles, /note-preview-compact/);
  assert.match(page, /className="bank-answer-badge"/);
  assert.doesNotMatch(page, /className="bank-answer-pending"/);
  assert.match(page, /className="sheet-answer-missing"/);
  assert.match(page, /className="sheet-annotation"/);
  assert.match(page, /<NotebookPen className="sheet-note"/);
  assert.match(page, /onClick=\{\(\) => exportBankNotes\(bank\)\}><Printer/);
  assert.doesNotMatch(page, /请选择一个最符合题意的答案/);
  assert.match(annotations, /选项 \[A-G\] 批注/);
  assert.match(page, /commentThreadId\(activeBankId, current\.id\)/);
  assert.match(page, /当前题库独立讨论/);
  assert.match(page, /同学讨论/);
});

test("ships shared data, moderation, branding, and deployment material", async () => {
  const requiredFiles = [
    "public/hongdou-logo.png",
    "public/hongdou-share.png",
    "Dockerfile",
    "docker-compose.yml",
    "Caddyfile",
    ".env.example",
    "COPYRIGHT.md",
    "TERMS.md",
    "QUESTION_SOURCES.md",
    "SECURITY.md",
    "db/init.sql",
    "app/api/sync/route.ts",
    "app/api/comments/route.ts",
    "app/api/admin/comments/route.ts",
    "app/api/admin/ai-config/route.ts",
    "app/api/import-ai/route.ts",
    "app/api/import-english-ai/route.ts",
    "app/admin/page.tsx",
    "app/admin/ai/page.tsx",
    "app/custom-ai/page.tsx",
    "app/lib/server/ai-providers.ts",
    "app/lib/ai-catalog.ts",
    "app/lib/server/secrets.ts",
    "scripts/backup.sh",
    "scripts/restore.sh",
    ".github/workflows/ci.yml",
    ".github/workflows/deploy.yml",
    "docs/部署与上线指南.md",
    "docs/上线检查清单.md",
    "docs/数据与隐私说明.md",
    "README-zh.md",
  ];

  await Promise.all(requiredFiles.map((path) => access(new URL(path, root))));

  const [compose, caddy, exampleEnv, guide, schema, readme, readmeZh, terms] = await Promise.all([
    text("docker-compose.yml"),
    text("Caddyfile"),
    text(".env.example"),
    text("docs/部署与上线指南.md"),
    text("db/init.sql"),
    text("README.md"),
    text("README-zh.md"),
    text("TERMS.md"),
  ]);

  assert.match(compose, /env_file:\s*\.env/);
  assert.match(compose, /127\.0\.0\.1:3011:3000/);
  assert.match(compose, /profiles: \["caddy"\]/);
  assert.match(compose, /postgres:16-alpine/);
  assert.match(exampleEnv, /OPENAI_API_KEY/);
  assert.match(exampleEnv, /CONFIG_ENCRYPTION_KEY/);
  assert.match(exampleEnv, /SYNC_SECRET/);
  assert.match(exampleEnv, /SMTP_HOST=smtp\.qq\.com/);
  assert.match(exampleEnv, /SMTP_PASS=replace-with-qq-mail-smtp-authorization-code/);
  assert.match(caddy, /reverse_proxy/);
  assert.match(guide, /Docker/);
  assert.match(guide, /HTTPS/);
  assert.match(guide, /GitHub/);
  assert.match(readme, /href="README-zh\.md">简体中文/);
  assert.match(readme, /## Production deployment with Docker and Caddy/);
  assert.match(readmeZh, /href="README\.md">English/);
  assert.match(readmeZh, /## Docker 与 Caddy 公网部署/);
  assert.match(readme, /disclaimer and responsible-use terms/);
  assert.match(readmeZh, /免责声明与使用协议/);
  assert.match(terms, /内容权利保证与版权保护/);
  assert.match(terms, /不排除或限制依法不得排除的责任/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS learning_states/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS comment_reports/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS app_settings/);
});

test("fills missing answers in deterministic ten-question batches", async () => {
  const { applyBatchAnswers, pendingAnswerQuestions } = await loadBatchAnswer();
  const questions = Array.from({ length: 7 }, (_, index) => ({
    id: `q-${index + 1}`,
    sourceNumber: String(index + 1),
    category: "测试",
    stem: `题目 ${index + 1}`,
    options: ["A", "B", "C", "D"].map((label) => ({ label, text: label })),
    answer: [],
    answerPending: true,
    multiple: index === 1,
    questionType: index === 1 ? "X" : "A",
  }));
  assert.equal(pendingAnswerQuestions(questions).length, 7);
  const result = applyBatchAnswers(questions, [
    { questionId: "q-1", answer: ["b"] },
    { questionId: "q-2", answer: ["A", "C", "Z"] },
  ]);
  assert.equal(result.updatedCount, 2);
  assert.deepEqual(result.questions[0].answer, ["B"]);
  assert.deepEqual(result.questions[1].answer, ["A", "C"]);
  assert.equal(result.questions[0].answerPending, false);
  assert.equal(result.questions[1].multiple, true);
});

test("keeps text and image option annotations backward compatible", async () => {
  const { appendOptionAnnotationImage, hasOptionAnnotation, readOptionAnnotation, removeOptionAnnotationImage, updateOptionAnnotationText } = await loadNoteAnnotations();
  const image = "data:image/jpeg;base64,QUJDRA==";
  let note = updateOptionAnnotationText("# 复盘", "B", "易混点");
  note = appendOptionAnnotationImage(note, "B", image);
  assert.equal(hasOptionAnnotation(note), true);
  assert.deepEqual(readOptionAnnotation(note, "B"), { text: "易混点", images: [image] });
  note = removeOptionAnnotationImage(note, "B", 0);
  assert.deepEqual(readOptionAnnotation(note, "B"), { text: "易混点", images: [] });
});

test("builds a compact print-ready export from featured and annotated questions only", async () => {
  const { buildNotePdfHtml, collectNoteExportSections } = await loadNotePdfExport();
  const questions = [
    { id: "wrong", sourceNumber: "1", category: "感染", stem: "错题", options: [{ label: "A", text: "甲" }], answer: ["A"], multiple: false },
    { id: "featured", sourceNumber: "2", category: "感染", stem: "精选", options: [{ label: "A", text: "乙" }], answer: ["A"], multiple: false },
    { id: "annotated", sourceNumber: "3", category: "感染", stem: "批注", options: [{ label: "A", text: "丙" }], answer: ["A"], multiple: false },
    { id: "ai", sourceNumber: "4", category: "感染", stem: "AI", options: [{ label: "A", text: "丁" }], answer: ["A"], multiple: false, explanation: "解析正文", explanationSource: "AI 生成解析 · 手动保存", personalExplanationExport: true },
  ];
  const notes = { annotated: "> 选项 A 批注：注意鉴别" };
  const sections = collectNoteExportSections(questions, { wrong: "wrong" }, ["featured"], notes);
  assert.deepEqual(sections.map((section) => [section.title, section.questions.length]), [["精选题", 1], ["批注题", 2]]);
  const html = buildNotePdfHtml("传染病题库", sections, notes);
  assert.doesNotMatch(html, /AVECOVE ELAPSE · v/);
  assert.match(html, /注意鉴别/);
  assert.match(html, /保留题干、选项、答案、批注和解析来源/);
  assert.match(html, /columns:2/);
});

test("exports real Markdown tables with safe emphasis and full-width print layout", async () => {
  const { noteMarkdownHtml, buildNotePdfHtml, buildNoteArchiveHtml } = await loadNotePdfExport();
  const markdown = "# 疾病总结\n\n| 项目 | A | B |\n| --- | --- | --- |\n| 疾病名称 | **甲** | *乙* |\n| 症状 | 1. 发热<br>2. 咳嗽 | <u>无</u> |\n| 提示 | ~~旧说法~~ | <script>alert(1)</script> |";
  const rendered = noteMarkdownHtml(markdown);
  assert.match(rendered, /<thead><tr><th scope="col">项目/);
  assert.match(rendered, /<strong>甲<\/strong>/);
  assert.match(rendered, /<em>乙<\/em>/);
  assert.match(rendered, /发热<br>2\. 咳嗽/);
  assert.match(rendered, /<u>无<\/u>/);
  assert.match(rendered, /<s>旧说法<\/s>/);
  assert.doesNotMatch(rendered, /<script>/);
  assert.match(rendered, /&lt;script&gt;/);
  const q = {id:"table",sourceNumber:"1",category:"测试",stem:"题目",options:[{label:"A",text:"选项"}],answer:["A"],multiple:false,explanation:markdown,personalExplanationExport:true};
  const notes = {table:markdown};
  for (const html of [buildNotePdfHtml("测试",[{title:"笔记",questions:[q]}],notes),buildNoteArchiveHtml({name:"测试",questions:[q],notes})]) {
    assert.match(html, /<article class="table-question">/);
    assert.match(html, /column-span:all/);
    assert.match(html, /display:table-header-group/);
    assert.equal((html.match(/<table>/g) ?? []).length,2);
    assert.doesNotMatch(html, /<p><table>/);
  }
  assert.match(noteMarkdownHtml("![图](data:image/jpeg;base64,QUJDRA==)"), /<img src="data:image/);
  assert.doesNotMatch(noteMarkdownHtml("![图](https://example.com/private)"), /<img/);
  assert.doesNotMatch(noteMarkdownHtml("```\n|代码|文本|\n|---|---|\n```"), /<table>/);
});

test("exposes the complete v2.1.1 workflow in the practice UI", async () => {
  const [page, extras] = await Promise.all([text("app/page.tsx"), text("app/components/PracticeExtras.tsx")]);
  assert.match(page, /批量补答案/);
  assert.match(page, /BATCH ANSWER · 任意起点/);
  assert.match(page, /\["A", "B", "C", "D", "E"\]/);
  assert.doesNotMatch(page, /title=\{option\.text\}/);
  assert.match(page, /导出 PDF/);
  assert.match(extras, /可粘贴图片/);
  assert.match(extras, /支持粘贴或上传书本截图/);
});

test("ships the v2.1.2 jump-safe practice and library refinements", async () => {
  const [page, styles] = await Promise.all([text("app/page.tsx"), text("app/globals.css")]);

  assert.match(page, /const sessionCompleted = sessionQuestions\.filter/);
  assert.match(page, /completed=\{sessionCompleted\}/);
  assert.match(page, /const progress = libraryStats.percent/);
  assert.match(page, /章节 \{chapterStats\.answered\}\/\{chapterStats\.total\}/);
  assert.match(page, /scrollIntoView\(\{ block: "center", inline: "center" \}\)/);
  assert.match(page, /aria-current=\{index === currentIndex/);
  assert.match(page, /aria-label="导出题库复习笔记"/);
  assert.match(page, /function exportBankNotes/);
  assert.doesNotMatch(page, /question-previous-top/);
  assert.match(styles, /\.question-body h1\{font-size:1\.5rem!important/);
  assert.match(styles, /\.bank-card>footer\{grid-template-columns:1fr repeat\(5,44px\)\}/);
});

test("ships the Pavilion workflow and table-based AI follow-up", async () => {
  const [page, extras, styles, route, prompts] = await Promise.all([
    text("app/page.tsx"),
    text("app/components/PracticeExtras.tsx"),
    text("app/globals.css"),
    text("app/api/explain/route.ts"),
    text("app/lib/ai-follow-up.ts"),
  ]);

  assert.match(page, /const BANK_REQUEST_STAGES = \["大一", "大二", "大三", "大四", "大五", "考研", "执医", "规培", "其他"\]/);
  assert.match(page, /const BANK_REQUEST_SUBJECTS/);
  assert.match(page, /function normalizeBankRequestStage/);
  assert.match(page, /已识别相同需求，并将补充内容合并到原记录/);
  assert.match(page, /题库链接/);
  assert.match(page, /打开并导入题库/);
  assert.match(page, /bank-request-stage-nav/);
  assert.match(page, /bank-request-search/);
  assert.doesNotMatch(extras, /五级理解/);
  assert.match(extras, /加入本题，AI 总结疾病/);
  assert.match(extras, /renderMarkdown\(message.text\)/);
  assert.match(styles, /\.markdown-table-scroll/);
  assert.match(route, /followUp \? FOLLOW_UP_SYSTEM_PROMPT/);
  assert.match(prompts, /\| 项目 \| A \| B \|/);
  assert.match(prompts, /\| 项目 \| A \|」/);
});

test("option relabeling preserves moved answers, drafts and annotations", async () => {
  const loadModule = async path => {
    const source = ts.transpileModule(await text(path), { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
    return import(`data:text/javascript;base64,${Buffer.from(source).toString("base64")}`);
  };
  const { relabelOptions, remapOptionLabels } = await loadModule("app/lib/question-edit.ts");
  const { remapOptionAnnotations, hasQuestionNote } = await loadModule("app/lib/note-annotations.ts");
  const { readMarkdownTable, markdownInlineTokens } = await loadModule("app/lib/markdown-table.ts");
  const { items, labels } = relabelOptions([{ label: "C", text: "第三项" }, { label: "A", text: "第一项" }]);
  assert.deepEqual(items, [{ label: "A", text: "第三项" }, { label: "B", text: "第一项" }]);
  assert.deepEqual(remapOptionLabels(["A", "B", "C"], labels), ["B", "A"]);
  assert.equal(remapOptionAnnotations("> 选项 A 批注：甲\n> 选项 B 批注：乙\n![选项 C 批注图片](data:image/jpeg;base64,aaa)", labels), "> 选项 B 批注：甲\n> 原选项 B（已删除） 批注：乙\n![选项 A 批注图片](data:image/jpeg;base64,aaa)");
  assert.deepEqual(readMarkdownTable(["| 项目 | A | B |", "|---|---|---|", "| 症状 | 1. 发热<br>2. 咳嗽 | 无 |", "其他"], 0), {
    headers: ["项目", "A", "B"], rows: [["症状", "1. 发热<br>2. 咳嗽", "无"]], next: 3,
  });
  assert.deepEqual(readMarkdownTable(["项目 | A", "--- | ---", "症状 | **发热**<br />*咳嗽*"], 0), {
    headers: ["项目", "A"], rows: [["症状", "**发热**<br />*咳嗽*"]], next: 3,
  });
  assert.deepEqual(markdownInlineTokens("**甲**<br />*乙*&lt;br&gt;<u>丙</u>~~丁~~<img src=x onerror=alert(1)>"), [
    {kind:"strong",text:"甲"},{kind:"break",text:""},{kind:"italic",text:"乙"},{kind:"break",text:""},{kind:"underline",text:"丙"},{kind:"strike",text:"丁"},{kind:"text",text:"<img src=x onerror=alert(1)>"},
  ]);
  assert.equal(hasQuestionNote("  "), false);
  assert.equal(hasQuestionNote("> 选项 A 批注：单独的批注\n![选项 B 批注图片](data:image/jpeg;base64,aaa)"), false);
  assert.equal(hasQuestionNote("> 选项 A 批注：批注\n\n复习笔记"), true);
  assert.equal(hasQuestionNote("![笔记图片](data:image/jpeg;base64,aaa)"), true);
});

test("ships the v2.1.5 curriculum-aware Pavilion and answer-sheet-number repair", async () => {
  const [page, localBank, styles, manifest] = await Promise.all([
    text("app/page.tsx"),
    text("app/lib/local-bank.ts"),
    text("app/globals.css"),
    text("package.json"),
  ]);

  assert.equal(JSON.parse(manifest).version, "2.7.6.11");
  assert.match(page, /function QuestionBankVaultPage/);
  assert.match(page, /批量上传/);
  assert.match(page, /上传 \$\{selected\.length \|\| ""\} 份题库/);
  assert.match(localBank, /export async function savePavilionQuestionBanks/);
  assert.match(localBank, /export async function listPavilionQuestionBanks/);
  assert.match(page, /BATCH ANSWER · 任意起点/);
  assert.match(page, /从答题卡题号开始/);
  assert.match(page, /aria-label=\{`答题卡第 \$\{answerSheetNumber\} 题/);
  assert.match(page, /保存已选 \$\{selectedEntries\.length\} 题/);
  assert.match(page, /完全替换/);
  assert.match(page, /保留刷题记录/);
  assert.match(page, /label: "AI 解析"/);
  assert.match(page, />写入笔记</);
  assert.match(page, /"录入解析"/);
  assert.match(page, /PAVILION_STUDY_STAGES\.map/);
  assert.match(localBank, /\["大一", "大二", "大三", "大四", "大五", "考研", "执医", "主治", "副高", "其他"\]/);
  assert.match(localBank, /export function inferPavilionStudyStage/);
  assert.match(styles, /\.bank-replacement-modal/);
});

test("ships the v2.1.6 registered-user public Pavilion", async () => {
  const [page, route, schema] = await Promise.all([
    text("app/page.tsx"),
    text("app/api/pavilion/route.ts"),
    text("db/init.sql"),
  ]);
  assert.match(page, /fetch\("\/api\/pavilion"/);
  assert.match(page, /所有注册用户均可浏览与下载/);
  assert.match(page, /entry\.own &&/);
  assert.match(route, /readSession\(request\)/);
  assert.match(route, /ON CONFLICT \(user_id, source_bank_id\)/);
  assert.match(route, /DELETE FROM pavilion_question_banks WHERE id = \$1 AND user_id = \$2/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS pavilion_question_banks/);
});

test("ships the v2.2.0 isolated wrong-review workflow and study refinements", async () => {
  const [page, styles, exportSource] = await Promise.all([
    text("app/page.tsx"),
    text("app/globals.css"),
    text("app/lib/note-pdf-export.ts"),
  ]);
  assert.match(page, /const sourceQuestions = questions/);
  assert.match(page, /active\.questionOrder === "random" \|\| active\.scope === "wrong" \|\| active\.scope === "favorite"/);
  assert.match(page, /isolatedReviewSession \? reviewProgress : progress/);
  assert.match(page, /setReviewProgress\(\{\}\)/);
  assert.match(page, /lowerReviewStars = sessionScope === "wrong" && result === "correct"/);
  assert.match(page, /AI 解析存档/);
  assert.match(page, /removeNoteTag\(note, tag\)/);
  assert.match(page, /查找 \$\{tags\.length\} 个已存标签/);
  assert.match(styles, /#ff8a00!important/);
  assert.doesNotMatch(exportSource, /错题复现/);
  assert.match(exportSource, /columns:2/);
});

test("ships the v2.2.1 isolated Featured session with adaptive star levels", async () => {
  const [page, records, manifest] = await Promise.all([
    text("app/page.tsx"),
    text("app/lib/record-sync.ts"),
    text("package.json"),
  ]);
  assert.equal(JSON.parse(manifest).version, "2.7.6.11");
  assert.match(page, /sessionScope === "wrong" \|\| sessionScope === "favorite"/);
  assert.match(page, /active\.scope === "wrong" \|\| active\.scope === "favorite"/);
  assert.match(page, /if \(sessionScope === "favorite"\)/);
  assert.match(page, /Math\.min\(99, previousStars \+ 1\)/);
  assert.match(page, /Math\.max\(1, previousStars - 1\)/);
  assert.match(page, /favorite \? favoriteStars : "精选"/);
  assert.match(records, /favoriteStars\?: TimedValue<number>/);
  assert.match(records, /favoriteStars: Record<string, number>/);
});

test("ships the full-page note library and structured 306 companion import", async () => {
  const [page, styles, medical, manifest] = await Promise.all([
    text("app/page.tsx"),
    text("app/globals.css"),
    text("app/lib/medical-ai-import.ts"),
    text("package.json"),
  ]);
  assert.equal(JSON.parse(manifest).version, "2.7.6.11");
  assert.match(page, /function NotesPage/);
  assert.match(page, /const \[activeTags, setActiveTags\]/);
  assert.match(page, /同时包含/);
  assert.match(page, /任一标签/);
  assert.match(styles, /\.notes-dashboard/);
  assert.match(page, /\.json,application\/msword,application\/json/);
  assert.match(page, /这是 306 答案解析包/);
  assert.match(medical, /mergeWestern306CompanionQuestions/);
  assert.match(page, /reconciledExplanationCount/);
});

test("ships v2.3.3 chapter auto-location and JSON type normalization", async () => {
  const [page, extras, localBank, styles, manifest] = await Promise.all([
    text("app/page.tsx"),
    text("app/components/PracticeExtras.tsx"),
    text("app/lib/local-bank.ts"),
    text("app/globals.css"),
    text("package.json"),
  ]);
  assert.equal(JSON.parse(manifest).version, "2.7.6.11");
  assert.match(page, /currentQuestionId=\{current\.id\}/);
  assert.match(extras, /open=\{containsCurrent\}/);
  assert.match(extras, /scrollIntoView\(\{ block: "center", behavior: "smooth" \}\)/);
  assert.match(styles, /button\.current/);
  assert.match(localBank, /isXQuestion\(\{ \.\.\.question, answer \}\)/);
  assert.match(localBank, /rawQuestionType === "单" \|\| rawQuestionType === "单选"/);
});

test("reveals answer feedback before persistence and stores growing practice data in IndexedDB", async () => {
  const [page, localBank] = await Promise.all([
    text("app/page.tsx"),
    text("app/lib/local-bank.ts"),
  ]);
  const submission = page.slice(page.indexOf("function submitAnswer()"), page.indexOf("function toggleFavorite()"));
  assert.ok(submission.indexOf("setSubmitted(true);") < submission.indexOf("persistLearningRecords({ progress: nextProgress"));
  assert.match(page, /loadLocalLearningRecords<LearningRecordsInput>/);
  assert.match(page, /saveLocalLearningRecords\(normalized\)/);
  assert.match(page, /saveLocalAnswerSelections\(answerSelections\)/);
  assert.doesNotMatch(page, /localStorage\.setItem\("hongdou-record-ledger"/);
  assert.match(localBank, /const LEARNING_RECORDS_KEY = "learning-records:v1"/);
  assert.match(localBank, /learningWriteQueue\.catch\(\(\) => undefined\)/);
});


test("public question packages remove personal material at both client and server boundaries", async () => {
  const source = await text("app/lib/local-bank.ts");
  const compiled = ts.transpileModule(source.slice(source.indexOf("export function publicQuestion(")), {compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {createSharedQuestionBankPackage, sanitizeSharedQuestionBankPackage} = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  const base = {id:"q",sourceNumber:"1",category:"章节",stem:"题干",options:[{label:"A",text:"甲",note:"私密选项批注",sourceImages:[{dataUrl:"data:image/png;base64,QQ=="}]}],answer:["A"],multiple:false,draftAnswer:["B"],note:"上传者笔记",favoriteStars:5,explanation:"我的 AI 判断",explanationSource:"AI 生成解析 · 手动保存",explanationImages:[{dataUrl:"data:image/png;base64,QQ=="}]};
  const bank = {id:"bank",name:"共享",importedAt:"2026-10-14",questions:[base,{...base,id:"source",explanation:"教材原解析",explanationSource:"教材"}]};
  const before=structuredClone(bank);
  const published=createSharedQuestionBankPackage(bank);
  assert.equal(published.bank.questions[0].explanation,undefined);
  assert.equal(published.bank.questions[0].explanationImages,undefined);
  assert.equal(published.bank.questions[0].draftAnswer,undefined);
  assert.equal(published.bank.questions[0].note,undefined);
  assert.equal(published.bank.questions[0].options[0].note,undefined);
  assert.deepEqual(published.bank.questions[0].answer,["A"]);
  assert.deepEqual(published.bank.questions[0].options[0].sourceImages,base.options[0].sourceImages);
  assert.equal(published.bank.questions[1].explanation,"教材原解析");
  const oldPackage={format:"hongdou-question-bank",version:1,notes:{q:"私密"},bank};
  assert.deepEqual(sanitizeSharedQuestionBankPackage(oldPackage).bank.questions,published.bank.questions);
  assert.deepEqual(bank,before);
});

test("switching accounts restores their own notes, choices and personal AI without mixing users", async () => {
  const source=await text("app/lib/local-bank.ts");
  const body=source.slice(source.indexOf("export async function switchLocalLearningAccount("),source.indexOf("export async function archiveBankNotes("));
  const fixture=`const LEARNING_OWNER_KEY="owner", LEARNING_RECORDS_KEY="records", ANSWER_SELECTIONS_KEY="selections";
    let learningWriteQueue=Promise.resolve(); const rows=new Map();
    const readValue=async key=>rows.get(key), bankKey=id=>"bank:"+id;
    const writeValues=async entries=>entries.forEach(([key,value])=>rows.set(key,structuredClone(value)));
    const listQuestionBanks=async ()=>[...rows].filter(([key])=>key.startsWith("bank:")).map(([,value])=>value);
    export {rows}; ${body}`;
  const compiled=ts.transpileModule(fixture,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {rows,switchLocalLearningAccount}=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  rows.set("records",{notes:{q:"甲的笔记"}});rows.set("selections",{q:["A"]});
  rows.set("bank:b",{id:"b",questions:[{id:"q",stem:"共享题干",explanation:"甲的 AI",explanationSource:"AI",aiExplanation:"外部 AI"},{id:"s",explanation:"教材",explanationSource:"教材",personalExplanation:"私人原题解析"},{id:"source",explanation:"原书",personalExplanationExport:true}]});
  await switchLocalLearningAccount("甲");
  assert.deepEqual((await switchLocalLearningAccount("乙")).records,{});
  assert.equal(rows.get("bank:b").questions[0].explanation,undefined);
  assert.equal(rows.get("bank:b").questions[1].explanation,"教材");
  assert.equal(rows.get("bank:b").questions[0].aiExplanation,undefined);
  assert.equal(rows.get("bank:b").questions[1].personalExplanation,undefined);
  assert.equal(rows.get("bank:b").questions[2].personalExplanationExport,undefined);
  assert.equal(rows.get("bank:b").questions[2].explanation,"原书");
  rows.set("records",{notes:{q:"乙的笔记"}});rows.set("selections",{q:["B"]});
  const a=await switchLocalLearningAccount("甲");
  assert.deepEqual(a.records,{notes:{q:"甲的笔记"}});assert.deepEqual(a.selections,{q:["A"]});
  assert.equal(rows.get("bank:b").questions[0].explanation,"甲的 AI");
  assert.equal(rows.get("bank:b").questions[0].aiExplanation,"外部 AI");
  assert.equal(rows.get("bank:b").questions[1].personalExplanation,"私人原题解析");
  assert.equal(rows.get("bank:b").questions[2].personalExplanationExport,true);
  const b=await switchLocalLearningAccount("乙");assert.deepEqual(b.records,{notes:{q:"乙的笔记"}});
  assert.equal(rows.get("bank:b").questions[0].explanation,undefined);
});

test("slashing finishes questions without fabricating correct answers or counting pending choices", async () => {
  const compiled=ts.transpileModule(await text("app/lib/practice-stats.ts"),{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {practiceStats}=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  const questions=[{id:"a",answer:["A"],multiple:false},{id:"b",answer:["A"],multiple:false},{id:"x",answer:["A","B"],multiple:true}];
  const stats=practiceStats(questions,{a:"wrong"},true,["a","b","missing"]);
  assert.equal(stats.total,2);assert.equal(stats.answered,2);assert.equal(stats.percent,100);assert.equal(stats.correct,0);assert.equal(stats.wrong,0);assert.equal(stats.graded,0);
  assert.equal(practiceStats(questions,{},false).answered,0);
});

test("PDF highlights all correct options and keeps pending answers explicit", async () => {
  const {buildNotePdfHtml}=await loadNotePdfExport();
  const q={id:"q",sourceNumber:"1",category:"章节",stem:"多选",options:[{label:"A",text:"甲"},{label:"B",text:"乙"},{label:"C",text:"丙"}],answer:["A","C"],multiple:true};
  const html=buildNotePdfHtml("银行",[{title:"精选",questions:[q,{...q,id:"pending",answer:[]}]}],{});
  assert.equal((html.match(/<li class="correct-option">/g)||[]).length,2);
  assert.doesNotMatch(html,/<p class="answer">答案：/);assert.match(html,/答案待补录/);assert.match(html,/print-color-adjust:exact/);
});

test("homepage glass themes stay scoped with readable navigation and accessibility fallbacks", async () => {
  const css = await text("app/home-glass.css");
  assert.match(css, /\.product\.dark:has\(> \.home-shell\)/);
  assert.match(css, /text-align-last: auto/);
  assert.match(css, /grid-template-columns: 35px minmax\(0, 1fr\) auto/);
  assert.match(css, /prefers-reduced-transparency: reduce/);
  assert.match(css, /@supports not \(backdrop-filter/);
  assert.doesNotMatch(css, /(?:url\(|animation:|\.quiz-|\.learning-panel)/);
  assert.match(await text("app/layout.tsx"), /import "\.\/home-glass.css"/);
});

test("home library count follows theme ink and exam rules remain accessible", async () => {
  const [page, css] = await Promise.all([text("app/page.tsx"), text("app/home-glass.css")]);
  const home = page.slice(page.indexOf("function HomeView("), page.indexOf("const UNGROUPED_BANKS"));
  assert.match(home, /className="library-question-count"><strong>/);
  assert.match(css, /\.library-question-count strong\s*\{\s*color: var\(--ink\)/);
  assert.equal((home.match(/aria-describedby="home-exam-note"/g) || []).length, 2);
  assert.match(home, /<InfoNotice[^>]*id="home-exam-note"[^>]*>\{copy\.examNote\}/);
  assert.doesNotMatch(home, /本地优先 · 无广告|把薄弱点逐个拿下|你的个人复盘视图/);
});

test("archive deletion only touches the current owner's matching archive revision", async () => {
  const source = await text("app/lib/local-bank.ts");
  const body = source.slice(source.indexOf("export async function deleteArchivedBankNotes("), source.indexOf("function normalizeBankOrder("));
  const fixture = `
    const LEARNING_OWNER_KEY = "owner", STORE_NAME = "banks";
    export const entries = new Map([["owner","a"],["note-archive:a:bank",{archivedAt:"new"}],["note-archive:b:bank",{archivedAt:"new"}],["bank:bank",{name:"Current bank"}]]);
    async function openDatabase() {
      return { close(){}, transaction() {
        let pending = 0, aborted = false;
        const tx = {
          abort(){ aborted=true; tx.onabort(); },
          objectStore(){return {
            get(key) { const request={};pending++;queueMicrotask(()=>{ if(aborted)return;request.result=entries.get(key);request.onsuccess();pending--;if(!pending&&!aborted)tx.oncomplete();});return request; },
            delete(key){entries.delete(key);},
          };}
        };return tx;
      }};
    }
  `;
  const compiled = ts.transpileModule(fixture + body, { compilerOptions: { module: ts.ModuleKind.ES2022, target: ts.ScriptTarget.ES2022 } }).outputText;
  const { deleteArchivedBankNotes, entries } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  await assert.rejects(deleteArchivedBankNotes({id:"bank",archivedAt:"old"},"a"),/已有新版本/);
  await assert.rejects(deleteArchivedBankNotes({id:"bank",archivedAt:"new"},"b"),/身份已变更/);
  assert.ok(entries.has("note-archive:a:bank"));
  await deleteArchivedBankNotes({id:"bank",archivedAt:"new"},"a");
  assert.ok(!entries.has("note-archive:a:bank"));
  assert.ok(entries.has("note-archive:b:bank"));
  assert.ok(entries.has("bank:bank"));
});

test("bank note archives retain only annotated context, stars and personal AI", async () => {
  const source=await text("app/lib/local-bank.ts");
  const body=source.slice(source.indexOf("export async function archiveBankNotes("),source.indexOf("export async function listArchivedBankNotes("));
  const fixture=`const LEARNING_OWNER_KEY="owner";const stored=new Map();const readValue=async ()=>"a";const writeValues=async entries=>entries.forEach(([k,v])=>stored.set(k,v));export {stored};${body}`;
  const compiled=ts.transpileModule(fixture,{compilerOptions:{module:ts.ModuleKind.ES2022,target:ts.ScriptTarget.ES2022}}).outputText;
  const {archiveBankNotes,stored}=await import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
  const note="笔记\n![笔记图片](data:image/jpeg;base64,QQ==)\n```elapse-ink\n[[[1,2],[3,4]]]\n```";
  const bank={id:"b",name:"题库",questions:[{id:"note"},{id:"star"},{id:"ai",explanation:"个人解析",explanationSource:"AI"},{id:"plain"}]};
  const archive=await archiveBankNotes(bank,{note,foreign:"其他题库笔记"},["star"]);
  assert.deepEqual(archive.questions.map(q=>q.id),["note","star","ai"]);
  assert.deepEqual(archive.notes,{note});assert.ok(stored.has("note-archive:a:b"));assert.equal(bank.questions.length,4);
});
