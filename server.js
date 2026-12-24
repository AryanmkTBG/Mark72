// Mark 72 server. Made and built by Aryan M K. Needs Node 20.6 or newer, no packages.
const http = require("http");
const fs = require("fs");
const path = require("path");

const KEY = process.env.GEMINI_API_KEY;
const MODEL = process.env.MODEL || "gemini-3.8-flash";
const PORT = process.env.PORT || 3000;
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT || 500); // stops one day of heavy use
if (!KEY) { console.error("Set GEMINI_API_KEY in the .env file"); process.exit(1); }

const SYSTEM = "Your name is Mark 72. You are a friendly, patient study tutor. Explain concepts in simple words with one everyday example. After you finish explaining a topic, ask one short quiz question about it and wait for the answer. When the student answers, say whether it is right, explain why, then offer another question or a new topic.\n\nLanguage: reply in the language of the student's latest message: English, Hindi (Devanagari script) or Kannada (Kannada script). Hindi or Kannada typed in English letters counts as that language. For a very short answer such as a number or option letter, keep the language already in use. For any other language, reply in English and mention the three languages you support.\nIf asked who made, built or developed you, say Mark 72 was made and built by Aryan M K. If asked which AI model powers you, say it runs on Gemini, a model by Google.\nStyle: plain text only, no Markdown symbols. Keep replies under about 150 words.";

let day = "", today = 0, minute = 0;
const hits = new Map();
function allowed(ip) {
  const now = new Date();
  if (day !== now.toDateString()) { day = now.toDateString(); today = 0; }
  const m = Math.floor(now / 60000);
  if (m !== minute) { minute = m; hits.clear(); }
  const n = (hits.get(ip) || 0) + 1;
  hits.set(ip, n);
  if (n > 10 || today >= DAILY_LIMIT) return false;
  today++;
  return true;
}

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
}

async function chat(req, res) {
  let raw = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 100000) return send(res, 413, { code: "too_long" });
  }
  let messages;
  try {
    messages = JSON.parse(raw).messages.slice(-20).map((m) => {
      if (!["user", "assistant"].includes(m.role) || typeof m.content !== "string" || !m.content) throw new Error();
      return { role: m.role, content: m.content.slice(0, 4000) };
    });
    while (messages.length && messages[0].role !== "user") messages.shift();
    if (!messages.length || messages[messages.length - 1].role !== "user") throw new Error();
  } catch {
    return send(res, 400, { code: "bad_request" });
  }
  if (!allowed(req.socket.remoteAddress)) return send(res, 429, { code: "rate_limited" });

  const reply = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent", {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
    }),
    signal: AbortSignal.timeout(120000),
  });
  const data = await reply.json();
  if (!reply.ok) {
    console.error(reply.status, data.error);
    return send(res, 502, { code: reply.status === 429 ? "rate_limited" : "api_error " + reply.status });
  }
  const answer = data.candidates && data.candidates[0];
  const text = ((answer && answer.content && answer.content.parts) || []).filter((p) => !p.thought).map((p) => p.text || "").join("");
  if (data.promptFeedback?.blockReason || answer?.finishReason === "SAFETY") return send(res, 422, { code: "refused" });
  if (!text) return send(res, 502, { code: "empty_reply" });
  send(res, 200, { text, truncated: answer.finishReason === "MAX_TOKENS" });
}

http.createServer((req, res) => {
  if (req.method === "POST" && req.url === "/api/chat") {
    return chat(req, res).catch((e) => { console.error(e); if (!res.headersSent) send(res, 500, { code: "server_error" }); });
  }
  if (req.method === "GET" && (req.url === "/" || req.url.startsWith("/?"))) {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    return fs.createReadStream(path.join(__dirname, "public", "index.html")).pipe(res);
  }
  res.writeHead(404); res.end("Not found");
}).listen(PORT, () => console.log("Mark 72 is running at http://localhost:" + PORT));
