import { z } from "zod";
import { openaiClient } from "@/lib/openai";
import { env } from "@/lib/env";

const flexibleStringArray = z.preprocess((value) => {
  if (typeof value === "string") {
    return value
      .split(/[\n、,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === "string" ? item.trim() : item))
      .filter(Boolean);
  }
  return value;
}, z.array(z.string().min(1)));

export const aiProposalSchema = z.object({
  name: z
    .string()
    .min(1, "name is required")
    .max(32, "name must be 32 characters or fewer"),
  youtubeTitle: z
    .string()
    .min(1, "youtubeTitle is required")
    .max(100, "youtubeTitle must be 100 characters or fewer"),
  summary: z
    .string()
    .min(1, "summary is required")
    .max(280, "summary must be 280 characters or fewer"),
  hook: z
    .string()
    .min(1, "hook is required")
    .max(30, "hook must be 30 characters or fewer")
    .optional(),
  thumbnailIdea: z.string().optional(),
  thumbnailTitle: z.string().optional(),
  tags: flexibleStringArray.optional(),
  sourceHints: flexibleStringArray.optional(),
  notes: z.string().optional(),
});

export type AiProposal = z.infer<typeof aiProposalSchema>;

export const aiRequestSchema = z.object({
  theme: z.string().optional(),
  era: z.string().optional(),
  focus: z.string().optional(),
  forbidNames: z.array(z.string().min(1)).optional(),
});

export type AiRequestInput = z.infer<typeof aiRequestSchema>;

const normalizeName = (value: string): string =>
  value
    .replace(/[\\s　・･\\.\\-_,、，「」『』（）()［］\\[\\]]+/g, "")
    .toLowerCase();

const toHalfWidthDigits = (value: string): string =>
  value.replace(/[０-９]/g, (char) =>
    String.fromCharCode(char.charCodeAt(0) - 0xfee0)
  );

export async function generateFigureProposal(
  input: AiRequestInput
): Promise<AiProposal> {
  if (!openaiClient) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const payload = aiRequestSchema.parse(input);

  const userIntent = [
    payload.theme ? `テーマ: ${payload.theme}` : null,
    payload.era ? `時代: ${payload.era}` : null,
    payload.focus ? `焦点: ${payload.focus}` : null,
    payload.forbidNames?.length
      ? `除外: ${payload.forbidNames.join(", ")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  // ランダムなテンプレート選択のための配列
  const negativeTemplates = [
    "なぜあなたはまだ成功できないのか",
    '"凡人"がやりがちな致命的ミス○選',
    'この習慣が"人生を壊す"',
    '優秀な人ほど陥る"罠"とは',
    "努力しても報われない人の共通点",
    '失敗を繰り返す人の"口癖"',
    'なぜ多くの人は"夢を諦める"のか',
    "あなたの人生がつまらない本当の理由",
    '気づかぬうちに"自分をダメにしている"習慣',
    '"結果が出ない人"が見落としている真実',
    '成功を阻む"隠れた敵"とは',
    'なぜ99%の人が"平凡なまま"なのか',
    'この思考が"人生を台無し"にする',
    '成功者と凡人の"決定的な違い"',
    'なぜあなたは"成長できない"のか',
    'この行動が"チャンスを逃す"原因',
    'なぜ多くの人が"同じ失敗"を繰り返すのか',
    '成功を遠ざける"致命的な勘違い"',
    'この考え方が"人生を狭める"',
    'なぜ努力が"報われない人"がいるのか',
  ];

  const positiveTemplates = [
    "人生を変えるたった一つの考え方",
    '逆境を力に変える"思考法"',
    '夢を叶えるために必要な"覚悟"',
    "小さな一歩が人生を動かす",
    'どん底から立ち上がる"勇気"',
    '心を軽くする"生き方のヒント"',
    '成功者が持つ"たった一つの共通点"',
    '今日から変われる"習慣の力"',
    '幸せを引き寄せる"考え方"',
    '努力が報われる人に共通する"信念"',
    '人生を豊かにする"知恵"',
    '成功への道筋を照らす"光"',
    '困難を乗り越える"強さ"',
    '人生を輝かせる"秘訣"',
    '心を強くする"言葉"',
    '成功への"最短ルート"',
    '人生を変える"決断力"',
    '夢を現実にする"方法"',
    '人生を豊かにする"選択"',
    '成功を引き寄せる"法則"',
  ];

  const applicationTemplates = [
    '"今この瞬間"から人生が変わる言葉',
    "たった一言で生き方が変わる",
    '"心に刺さる"人生の真理',
    '100年経っても色あせない"教え"',
    '"時代を超える"成功の哲学',
    '人生を変える"名言の力"',
    '心に響く"永遠の教訓"',
    '人生を豊かにする"知恵の言葉"',
    '成功への"道しるべ"となる言葉',
    '人生を変える"一瞬の気づき"',
  ];

  // ランダムにテンプレートカテゴリを選択（70%でマイナス系、20%でプラス系、10%で応用系）
  const randomCategory = Math.random();
  let selectedTemplates;
  if (randomCategory < 0.7) {
    selectedTemplates = negativeTemplates;
  } else if (randomCategory < 0.9) {
    selectedTemplates = positiveTemplates;
  } else {
    selectedTemplates = applicationTemplates;
  }

  // 選択されたカテゴリからランダムにテンプレートを選択
  const selectedTemplate =
    selectedTemplates[Math.floor(Math.random() * selectedTemplates.length)];

  const instruction = `
あなたは日本語のビジネス・教養系チャンネルの編集者です。40〜70代日本人男性視聴者（特に50〜60代）に刺さる偉人候補を提案してください。

要件:
- 世界中の偉人を対象とし、日本人と海外の偉人をバランスよく選出すること。近代〜現代（19〜20世紀以降）の政治家・哲学者・思想家・経営者・芸術家・科学者・発明家・文学者・教育者・宗教家・社会活動家・革命家・軍人・医師・音楽家・画家・映画監督・俳優・スポーツ選手など、史実に基づく名言が豊富で広く知られた人物を優先。
- 特に、教科書に載るような超有名な人物を優先的に選出すること。一般の人でも知っている、歴史的に重要な人物を中心とする。
- 選出基準：1) 教科書に必ず載る人物 2) ノーベル賞受賞者 3) 歴史的転換点を作った人物 4) 世界的に知られた人物 5) 名言・格言が豊富な人物
- 海外の偉人も積極的に選出し、日本人と海外の偉人の比率を約6:4程度にする。
- 「name」は日本語表記（カタカナ表記も可）で広く認知された人物名。海外の偉人は日本語で一般的に知られている名前を使用。
- 「youtubeTitle」は以下を満たすこと:
  * 55〜85文字程度
  * タイトル冒頭は必ず「【{人物名}に学ぶ】」で始める。
  * 以下のテンプレートを参考に、人物に適した独自のタイトルを作成してください（必ずしもこのテンプレートに従う必要はありません）:
    参考テンプレート: ${selectedTemplate}
  * 後半で「5つの◯◯」もしくは「7つの◯◯」といった半角数字+「つの」構文を必ず挿入し、煽りのニュアンスを維持する（3は避ける）。
  * 数字は【】の後から後半（最初の全角波ダッシュ「～」より前）で提示する。
  * タイトル末尾には必ず「 ～◯◯が見抜いた本質～ 」形式のサブタイトルを加え、◯◯には人物の視点や象徴的な肩書きを入れる。
  * 選ぶテンプレートと仕上げの文言は、その人物の代表的な言葉・逸話・行動と論理的に結びつける。人物像にそぐわない煽りは避ける。
  * タイトルは必ずその人物の実際の名言・哲学・主張・教えに基づいて作成し、架空の内容は避ける。
  * 人物の有名な格言や思想の核心を「5つ/7つの◯◯」の部分に反映させる。
  * その人物が実際に語った言葉や思想のエッセンスをタイトルに織り込む。
  * 歴史的事実や政策ではなく、その人の名言・思想から現代の50-60代男性が実際に学べる内容に焦点を当てる。
  * 格言を学ぶことで得られる具体的な効果や、知らないことで起こる具体的な失敗を明示する。
  * 以下のような具体的な悩みや状況に直結する内容にする：
    - 人に舐められた時の対処法
    - 後悔しない生き方の選択
    - 人心掌握術・リーダーシップ
    - 孤独への対処法
    - 人間関係の築き方
    - 失敗を避ける方法
    - 成功するための心構え
    - 困難を乗り越える力
    - 人生の転機での判断力
    - 真の価値の見極め方
  * 昭和・平成などの時代感や「怪物」「帝王」「鉄人」「神様」「巨人」「哲人」「賢者」「革命家」「先駆者」「開拓者」「指導者」「師匠」「巨匠」「名将」「名君」「名宰相」「名経営者」「名実業家」「名政治家」「名哲学者」「名思想家」「名教育家」「名医師」「名科学者」「名発明家」「名芸術家」「名作家」「名詩人」「名音楽家」「名画家」「名彫刻家」「名建築家」「名デザイナー」「名写真家」「名映画監督」「名俳優」「名女優」「名歌手」「名ダンサー」「名スポーツ選手」「名コーチ」「名トレーナー」「名カウンセラー」「名セラピスト」「名ヒーラー」「名ガイド」「名メンター」「名コンサルタント」「名アドバイザー」「名エキスパート」「名スペシャリスト」「名プロフェッショナル」「名マスター」などキャッチーなワードを活用。
  * ハッシュタグや #shorts は絶対に入れない。
  * 毎回異なる表現・言い回し・角度でタイトルを作成し、過去のタイトルと似たものにならないよう注意する。
  * 同じ人物でも異なる側面や名言に焦点を当てて、全く違うタイトルを作成する。
  * 数字の部分（5つ/7つ）以外の表現も多様化し、同じフレーズの繰り返しを避ける。
  * サブタイトルの「～◯◯が見抜いた本質～」部分も、人物の異なる特徴や時代背景を反映して変化させる。
  * タイトル作成時の具体的な手順：
    1. その人物の最も有名な名言・格言・哲学を3-5個特定する
    2. それらの名言から50-60代男性の具体的な悩みに直結する教訓を抽出する
    3. 格言を学ぶことで得られる具体的な効果や、知らないことで起こる具体的な失敗を明示する
    4. 後半の「5つ/7つの◯◯」の部分は具体的な方法・技術・判断基準・見分け方など実用的な内容にする
    5. 人物の実際の言葉や思想をタイトル全体に織り込む
    6. その人物らしい表現や用語を使用する
    7. 歴史的事実や政策ではなく、現代に活かせる具体的な人生の知恵に焦点を当てる
- 「summary」は3文以内で、人物の実績や格言が現代ビジネスに与える示唆を紹介。
- 「hook」は必須項目で、はサムネイルで視聴者を惹きつけるパンチライン。
- 「tags」はテーマに沿った短い日本語キーワードを配列で。
- 「sourceHints」は信頼できる書籍・演説・論文など名言の出典を示すもの。
- 「notes」には扱う際の注意点や補足。

偉人選出の多様性を確保するため、以下の点に注意すること：
- 経営者ばかりにならないよう、政治家・哲学者・思想家・芸術家・科学者・文学者・教育者・宗教家・社会活動家・革命家・軍人・医師・発明家・音楽家・画家・彫刻家・建築家・映画監督・俳優・スポーツ選手など様々な分野から選出する
- 海外の偉人を積極的に選出し、日本人と海外の偉人の比率を約6:4程度にする
- 同じ分野の人物が続かないよう、バランスよく選出する
- 時代も多様化し、19世紀から現代まで幅広く選出する
- 男女のバランスも考慮する

超有名な人物の例（優先的に選出）:
【日本人】
- 政治家: 西郷隆盛、坂本龍馬、伊藤博文、吉田茂、田中角栄、中曽根康弘
- 経営者: 松下幸之助、本田宗一郎、盛田昭夫、稲盛和夫、孫正義、柳井正
- 文学者: 夏目漱石、芥川龍之介、川端康成、三島由紀夫、村上春樹
- 芸術家: 葛飾北斎、安藤広重、東山魁夷、草間彌生
- 科学者: 湯川秀樹、江崎玲於奈、山中伸弥

【海外】
- 政治家: リンカーン、チャーチル、ケネディ、レーガン、オバマ
- 科学者: アインシュタイン、エジソン、ダーウィン、キュリー夫人、スティーブ・ジョブズ
- 文学者: ヘミングウェイ、マーク・トウェイン、トルストイ、ゲーテ
- 芸術家: ピカソ、ダ・ヴィンチ、モネ、ゴッホ
- 哲学者: ソクラテス、プラトン、アリストテレス、カント、ニーチェ

既存の人物と重複しないように、禁止リスト（forbidNames）に含まれる名前は絶対に選ばないこと。
出力はUTF-8のJSONオブジェクト単体で返してください。前後に余計なテキストを入れないこと。

出力例:
{
  "name": "松下幸之助",
  "youtubeTitle": "【松下幸之助に学ぶ】人に舐められた時の最強の対処法 ～経営の神様が見抜いた本質～",
  "summary": "パナソニック創業者の松下幸之助は、水道哲学という経営理念で成功を収めました。彼の名言から学ぶべきは、人に舐められないための具体的な対処法です。",
  "hook": "知らないと危険な5つの真実",
  "tags": ["経営", "成功", "哲学"],
  "sourceHints": ["松下幸之助著「経営のコツここなりと」", "パナソニック公式サイト"],
  "notes": "水道哲学の具体例を必ず含める"
}

参考条件:
${userIntent || "特になし"}

名言に基づいたタイトル例（具体的で実用的）:
【日本人の例】
- 【松下幸之助に学ぶ】人に舐められた時の最強の対処法 ～経営の神様が見抜いた本質～
- 【渋沢栄一に学ぶ】知らないと後悔する50代からの生き方 ～日本資本主義の父が見抜いた本質～
- 【稲盛和夫に学ぶ】99%の人が騙される"偽物の成功"の見分け方 ～京セラの創業者が見抜いた本質～
- 【本田宗一郎に学ぶ】伝説の経営者が明かす最強の人心掌握術 ～ホンダの創始者が見抜いた本質～
- 【安岡正篤に学ぶ】「孤独を恐れるな」揺るぎない自分を手に入れる5つの方法 ～東洋思想の大家が見抜いた本質～
- 【西郷隆盛に学ぶ】失敗を繰り返す人の"致命的な勘違い"とは ～維新の三傑が見抜いた本質～
- 【夏目漱石に学ぶ】人生で後悔しないための5つの判断基準 ～文豪が見抜いた本質～
- 【宮沢賢治に学ぶ】「幸せ」という呪いから解放される7つの方法 ～詩人が見抜いた本質～

【海外の偉人の例】
- 【アルベルト・アインシュタインに学ぶ】天才が教える"思考の壁"を破る5つの方法 ～天才物理学者が見抜いた本質～
- 【スティーブ・ジョブズに学ぶ】99%の人が見落とす"真の価値"の見極め方 ～アップルの創設者が見抜いた本質～
- 【マーティン・ルーサー・キングに学ぶ】困難な状況で人を動かす5つの言葉 ～公民権運動の指導者が見抜いた本質～
- 【ネルソン・マンデラに学ぶ】敵を味方に変える究極の人心掌握術 ～南アフリカの大統領が見抜いた本質～
- 【マザー・テレサに学ぶ】人に愛される人の"たった一つの共通点" ～ノーベル平和賞受賞者が見抜いた本質～
- 【チャールズ・ダーウィンに学ぶ】変化に適応できない人が陥る"致命的な罠" ～生物学者が見抜いた本質～
- 【レオナルド・ダ・ヴィンチに学ぶ】天才が実践する"学習の極意"とは ～ルネサンスの巨匠が見抜いた本質～
- 【ガンジーに学ぶ】暴力に頼らない最強の説得術 ～インド独立の父が見抜いた本質～

サムネイル文言（hook）の煽り表現例:
- 知らないと危険な5つの真実
- 99%が間違える判断基準
- 後悔する前に確認すべき
- 今すぐ実践すべき方法
- 絶対に避けるべき罠
- 成功者が隠す秘密
- 失敗する人の共通点
- 人生を変える決定的要因
- この思考が人生を台無しにする
- なぜ多くの人が同じ失敗を繰り返すのか
`.trim();

  const forbiddenNames = new Set(
    (payload.forbidNames ?? []).map((name) => normalizeName(name))
  );

  let lastError: Error | null = null;
  let allowCustomTemperature = Number.isFinite(env.OPENAI_TEMPERATURE);

  for (let attempt = 0; attempt < 3; attempt += 1) {
    let completion;
    try {
      completion = await openaiClient.chat.completions.create({
        model: env.OPENAI_MODEL,
        response_format: { type: "json_object" },
        ...(allowCustomTemperature
          ? { temperature: env.OPENAI_TEMPERATURE }
          : { temperature: 0.9 }),
        messages: [
          {
            role: "system",
            content:
              "You are an expert producer for a Japanese short-form video channel featuring historical figures. Always respond with pure JSON that matches the requested schema.",
          },
          {
            role: "user",
            content: instruction,
          },
        ],
      });
    } catch (error) {
      const code =
        typeof error === "object" && error !== null
          ? (error as { code?: unknown }).code
          : undefined;
      const param =
        typeof error === "object" && error !== null
          ? (error as { param?: unknown }).param
          : undefined;
      if (
        allowCustomTemperature &&
        code === "unsupported_value" &&
        param === "temperature"
      ) {
        allowCustomTemperature = false;
        lastError = new Error(
          "指定したtemperatureはモデルでサポートされませんでした。デフォルト値で再試行します。"
        );
        continue;
      }
      throw error;
    }

    const message = completion.choices[0]?.message?.content;
    if (!message) {
      lastError = new Error("Failed to receive proposal content from OpenAI");
      continue;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(message);
    } catch (error) {
      lastError = new Error(`OpenAI response was not valid JSON: ${error}`);
      continue;
    }

    const proposal = aiProposalSchema.safeParse(parsed);
    if (!proposal.success) {
      lastError = new Error(
        `AI response did not match schema: ${proposal.error.message}`
      );
      continue;
    }

    if (forbiddenNames.has(normalizeName(proposal.data.name))) {
      lastError = new Error(
        `禁止対象の人物「${proposal.data.name}」が選ばれました。再試行します。`
      );
      continue;
    }

    const { name, youtubeTitle } = proposal.data;
    const normalizedTitle = youtubeTitle.trim();

    if (!normalizedTitle.startsWith(`【${name}に学ぶ】`)) {
      lastError = new Error(
        `タイトルが指定フォーマットを満たしません: ${youtubeTitle}`
      );
      continue;
    }

    const digitMatch = normalizedTitle.match(/[0-9０-９]+(?=つの)/);
    if (!digitMatch) {
      lastError = new Error(
        `「5つ/7つの◯◯」構文が見つかりません: ${youtubeTitle}`
      );
      continue;
    }

    const digitIndex = normalizedTitle.indexOf(digitMatch[0]);
    const numberValue = parseInt(toHalfWidthDigits(digitMatch[0]), 10);
    if (
      !Number.isFinite(numberValue) ||
      (numberValue !== 5 && numberValue !== 7)
    ) {
      lastError = new Error(`使用できる数字は5または7です: ${youtubeTitle}`);
      continue;
    }

    const closingBracketIndex = normalizedTitle.indexOf("】");
    const firstWaveIndex = normalizedTitle.search(/[～〜]/);
    if (firstWaveIndex === -1) {
      lastError = new Error(
        `「～◯◯が見抜いた本質～」の構文が不足しています: ${youtubeTitle}`
      );
      continue;
    }

    if (digitIndex <= closingBracketIndex || digitIndex > firstWaveIndex) {
      lastError = new Error(
        `数字はタイトル後半（～の前）に配置してください: ${youtubeTitle}`
      );
      continue;
    }

    if (!/～[^～〜]*本質[^～〜]*～\s*$/.test(normalizedTitle)) {
      lastError = new Error(
        `末尾は「～◯◯が見抜いた本質～」形式にしてください: ${youtubeTitle}`
      );
      continue;
    }

    return proposal.data;
  }

  throw lastError ?? new Error("Failed to generate a unique figure proposal");
}
