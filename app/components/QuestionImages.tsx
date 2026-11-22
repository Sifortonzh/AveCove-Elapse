"use client";

import { useMemo, useState } from "react";
import { normalizeQuestionImages, questionImageSource } from "../lib/question-images";
import { ZoomableImage } from "./ImagePreview";

export function QuestionImages({ images, extraImages, missing = false, label = "题目图片" }: {
  images?: unknown; extraImages?: unknown; missing?: boolean; label?: string;
}) {
  const pictures = useMemo(() => normalizeQuestionImages(images, extraImages), [images, extraImages]);
  const [failed, setFailed] = useState<string[]>([]);

  if (!pictures.length) return missing ? <span className="question-image-missing">原资料未附图片，请对照原文件核查</span> : null;
  return <div className="question-image-gallery" aria-label={label}>
    {pictures.map((picture, index) => {
      const source = questionImageSource(picture);
      const alt = picture.alt || `${label} ${index + 1}`;
      return <figure key={source}>
        <ZoomableImage src={source} alt={alt} caption={picture.caption} onError={() => setFailed((items) => items.includes(source) ? items : [...items, source])} />
        {picture.caption && <figcaption>{picture.caption}</figcaption>}
        {failed.includes(source) && <small>图片加载失败，请检查图片链接或原文件</small>}
      </figure>;
    })}
  </div>;
}
