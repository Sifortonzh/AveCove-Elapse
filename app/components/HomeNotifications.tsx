"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, X } from "lucide-react";
import { type UiLanguage, uiText } from "../lib/ui-preferences";

const updates = [
  { version: "v2.7.6.11", at: "2026-12-23T22:13:00+08:00", detail: "原题解析默认不导出，答题卡新增解析指示灯；A2 同时校验长度和病例关键词，支持选项原生复制与 X 型一键全选。" },
  { version: "v2.7.6.10", at: "2026-12-22T12:37:00+08:00", detail: "直接识别普通题库 JSON、三段考 fdata 与 KQ / 三此主义格式；保留原题解析、章节及待答案，本地一键导入，无需 AI。" },
  { version: "v2.7.6.9", at: "2026-12-21T16:44:00+08:00", detail: "导入提示、标准示例与供 AI 整理 JSON 统一，完整保留原题解析、来源和待答案规则。" },
  { version: "v2.7.6.8", at: "2026-12-21T12:42:00+08:00", detail: "病例题自动归类为 A2/A3/A4，精简模拟、待答案和精选星级标记；部署改为增量同步镜像数据。" },
  { version: "v2.7.6.7", at: "2026-12-20T16:55:00+08:00", detail: "倒计时改成无框横排统计数字，原工具栏位置不变，缩短当前题库和学习进度区。" },
  { version: "v2.7.6.6", at: "2026-12-20T16:47:00+08:00", detail: "首页加入四色考研倒计时，目标日期可自定；名句栏更紧凑，题库分组三列并排，适配平板和手机。" },
  { version: "v2.7.6.5", at: "2026-12-20T12:35:00+08:00", detail: "编辑框自适应，外部解析可选是否导出，藏经阁整组选取上传，题库保留折叠状态，B 型题号自适应、X 红底增强，演示库新增 10 道待答案题。" },
  { version: "v2.7.6.4", at: "2026-12-19T12:54:00+08:00", detail: "作答后复制无答案题面，外部 Markdown 解析可存到三个位置；英文与专业名词逐项辨析，X 型红底，相同选项的相邻题自动归为 B1。" },
  { version: "v2.7.6.3", at: "2026-12-18T12:49:00+08:00", detail: "AI 解析改为从原题独立作答；记忆题简答，分析题按选项顺序辨析，不受既有答案影响。" },
  { version: "v2.7.6.2", at: "2026-12-16T22:46:00+08:00", detail: "闪卡导入明确供 AI 整理的 JSON 下载入口；补答案同时显示答题卡和原卷题号；修复题库简介展开折叠。" },
  { version: "v2.7.6.1", at: "2026-12-15T23:00:00+08:00", detail: "答题卡图例精简，X 型题题干末尾加【X】，题库分组支持整组折叠、改名与编辑简介。" },
  { version: "v2.7.6", at: "2026-12-06T22:38:00+08:00", detail: "模拟考试单选可点选即跳，抽题优先高星；练习设置新增只做病例。" },
  { version: "v2.7.5", at: "2026-11-30T23:15:00+08:00", detail: "学习笔记导出支持章节大纲和闪卡填空版；闪卡可斩可恢复；查题默认搜本库。" },
  { version: "v2.7.4", at: "2026-11-22T12:45:00+08:00", detail: "闪卡按来源题库分组；笔记整库导出；笔记及批注图片可放大查看。" },
  { version: "v2.7.3.1", at: "2026-11-21T12:45:00+08:00", detail: "闪卡知识树移到笔记下方并改为连线流程图；精简增删改查斩弹窗。" },
  { version: "v2.7.3", at: "2026-11-20T22:30:00+08:00", detail: "藏经阁新版提醒、章节题目重排、闪卡 AI 知识树、练习控件精简。" },
  { version: "v2.7.2", at: "2026-11-18T22:50:00+08:00", detail: "闪卡沿用普通练习布局：章节定位、右侧操作与答题卡、下方 Markdown 笔记、居中大字与阴影遮蔽，适配手机。" },
  { version: "v2.7.1", at: "2026-11-17T22:45:00+08:00", detail: "闪卡规范提示词与示例、主动回忆再练、统一导航配色、章节移动与正则检索。" },
  { version: "v2.7.0", at: "2026-11-16T22:10:00+08:00", detail: "唯快不破闪卡首版：章节复习、显隐答案、笔记、星标、AI、导入导出及题目转卡。" },
  { version: "v2.6.8", at: "2026-11-16T21:55:00+08:00", detail: "普通笔记导出、批量分组及待答案题快速锁定。" },
  { version: "v2.6.7.1", at: "2026-11-12T23:54:00+08:00", detail: "学习笔记导出支持 Markdown 表格、强调样式、换行和通栏打印。" },
  { version: "v2.6.7", at: "2026-11-11T22:34:00+08:00", detail: "笔记预览与 AI 写入更顺手，疾病总结新增英文扩展，笔记导出排除已斩题。" },
  { version: "v2.6.6", at: "2026-11-10T23:08:00+08:00", detail: "非 X 型练习、答题卡笔记标记、精简刷题界面、笔记打印图标和 AI 表格格式。" },
  { version: "v2.6.5", at: "2026-11-10T17:10:00+08:00", detail: "选项改序、题库告示框、23:00 自动夜间和 AI 疾病表格总结。" },
  { version: "v2.6.4", at: "2026-11-09T22:09:00+08:00", detail: "原生 Emoji 头像、笔记归档、藏经阁星级、今日统计和共用题干联动修订。" },
  { version: "v2.6.3", at: "2026-11-08T23:03:00+08:00", detail: "头像移到语言前，为账号分配固定动物头像；新增自动昼夜切换。" },
  { version: "v2.6.2", at: "2026-11-08T22:32:00+08:00", detail: "移动端同步入口、榜单规则、藏经阁备注，以及模拟考试计时与绿针复盘。" },
  { version: "v2.6.1", at: "2026-11-08T13:14:00+08:00", detail: "首页工具随可用宽度排列，精简语言选项。" },
  { version: "v2.6.0", at: "2026-11-08T00:00:00+08:00", detail: "消息中心、古诗主页、藏经阁排序与语言入口。" },
  { version: "v2.5.2", at: "2026-11-07T00:00:00+08:00", detail: "知识书架题量更清楚，界面说明更简洁。" },
  { version: "v2.5.1", at: "2026-11-06T23:00:00+08:00", detail: "日间淡彩与夜间石墨玻璃主题。" },
  { version: "v2.5.0.1", at: "2026-11-06T22:00:00+08:00", detail: "华山论剑、答题卡批量清理已斩题。" },
  { version: "v2.5.0", at: "2026-11-06T13:00:00+08:00", detail: "个人刷题统计、热力图与时段分布。" },
].slice(0, 5);
type Item = { id: string; title: string; detail: string | null; at: string };
type Feed = { uploads: Item[]; responses: (Item & { kind: "reply" | "like" })[] };
const empty: Feed = { uploads: [], responses: [] };

export default function HomeNotifications({ accountId, language, onOpenVault }: {
  accountId?: string; language: UiLanguage; onOpenVault: () => void;
}) {
  const t = uiText(language);
  const storageKey = `elapse-notifications-seen:${accountId ?? "guest"}`;
  const [seen, setSeen] = useState(0);
  const [feed, setFeed] = useState<Feed>(empty);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(accountId ? "loading" : "ready");
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    if (!accountId || pending.current) return;
    const controller = new AbortController();
    pending.current = controller;
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    setStatus("loading");
    try {
      const response = await fetch(`/api/notifications?dayStart=${day.getTime()}`, { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("request failed");
      const data = await response.json() as Feed;
      if (controller.signal.aborted) return;
      setFeed(data);
      setStatus("ready");
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }, [accountId]);
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const stored = Number(localStorage.getItem(storageKey));
        setSeen(Number.isFinite(stored) && stored > 0 ? stored : 0);
      } catch { /* optional local preference */ }
      void refresh();
    });
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 300_000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      pending.current?.abort();
      pending.current = null;
    };
  }, [refresh, storageKey]);
  const dates = [...feed.uploads, ...feed.responses, ...updates].map(item => Date.parse(item.at));
  const unread = dates.filter(at => at > seen).length;
  const markRead = () => {
    const latest = Math.max(seen, ...dates);
    setSeen(latest);
    try { localStorage.setItem(storageKey, String(latest)); } catch { /* optional local preference */ }
  };
  const responseLabel = {
    "zh-CN": ["回复了你的评论", "赞赏了你的评论"], "zh-TW": ["回覆了你的留言", "讚了你的留言"],
    en: ["replied to your comment", "liked your comment"], ja: ["がコメントに返信しました", "がコメントにいいねしました"],
    ko: ["님이 댓글에 답글을 남겼습니다", "님이 댓글을 좋아합니다"],
  }[language];
  const emptyText = accountId ? t.empty : t.login;
  return <>
    <button type="button" className="home-notification-trigger" aria-label={`${t.messages}${unread ? ` (${unread})` : ""}`} onClick={() => { dialog.current?.showModal(); void refresh(); }}>
      <Bell size={19} />{unread > 0 && <span className="notification-badge">{unread}</span>}
    </button>
    <dialog className="home-notifications" ref={dialog} aria-labelledby="notification-title">
      <header><h2 id="notification-title">{t.messages}</h2><button type="button" className="icon-button" aria-label={t.close} onClick={() => dialog.current?.close()}><X size={19} /></button></header>
      {accountId && status !== "ready" && <div className="notification-status" role="status">{status === "loading" ? t.loading : <button type="button" className="ghost-action" onClick={() => void refresh()}>{t.retry}</button>}</div>}
      <section><h3>{t.uploads}</h3>{feed.uploads.length ? <ul>{feed.uploads.map(item => <li key={item.id}><button type="button" className="notification-link" onClick={() => { dialog.current?.close(); onOpenVault(); }}>{item.title}</button>{item.detail && <p>{item.detail}</p>}</li>)}</ul> : <p>{emptyText}</p>}</section>
      <section><h3>{t.responses}</h3>{feed.responses.length ? <ul>{feed.responses.map(item => <li key={item.id}><strong>{item.title} {responseLabel[item.kind === "reply" ? 0 : 1]}</strong>{item.detail && <p>{item.detail}</p>}</li>)}</ul> : <p>{emptyText}</p>}</section>
      <section><h3>{t.releases}</h3><ul>{updates.map(update => <li key={update.version}><strong>{update.version}</strong> {update.detail}</li>)}</ul></section>
      <footer><button type="button" className="ghost-action" onClick={markRead} disabled={!unread}>{t.readAll}</button></footer>
    </dialog>
  </>;
}
