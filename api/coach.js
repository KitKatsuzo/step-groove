// STEP GROOVE Gemini coaching on Vercel (free tier).
// Sends ONLY result numbers to the Gemini Developer API free tier.
// Camera video never leaves the device. Key lives in Vercel env vars.
"use strict";
// Flash-Lite first: fastest and highest free-tier limits; fall through on
// high-demand errors so a comment still comes from Gemini, not the fallback.
const MODELS = process.env.GEMINI_MODEL
  ? [process.env.GEMINI_MODEL]
  : ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"];
const API_KEY = (process.env.GEMINI_API_KEY || "").trim();

const MOVE_NAMES = {
  RH: "右手", LH: "左手", BH: "両手", RF: "右足", LF: "左足", JUMP: "ジャンプ",
  RFP: "右手前パンチ", LFP: "左手前パンチ", PUSH: "両手プッシュ", FSTEP: "前ステップ",
  HEART: "ハート（両手を頭上で合わせる）", POINT_R: "右指差し", POINT_L: "左指差し",
  CROSS: "クロス（胸前で交差）", OPEN: "オープン（大きく開く）",
  STEP_R: "右ステップ", STEP_L: "左ステップ", WAVE_R: "右手を振る", WAVE_L: "左手を振る",
  ROCK: "前後ロック", MV_HAND: "手の動き", MV_FOOT: "足の動き",
};

function num(v, max) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : 0;
}

function sanitizeResult(r) {
  r = r && typeof r === "object" ? r : {};
  const moves = [];
  if (r.moves && typeof r.moves === "object") {
    for (const [k, v] of Object.entries(r.moves).slice(0, 24)) {
      if (!v || typeof v !== "object") continue;
      moves.push({
        name: MOVE_NAMES[k] || String(k).slice(0, 20),
        n: num(v.n, 999), miss: num(v.miss, 999),
        perfect: num(v.perfect, 999), great: num(v.great, 999), good: num(v.good, 999),
      });
    }
  }
  moves.sort((a, b) => (b.n ? b.miss / b.n : 0) - (a.n ? a.miss / a.n : 0));
  return {
    title: String(r.title || "曲").slice(0, 60),
    rank: String(r.rank || "-").slice(0, 4),
    clearRate: num(r.clearRate, 100),
    score: num(r.score, 9999999),
    maxCombo: num(r.maxCombo, 9999),
    perfect: num(r.perfect, 9999), great: num(r.great, 9999),
    good: num(r.good, 9999), miss: num(r.miss, 9999),
    rate: [0.5, 0.75, 0.85, 1, 1.25].includes(Number(r.rate)) ? Number(r.rate) : 1,
    moves,
  };
}

function buildPrompt(r) {
  const weak = r.moves.filter((m) => m.n >= 2 && m.miss > 0).slice(0, 3)
    .map((m) => `${m.name}: ${m.n}回中MISS ${m.miss}回`).join("、") || "なし";
  const strong = r.moves.filter((m) => m.n >= 2 && m.miss === 0).slice(0, 3)
    .map((m) => m.name).join("、") || "なし";
  return [
    "あなたはダンスゲーム『STEP GROOVE』のコーチです。プレイヤーの結果を見て、日本語で短い講評をください。",
    "",
    `曲: ${r.title} / 再生速度: ${r.rate}倍 / ランク: ${r.rank} / クリア率: ${r.clearRate}%`,
    `スコア: ${r.score} / 最大コンボ: ${r.maxCombo}`,
    `PERFECT ${r.perfect} / GREAT ${r.great} / GOOD ${r.good} / MISS ${r.miss}`,
    `苦手だった動き: ${weak}`,
    `ミスなくできた動き: ${strong}`,
    "",
    "条件:",
    "- 2〜3文、120字以内。明るく、次も踊りたくなる言い方で。",
    "- 良かった点を数字や動き名で1つ具体的に褒める。",
    "- 苦手な動きへのアドバイスを1つ。動き名を使って具体的に（例:「右手の動きは肩より上まで大きく上げると判定に入りやすいよ」）。",
    "- 測っていない体の動き（腕の高さ、姿勢など）を、見た事実のように断定しない。アドバイスとして言うのはよい。",
    "- MISSが多い場合は、再生速度を落として練習する提案もよい。",
    "- 講評の本文だけを出力する。前置きや見出しは付けない。",
  ].join("\n");
}

function fallbackComment(r) {
  const weak = r.moves.filter((m) => m.n >= 2 && m.miss > 0)[0];
  const praise = r.maxCombo >= 10
    ? `${r.maxCombo}コンボまでつながったのはすごい！`
    : `クリア率${r.clearRate}%、最後まで踊りきったね！`;
  const advice = weak
    ? `次は「${weak.name}」を意識して、${weak.n}回中${weak.miss}回のMISSを減らそう。動きを大きくすると判定に入りやすいよ。`
    : "大きなミスはなし。この調子で速度を上げてみよう。";
  return praise + advice;
}


async function callGeminiModel(model, prompt) {
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 1024 },
      }),
      signal: AbortSignal.timeout(12000),
    }
  );
  const j = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(((j.error && j.error.message) || ("HTTP " + res.status)).slice(0, 300));
  const parts = j.candidates && j.candidates[0] && j.candidates[0].content
    ? j.candidates[0].content.parts || [] : [];
  const text = parts.map((p) => p.text || "").join("").trim();
  if (!text) throw new Error("empty Gemini response");
  return text;
}

async function callGemini(prompt) {
  if (!API_KEY) throw new Error("GEMINI_API_KEY is not set");
  let lastErr;
  for (const model of MODELS) {
    try { return { text: await callGeminiModel(model, prompt), model }; }
    catch (e) { lastErr = e; console.error("coach model failed:", model, e.message); }
  }
  throw lastErr;
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const result = sanitizeResult(req.body || {});
  try {
    const { text, model } = await callGemini(buildPrompt(result));
    return res.status(200).json({ comment: text, source: "gemini", model });
  } catch (e) {
    console.error("coach fallback:", e.message);
    return res.status(200).json({
      comment: fallbackComment(result), source: "fallback",
      error: String(e.message).slice(0, 200),
    });
  }
};
