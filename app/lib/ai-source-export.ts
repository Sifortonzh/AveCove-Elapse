// Canonical example shared by the import guidance and every external-AI source package.
export const HONGDOU_CONVERSION_EXAMPLE = {
  "format": "hongdou-question-bank",
  "version": 1,
  "bank": {
    "id": "example-hongdou-bank-v1",
    "name": "示例题库",
    "description": "红豆 JSON 转换演示：单选、多选、待答案各一题，含原题解析、解析来源与无解析示例。替换演示内容后使用，不要混入真实题库。",
    "sourceTitle": "示例题库",
    "edition": "",
    "author": "",
    "copyrightNotice": "",
    "groupName": "其他",
    "questions": [
      {
        "id": "example-bank-101",
        "sourceNumber": "1",
        "category": "示例第一章",
        "stem": "1. 下列哪个字符是数字？",
        "options": [
          {
            "label": "A",
            "text": "甲"
          },
          {
            "label": "B",
            "text": "3"
          },
          {
            "label": "C",
            "text": "乙"
          }
        ],
        "answer": [
          "B"
        ],
        "multiple": false,
        "questionType": "A",
        "medicalQuestionType": "A1",
        "answerSource": "示例题库",
        "source": "示例题库",
        "batch": "原文分组-01",
        "difficulty": 1,
        "trap": "A",
        "note": "",
        "answerPending": false,
        "explanation": "数字是用来表示数值的符号，选项 B 的 3 是数字；甲、乙是汉字。",
        "explanationSource": "示例原资料（原题解析）",
        "explanationImages": [],
        "originalMetadata": {
          "id": "example-bank-101",
          "source": "示例题库",
          "batch": "原文分组-01",
          "no": 1,
          "orig_id": 101,
          "in_paper_no": 1,
          "type": "单选",
          "stem": "1. 下列哪个字符是数字？",
          "opts": {
            "A": "甲",
            "B": "3",
            "C": "乙"
          },
          "ans": "B",
          "diff": 1,
          "trap": "A",
          "explain": "数字是用来表示数值的符号，选项 B 的 3 是数字；甲、乙是汉字。",
          "note": "",
          "source_file": "已获授权的原始资料.json",
          "source_account": "",
          "source_title": "示例题库",
          "source_published": "",
          "dedupe_key": "下列哪个字符是数字",
          "chapter": "示例第一章",
          "chapter_id": "c01",
          "chapter_status": "mapped_from_source",
          "_wm": ""
        }
      },
      {
        "id": "example-bank-102",
        "sourceNumber": "2",
        "category": "示例第一章",
        "stem": "2. 下列哪些字符是数字？",
        "options": [
          {
            "label": "A",
            "text": "2"
          },
          {
            "label": "B",
            "text": "甲"
          },
          {
            "label": "C",
            "text": "5"
          },
          {
            "label": "D",
            "text": "乙"
          }
        ],
        "answer": [
          "A",
          "C"
        ],
        "multiple": true,
        "questionType": "X",
        "medicalQuestionType": "X",
        "answerSource": "示例题库",
        "source": "示例题库",
        "batch": "原文分组-01",
        "difficulty": null,
        "trap": "",
        "note": "",
        "answerPending": false,
        "explanation": "A（2）和 C（5）均为阿拉伯数字，B（甲）、D（乙）为汉字，因此选 AC。",
        "explanationSource": "示例原资料（原题解析）",
        "explanationImages": [],
        "originalMetadata": {
          "id": "example-bank-102",
          "source": "示例题库",
          "batch": "原文分组-01",
          "no": 2,
          "orig_id": 102,
          "in_paper_no": 2,
          "type": "多选",
          "stem": "2. 下列哪些字符是数字？",
          "opts": {
            "A": "2",
            "B": "甲",
            "C": "5",
            "D": "乙"
          },
          "ans": "AC",
          "diff": null,
          "trap": "",
          "explain": "A（2）和 C（5）均为阿拉伯数字，B（甲）、D（乙）为汉字，因此选 AC。",
          "note": "",
          "source_file": "已获授权的原始资料.json",
          "source_account": "",
          "source_title": "示例题库",
          "source_published": "",
          "dedupe_key": "下列哪些字符是数字",
          "chapter": "示例第一章",
          "chapter_id": "c01",
          "chapter_status": "mapped_from_source",
          "_wm": ""
        }
      },
      {
        "id": "example-bank-201",
        "sourceNumber": "1",
        "category": "",
        "stem": "1. 以下哪项与原文所述一致？",
        "options": [
          {
            "label": "A",
            "text": "第一种"
          },
          {
            "label": "B",
            "text": "第二种"
          },
          {
            "label": "C",
            "text": "第三种"
          }
        ],
        "answer": [],
        "multiple": false,
        "questionType": "A",
        "medicalQuestionType": "A1",
        "answerSource": "示例题库",
        "source": "示例题库",
        "batch": "原文分组-02",
        "difficulty": null,
        "trap": "",
        "note": "原资料未给出答案，留空。",
        "answerPending": true,
        "explanation": "",
        "explanationSource": "",
        "explanationImages": [],
        "originalMetadata": {
          "id": "example-bank-201",
          "source": "示例题库",
          "batch": "原文分组-02",
          "no": 3,
          "orig_id": 201,
          "in_paper_no": 1,
          "type": "单选",
          "stem": "1. 以下哪项与原文所述一致？",
          "opts": {
            "A": "第一种",
            "B": "第二种",
            "C": "第三种"
          },
          "ans": "",
          "diff": null,
          "trap": "",
          "explain": "",
          "note": "原资料未给出答案，留空。",
          "source_file": "已获授权的原始资料.json",
          "source_account": "",
          "source_title": "示例题库",
          "source_published": "",
          "dedupe_key": "以下哪项与原文所述一致",
          "chapter": "",
          "chapter_id": "",
          "chapter_status": "unassigned_no_chapter_metadata",
          "_wm": ""
        }
      }
    ]
  },
  "counts": {
    "total": 3,
    "single": 2,
    "multiple": 1,
    "withAnswer": 2,
    "answerPending": 1,
    "withExplanation": 2,
    "withoutExplanation": 1
  },
  "formatGuide": {
    "适用范围": "可直接导入Elapse的hongdou-question-bank v1示例；顶层format/version/bank及bank.questions结构不可改动。采集真实题库时先替换演示题，按实际内容重算counts。",
    "题库字段": "bank.id 可选：仅在能够提供跨次稳定且唯一的来源标识时填写，不可复制示例 ID；name 为导入后名称，description 为简介，groupName 为题库分组，sourceTitle、edition、author、copyrightNotice 按真实资料填写。",
    "必填题目字段": {
      "id": "字符串，来源键+稳定原始ID；同题跨次采集不变，在同一题库中唯一。",
      "sourceNumber": "字符串，保留原卷局部题号；未知用空字符串，不编造。包内序号与原记录ID可存originalMetadata。",
      "category": "原文明确的章节；未知留空。不得把原序分段冒充教材章节。",
      "stem": "原题干字符串，保留原文与题序。",
      "options": "按原顺序排列的数组，每项为label和text，label如A、B；不虚构缺项。",
      "answer": "选项标签数组，单选如[“B”]、多选如[“A”,“C”]。缺答案或答案对应选项缺失时用[]并设answerPending=true，原答案与证据保留。",
      "multiple": "布尔值；根据原题型识别，不能仅凭已知答案数量判断。"
    },
    "题型字段": "questionType可为A、B、C、X；medicalQuestionType可为A1、A2、A3、A4、B1、C、X。普通单选示例使用A/A1，多选用X/X；无法细分时保留原型别，勿依据医学知识猜测。",
    "解析与批注": "explanation只存真实原题解析；explanationSource表明来源。原资料中的note/批注、难度和易错项独立保留，不伪造成原题解析或个人作答记录。原文解析保留在originalMetadata的原始字段中，并同步映射到题目顶层explanation，以供Elapse显示。",
    "缺失与异常": "缺答案用answer:[]；缺图标记imagePending/imageSourceMissing；缺题干或选项保留记录并显式标记待核对。标记不代表内容已补全。不要根据医学常识改判原答案。",
    "共享题干与图片": "共用题干用sharedStem、sharedStemGroup保留（A3/A4）；共用备选答案用sharedOptionGroup保留（B1，每题仍含完整options）。题图用sourceImages，选项配图用options[].sourceImages，原题解析图用explanationImages；建议内嵌PNG/JPEG数据以便跨设备导入。",
    "来源追溯": "source、batch、answerSource可追溯来源与分段；每题originalMetadata保留完整原始题目，顶层sourceMetadata保留文件级原始元数据。不要删除疑似重复题，可保留原去重标记。",
    "校验": "源题数=输出题数，ID唯一，题序及原题号完整，options标签唯一，answer只能引用现有选项，multiple与原题型一致。统计应按实际输出重算，withAnswer只统计可合法判分的非空答案。 withExplanation只统计题目顶层非空explanation；与withAnswer独立统计。",
    "字段兼容性": "formatGuide、counts、sourceMetadata与题目自定义字段用于保留采集说明和来源，不是Elapse标准判题字段。文件级扩展不保证进入应用存储；题目自定义字段可随本地导入保留，但公共分享重新导出可能省略，须保留原始导入文件。",
    "输入边界": "只采集有权处理的资料；不要写入账号凭据、登录链接、患者身份或无关隐私。",
    "解析字段（Elapse直接读取）": {
      "explanation": "字符串，原题解析正文，支持 Markdown、换行、列表及表格。必须放在每道题的顶层（bank.questions[].explanation），不能只藏在originalMetadata、note或explain字段中。无原题解析时使用空字符串，即使有答案也不编造解析。",
      "explanationSource": "字符串，真实来源，例如来源文件名、教材原题解析或原文参考答案栏。无解析时留空。原题解析应与个人AI解析区分；不将AI创作标称原题解析。",
      "explanationImages": "数组，可选。原解析配图用[{name,dataUrl}]，dataUrl为合法图片数据。无配图用[]。",
      "answerPending": "布尔值，answer为空或答案无法可靠匹配时为true；已有有效答案为false。解析有无与答案有无独立。"
    },
    "常见输入字段映射": {
      "三段考 compact JSON (fdata)": "s → stem；o → options（按数组顺序自动赋 A、B、C…）；a → answer 字母数组；e → explanation 原题解析；f → trap 易错项（不是答案）；d → difficulty；i → sourceNumber；m → sharedStem；k=1 单选、2 多选、4 判断；k=3 任选视原定义核对后处理，5/6 填空问答不硬转客观题。fhint为源版本/缓存标识，保存在sourceMetadata。p原值保存在originalMetadata。",
      "KQ 题库 JSON": "stem → stem；opts（字母映射）→ options；ans → answer；explain → explanation；in_paper_no → sourceNumber；chapter → category；diff → difficulty；trap → trap；note → note。原始记录完整保留在originalMetadata。",
      "其他 JSON": "原题解析可能命名e、explain、explanation、analysis、解析等。按原字段实际语义确认，不盲目将答案、备注、个人笔记混作解析。题目和答案解析分文件时，使用原题稳定ID或原卷＋章节＋题型＋题号精确关联；重号或冲突标记待核对。"
    }
  },
  "sourceMetadata": {
    "schema": "kq-mcq-library-v1",
    "created": "2026-12-16",
    "note": "采集输出示例：三道演示题分别展示单选、多选、待答案；前两题包含示例原题解析，第三题缺失解析。替换所有演示内容。",
    "use_policy": {
      "输入边界": "只采集有权处理的资料；不要写入账号凭据、登录链接、患者身份或无关隐私。",
      "题目身份": "每题 id 使用来源键＋稳定原始 ID，跨次采集同一题保持 id；no 为包内顺序，orig_id 保留原记录 ID，in_paper_no 为原卷局部题号，不确定用 null。",
      "选项与答案": "opts 是按原顺序排列的字母到原文映射，不虚构缺项；ans 是有效选项字母组成的字符串，单选如 B、多选如 AC。无答案或答案对应选项缺失用空字符串，原值记入 ans_evidence；解释放 explain。 原始explain/e须映射到题目顶层explanation；无原文解析留空。",
      "来源与章节": "source 应对应 sources[].id。source_account、source_title、source_published 和 _wm 按真实资料记录，不要把参考题库作者或水印套给新题库。batch 保留原卷/分段；chapter 只用来源明确的章节，未知留空。diff 未提供时用 null，trap 未提供时用空字符串。",
      "核对": "按实际输出重算 counts；with_ans 只统计答案非空且字母均在 opts 中的题。疑似重复可用 dedupe_key/group/state 标记，不自动删除或改判。"
    },
    "source_detail": {
      "示例题库": {
        "title": "示例题库",
        "kind": "示例（请替换）",
        "file": "已获授权的原始资料.json"
      }
    },
    "counts": {
      "total": 3,
      "示例题库": 3,
      "with_ans": 2,
      "with_explain": 2
    },
    "sources": [
      {
        "id": "示例题库",
        "name": "示例题库",
        "count": 3,
        "types": {
          "单选": 2,
          "多选": 1
        },
        "file": "已获授权的原始资料.json"
      }
    ],
    "chapter_meta": {
      "basis": "已明确写出章节的题目按原文登记。",
      "mapped": 2,
      "unassigned": 1
    },
    "watermark": "",
    "owner": "",
    "share_note": "格式示例，不含真实题库题目。"
  }
};

export const AI_SOURCE_CONVERSION_PROMPT = `请将我上传的 Word/PDF 提取文字（Elapse「供AI整理.json」中的 extractedText）、其他题库 JSON 或题目与答案解析文件，转换为可直接导入 Elapse 的 hongdou-question-bank v1 JSON。参照附带的 outputTemplate 或 example-v2.hongdou.json，但务必替换全部演示题、示例 ID 和来源信息。
只依据原文：保留完整原题号、原章节、题干、选项、原文答案和原题解析；跨页接续，按原卷、章节、题型、题号或稳定原始 ID 精确关联答案。重号、冲突和缺失答案均标待核对，不猜答案，不删题。
最终只输出一个合法 JSON 对象，不要 Markdown 代码块、前言或解释。顶层必须为 {"format":"hongdou-question-bank","version":1,"bank":{"name":"题库名","description":"章节范围与具体题号","questions":[...]}}。bank.id 可省略；填写时必须稳定唯一，不得复制示例。
每道题必填：唯一字符串 id、字符串 sourceNumber、category、stem、options（如 [{"label":"A","text":"甲"},{"label":"B","text":"乙"}]）、answer（如 ["B"] 或 []）、multiple（布尔值）、questionType（A/B/C/X）、medicalQuestionType（A1/A2/A3/A4/B1/C/X）、answerPending（答案空或不可靠时 true），以及题目顶层 explanation（原题解析 Markdown 字符串）、explanationSource（真实来源）、explanationImages（数组，无图 []）。没有原文解析用 explanation:"" 与 explanationSource:""，不可把原备注、AI 创作或易错项冒充原解析。即使有答案也不要编造解析。
三段考 fdata：s→stem，o→options（按原顺序标 A、B、C…），a→answer，e→explanation，f→trap（易错项，非答案），d→difficulty，i→sourceNumber，m→sharedStem；k=1 单选、2 多选、4 判断，k=3 任选按原定义核对，5/6 填空问答不硬转选择题。fhint/p 保留源元数据。KQ 格式：opts→options，ans→answer，explain→explanation，in_paper_no→sourceNumber，chapter→category，diff→difficulty；note 单独保留。不论 e/explain/analysis/解析命名如何，均须将真实原题解析映射到题目顶层 explanation，原记录另存 originalMetadata。
A3/A4 共用病例用 sharedStem、sharedStemGroup；B1 共用备选答案用 sharedOptionGroup、每小题完整 options。判断题可用 A=正确、B=错误。题图 sourceImages、选项图 options[].sourceImages、解析图 explanationImages，缺图标 imagePending/imageSourceMissing。原始记录保留 originalMetadata，原始文件元数据可存 sourceMetadata，禁止写入账号凭据或身份信息。
输出前核对源题数=输出题数（若含非客观题则记录排除数量）、ID 唯一、选项完整、answer 仅引用现有选项、multiple 与原题型一致、answerPending 与答案是否缺失一致、原题解析已映射至顶层。重算 counts，withAnswer 与 withExplanation 独立统计。内容过长时分卷输出完整合法 JSON，保留原题顺序。`;

export function createAiSourcePackage(fileName: string, extractedText: string) {
  const name = fileName.replace(/\.(doc|docx|pdf|json)$/i, "");
  const example = structuredClone(HONGDOU_CONVERSION_EXAMPLE);
  // Do not let the AI reuse an example bank identity for real user imports.
  const { id, ...bank } = example.bank;
  void id;
  return {
    format: "elapse-ai-source" as const,
    version: 1,
    sourceFileName: fileName,
    extractedText,
    instruction: AI_SOURCE_CONVERSION_PROMPT,
    outputTemplate: { ...example, bank: { ...bank, name, sourceTitle: name } },
  };
}

function downloadJson(fileName: string, value: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

export function downloadHongdouExample() {
  downloadJson("example-v2.hongdou.json", HONGDOU_CONVERSION_EXAMPLE);
}

export function downloadAiSourcePackage(fileName: string, extractedText: string) {
  downloadJson(`${fileName.replace(/\.(doc|docx|pdf|json)$/i, "")}-供AI整理.json`, createAiSourcePackage(fileName, extractedText));
}
