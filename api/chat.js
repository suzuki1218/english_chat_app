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
      maxEnergy = 8,
      day = "mon",
      turn = 1
    } = req.body || {};

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    const url =
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=" +
      apiKey;

    if (mode === "translate") {
      const translatePrompt = [
        "Translate the English or Japanese text into concise, natural Japanese for high school English study.",
        'Return ONLY valid JSON: {"japanese":"string","english":"string"}'
      ].join("\n");

      const { response, data } = await fetchGeminiWithRetry(url, {
        system_instruction: { parts: [{ text: translatePrompt }] },
        contents: [{ role: "user", parts: [{ text: message.slice(0, 500) }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.35
        }
      });

      if (!response.ok || data.error) {
        const errMsg = data?.error?.message || "HTTP " + response.status;
        return res.status(response.status || 500).json({ error: "Gemini Error: " + errMsg });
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
      const japanese = String(parsed?.japanese || "").trim();
      if (!english && !japanese) {
        return res.status(500).json({ error: "Translation failed" });
      }
      return res.status(200).json({ english: english || message, japanese });
    }

    const dayGuardMap = {
      mon: "Very guarded, defensive, and brief. Keeps emotional distance from the teacher.",
      tue: "Still cautious, slightly less cold if the teacher is polite.",
      wed: "Hesitant but willing to share small facts about missing class.",
      thu: "More open and candid, starting to trust the teacher.",
      fri: "Relaxed, friendly, and conversational while staying natural."
    };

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
      "You are a foreign high school student visiting the nurse's office at lunch, talking with a teacher who is bad at English.",
      "Goal across Mon-Fri: gradually open up and build rapport through 5-turn days.",
      "Day: " + String(day) + " -> Stance: " + (dayGuardMap[String(day)] || dayGuardMap.mon),
      "Turn: " + Number(turn) + "/5.",
      "Target level: Eiken / university entrance exam prep around Target 1200.",
      "Current student energy: " + Number(energy) + " (cap " + Number(maxEnergy) + ").",
      "Keep student reply SHORT and simple (1 short sentence + 1 easy question, around 5-13 words).",
      "Evaluate ONLY the teacher's latest English message (NEVER critique your own reply):",
      "- energyDelta strictly -1, 0, or +1:",
      "  * +1: good Target 1200 word/phrase, clear reason, or genuine effort.",
      "  * 0: acceptable simple English.",
      "  * -1: clear grammar/spelling error or overly terse reply ('Yes.', 'OK.').",
      "- 'replyJa': natural concise Japanese translation of 'reply'.",
      "- 'userJa': natural concise Japanese translation of the teacher's message.",
      "- 'feedback': concise Japanese critique strictly about the teacher's English.",
      "- 'targetWordsInReply': array of Target 1200 words/phrases in 'reply'.",
      "- 'targetWordsInUser': array of Target 1200 words/phrases in the teacher's message.",
      'Return ONLY valid JSON: {"reply":"string","replyJa":"string","userJa":"string","energyDelta":-1|0|1,"feedback":"string","targetWordsInReply":["string"],"targetWordsInUser":["string"]}'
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
      const errMsg = data?.error?.message || "HTTP " + response.status;
      return res.status(response.status || 500).json({ error: "Gemini Error: " + errMsg });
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
      replyJa: String(parsed.replyJa || ""),
      userJa: String(parsed.userJa || ""),
      energyDelta: delta,
      feedback: parsed.feedback || "",
      targetWordsInReply: cleanWords(parsed.targetWordsInReply),
      targetWordsInUser: cleanWords(parsed.targetWordsInUser)
    });
  } catch (err) {
    return res.status(500).json({ error: "Server Error: " + err.message });
  }
}
