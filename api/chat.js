export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
  }

  async function fetchGeminiWithRetry(url, payload, maxRetries = 2) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const data = await response.json();

      const errMsg = data?.error?.message || "";
      const isHighDemand =
        response.status === 503 ||
        response.status === 429 ||
        /high demand|overloaded|unavailable/i.test(errMsg);

      if (!isHighDemand || attempt === maxRetries) {
        return { response, data };
      }

      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }

  try {
    const {
      mode = "chat",
      message,
      history = [],
      energy = 5,
      mood = "guarded"
    } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    if (mode === "translate") {
      const translatePrompt = [
        "Translate the Japanese text into natural, concise English for a high school teacher talking to a foreign student.",
        "Target vocabulary level: Target 1200 (Eiken / university entrance exam prep).",
        'Return ONLY valid JSON: {"english":"string","note":"string"}'
      ].join("\n");

      const { response, data } = await fetchGeminiWithRetry(url, {
        system_instruction: { parts: [{ text: translatePrompt }] },
        contents: [{ role: "user", parts: [{ text: message.slice(0, 500) }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4
        }
      });

      if (!response.ok || data.error) {
        const errMsg = data?.error?.message || `HTTP ${response.status}`;
        return res
          .status(response.status || 500)
          .json({ error: `Gemini Error: ${errMsg}` });
      }

      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const match = rawText.match(/\{[\s\S]*\}/);
        parsed = match ? JSON.parse(match[0]) : null;
      }

      const english = String(parsed?.english || "").trim();
      if (!english) {
        return res.status(500).json({ error: "Translation failed" });
      }

      const words = english.match(/[A-Za-z0-9']+/g)?.length || 1;
      return res.status(200).json({
        english,
        words,
        note: parsed?.note || ""
      });
    }

    const safeHistory = Array.isArray(history)
      ? history.slice(-8).map((item) => ({
          role: item.role === "model" ? "model" : "user",
          parts: [{ text: String(item.text || "").slice(0, 1000) }]
        }))
      : [];

    const contents = [
      ...safeHistory,
      { role: "user", parts: [{ text: message.slice(0, 1000) }] }
    ];

    const systemPrompt = [
      "You are a foreign high school student who has been absent from school, talking with a slightly nervous English teacher during a 5-minute lunch break.",
      "Target level: Eiken / university entrance exam prep around Target 1200.",
      "Current student energy (0-5): " + Number(energy) + ".",
      "Current student mood: " + String(mood) + ".",
      "Keep student reply SHORT and simple (1 short sentence + 1 easy question, around 8-16 words total).",
      "Evaluate ONLY the teacher's latest English message (NEVER critique or mention your own reply's phrasing or naturalness):",
      "- energyDelta strictly -1, 0, or +1:",
      "  * +1: ambitious/good Target 1200 word, idiom, or clear subordinate clause/reason.",
      "  * 0: natural and acceptable, even if simple.",
      "  * -1: spelling/grammar mistake, unclear meaning, or too terse/dry ('Yes.', 'OK.', single word).",
      "- 'feedback': concise Japanese critique strictly about the teacher's English (spelling, grammar, naturalness, and how to upgrade using Target 1200). Do NOT refer to the student's/AI's own reply.",
      "- 'targetWordsInReply': array of exact English words/phrases from your 'reply' that belong around Target 1200 level (for highlighting).",
      "- 'targetWordsInUser': array of exact English words/phrases from the teacher's message that belong around Target 1200 level.",
      "- 'translation': natural Japanese translation of 'reply'.",
      "Return ONLY valid JSON matching this schema:",
      '{"reply":"string","translation":"string","energyDelta":-1|0|1,"mood":"happy|neutral|guarded|tired","feedback":"string","highlightWord":"string","targetWordsInReply":["string"],"targetWordsInUser":["string"]}'
    ].join("\n");

    const { response, data } = await fetchGeminiWithRetry(url, {
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents,
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.65
      }
    });

    if (!response.ok || data.error) {
      const errMsg = data?.error?.message || `HTTP ${response.status}`;
      return res
        .status(response.status || 500)
        .json({ error: `Gemini Error: ${errMsg}` });
    }

    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const match = rawText.match(/\{[\s\S]*\}/);
      parsed = match ? JSON.parse(match[0]) : null;
    }

    if (!parsed || typeof parsed.reply !== "string") {
      return res.status(500).json({ error: "Invalid JSON returned from Gemini" });
    }

    let delta = Number(parsed.energyDelta);
    if (delta > 0) delta = 1;
    else if (delta < 0) delta = -1;
    else delta = 0;

    const cleanWords = (arr) =>
      Array.isArray(arr)
        ? arr.map((w) => String(w || "").trim()).filter(Boolean).slice(0, 8)
        : [];

    return res.status(200).json({
      reply: parsed.reply,
      translation: parsed.translation || "",
      energyDelta: delta,
      mood: parsed.mood || "neutral",
      feedback: parsed.feedback || "",
      highlightWord: parsed.highlightWord || "",
      targetWordsInReply: cleanWords(parsed.targetWordsInReply),
      targetWordsInUser: cleanWords(parsed.targetWordsInUser)
    });
  } catch (err) {
    return res.status(500).json({ error: `Server Error: ${err.message}` });
  }
}
