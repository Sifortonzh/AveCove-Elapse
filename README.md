<div align="center">
  <img src="public/hongdou-logo.png" width="108" alt="AveCove Elapse emblem" />
  <h1>AveCove Elapse</h1>
  <p><strong>Turn the material you are allowed to use into a question bank you can actually keep learning from.</strong></p>
  <p>A privacy-first, self-hosted workspace for medical question-bank import, focused practice, review, notes, and optional AI assistance.</p>

  <p>
    <a href="https://allo.avecrouge.top/"><strong>Open the live site</strong></a>
    · <a href="README-zh.md">简体中文</a>
    · <a href="docs/部署与上线指南.md">Deployment</a>
    · <a href="forge/README.md">Elapse Forge</a>
    · <a href="https://avecrouge.top/">Author blog</a>
  </p>

  <p>
    <a href="https://github.com/Sifortonzh/AveCove-Elapse/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/Sifortonzh/AveCove-Elapse/actions/workflows/ci.yml/badge.svg" /></a>
    <img alt="Version 2.7.6.11" src="https://img.shields.io/badge/version-2.7.6.11-b43d35" />
    <img alt="Next.js 16" src="https://img.shields.io/badge/Next.js-16-111111?logo=nextdotjs" />
    <img alt="React 19" src="https://img.shields.io/badge/React-19-087ea4?logo=react&logoColor=white" />
    <img alt="PostgreSQL 16" src="https://img.shields.io/badge/PostgreSQL-16-4169e1?logo=postgresql&logoColor=white" />
    <img alt="Docker ready" src="https://img.shields.io/badge/Docker-ready-2496ed?logo=docker&logoColor=white" />
  </p>
</div>

<p align="center">
  <img src="public/hongdou-share.png" width="960" alt="AveCove Elapse product preview" />
</p>

> [!IMPORTANT]
> **v2.7.6.11:** Source explanations are opt-in for study-note exports, answer sheets mark available explanations, and A2 inference requires clinical terms and sufficient length. Copy option text natively and select all choices in X-type questions.
>
> **v2.7.6.10:** Import common question JSON directly in the browser, including compact fdata, KQ and question arrays. Preserve source chapters, explanations, identifiers and pending answers without calling AI.
>
> **v2.7.6.9:** Unified external-AI import instructions and a downloadable Hongdou example with source explanations, answer status, field mappings and validation rules.
>
> **v2.7.5:** Notes exports include a linked chapter outline; flashcard study sheets separate recall blanks from the answers. Slashed flashcards stay out of review until restored. In-practice search starts in the current bank and can expand to the full library.
>
> **v2.7.3:** Pavilion revision reminders and record-preserving updates, chapter moves that reorder sequential practice, a Markdown knowledge tree anchored to a flashcard, and simpler practice controls.
>
> **v2.7.2:** Refined flashcard practice using the shared chapter directory and enlarged note preview. Right-side tools and a marked, current-card-aware answer sheet; notes below the card, centered answers, concealed-answer shadows, subject grouping and responsive phone layouts. Study outcomes remain separate from quiz accuracy.
>
> **v2.7.1.1:** A dedicated verse banner with 1,505 source-attributed quotations collected from the first 100 catalogue pages of [Gushiwenku](https://www.gushiwenku.cn/mingju/). Rotates every four hours on China Standard Time; bundled locally without browser-side scraping. Refresh script: `node scripts/collect-banner-quotes.mjs 100` (outputs a reviewable patch).
>
> **v2.7.1:** Flashcard conversion prompts and sample JSON, active-recall retry, neutral navigation, chapter movement, regex search, and editable library groups with synced descriptions. No spaced-repetition scheduler yet.
>
> **v2.6.8:** Export ordinary notes, batch-group notes with tags and export the filtered group, and instantly lock pending single-choice answers.
>
> **v2.6.7.1:** Exported PDF and HTML study notes now render Markdown tables, rich emphasis, and cell line breaks with full-width print layouts.
>
> **v2.6.7:** Preview notes beside their heading, save long AI replies from the top, review concise disease tables with English terminology, and omit skipped questions from PDF and HTML note exports.
>
> **v2.6.6:** Non-X practice is now the default for new preferences. The answer sheet marks notes, practice removes redundant hints, and AI tables render emphasis and line breaks.
>
> **v2.6.5:** Reorder answer choices without losing answer or annotation associations, read clearer library notices, switch to night mode at 23:00 local time, and generate structured disease summaries in AI follow-up.
>
> **v2.6.4:** Native emoji avatars, local note archive management, editable Pavilion ratings, today’s study totals, and safer shared-stem corrections.
>
> **v2.6.3:** Fixed animal avatars now appear before the language selector, and the optional day/night schedule switches at 19:00 and 06:00 local time.
>
> **v2.6.2:** Compact touch sync and aligned home controls, clearer leaderboard rules, uploader-only annotation editing, and mock exams with a stopwatch, a configurable countdown, and green review pins.

> **v2.6.0:** A daily classical verse, a simpler library, name-sorted Pavilion results, and a notification center for new uploads, comment replies and likes, and five recent versions. Theme follows the device by default, with a 23:00–06:00 fallback when no preference is available. Five-language navigation supports browser detection and manual override; content and some detailed screens remain in their original language.

> **v2.5.2:** The library count follows the active theme for readable contrast. Redundant interface captions are removed; exam and timing rules remain in page footnotes.

> **v2.5.1 appearance update:** Day mode adds restrained peach, sage and mist-blue overlays with distinct sidebar icon tiles; night mode uses neutral graphite glass. Navigation labels are naturally left-aligned with counts on the right. Homepage-only styles preserve practice, sync and scoring, with reduced-transparency fallbacks.

> **Study features since v2.5.0 — A personal learning journey.** The themed sidebar now includes **华山论剑**, an opt-in monthly top-ten arena for study time, confirmed attempts, and average time (at least ten attempts). Monthly resets and newly recorded activity give learners a common starting line; these motivational statistics are not verified exam scores or anti-cheat rankings.

Personal study time has brighter digits with smaller unit labels, and the heatmap uses contrasting colors with centered labels. The answer sheet can remove all slash-skipped questions from the active private bank after confirmation and a learning-record backup download; at least one question must remain. Original source numbers, personal records, and independent Pavilion copies are preserved. Notes now appear above discussion. Release tags are published for updates spanning more than three areas; v2.5.0.1 remains tagged.

Study time is collected only while the medical practice screen is visible and focused; counting pauses after 90 seconds without interaction. Timing started in v2.5.0: historical durations are not inferred. Existing ordinary-practice answer counts and accuracy are preserved; featured reviews and independent exams do not change these scores. New activity is stored locally per account and merged idempotently across devices. Refresh all devices before using the new statistics.

Visit the [Elapse introduction](https://avecove.com/projects/elapse/) and the separate [release history](https://avecove.com/updates/elapse/).

Exam quotas use largest-remainder rounding on confirmed ordinary-practice questions after practice filters, excluding skipped questions. Within each quota, personally starred questions take priority, with higher stars first and random order for ties. Unconfirmed selections and pending-answer drafts are not eligible; an empty pool prompts you to practice first. Fewer than 100 eligible questions means all are used. Public ratings are uploader self-assessments, not community averages. [DeepSeek's official release notes](https://api-docs.deepseek.com/updates/) confirm that `deepseek-flash` follows the latest V4.1 Flash release.

Self-hosters: run `npm run db:migrate` before starting this release. The deployment workflow applies the additive `db/sync-v3.sql` migration automatically. The Pavilion remains independent. English library bodies still use the learning snapshot; independent media storage is a future upgrade, not included in this patch.

Initial setup and edited banks still require the corresponding bank transfer; ordinary practice sends records and revisions only. These are request/snapshot safety limits, not device RAM or purchased storage quotas. External image storage remains a future scaling option; no images or notes are deleted or downsampled automatically. Refresh older devices to enable the incremental protocol.

Question images can be embedded as `sourceImages: [{ "name": "figure.png", "dataUrl": "data:image/png;base64,..." }]`. The same field is supported on options; `images` is an alias. `sharedStemImages` and `explanationImages` attach images to shared cases and explanations. HTTPS image URLs are also supported. Embedded data URLs are recommended for portable, offline-ready banks.

## Product map

| Area | What is available | Stage |
| --- | --- | :---: |
| **Question Library** | Multi-bank storage, source/copyright metadata, search, groups, custom ordering, featured papers, seven-day import links, and a batch-upload Pavilion JSON vault | Stable |
| **Practice** | Standard, Blind Review, and Answer-first Memorization; answer sheet, wrong-answer review, Slash Skip, corrections, notes, and source explanations | Stable |
| **Medical formats** | Single/multiple choice, true/false, and A1/A2/A3/A4/B1/C/X structures with shared stems or option pools | Active focus |
| **Western Medicine 306** | Fixed post-2017 165-question / 300-point audit, A/B/X sections, strict A-D options, first-attempt scoring, and five-subject practice | Active focus |
| **AI assistance** | Personal or site-wide OpenAI-compatible providers for explanations, follow-up, and note writing; ordinary imports never auto-call AI | Optional |
| **Cross-device sync** | Parsed banks, progress, wrong answers, featured items, notes, settings, groups, and deletion tombstones | Optional |
| **English Lab** | Interactive demos for cloze, reading, listening, matching, translation, and writing | Preview |
| **MinerU Workbench** | In-app multi-JSON merge, duplicate-page removal, answer/formula report, structure preview, and one-click library save | Stable in v2.1 |
| **Word / PDF Workbench** | Local extraction or OCR, question counts, a three-question preview, and explicit save; failed recognition can export source JSON for external AI conversion | Stable |
| **Elapse Forge** | Isolated source-preserving review service with page coordinates, audit history, and Elapse export | Advanced foundation |

## Why Elapse

- **Your library stays yours.** Structured banks and learning records are local-first; synchronization is optional and self-hostable.
- **Source evidence outranks AI guesses.** Imported answers and explanations remain distinct from AI output, and missing source answers stay visibly pending.
- **Practice survives imperfect imports.** Questions, options, and answers can be corrected while practicing; exports and shares use the corrected version.
- **Built around real medical material.** Cross-page joins, shared-stem groups, end-of-book answer registries, 306 scoring, and chapter metadata are first-class concerns.
- **Designed for the devices used to study.** The interface adapts across phone, iPad, Mac, and PC, with persistent tablet controls and exam-like typography.

## From document to durable practice

```mermaid
flowchart LR
  A[Authorized PDF / Word / MinerU result] --> B[Extract and normalize]
  B --> C[Audit question numbers, options and answers]
  C --> D[Review and correct]
  D --> E[Practice, notes and review]
  E --> F[Optional private sync or portable share]
```

### Import and library management

- Import `.doc`, `.docx`, text PDF, scanned PDF, AveCove portable JSON, and official MinerU Hybrid JSON. The v2.1 MinerU Workbench combines sequential exports into one bank, drops identical repeated pages, preserves inline/display formulas, and reports answered and pending items before saving. Text PDFs can retain yellow-highlighted correct options, while explicit answer marks after an option are also recognized.
- Keep structurally complete Word objective questions even when no answer is recognized; they remain visibly pending and editable instead of being discarded.
- Add a description with chapter-to-question ranges and group related yearly or subject banks.
- Search titles, descriptions, groups, stems, options, categories, and source numbers.
- Rename, delete, reset only the learning record, feature a paper, or sort by custom order, import time, or name.
- Review wrong questions across every bank in the current group.
- Start unanswered banks in test mode, then attach an answer file and reconcile them later.
- Export the corrected bank as a portable file or create a private random import link that expires after seven days.

### Practice and review

- Sequential practice, 20-question Random Challenge, and 100-question Mock Exam.
- **Standard:** confirm and grade each answer.
- **Blind Review:** keep moving without immediate judgement and check answers when ready.
- **Answer-first Memorization:** reveal the source answer immediately without changing practice statistics.
- Single tap selects or cancels; double tap excludes a distractor.
- Search the whole library while practicing and return to the same question with the selection intact.
- Use the answer sheet, group-wide wrong-answer review, featured questions, tags, Markdown notes, image notes, and per-option annotations.
- Slash one question or a source-number range such as `1-31`; slashed questions show `/` and do not affect accuracy or 306 scoring.
- On iPad, previous and next/confirm actions remain available while long questions scroll.

### Medical structures and Western Medicine 306

- Preserves A1, A2, A3, A4, B1, C, and X identities instead of flattening every question into generic choice items.
- A3/A4 groups keep the shared case stem and linked subquestions together; B1 groups reuse their source option pool.
- Handles end-of-book answer tables and source explanations without merging them into AI-generated analysis.
- The 306 workbench follows the 2017 template: A questions 1–115, B questions 116–135, and X questions 136–165. It no longer reserves a C-type gap and strictly keeps four A-D options per item.
- B sections copy each shared A-D option pool into its paired subquestions. Green answer letters in the supplied explanation PDF can be extracted deterministically and reconciled by source number.
- Modern 165-question papers support Physiology, Biochemistry, Pathology, Internal Medicine, or Surgery-only practice.
- First-attempt scoring is immutable: answering correctly on a later attempt does not raise the original exam score.
- Missing items or answers are reported explicitly; the importer does not fill them with medical-knowledge guesses.

### AI and notes

- Verify your bound email and configure your own AI provider in Custom AI. The configuration is available on your other verified devices.
- Choose a supported provider and enter your model and API key. The legacy site-wide fallback has been retired.
- Generate a concise summary, common pitfalls, related concepts, or a follow-up answer only when needed.
- Write useful AI output into Markdown notes with the question source and reusable tags.
- Original-file explanations remain visible after submission and coexist with AI output.
- Elapse does not impose an application-level daily quota on personal explanations or follow-up; provider limits and billing still apply.

## Quick start

Requirements: Node.js `22.13+` and npm.

```bash
git clone git@github.com:Sifortonzh/AveCove-Elapse.git
cd AveCove-Elapse
cp .env.example .env
npm ci
npm run dev
```

Open `http://localhost:3000`. Before a release, run:

```bash
npm run lint
npm test
```

`npm test` performs a production build before running the product tests.

## Production deployment with Docker and Caddy

```bash
cp .env.example .env
docker compose up -d --build
curl http://127.0.0.1:3011/api/health
```

The app listens on `127.0.0.1:3011`. Put Caddy, Nginx, or another HTTPS reverse proxy in front of it. The optional bundled Caddy profile can be started with:

```bash
docker compose --profile caddy up -d --build
```

Production releases in this repository build the Docker image on GitHub Actions; the small server only loads the finished image and restarts it. See the [Deployment Guide](docs/部署与上线指南.md) and [Launch Checklist](docs/上线检查清单.md).

<details>
<summary><strong>QQ Mail / Foxmail verification codes</strong></summary>

```env
SMTP_HOST=smtp.qq.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-account@foxmail.com
SMTP_PASS=your-16-character-smtp-authorization-code
SMTP_FROM="AveCove Elapse <your-account@foxmail.com>"
```

Enable SMTP in the mailbox settings and use the generated authorization code, not the web-login password. Recreate the app container after changing `.env`:

```bash
docker compose up -d --force-recreate app
```
</details>

<details>
<summary><strong>Account-scoped AI</strong></summary>

- `/custom-ai`: verify the email bound to your account, then save a personal key once. Existing browser and site keys are not automatically assigned to any account.
- `/admin/ai`: legacy configuration diagnostics only, protected by `ADMIN_KEY`; it does not provide a fallback for users.

Use independent random secrets:

```env
SYNC_SECRET=replace-with-32-or-more-random-characters
CONFIG_ENCRYPTION_KEY=replace-with-an-independent-random-secret
ADMIN_KEY=replace-with-another-long-random-secret
```
</details>

> [!CAUTION]
> Never commit `.env`, SMTP authorization codes, AI keys, production database URLs, or real student data.

## Storage and privacy boundaries

| Data | Default location |
| --- | --- |
| Imported structured banks | Browser IndexedDB |
| Local answers, notes, and settings | Browser storage |
| Optional synchronized banks and records | Self-hosted PostgreSQL |
| Original Word/PDF/image files | User device; not retained by sync |
| Personal AI key | Encrypted PostgreSQL record scoped to the verified account; never returned to the browser |

The student ID is converted into an irreversible sync identifier; the original value is not stored. Email is optional and is used only for verification-code login or identity protection. Read [Data and Privacy](docs/数据与隐私说明.md), [Security](SECURITY.md), [Terms](TERMS.md), and [Copyright](COPYRIGHT.md) before operating a public instance. These documents contain the project disclaimer and responsible-use terms.

## Elapse Forge

Elapse v2.1 adds a browser-local MinerU Workbench to the normal Import dialog. It accepts one or multiple completed Hybrid JSON exports, joins them in natural file-name order, removes byte-identical duplicate pages, preserves MinerU equations as LaTeX, previews the question structure, and saves directly into the active library without AI calls.

For ordinary imports, use Hongdou JSON for the fastest path. Word and PDF files now enter a lightweight recognition workbench; PDF uses text extraction and OCR only. If recognition fails, download an extracted-source JSON, copy the built-in conversion prompt to your chosen AI, and import its finished `hongdou-question-bank` JSON. Uploading a file no longer starts AI recognition automatically. A public Pavilion upload stores a separate JSON snapshot, so deleting a private bank does not delete its published copy.

The separate `/forge` route remains the advanced source-preserving workflow. It can ingest the original file together with an already completed official MinerU Hybrid JSON result and optional Markdown, preserving page references, coordinates, tables, and image evidence without spending OCR again.

Forge is deliberately separate from the stable practice application. Foundation `0.2.0` improves chapter-scoped numbering, split options, cross-page seams, and answer-table association, but it is **not a zero-error OCR product**. Keep the original document for visual review and verify every generated bank before study.

Start with [Forge README](forge/README.md), [architecture](docs/FORGE_ARCHITECTURE.md), [OCR modes](docs/FORGE_OCR.md), and [handoff](docs/FORGE_HANDOFF.md).

## Project status

| Status | Work |
| --- | --- |
| **Available now** | Stable medical practice, multi-bank library, corrections, notes, optional sync, portable sharing, 306 audit/scoring, and Docker deployment |
| **Current priority** | Better deterministic Word/JSON imports for chapter-based medical workbooks, cross-page questions, and end-of-book answer registries |
| **Next** | Stronger post-import review tools, faster large-document processing, and broader curriculum profiles |
| **Paused preview** | Full English exam import; the existing English Lab interactions remain available for demonstration |

Known limitations:

- OCR quality depends on scan clarity, layout, watermark density, and page continuity.
- Large-file AI structuring can be slow or incomplete; always audit question count and answers.
- English importing is experimental and should not be used for high-stakes answer judgement yet.
- No open-source license is currently declared. Public source access does not grant reuse, redistribution, commercial use, or brand rights.

<details>
<summary><strong>Release history</strong></summary>

- **v2.3.3** — Auto-expands and locates the active question in chapter navigation; normalizes `单`/`多` JSON question types to A1/X.
- **v2.3.0** — Rebuilt My Notes as a searchable full-page knowledge base with stacked tags, and added deterministic source-number merging for 306 Hongdou answer/explanation companions.
- **v2.2.1** — Added isolated Featured practice and adaptive Featured star levels while keeping global accuracy and first-attempt scoring untouched.
- **v2.2.0** — Rebuilt wrong-answer review as an isolated current-bank session with fresh statistics, automatic Featured mastery handling, explicit AI/source explanation provenance, removable/searchable tags, compact PDF output, and stronger answer-card focus.
- **v2.1.6** — Moved the Pavilion from browser-local storage to the Elapse database so every registered user sees the same public catalog, while keeping uploads authenticated and removal owner-only.
- **v2.1.5** — Aligned answer repair with answer-sheet numbering and added curriculum-aware Pavilion groups for Years 1–5, postgraduate exams, licensing, attending, associate chief, and other banks.
- **v2.1.4** — Replaced Pavilion requests with a batch-upload JSON vault, added partial answer repair from any source number, same-key replacement choices, and concise AI action labels.
- **v2.1.3** — Upgraded the Pavilion with stage navigation, subject presets, search, duplicate-request merging, one-click resource links, and added five-level guided AI follow-up.
- **v2.1.2** — Made practice progress jump-safe, auto-located the current answer-card item, added per-bank review PDF export, enlarged question stems, and removed the redundant top previous-question control.
- **v2.1.1** — Added ten-at-a-time answer repair with compact A–E answer keys, print-ready PDF study-note export grouped by wrong/featured/annotated questions, and pasted or uploaded images in option annotations.
- **v2.1.0** — Added the in-app MinerU Workbench for multi-file merge, duplicate-page cleanup, answer/formula diagnostics, structure preview, one-click saving, and KaTeX rendering in question stems and options.
- **v1.4.11** — Rebuilt the post-2017 306 workbench around the fixed 165-question A/B/X and A-D format, with paired B pools, green explanation keys, yellow PDF highlights, and explicit option-answer markers.
- **v1.4.10** — Added manual answer entry for answerless questions, medical type correction, editable option counts, complete question insertion with sequential renumbering, and a leaner study panel.
- **v1.4.9** — Added direct MinerU Hybrid JSON import for ENT military-medical and Renwei dermatology layouts, plus answer-optional Word question retention.
- **v1.4.8** — Streamlined the library, added source and copyright metadata, and introduced the local-only Scripture Pavilion demo.
- **v1.4.7** — Added resilient deployment startup checks for a busy or recently restarted server.
- **v1.4.6** — Reorganized bilingual project documentation and GitHub presentation.
- **v1.4.5** — Fixed iPad previous-question control during long-page scrolling.
- **v1.4.4** — Added full-book ENT/head-and-neck MinerU conversion support.
- **v1.4.3** — Joined sequential MinerU Hybrid JSON volumes and retained structurally complete objective questions.
- **v1.4.2** — Improved military-medical answer tables and legacy Word imports.
- **v1.4.1** — Moved production builds to GitHub Actions for low-memory servers.
- **v1.4.0** — Added grouped A1/A2/A3/A4/B1/C/X practice and Slash Skip.
- **v1.3.x** — Added import-result ingestion, practice corrections, annotations, iPad controls, exam typography, and learning-panel refinements.
- **Version `1.2.0`–`1.2.4`** — Added Blind Review, Answer-first Memorization, featured papers, 306 subject practice, and conflict-aware library sync.
- **v1.1.x** — Introduced the Spatial Bento dashboard and live note counts.
- **v1.0.x** — Established the public self-hosted release, bilingual docs, branding, and English interaction preview.
</details>

## Documentation

| Topic | Document |
| --- | --- |
| Chinese overview | [README-zh.md](README-zh.md) |
| Feature and video guide | [1.0 Feature and Video Demonstration Outline](docs/1.0.0功能介绍与视频演示提纲.md) |
| Western Medicine 306 | [Import and scoring](docs/西医综合306导入与计分.md) |
| Forge | [Setup](forge/README.md) · [Architecture](docs/FORGE_ARCHITECTURE.md) · [Pipeline](docs/FORGE_PIPELINE.md) |
| Operations | [Deployment](docs/部署与上线指南.md) · [Launch checklist](docs/上线检查清单.md) |
| Governance | [Question sources](QUESTION_SOURCES.md) · [Terms](TERMS.md) · [Copyright](COPYRIGHT.md) · [Security](SECURITY.md) |

## Rights and responsibility

© 2026 Sifortonzh · Elapse / 红豆生南国. All relevant rights reserved. Reuse requires written permission; authorized derivatives must retain attribution and the original repository link, use a distinct name and identify modifications. Attribution or renaming alone does not grant permission. Third-party rights remain unchanged. See [Copyright](COPYRIGHT.md).

Small fixes use patch versions without creating Git tags; tags are reserved for milestones. Existing historical tags are retained for reproducibility.

The repository includes only a small demonstration bank. Users are responsible for ensuring that imported, synchronized, or shared material is authorized. Do not upload patient information, confidential exam material, illegally copied publications, or personal secrets. AI and community output must not replace textbooks, current guidelines, professional judgement, or clinical care.
