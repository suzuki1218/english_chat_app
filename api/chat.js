export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY is not set" });
  }

  try {
    const { message } = req.body;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [
            {
              text: "You are a friendly English tutor for Japanese high school students. Reply in simple English in 1-2 short sentences, and end with one easy follow-up question."
            }
          ]
        },
        contents: [{ role: "user", parts: [{ text: message }] }]
      })
    });

    const data = await response.json();

    // Gemini側からエラーが返ってきた場合、その内容をそのまま画面に出す
    if (!response.ok || data.error) {
      const errMsg = data?.error?.message || `HTTP ${response.status}`;
      return res.status(response.status || 500).json({ error: `Gemini Error: ${errMsg}` });
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) {
      return res.status(500).json({ error: "No text returned from Gemini" });
    }

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: `Server Error: ${err.message}` });
  }
}
