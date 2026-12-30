export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
  }

  function extractText(data) {
    var parts =
      data &&
      data.candidates &&
      data.candidates[0] &&
      data.candidates[0].content &&
      data.candidates[0].content.parts;
    if (!Array.isArray(parts)) return "";
    return parts
      .map(function (p) { return (p && p.text) || ""; })
      .join("")
      .trim();
  }

  function parseJsonLoose(text) {
    if (!text) return null;
    try {
      return JSON.parse(text);
    } catch (e) {
      var cleaned = text.replace(/```json|```/gi, "").trim();
      var match = cleaned.match(/\{[\s\S]*\}/);
      if (!match) return null;
      try {
        return JSON.parse(match[0]);
      } catch (e2) {
        return null;
      }
    }
  }

  async function callGeminiWithRetry(url, payload, maxRetries) {
    var limit = typeof maxRetries === "number" ? maxRetries : 2;
    var lastRes = null;
    var lastRaw = "";
    var lastData = null;

    for (var attempt = 0; attempt <= limit; attempt++) {
      var response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      var rawText = await response.text();
      var data = parseJsonLoose(rawText);

      lastRes = response;
      lastRaw = rawText;
      lastData = data;

      var errMsg = (data && data.error && data.error.message) || "";
      var retryable =
        response.status === 429 ||
        response.status === 503 ||
        /high demand|overloaded|unavailable|rate limit|quota/i.test(errMsg);

      if (!retryable || attempt === limit) {
        return { response: lastRes, rawText: lastRaw, data: lastData };
      }

      await new Promise(function (resolve) {
        setTimeout(resolve, 500 * (attempt + 1) + Math.floor(Math.random() * 250));
      });
    }
  }

  try {
    var body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    var mode = body.mode || "chat";
    var message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    var day = String(body.day || "mon");
    var turn = Number(body.turn || 1);
    var energy = Number(body.energy || 5);
    var maxEnergy = Number(body.maxEnergy || 5);

    var envModel = String(process.env.GEMINI_MODEL || "").trim();
    var model =
      !envModel || envModel === "gemini-2.5-flash-lite"
        ? "gemini-3.5-flash-lite"
        : envModel;

    var url =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);

    if (mode === "translate") {
      var tOut = await callGeminiWithRetry(
        url,
        {
          contents: [
            {
              role: "user",
              parts: [
                {
                  text:
                    'Translate for high school English study. Return ONLY JSON {"english":"...","japanese":"..."}: ' +
                    message.slice(0, 300)
                }
              ]
            }
          ],
          generationConfig: { responseMimeType: "application/json", temperature: 0.35 }
        },
        1
      );
      if (!tOut.response.ok || (tOut.data && tOut.data.error)) {
        return res.status(tOut.response.status || 500).json({
          error:
            "Gemini Error: " +
            ((tOut.data && tOut.data.error && tOut.data.error.message) || tOut.rawText.slice(0, 180))
        });
      }
      var tParsed = parseJsonLoose(extractText(tOut.data));
      return res.status(200).json({
        english: (tParsed && tParsed.english) || message,
        japanese: (tParsed && tParsed.japanese) || ""
      });
    }

    var dayGuardMap = {
      mon: "Very guarded, defensive, and brief.",
      tue: "Still cautious, slightly less cold.",
      wed: "Hesitant, shares small facts.",
      thu: "More open and candid.",
      fri: "Relaxed and friendly."
    };

    var history = Array.isArray(body.history) ? body.history.slice(-4) : [];
    var contents = [];
    for (var i = 0; i < history.length; i++) {
      var h = history[i];
      var role = h && h.role === "model" ? "model" : "user";
      var text = String((h && h.text) || "").slice(0, 220);
      if (!text) continue;
      if (contents.length === 0 && role !== "user") continue;
      var prev = contents[contents.length - 1];
      if (prev && prev.role === role) {
        prev.parts[0].text += "\n" + text;
      } else {
        contents.push({ role: role, parts: [{ text: text }] });
      }
    }
    contents.push({ role: "user", parts: [{ text: message.slice(0, 320) }] });

    var systemPrompt = [
      "You are a foreign high school student in the nurse's office at lunch, talking with a teacher who is bad at English.",
      "Day: " + day + " (" + (dayGuardMap[day] || dayGuardMap.mon) + "), Turn: " + turn + "/5, Energy: " + energy + "/" + maxEnergy + ".",
      "Level: Target 1200. Keep student reply SHORT (1 sentence + 1 easy question).",
      "Evaluate ONLY the teacher's latest English message (NEVER critique your own reply).",
      "Language rules:",
      "- 'reply': natural short English.",
      "- 'replyJa', 'userJa', 'feedback': MUST be written in natural Japanese (NEVER English for 'feedback').",
      "- 'feedback': concise Japanese explanation of what was good/awkward in the teacher's English (grammar, nuance, Target 1200 usage).",
      'Return ONLY JSON: {"reply":"string","replyJa":"string","userJa":"string","energyDelta":-1|0|1,"feedback":"string","targetWordsInReply":["string"],"targetWordsInUser":["string"]}'
    ].join("\n");

    var out = await callGeminiWithRetry(
      url,
      {
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: contents,
        generationConfig: { responseMimeType: "application/json", temperature: 0.5 }
      },
      2
    );

    if (!out.response.ok || (out.data && out.data.error)) {
      return res.status(out.response.status || 500).json({
        error:
          "Gemini Error: " +
          ((out.data && out.data.error && out.data.error.message) || out.rawText.slice(0, 180))
      });
    }

    var outText = extractText(out.data);
    var parsed = parseJsonLoose(outText);
    var reply = (parsed && parsed.reply) || outText.slice(0, 180) || "Okay.";
    var delta = Number(parsed && parsed.energyDelta);
    if (delta > 0) delta = 1;
    else if (delta < 0) delta = -1;
    else delta = 0;

    return res.status(200).json({
      reply: String(reply),
      replyJa: String((parsed && parsed.replyJa) || ""),
      userJa: String((parsed && parsed.userJa) || ""),
      energyDelta: delta,
      feedback: String((parsed && parsed.feedback) || ""),
      targetWordsInReply: Array.isArray(parsed && parsed.targetWordsInReply)
        ? parsed.targetWordsInReply.slice(0, 6)
        : [],
      targetWordsInUser: Array.isArray(parsed && parsed.targetWordsInUser)
        ? parsed.targetWordsInUser.slice(0, 6)
        : []
    });
  } catch (err) {
    return res.status(500).json({ error: "Server Error: " + err.message });
  }
}
