export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
  }

  async function fetchGeminiWithRetry(url, payload, maxRetries) {
    var limit = typeof maxRetries === "number" ? maxRetries : 1;
    for (var attempt = 0; attempt <= limit; attempt++) {
      var response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      var rawBody = await response.text();
      var data = null;
      try {
        data = rawBody ? JSON.parse(rawBody) : null;
      } catch (e) {
        data = { error: { message: rawBody.slice(0, 200) || "Non-JSON response" } };
      }

      var errMsg = (data && data.error && data.error.message) || "";
      var isHighDemand =
        response.status === 503 ||
        response.status === 429 ||
        /high demand|overloaded|unavailable/i.test(errMsg);

      if (!isHighDemand || attempt === limit) {
        return { response: response, data: data };
      }

      await new Promise(function (resolve) {
        setTimeout(resolve, 600 * (attempt + 1));
      });
    }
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

  try {
    var body = req.body || {};
    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch (e) {
        body = {};
      }
    }

    var mode = body.mode || "chat";
    var message = body.message;
    var history = Array.isArray(body.history) ? body.history : [];
    var energy = typeof body.energy === "number" ? body.energy : 5;
    var maxEnergy = typeof body.maxEnergy === "number" ? body.maxEnergy : 5;
    var day = body.day || "mon";
    var turn = typeof body.turn === "number" ? body.turn : 1;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    var model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    var url =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);

    if (mode === "translate") {
      var translatePrompt = [
        "Translate the English or Japanese text into concise, natural Japanese for high school English study.",
        'Return ONLY valid JSON: {"japanese":"string","english":"string"}'
      ].join("\n");

      var tResult = await fetchGeminiWithRetry(url, {
        system_instruction: { parts: [{ text: translatePrompt }] },
        contents: [{ role: "user", parts: [{ text: message.slice(0, 500) }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.35
        }
      });

      var tRes = tResult.response;
      var tData = tResult.data;
      if (!tRes.ok || (tData && tData.error)) {
        var tErr = (tData && tData.error && tData.error.message) || "HTTP " + tRes.status;
        return res.status(tRes.status || 500).json({ error: "Gemini Error: " + tErr });
      }

      var tParsed = parseJsonLoose(extractText(tData));
      var english = String((tParsed && tParsed.english) || "").trim();
      var japanese = String((tParsed && tParsed.japanese) || "").trim();
      if (!english && !japanese) {
        return res.status(502).json({ error: "Translation failed" });
      }
      return res.status(200).json({ english: english || message, japanese: japanese });
    }

    var dayGuardMap = {
      mon: "Very guarded, defensive, and brief. Keeps emotional distance from the teacher.",
      tue: "Still cautious, slightly less cold if the teacher is polite.",
      wed: "Hesitant but willing to share small facts about missing class.",
      thu: "More open and candid, starting to trust the teacher.",
      fri: "Relaxed, friendly, and conversational while staying natural."
    };

    var rawTurns = history.slice(-6).map(function (item) {
      return {
        role: item && item.role === "model" ? "model" : "user",
        text: String((item && item.text) || "").slice(0, 400)
      };
    });
    rawTurns.push({ role: "user", text: message.slice(0, 600) });

    // Geminiのcontentsはuser始まり・交互roleに揃える
    var contents = [];
    for (var i = 0; i < rawTurns.length; i++) {
      var cur = rawTurns[i];
      if (contents.length === 0 && cur.role !== "user") continue;
      var prev = contents[contents.length - 1];
      if (prev && prev.role === cur.role) {
        prev.parts[0].text += "\n" + cur.text;
      } else {
        contents.push({ role: cur.role, parts: [{ text: cur.text }] });
      }
    }

    var systemPrompt = [
      "You are a foreign high school student visiting the nurse's office at lunch, talking with a teacher who is bad at English.",
      "Goal across Mon-Fri: gradually open up and build rapport through 5-turn days.",
      "Day: " + String(day) + " -> Stance: " + (dayGuardMap[String(day)] || dayGuardMap.mon),
      "Turn: " + Number(turn) + "/5.",
      "Target level: Eiken / university entrance exam prep around Target 1200.",
      "Current student energy: " + Number(energy) + " (cap " + Number(maxEnergy) + ").",
      "Keep student reply SHORT and simple (1 short sentence + 1 easy question, around 5-13 words).",
      "Evaluate ONLY the teacher's latest English message (NEVER critique your own reply):",
      "- energyDelta strictly -1, 0, or +1.",
      "- 'replyJa': natural concise Japanese translation of 'reply'.",
      "- 'userJa': natural concise Japanese translation of the teacher's message.",
      "- 'feedback': concise Japanese critique strictly about the teacher's English.",
      "- 'targetWordsInReply': array of Target 1200 words/phrases in 'reply'.",
      "- 'targetWordsInUser': array of Target 1200 words/phrases in the teacher's message.",
      'Return ONLY valid JSON: {"reply":"string","replyJa":"string","userJa":"string","energyDelta":-1|0|1,"feedback":"string","targetWordsInReply":["string"],"targetWordsInUser":["string"]}'
    ].join("\n");

    var result = await fetchGeminiWithRetry(url, {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: contents,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.65
      }
    });

    var response = result.response;
    var data = result.data;

    if (!response.ok || (data && data.error)) {
      var errMsg = (data &&
