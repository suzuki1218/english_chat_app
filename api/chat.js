export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
  }

  async function fetchGeminiWithRetry(url, payload, maxRetries) {
    var limit = typeof maxRetries === "number" ? maxRetries : 1;
    var lastResult = null;
    for (var attempt = 0; attempt <= limit; attempt++) {
      try {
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

        lastResult = { response: response, data: data };

        var errMsg = (data && data.error && data.error.message) || "";
        var isHighDemand =
          response.status === 503 ||
          response.status === 429 ||
          /high demand|overloaded|unavailable/i.test(errMsg);

        if (!isHighDemand || attempt === limit) {
          return lastResult;
        }

        await new Promise(function (resolve) {
          setTimeout(resolve, 400 * (attempt + 1));
        });
      } catch (err) {
        lastResult = {
          response: { ok: false, status: 502 },
          data: { error: { message: "Fetch failed: " + err.message } }
        };
        if (attempt === limit) return lastResult;
        await new Promise(function (resolve) {
          setTimeout(resolve, 400 * (attempt + 1));
        });
      }
    }
    return lastResult;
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
    var message = typeof body.message === "string" ? body.message.trim() : "";
    var history = Array.isArray(body.history) ? body.history : [];
    var energy = typeof body.energy === "number" ? body.energy : 5;
    var maxEnergy = typeof body.maxEnergy === "number" ? body.maxEnergy : 5;
    var day = body.day || "mon";
    var turn = typeof body.turn === "number" ? body.turn : 1;

    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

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
      var translatePrompt = [
        "Translate the English or Japanese text into concise, natural Japanese and English for high school study.",
        'Return ONLY valid JSON: {"japanese":"string","english":"string"}'
      ].join("\n");

      var tResult = await fetchGeminiWithRetry(url, {
        system_instruction: { parts: [{ text: translatePrompt }] },
        contents: [{ role: "user", parts: [{ text: message.slice(0, 300) }] }],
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
      mon: "Very guarded, defensive, and brief.",
      tue: "Still cautious, slightly less cold.",
      wed: "Hesitant, shares small facts.",
      thu: "More open and candid.",
      fri: "Relaxed and friendly."
    };

    var rawTurns = history.slice(-4).map(function (item) {
      return {
        role: item && item.role === "model" ? "model" : "user",
        text: String((item && item.text) || "").slice(0, 220)
      };
    });
    rawTurns.push({ role: "user", text: message.slice(0, 320) });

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
      "Foreign high school student in nurse's office at lunch with teacher bad at English.",
      "Day: " + String(day) + " (" + (dayGuardMap[String(day)] || dayGuardMap.mon) + "), Turn: " + Number(turn) + "/5.",
      "Level: Target 1200. Energy: " + Number(energy) + "/" + Number(maxEnergy) + ".",
      "Short reply (1 sentence + 1 easy question). Critique ONLY teacher's English.",
      'JSON only: {"reply":"string","replyJa":"string","userJa":"string","energyDelta":-1|0|1,"feedback":"string","targetWordsInReply":["string"],"targetWordsInUser":["string"]}'
    ].join("\n");

    var result = await fetchGeminiWithRetry(url, {
      system_instruction
