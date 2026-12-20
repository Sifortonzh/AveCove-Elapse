"use client";

import { useEffect, useState } from "react";
import { Pencil, X } from "lucide-react";
import { DEFAULT_EXAM_TARGET, examCountdownParts, examTargetTimestamp } from "../lib/exam-countdown";

export default function ExamCountdown({ owner }: { owner: string }) {
  const storageKey = `elapse-exam-countdown:v1:${owner}`;
  const [target, setTarget] = useState(DEFAULT_EXAM_TARGET);
  const [now, setNow] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(DEFAULT_EXAM_TARGET);
  const [error, setError] = useState("");

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const frame = window.requestAnimationFrame(() => {
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored && examTargetTimestamp(stored) !== null) setTarget(stored);
      } catch { /* The default target remains usable if storage is unavailable. */ }
      tick();
    });
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [storageKey]);

  const deadline = examTargetTimestamp(target)!;
  const parts = now === null ? null : examCountdownParts(deadline, now);
  const fields = [
    ["days", parts?.days, "天"],
    ["hours", parts?.hours, "时"],
    ["minutes", parts?.minutes, "分"],
    ["seconds", parts?.seconds, "秒"],
  ] as const;

  function save(event: React.FormEvent) {
    event.preventDefault();
    if (examTargetTimestamp(draft) === null) { setError("请输入有效的目标日期与时间。"); return; }
    setTarget(draft);
    setNow(Date.now());
    try { localStorage.setItem(storageKey, draft); } catch { /* Keep this session usable. */ }
    setEditing(false);
    setError("");
  }

  return <section className="exam-goal-countdown" aria-label="考研倒计时" lang="zh-CN">
    <div className="exam-goal-heading">
      <h2>距离打一场漂亮仗还有：</h2>
      <button type="button" className="exam-goal-edit" aria-label="修改考研倒计时日期" title={`目标时间：${target.replace("T", " ")}（北京时间）`} onClick={() => { setDraft(target); setError(""); setEditing(value => !value); }} aria-expanded={editing}><Pencil size={15} /></button>
    </div>
    <div className="exam-goal-digits" role="timer" aria-live="off" aria-label={parts ? `剩余 ${parts.days} 天 ${parts.hours} 时 ${parts.minutes} 分 ${parts.seconds} 秒` : "正在计算剩余时间"}>
      {fields.map(([unit,value,label]) => <div key={unit} className={`exam-goal-unit ${unit}`}><b>{value === undefined ? "—" : unit === "days" ? String(value) : String(value).padStart(2,"0")}</b><span>{label}</span></div>)}
    </div>
    {now !== null && now >= deadline && <small className="exam-goal-arrived">目标时间已到，祝你一战成硕。</small>}
    {editing && <form className="exam-goal-editor" onSubmit={save}>
      <label>自定目标时间（北京时间）<input required type="datetime-local" value={draft} onChange={e => setDraft(e.target.value)} /></label>
      <div><button type="button" className="exam-goal-reset" onClick={() => setDraft(DEFAULT_EXAM_TARGET)}>恢复默认值</button><button type="submit">保存</button><button type="button" aria-label="关闭日期设置" onClick={() => setEditing(false)}><X size={16}/></button></div>
      {error && <span role="alert">{error}</span>}
    </form>}
  </section>;
}
