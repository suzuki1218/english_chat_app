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
      max-width: 780px;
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
      justify-content: space-between;
      align-items: center;
      gap: 12px;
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
      padding: 5px 12px;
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
    }
    .hearts {
      color: var(--bad);
      font-size: 1.3rem;
      letter-spacing: 0.08em;
      background: #fffdf7;
      padding: 2px 10px;
      border-radius: 999px;
      border: 2px solid var(--cream-border);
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
    .sprite-slot[data-mood="low"] .mood-tag {
      background: var(--bad);
    }
    .feedback {
      border: 2px solid var(--leaf-border);
      border-left: 7px solid var(--leaf);
      background: #f4faee;
      padding: 12px 14px;
      border-radius: 18px;
      font-size: 0.92rem;
      line-height: 1.55;
    }
    .composer {
      display: flex;
      gap: 10px;
    }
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
    input[type="text"]:focus {
      border-color: var(--leaf);
    }
    .btn {
      border: 2px solid var(--leaf-dark);
      border-radius: 999px;
      padding: 10px 18px;
      font-weight: 700;
      cursor: pointer;
      background: var(--leaf);
      color: #fffdf7;
      box-shadow: 0 4px 0 var(--leaf-dark);
      transition: transform 0.08s ease;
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
        <span id="statusBadge" class="status-badge">[mon] 1/5turns</span>
        <span id="hearts" class="hearts">♥♥♥♥♥</span>
        <button id="nextDayBtn" class="btn secondary" type="button" hidden>次の日へ</button>
        <button id="resetBtn" class="btn secondary" type="button">最初から</button>
      </div>
    </div>

    <div class="stage">
      <div class="bubbles">
        <div class="bubble">
          <div id="studentText"></div>
        </div>
        <div class="bubble teacher">
          <div id="teacherText">...</div>
        </div>
      </div>

      <div class="sprites">
        <div id="studentSlot" class="sprite-slot" data-mood="normal">
          <svg viewBox="0 0 180 220" width="100%" height="100%" aria-label="生徒">
            <circle cx="90" cy="70" r="35" fill="#f7d7b5" stroke="#6b533b" stroke-width="3" />
            <path d="M36 212 C42 142, 138 142, 144 212 Z" fill="#7bb686" stroke="#476e4f" stroke-width="3" />
            <circle cx="77" cy="68" r="4.5" fill="#4a3c2c" />
            <circle cx="103" cy="68" r="4.5" fill="#4a3c2c" />
            <path d="M79 86 Q90 96 101 86" fill="none" stroke="#4a3c2c" stroke-width="3" stroke-linecap="round" />
          </svg>
          <span id="studentMoodTag" class="mood-tag">普通</span>
        </div>
        <div id="teacherSlot" class="sprite-slot" data-mood="normal">
          <svg viewBox="0 0 180 220" width="100%" height="100%"
