<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>保健室の昼休み - 5ターン英語ADV</title>
  <style>
    :root {
      --bg: #f6efe2;
      --stage: #efe3cb;
      --stage-top: #fbf6eb;
      --card: #fffdf7;
      --text: #4a3c2c;
      --muted: #85735c;
      --leaf: #5b9a6f;
      --leaf-dark: #3f7a53;
      --leaf-soft: #e2f3d5;
      --leaf-border: #9fd09a;
      --cream-border: #d9c7a8;
      --good: #2e8b57;
      --bad: #d95d43;
      --vocab-blue: #1d4ed8;
      --shadow: 0 8px 0 rgba(166, 143, 110, 0.22);
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: "Hiragino Maru Gothic ProN", "Rounded Mplus 1c", system-ui, -apple-system, sans-serif;
      background:
        radial-gradient(circle at 18% 12%, rgba(159, 208, 154, 0.28) 0, transparent 36%),
        radial-gradient(circle at 85% 88%, rgba(217, 199, 168, 0.35) 0, transparent 40%),
        var(--bg);
      color: var(--text);
      display: flex;
      justify-content: center;
      padding: 18px;
      min-height: 100vh;
    }
    .app {
      width: 100%;
      max-width: 820px;
      background: var(--card);
      border: 3px solid var(--cream-border);
      border-radius: 28px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      box-shadow: var(--shadow);
    }
    .hud {
      display: flex;
      justify-content: flex-start;
      align-items: center;
      gap: 12px 16px;
      flex-wrap: wrap;
      background: #f8f1e4;
      border: 2px dashed var(--cream-border);
      border-radius: 20px;
      padding: 10px 14px;
    }
    .days {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .day-pill {
      padding: 5px 11px;
      border-radius: 999px;
      font-size: 0.85rem;
      font-weight: 700;
      background: #e9dec9;
      color: var(--muted);
      border: 2px solid transparent;
    }
    .day-pill.active {
      background: var(--leaf);
      color: #fffdf7;
      border-color: var(--leaf-dark);
    }
    .day-pill.done {
      background: var(--leaf-soft);
      color: var(--leaf-dark);
      border-color: var(--leaf-border);
    }
    .stats {
      display: flex;
      gap: 10px;
      align-items: center;
      font-weight: 700;
      flex-wrap: wrap;
    }
    .status-badge {
      padding: 5px 12px;
      border-radius: 999px;
      background: var(--leaf-dark);
      color: #fffdf7;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.85rem;
      font-weight: 700;
      box-shadow: 0 3px 0 rgba(43, 86, 58, 0.35);
      white-space: nowrap;
    }
    .hearts {
      color: var(--bad);
      font-size: 1.25rem;
      letter-spacing: 0.08em;
      background: #fffdf7;
      padding: 2px 10px;
      border-radius: 999px;
      border: 2px solid var(--cream-border);
      white-space: nowrap;
    }
    .stage {
      position: relative;
      height: 332px;
      border-radius: 24px;
      border: 3px solid var(--cream-border);
      background: linear-gradient(180deg, var(--stage-top) 0%, var(--stage) 76%, #d9e7cf 76%, #c6dcb8 100%);
      overflow: hidden;
      padding: 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .bubbles {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 14px;
      z-index: 2;
    }
    .bubble {
      max-width: 48%;
      background: #fffdf7;
      border: 2.5px solid var(--cream-border);
      border-radius: 22px;
      padding: 12px 16px;
      line-height: 1.55;
      min-height: 66px;
      box-shadow: 0 5px 0 rgba(166, 143, 110, 0.2);
    }
    .bubble.teacher {
      background: var(--leaf-soft);
      border-color: var(--leaf-border);
    }
    .target-word {
      color: #b45309;
      font-weight: 800;
      background: rgba(254, 240, 138, 0.65);
      border-radius: 6px;
      padding: 0 3px;
    }
    .hs-word {
      color: var(--vocab-blue);
      font-weight: 800;
      background: #dbeafe;
      border-radius: 5px;
      padding: 0 4px;
    }
    .sprites {
      position: absolute;
      inset: 82px 0 0 0;
      display: flex;
      justify-content: center;
      align-items: flex-end;
      gap: 42px;
      pointer-events: none;
    }
    .sprite-slot {
      width: 186px;
      height: 232px;
      border-radius: 26px 26px 12px 12px;
      border: 2.5px dashed rgba(133, 115, 92, 0.45);
      background: rgba(255, 253, 247, 0.72);
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      overflow: hidden;
      transition: transform 0.22s ease, filter 0.22s ease, border-color 0.22s ease;
    }
    .sprite-slot[data-mood="happy"] {
      filter: brightness(1.04) saturate(1.1);
      transform: translateY(-5px);
      border-color: var(--leaf-border);
    }
    .sprite-slot[data-mood="low"] {
      filter: brightness(0.92) saturate(0.8);
      transform: translateY(4px) rotate(-1.5deg);
      border-color: #e89b88;
    }
    .mood-tag {
      position: absolute;
      top: 10px;
      right: 10px;
      padding: 2px 9px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 700;
      background: var(--leaf-dark);
      color: #fffdf7;
    }
    .sprite-slot[data-mood="low"] .mood-tag { background: var(--bad); }
    .feedback {
      border: 2px solid var(--leaf-border);
      border-left: 7px solid var(--leaf);
      background: #f4faee;
      padding: 12px 14px;
      border-radius: 18px;
      font-size: 0.92rem;
      line-height: 1.55;
    }
    .review-panel {
      border: 2.5px solid var(--cream-border);
      background: #fbf7ef;
      border-radius: 22px;
      padding: 14px 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .review-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      font-weight: 800;
    }
    .review-item {
      background: #fffdf7;
      border: 1.5px solid var(--cream-border);
      border-radius: 14px;
      padding: 10px 12px;
      font-size: 0.9rem;
      line-height: 1.5;
    }
    .review-who {
      font-size: 0.76rem;
      font-weight: 800;
      color: var(--leaf-dark);
      margin-bottom: 2px;
    }
    .review-ja {
      color: var(--muted);
      font-size: 0.85rem;
      margin-top: 3px;
    }
    .composer { display: flex; gap: 10px; }
    input[type="text"] {
      flex: 1;
      border: 2.5px solid var(--cream-border);
      border-radius: 999px;
      padding: 11px 16px;
      font-size: 1rem;
      background: #fffdf7;
      color: var(--text);
      outline: none;
    }
    input[type="text"]:focus { border-color: var(--leaf); }
    .btn {
      border: 2px solid var(--leaf-dark);
      border-radius: 999px;
      padding: 9px 16px;
      font-weight: 700;
      cursor: pointer;
      background: var(--leaf);
      color: #fffdf7;
      box-shadow: 0 4px 0 var(--leaf-dark);
      transition: transform 0.08s ease;
      white-space: nowrap;
    }
    .btn:active:not(:disabled) {
      transform: translateY(2px);
      box-shadow: 0 2px 0 var(--leaf-dark);
    }
    .btn.secondary {
      background: #efe3cb;
      color: var(--text);
      border-color: var(--cream-border);
      box-shadow: 0 4px 0 #cbb692;
    }
    .btn:disabled {
      opacity: 0.55;
      cursor: not-allowed;
      box-shadow: none;
    }
    .delta-pos { color: var(--good); }
    .delta-neg { color: var(--bad); }
  </style>
</head>
<body>
  <div class="app">
    <div class="hud">
      <div id="days" class="days"></div>
      <div class="stats">
        <span id="statusBadge" class="status-badge">1/5turns</span>
        <span id="hearts" class="hearts">♥♥♥♥♥</span>
        <button id="reviewBtn" class="btn secondary" type="button">今日の復習</button>
        <button id="nextDayBtn" class="btn secondary" type="button" hidden>次の日へ</button>
        <button id="resetBtn" class="btn secondary" type="button">最初から</button>
      </div>
    </div>

    <div class="stage">
      <div class="bubbles">
        <div class="bubble">
          <div id="studentText">Don't come closer. Why are you here?</div>
        </div>
        <div class="bubble teacher">
          <div id="teacherText">...</div>
        </div>
      </div>

      <div class="sprites">
        <div id="studentSlot" class="sprite-slot" data-mood="low">
          <svg viewBox="0 0 180 220" width="100%" height="100%" aria-label="生徒">
            <circle cx="90" cy="70" r="35" fill="#f7d7b5" stroke="#6b533b" stroke-width="3" />
            <path d="M36 212 C42 142, 138 142, 144 212 Z" fill="#7bb686" stroke="#476e4f" stroke-width="3" />
            <circle cx="77" cy="68" r="4.5" fill="#4a3c2c" />
            <circle cx="103" cy="68" r="4.5" fill="#4a3c2c" />
            <path d="M79 86 Q90 96 101 86" fill="none" stroke="#4a3c2c" stroke-width="3" stroke-linecap="round" />
          </svg>
          <span id="studentMoodTag" class="mood-tag">警戒</span>
        </div>
        <div id="teacherSlot" class="sprite-slot" data-mood="normal">
          <svg viewBox="0 0 180 220" width="100%" height="100%" aria-label="先生">
            <circle cx="90" cy="70" r="35" fill="#fce4c4" stroke="#6b533b" stroke-width="3" />
            <path d="M34 212 C40 140, 140 140, 146 212 Z" fill="#a7c97a" stroke="#5b753b" stroke-width="3" />
            <circle cx="77" cy="68" r="4.5" fill="#4a3c2c" />
            <circle cx="103" cy="68" r="4.5" fill="#4a3c2c" />
            <line x1="78" y1="88" x2="102" y2="88" stroke="#4a3c2c" stroke-width="3" stroke-linecap="round" />
          </svg>
          <span id="teacherMoodTag" class="mood-tag">必死</span>
        </div>
      </div>
    </div>

    <div id="feedbackBox" class="feedback">
      <strong>解説：</strong> 英語で返答してください。日本語で入力すると和訳アシストとして1ターン消費します。
    </div>

    <section id="reviewPanel" class="review-panel" hidden>
      <div class="review-header">
        <span id="reviewTitle">今日の英語＆和訳一覧（青字＝高校レベル語彙）</span>
        <button id="closeReviewBtn" class="btn secondary" type="button">閉じる</button>
      </div>
      <div id="reviewList"></div>
    </section>

    <form id="form" class="composer">
      <input id="input" type="text" placeholder="英語で入力（日本語入力は1ターン消費して和訳送信）" autocomplete="off" required />
      <button id="sendBtn" class="btn" type="submit">送信</button>
    </form>
  </div>

  <script>
    var DAYS = ["mon", "tue", "wed", "thu", "fri"];
    var MAX_ENERGY = 5;
    var INITIAL_ENERGY = 5;
    var MAX_TURNS = 5;

    var TARGET_WORDS = [
      "absent", "appreciate", "avoid", "suggest", "attend", "hesitate",
      "notice", "require", "support", "concern", "consider", "mention",
      "improve", "encourage", "comfortable", "anxious", "nervous", "honest",
      "explain", "prepare", "recover", "situation", "reason", "effort"
    ];

    var HS_LEVEL_WORDS = TARGET_WORDS.concat([
      "advice", "afraid", "alone", "already", "always", "angry", "answer",
      "arrive", "ask", "believe", "borrow", "bother", "care", "chance",
      "change", "check", "choose", "class", "clear", "decide", "difficult",
      "during", "enough", "especially", "example", "experience", "feel",
      "finally", "forget", "happen", "healthy", "helpful", "hope", "important",
      "instead", "interest", "invite", "kind", "leave", "listen", "matter",
      "maybe", "mean", "miss", "mistake", "need", "often", "open", "patient",
      "problem", "promise", "quiet", "ready", "remember", "reply", "rest",
      "return", "safe", "schedule", "seem", "serious", "share", "sleep",
      "spend", "start", "stay", "stress", "study", "talk", "tired", "try",
      "understand", "usually", "visit", "wait", "worry"
    ]);

    var dayIndex = 0;
    var completedDays = {};
    var energy = INITIAL_ENERGY;
    var currentTurn = 1;
    var chatHistory = [];
    var sessionLogs = [];
    var isSending = false;
    var isDayOver = false;

    var daysEl = document.getElementById("days");
    var statusBadgeEl = document.getElementById("statusBadge");
    var heartsEl = document.getElementById("hearts");
    var studentTextEl = document.getElementById("studentText");
    var teacherTextEl = document.getElementById("teacherText");
    var studentSlotEl = document.getElementById("studentSlot");
    var teacherSlotEl = document.getElementById("teacherSlot");
    var studentMoodTagEl = document.getElementById("studentMoodTag");
    var teacherMoodTagEl = document.getElementById("teacherMoodTag");
    var feedbackEl = document.getElementById("feedbackBox");
    var reviewPanelEl = document.getElementById("reviewPanel");
    var reviewTitleEl = document.getElementById("reviewTitle");
    var reviewListEl = document.getElementById("reviewList");
    var reviewBtn = document.getElementById("reviewBtn");
    var closeReviewBtn = document.getElementById("closeReviewBtn");
    var nextDayBtn = document.getElementById("nextDayBtn");
    var resetBtn = document.getElementById("resetBtn");
    var formEl = document.getElementById("form");
    var inputEl = document.getElementById("input");
    var sendBtn = document.getElementById("sendBtn");

    function hasJapanese(text) {
      return /[\u3040-\u30ff\u3400-\u9fff]/.test(String(text || ""));
    }

    function escapeRegExp(str) {
      return String(str).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    }

    function buildWordList(baseWords, extraWords) {
      var set = {};
      var list = baseWords.concat(Array.isArray(extraWords) ? extraWords : []);
      var merged = [];
      for (var i = 0; i < list.length; i++) {
        var w = String(list[i] || "").trim();
        if (/^[A-Za-z][A-Za-z'-]*$/.test(w)) {
          var key = w.toLowerCase();
          if (!set[key]) {
            set[key] = true;
            merged.push(w);
          }
        }
      }
      merged.sort(function (a, b) { return b.length - a.length; });
      return merged;
    }

    function renderHighlighted(el, text, extraWords, cssClass) {
      el.textContent = "";
      var safe = String(text || "");
      var merged = buildWordList(TARGET_WORDS, extraWords);
      if (merged.length === 0) {
        el.textContent = safe;
        return;
      }
      var re = new RegExp("\\b(?:" + merged.map(escapeRegExp).join("|") + ")\\b", "gi");
      var last = 0;
      var m;
      while ((m = re.exec(safe)) !== null) {
        if (m.index > last) {
          el.appendChild(document.createTextNode(safe.slice(last, m.index)));
        }
        var span = document.createElement("span");
        span.className = cssClass || "target-word";
        span.textContent = m[0];
        el.appendChild(span);
        last = m.index + m[0].length;
        if (m[0].length === 0) break;
      }
      if (last < safe.length) {
        el.appendChild(document.createTextNode(safe.slice(last)));
      }
    }

    function renderReviewList() {
      reviewTitleEl.textContent = "[" + DAYS[dayIndex] + "] 英語＆和訳一覧（青字＝高校レベル語彙）";
      reviewListEl.innerHTML = "";
      if (sessionLogs.length === 0) {
        var empty = document.createElement("div");
        empty.className = "review-item";
        empty.textContent = "まだ会話ログがありません。";
        reviewListEl.appendChild(empty);
        return;
      }
      for (var i = 0; i < sessionLogs.length; i++) {
        var entry = sessionLogs[i];
        var item = document.createElement("div");
        item.className = "review-item";

        var who = document.createElement("div");
        who.className = "review-who";
        who.textContent = entry.speaker;
        item.appendChild(who);

        var en = document.createElement("div");
        renderHighlighted(en, entry.en, HS_LEVEL_WORDS, "hs-word");
        item.appendChild(en);

        if (entry.ja) {
          var ja = document.createElement("div");
          ja.className = "review-ja";
          ja.textContent = entry.ja;
          item.appendChild(ja);
        }
        reviewListEl.appendChild(item);
      }
    }

    function syncSprites(lastDelta, usedAssist) {
      var studentMood = "normal";
      var studentTag = "普通";
      if (dayIndex === 0 && energy <= 5) {
        studentMood = "low";
        studentTag = "警戒";
      } else if (energy >= 4) {
        studentMood = "happy";
        studentTag = "♪";
      } else if (energy <= 2) {
        studentMood = "low";
        studentTag = "…";
      }
      studentSlotEl.setAttribute("data-mood", studentMood);
      studentMoodTagEl.textContent = studentTag;

      var teacherMood = "normal";
      var teacherTag = "必死";
      if (usedAssist || (typeof lastDelta === "number" && lastDelta < 0)) {
        teacherMood = "low";
        teacherTag = "冷や汗";
      } else if (typeof lastDelta === "number" && lastDelta > 0) {
        teacherMood = "happy";
        teacherTag = "ホッ";
      }
      teacherSlotEl.setAttribute("data-mood", teacherMood);
      teacherMoodTagEl.textContent = teacherTag;
    }

    function renderHud() {
      daysEl.innerHTML = "";
      for (var i = 0; i < DAYS.length; i++) {
        var pill = document.createElement("span");
        pill.className = "day-pill";
        if (i === dayIndex) pill.className += " active";
        else if (completedDays[i]) pill.className += " done";
        pill.textContent = DAYS[i];
        daysEl.appendChild(pill);
      }
      statusBadgeEl.textContent = currentTurn + "/" + MAX_TURNS + "turns";
      var filled = "";
      var empty = "";
      for (var h = 0; h < MAX_ENERGY; h++) {
        if (h < energy) filled += "♥";
        else empty += "♡";
      }
      heartsEl.textContent = filled + empty;
    }

    function endDay(message, cleared) {
      isDayOver = true;
      inputEl.disabled = true;
      sendBtn.disabled = true;
      if (cleared) completedDays[dayIndex] = true;
      renderHud();
      renderReviewList();
      reviewPanelEl.hidden = false;
      feedbackEl.innerHTML = "<strong>結果：</strong> " + message;
      if (cleared && dayIndex < DAYS.length - 1) {
        nextDayBtn.hidden = false;
      }
    }

    function startDay(idx) {
      dayIndex = idx;
      energy = INITIAL_ENERGY;
      currentTurn = 1;
      chatHistory = [];
      sessionLogs = [];
      isSending = false;
      isDayOver = false;
      nextDayBtn.hidden = true;
      reviewPanelEl.hidden = true;
      inputEl.disabled = false;
      sendBtn.disabled = false;
      inputEl.value = "";
      teacherTextEl.textContent = "...";
      feedbackEl.innerHTML =
        "<strong>" + DAYS[dayIndex] + " 昼休み：</strong> 英語で返答してください。日本語で入力すると和訳アシストとして1ターン消費します。";

      var openings = [
        { en: "Don't come closer. Why are you here?", ja: "近づかないで。なんでここに来たの？" },
        { en: "You again? I'm not really in the mood.", ja: "また先生？あんまりその気分じゃないんだけど。" },
        { en: "I skipped math. Are you going to lecture me?", ja: "数学サボったよ。説教するつもり？" },
        { en: "It's quiet here. Do you want to sit down?", ja: "ここは静かだね。座りたい？" },
        { en: "Friday already. Thanks for checking on me.", ja: "もう金曜日か。気にかけてくれてありがとう。" }
      ];
      var opening = openings[dayIndex % openings.length];
      renderHighlighted(studentTextEl, opening.en, [], "target-word");
      chatHistory.push({ role: "model", text: opening.en });
      sessionLogs.push({ speaker: "生徒（開始）", en: opening.en, ja: opening.ja });
      renderHud();
      syncSprites(0, false);
    }

    async function translateToJapanese(text) {
      var res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "translate", message: text })
      });
      var data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || "和訳に失敗しました");
      }
      return {
        english: data.english || text,
        japanese: data.japanese || ""
      };
    }

    async function submitEnglish(englishText, usedAssist, assistJa) {
      isSending = true;
      sendBtn.disabled = true;
      renderHighlighted(teacherTextEl, englishText, [], "target-word");

      try {
        var res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: "chat",
            message: englishText,
            history: chatHistory,
            energy: energy,
            maxEnergy: MAX_ENERGY,
            day: DAYS[dayIndex],
            turn: currentTurn
          })
        });
        var data = await res.json();
        if (!res.ok || data.error) {
          throw new Error(data.error || "HTTP " + res.status);
        }

        chatHistory.push({ role: "user", text: englishText });
        chatHistory.push({ role: "model", text: data.reply });

        var userJa = data.userJa || assistJa || "";
        sessionLogs.push({
          speaker: "先生（Turn " + currentTurn + (usedAssist ? "・和訳" : "") + "）",
          en: englishText,
          ja: userJa
        });
        sessionLogs.push({
          speaker: "生徒（Turn " + currentTurn + "）",
          en: data.reply,
          ja: data.replyJa || ""
        });

        renderHighlighted(teacherTextEl, englishText, data.targetWordsInUser || [], "target-word");
        renderHighlighted(studentTextEl, data.reply, data.targetWordsInReply || [], "target-word");

        var delta = Number(data.energyDelta) || 0;
        energy = Math.max(0, Math.min(MAX_ENERGY, energy + delta));
        syncSprites(delta, usedAssist);

        var deltaClass = delta > 0 ? "delta-pos" : delta < 0 ? "delta-neg" : "";
        var deltaSign = delta > 0 ? "+" + delta : String(delta);
        var assistTag = usedAssist ? "（和訳アシストで1ターン消費）" : "";

        feedbackEl.innerHTML =
          '<strong>あなたの英文への判定 <span class="' + deltaClass + '">' + deltaSign + "</span>" + assistTag + "：</strong> " +
          (data.feedback || "文法の確認を続けましょう。");

        if (energy <= 0) {
          renderHud();
          endDay("エネルギーが0になりました。保健室から退出しました。", false);
          return;
        }

        if (currentTurn >= MAX_TURNS) {
          renderHud();
          endDay(DAYS[dayIndex] + " の5ターン完了！今日の復習一覧を開いています。", true);
          return;
        }

        currentTurn += 1;
        renderHud();
      } catch (err) {
        var temp = /high demand|overloaded|unavailable|429|503/i.test(err.message);
        feedbackEl.innerHTML = temp
          ? "<strong>混雑中：</strong> 少し待ってから再送してください。"
          : "<strong>通信エラー：</strong> " + err.message;
      } finally {
        isSending = false;
        if (!isDayOver) sendBtn.disabled = false;
      }
    }

    formEl.addEventListener("submit", async function (e) {
      e.preventDefault();
      if (isSending || isDayOver) return;
      var text = inputEl.value.trim();
      if (!text) return;

      inputEl.value = "";

      if (!hasJapanese(text)) {
        await submitEnglish(text, false, "");
        return;
      }

      isSending = true;
      sendBtn.disabled = true;
      teacherTextEl.textContent = "和訳中...";

      try {
        var translated = await translateToJapanese(text);
        if (currentTurn >= MAX_TURNS) {
          renderHighlighted(teacherTextEl, translated.english, [], "target-word");
          sessionLogs.push({
            speaker: "先生（Turn " + currentTurn + "・和訳）",
            en: translated.english,
            ja: text
          });
          endDay("和訳アシストでターンを使い切りました。「最初から」か「次の日へ」で続けられます。", false);
          return;
        }
        currentTurn += 1;
        renderHud();
        await submitEnglish(translated.english, true, text);
      } catch (err) {
        feedbackEl.innerHTML = "<strong>和訳エラー：</strong> " + err.message;
        isSending = false;
        if (!isDayOver) sendBtn.disabled = false;
      }
    });

    reviewBtn.addEventListener("click", function () {
      renderReviewList();
      reviewPanelEl.hidden = !reviewPanelEl.hidden;
    });

    closeReviewBtn.addEventListener("click", function () {
      reviewPanelEl.hidden = true;
    });

    nextDayBtn.addEventListener("click", function () {
      if (dayIndex < DAYS.length - 1) startDay(dayIndex + 1);
    });

    resetBtn.addEventListener("click", function () {
      completedDays = {};
      startDay(0);
    });

    startDay(0);
  </script>
</body>
</html>
