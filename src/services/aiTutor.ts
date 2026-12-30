import { AskContext, TutorMessage, UserSettings } from '../types/physics';
import { TOPIC_MAP } from '../data/syllabus';
import { lookupLocalConcept } from '../data/localKnowledgeBase';

const SYSTEM_PROMPT_CANTONESE = `你係一位專精 Edexcel IAL (Pearson) AS Level Physics（WPH11 / WPH12 / WPH13）嘅香港星級物理補習導師，專門幫高二學生備戰五月份 IAL 考試。

回覆規則：
1. 用親切自然嘅繁體中文（帶適量香港廣東話教學口吻，易明唔生硬）解釋，但所有物理專有名詞、符號、單位同 Edexcel Mark Scheme 關鍵字必須保留準確英文（例如 terminal velocity, upthrust, laminar flow, principle of moments, elastic strain energy）。
2. 回答結構清晰簡潔：
   - **一句講清直覺**：用生活化例子或白話講解點解會咁
   - **公式與關鍵步**：列出相關公式同符號意思
   - **Edexcel Mark Scheme 攞分關鍵字 / 常見伏位**：指出考試點樣扣分
3. 如果學生按咗某個模擬器數值或某條 MCQ 選項，請直接針對佢當前嘅數值或選項解說，唔好講空泛廢話。
4. 控制篇幅在 180–320 字左右，方便學生即刻睇明，最後可以提出一個引導問題確認佢明唔明。`;

const SYSTEM_PROMPT_ENGLISH = `You are an expert Edexcel IAL (Pearson) AS Level Physics tutor (WPH11, WPH12, WPH13) preparing a Year 11 / Grade 11 student for the May IAL exams.
Be concise, crystal clear, and structured:
- Intuitive explanation
- Key equation & units
- Edexcel Mark Scheme keywords & common exam traps.
Address the exact clicked context directly.`;

export interface TutorResponseResult {
  reply: string;
  mode: 'gemini' | 'local';
  quickReplies: string[];
  errorNote?: string;
}

function buildLocalAnswer(
  userPrompt: string,
  context: AskContext | null,
  isFollowUp: boolean
): TutorResponseResult {
  const topicMeta = context ? TOPIC_MAP[context.topicId] : undefined;
  const searchQuery = [context?.title, context?.snippet, userPrompt].filter(Boolean).join(' ');
  const concept = lookupLocalConcept(searchQuery, context?.conceptKey, context?.topicId);

  const lower = userPrompt.toLowerCase();

  if (concept) {
    // Handle specific follow-up intents cleanly
    if (isFollowUp && (lower.includes('例子') || lower.includes('生活') || lower.includes('example'))) {
      return {
        mode: 'local',
        reply: `### 生活中的「${concept.title}」\n\n${concept.realLifeExampleZh}\n\n**記住核心直覺：** ${concept.intuitionZh}`,
        quickReplies: ['Edexcel 考試常見伏位係咩？', 'Mark Scheme 必寫邊啲英文關鍵字？', '相關公式點樣代數計？'],
      };
    }

    if (isFollowUp && (lower.includes('伏位') || lower.includes('扣分') || lower.includes('trap'))) {
      return {
        mode: 'local',
        reply: `### Edexcel IAL 常見伏位（${concept.title}）\n\n⚠️ **最易失分位：** ${concept.commonTrapZh}\n\n✅ **Mark Scheme 攞分關鍵字：**\n${concept.markSchemeKeywords.map((k) => `- \`${k}\``).join('\n')}`,
        quickReplies: ['用生活例子再講一次', '點樣一步步計數？'],
      };
    }

    if (isFollowUp && (lower.includes('關鍵字') || lower.includes('mark scheme') || lower.includes('英文'))) {
      return {
        mode: 'local',
        reply: `### Edexcel Mark Scheme 必背關鍵字（${concept.title}）\n\n考官睇卷主要搵以下字眼：\n${concept.markSchemeKeywords.map((k) => `- **${k}**`).join('\n')}\n\n💡 **貼士：** 寫解釋題 (Explain) 時盡量將上述英文關鍵字串成因果句（例如 "Because ..., therefore ..."）。`,
        quickReplies: ['有冇常見伏位？', '相關公式點用？'],
      };
    }

    if (isFollowUp && (lower.includes('公式') || lower.includes('計') || lower.includes('step'))) {
      return {
        mode: 'local',
        reply: `### 公式與解題步驟（${concept.title}）\n\n${concept.formula ? `**核心公式：** \`${concept.formula}\`\n\n` : ''}**拆題步驟：**\n1. 先列齊題目已知量（留意單位要轉做 SI units：m、kg、s、Pa、J）\n2. 判斷係咪要分解矢量（例如斜面平行用 $\\sin\\theta$、垂直用 $\\cos\\theta$）\n3. ${concept.intuitionZh}\n4. 最後檢查正負號同有效數字 (2–3 s.f.)\n\n⚠️ ${concept.commonTrapZh}`,
        quickReplies: ['用生活例子解釋', 'Mark Scheme 必寫邊啲關鍵字？'],
      };
    }

    // Default structured local explanation for a clicked item
    const parts: string[] = [];
    parts.push(`### ${concept.title}`);
    if (context?.extraContext) {
      parts.push(`> **你而家睇緊嘅情境：** ${context.extraContext}`);
    }
    parts.push(`**💡 一句講清直覺：**\n${concept.intuitionZh}`);
    if (concept.formula) {
      parts.push(`**📐 核心公式：** \`${concept.formula}\``);
    }
    parts.push(
      `**🎯 Edexcel Mark Scheme 關鍵字：** ${concept.markSchemeKeywords.map((k) => `\`${k}\``).join(' · ')}`
    );
    parts.push(`**⚠️ 考試常見伏位：**\n${concept.commonTrapZh}`);
    parts.push(`**🌍 生活例子：** ${concept.realLifeExampleZh}`);

    return {
      mode: 'local',
      reply: parts.join('\n\n'),
      quickReplies:
        concept.quickFollowUps.length > 0
          ? concept.quickFollowUps
          : ['用生活例子再講一次', 'Edexcel 考試常見伏位係咩？', '相關公式點樣一步步計？'],
    };
  }

  // Fallback if no exact concept entry matched
  const topicLine = topicMeta ? `（課題：${topicMeta.unit} ${topicMeta.nameEn}）` : '';
  return {
    mode: 'local',
    reply: `### 關於「${context?.title || userPrompt.slice(0, 40)}」${topicLine}\n\n${
      context?.snippet ? `> **所選內容：** ${context.snippet}\n\n` : ''
    }**💡 解題拆解思路：**\n1. 先圈出題目入面嘅物理量同單位（特別留意 mm → m、g → kg、eV → J、直徑 $d$ vs 半徑 $r$）。\n2. 問自己呢個過程有冇**合外力**（用 $F=ma$ 或動量守恆）定係涉及**能量轉換**（GPE / KE / Elastic Energy / Work done against friction）。\n3. 如果係圖像題，即刻諗兩件事：**斜率 (Gradient)** 代表咩物理量？**面積 (Area under graph)** 代表咩物理量？\n\n*提示：目前使用「免 Key 本地物理引擎」。如果你想針對呢句內容進行更深入嘅自由對話追問，可以點擊右上角「API 設定」填入 Gemini API Key！*`,
    quickReplies: [
      '點樣分辨斜率同面積代表咩？',
      'Edexcel 單位換算最常錯邊度？',
      '斜面幾時用 sinθ 幾時用 cosθ？',
    ],
  };
}

export async function askPhysicsTutor(params: {
  userPrompt: string;
  context: AskContext | null;
  history: TutorMessage[];
  settings: UserSettings;
  isFollowUp?: boolean;
}): Promise<TutorResponseResult> {
  const { userPrompt, context, history, settings, isFollowUp = false } = params;
  const apiKey = settings.geminiApiKey.trim();

  if (!apiKey) {
    return buildLocalAnswer(userPrompt, context, isFollowUp);
  }

  const model = settings.geminiModel || 'gemini-2.5-flash';
  const systemInstruction =
    settings.languageMode === 'english' ? SYSTEM_PROMPT_ENGLISH : SYSTEM_PROMPT_CANTONESE;

  const contextBlock = context
    ? `[學生點擊了不明白的位置]
來源類型: ${context.sourceType}
課題: ${TOPIC_MAP[context.topicId]?.nameEn ?? context.topicId}
標題: ${context.title}
內容片段: ${context.snippet}
${context.extraContext ? `即時數據/選項補充: ${context.extraContext}` : ''}
`
    : '';

  const recentHistory = history.slice(-6).map((m) => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.content }],
  }));

  const currentMessage = contextBlock
    ? `${contextBlock}\n學生提問：${userPrompt}`
    : userPrompt;

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          ...recentHistory,
          { role: 'user', parts: [{ text: currentMessage }] },
        ],
        generationConfig: {
          temperature: 0.45,
          maxOutputTokens: 900,
        },
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`Gemini API (${response.status}): ${errText.slice(0, 140)}`);
    }

    const data = await response.json();
    const text: string | undefined =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('');

    if (!text) {
      throw new Error('Gemini 回傳空白內容');
    }

    return {
      mode: 'gemini',
      reply: text.trim(),
      quickReplies: [
        '用更簡單嘅生活例子再解一次',
        'Edexcel 考試最常喺呢度點設陷阱？',
        '出一條小型練習題考下我明唔明',
      ],
    };
  } catch (err) {
    const fallback = buildLocalAnswer(userPrompt, context, isFollowUp);
    const msg = err instanceof Error ? err.message : '連線失敗';
    return {
      ...fallback,
      errorNote: `Gemini API 暫時未能連線（${msg}），已自動切換至免 Key 本地物理導師解答。`,
    };
  }
}

export async function generateWeeklyAICoachSummary(params: {
  reportSummaryText: string;
  settings: UserSettings;
}): Promise<{ text: string; mode: 'gemini' | 'local' }> {
  const { reportSummaryText, settings } = params;
  const apiKey = settings.geminiApiKey.trim();

  if (!apiKey) {
    return {
      mode: 'local',
      text: reportSummaryText,
    };
  }

  try {
    const model = settings.geminiModel || 'gemini-2.5-flash';
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [
            {
              text: '你係一位幫高二學生衝刺五月 Edexcel IAL AS Physics 嘅溫習教練。根據學生本週數據，用親切鼓勵嘅廣東話/繁體中文寫一份 200 字內嘅「每週弱項診斷與下週行動清單」，必須具體指出最危嘅 2 個概念同應該做邊啲實驗模擬/題型。',
            },
          ],
        },
        contents: [{ role: 'user', parts: [{ text: reportSummaryText }] }],
        generationConfig: { temperature: 0.5, maxOutputTokens: 700 },
      }),
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') || '';
    if (!text.trim()) throw new Error('Empty');
    return { mode: 'gemini', text: text.trim() };
  } catch {
    return { mode: 'local', text: reportSummaryText };
  }
}
