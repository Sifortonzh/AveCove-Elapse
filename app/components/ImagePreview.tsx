"use client";

import { useRef, useState } from "react";
import { X, ZoomIn } from "lucide-react";
import "./question-images.css";

export function ZoomableImage({ src, alt, caption, onError }: {
  src: string;
  alt: string;
  caption?: string;
  onError?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return <>
    <button ref={trigger} type="button" className="image-zoom-trigger" aria-label={`放大${alt}`}
      onClick={() => { dialog.current?.showModal(); setOpen(true); }}>
      {/* Images are self-contained attachments or already validated by the question importer. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} loading="lazy" decoding="async" onError={onError} />
      <span className="image-zoom-mark" aria-hidden="true"><ZoomIn size={16} /></span>
    </button>
    <dialog ref={dialog} className="image-zoom-dialog" aria-label={`${alt} · 放大查看`}
      onClose={() => { setOpen(false); trigger.current?.focus({ preventScroll: true }); }}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="image-zoom-content">
        <button type="button" autoFocus aria-label="关闭图片放大" onClick={() => dialog.current?.close()}><X /></button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {open && <img src={src} alt={alt} decoding="async" />}
        {caption && <p>{caption}</p>}
      </div>
    </dialog>
  </>;
}
