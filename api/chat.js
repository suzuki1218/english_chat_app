export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
  }

  try {
    const { message, history = [], energy = 100 } = req.body || {};
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "Message is required" });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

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
      "Current student energy (0-100): " + Number(energy) + ".",
      "Evaluate the teacher's English for Eiken / university entrance exam prep (around Target 1200 level):",
      "- Bold/ambitious English (Target 1200 vocabulary, idioms, subordinate clauses, thoughtful questions): +8 to +18 energyDelta.",
      "- Minor spelling or grammar mistakes with good effort: -5 to -10 energyDelta.",
      "- Serious grammar errors or unclear meaning: -12 to -20 energyDelta.",
      "- Too terse/dry replies (e.g., 'Yes.', 'OK.', 'Good.', single words): -8 to -15 energyDelta.",
      "Keep student reply in natural, concise English (1-2 short sentences) plus one follow-up question.",
      "Keep feedback in concise Japanese (correction, better Target 1200 phrasing, reason).",
      "Return ONLY valid JSON matching this schema:",
      '{"reply":"string","energyDelta":number,"mood":"happy|neutral|guarded|tired","feedback":"string","highlightWord":"string"}'
    ].join("\n");

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.7
        }
      })
    });

    const data = await response.json();
    if (!response.ok || data.error) {
      const errMsg = data?.error?.message || `HTTP ${response.status}`;
      return res.status(response.status || 500).json({ error: `Gemini Error: ${errMsg}` });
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

    const clampedDelta = Math.max(-25, Math.min(20, Number(parsed.energyDelta) || 0));

    return res.status(200).json({
      reply: parsed.reply,
      energyDelta: clampedDelta,
      mood: parsed.mood || "neutral",
      feedback: parsed.feedback || "",
      highlightWord: parsed.highlightWord || ""
    });
  } catch (err) {
    return res.status(500).json({ error: `Server Error: ${err.message}` });
  }
}
