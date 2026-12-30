module.exports = async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  var apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
  }

  try {
    var body = req.body || {};
    if (typeof body === "string") {
      body = JSON.parse(body);
    }

    var mode = body.mode || "chat";
    var message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) {
      return res.status(400).json({ error: "Message is required" });
    }

    var model = process.env.GEMINI_MODEL || "gemini-2.5-flash-lite";
    var url =
      "https://generativelanguage.googleapis.com/v1beta/models/" +
      encodeURIComponent(model) +
      ":generateContent?key=" +
      encodeURIComponent(apiKey);

    var contents = [];
    if (mode === "translate") {
      contents = [{ role: "user", parts: [{ text: message.slice(0, 300) }] }];
    } else {
      var history = Array.isArray(body.history) ? body.history.slice(-4) : [];
      for (var i = 0; i < history.length; i++) {
        var h = history[i];
        var role = h && h.role === "model" ? "model" : "user";
        var text = String((h && h.text) || "").slice(0, 200);
        if (!text) continue;
        if (contents.length === 0 && role !== "user") continue;
        var prev = contents[contents.length - 1];
        if (prev && prev.role === role) {
          prev.parts[0].text += "\n" + text;
        } else {
          contents.push({ role: role, parts: [{ text: text }] });
        }
      }
      contents.push({ role: "user", parts: [{ text: message.slice(0, 300) }] });
    }

    var prompt =
      mode === "translate"
        ? 'Translate to short natural English and Japanese. JSON only: {"english":"string","japanese":"string"}'
        : 'Foreign student in nurse office at lunch. Day:' +
          String(body.day || "mon") +
          " Turn:" +
          Number(body.turn || 1) +
          "/5 Energy:" +
          Number(body.energy || 5) +
          '/5. Short reply + critique ONLY teacher English. JSON only: {"reply":"string","replyJa":"string","userJa":"string","energyDelta":-1,"feedback":"string","targetWordsInReply":[],"targetWordsInUser":[]}';

    var response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: prompt }] },
        contents: contents,
        generationConfig: { responseMimeType: "application/json", temperature: 0.6 }
      })
    });

    var rawText = await response.text();
    var data = null;
    try {
      data = rawText ? JSON.parse(rawText) : null;
    } catch (e) {
      return res.status(502).json({ error: "Upstream non-JSON: " + rawText.slice(0, 160) });
    }

    if (!response.ok || (data && data.error)) {
      var errMsg = (data && data.error && data.error.message) || "HTTP " + response.status;
      return res.status(response.status || 500).json({ error: "Gemini Error: " + errMsg });
    }

    var parts =
      (data &&
        data.candidates &&
        data.candidates[0] &&
        data.candidates[0].content &&
        data.candidates[0].content.parts) ||
      [];
    var outText = parts.map(function (p) { return (p && p.text) || ""; }).join("").trim();

    var parsed = null;
    try {
      parsed = JSON.parse(outText);
    } catch (e2) {
      var m = outText.match(/\{[\s\S]*\}/);
      if (m) {
        try { parsed = JSON.parse(m[0]); } catch (e3) { parsed = null; }
      }
    }

    if (mode === "translate") {
      return res.status(200).json({
        english: (parsed && parsed.english) || message,
        japanese: (parsed && parsed.japanese) || ""
      });
    }

    var reply = (parsed && parsed.reply) || outText.slice(0, 160) || "Okay.";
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
      targetWordsInReply: Array.isArray(parsed && parsed.targetWordsInReply) ? parsed.targetWordsInReply.slice(0, 6) : [],
      targetWordsInUser: Array.isArray(parsed && parsed.targetWordsInUser) ? parsed.targetWordsInUser.slice(0, 6) : []
    });
  } catch (err) {
    return res.status(500).json({ error: "Handler Error: " + err.message });
  }
};
