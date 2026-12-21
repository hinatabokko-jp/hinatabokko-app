let audioCtx = null;

/* ハンバーガーメニューの操作 */
const menuButton = document.getElementById("menu-button");
const sidebar = document.getElementById("sidebar");
const menuOverlay = document.getElementById("menu-overlay");

function toggleMenu() {
  const isOpen = sidebar.classList.toggle("open");
  menuOverlay.classList.toggle("open", isOpen);
  menuButton.classList.toggle("open", isOpen);
  menuButton.setAttribute("aria-expanded", isOpen ? "true" : "false");
  menuButton.setAttribute("aria-label", isOpen ? "メニューを閉じる" : "メニューを開く");
}

function closeMenu() {
  sidebar.classList.remove("open");
  menuOverlay.classList.remove("open");
  menuButton.classList.remove("open");
  menuButton.setAttribute("aria-expanded", "false");
  menuButton.setAttribute("aria-label", "メニューを開く");
}

menuButton.addEventListener("click", toggleMenu);
menuOverlay.addEventListener("click", closeMenu);

/* オーディオ処理 */
function initAudio() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function playCorrectSound() {
  try {
    initAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const notes = [
      [523.25, 0.00, 0.12, 0.22],
      [659.25, 0.08, 0.12, 0.22],
      [783.99, 0.16, 0.14, 0.25],
      [1046.50, 0.26, 0.50, 0.30],
      [1318.51, 0.26, 0.50, 0.20]
    ];

    notes.forEach(([freq, startOffset, duration, vol]) => {
      const startTime = now + startOffset;
      const stopTime = startTime + duration;

      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(freq, startTime);
      gain1.gain.setValueAtTime(vol, startTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, stopTime);
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.start(startTime);
      osc1.stop(stopTime);

      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.type = "triangle";
      osc2.frequency.setValueAtTime(freq, startTime);
      gain2.gain.setValueAtTime(vol * 0.4, startTime);
      gain2.gain.exponentialRampToValueAtTime(0.001, stopTime);
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      osc2.start(startTime);
      osc2.stop(stopTime);
    });
  } catch (e) {}
}

let TOTAL = 22;

let questions = [];
let current = 0;
let score = 0;
let answered = false;
let activeBoxIndex = 0;
let userInputs = [];

let keyListener = null;
let modalKeyListener = null;

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(array) {
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

// 最大公約数
function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

// 最小公倍数
function lcm(a, b) {
  return (a * b) / gcd(a, b);
}

// 小学5年生向け 平均の問題生成（2問用：整数または小数第1位までで割り切れる数値のみ）
function makeAverageQuestions() {
  const base1 = rand(14, 34);
  const v1 = base1 - rand(2, 5);
  const v2 = base1 + rand(2, 6);
  const v3 = base1 - rand(1, 4);
  const v4 = base1 + rand(1, 5);
  const v5 = base1 + rand(-3, 4);
  const sum1 = v1 + v2 + v3 + v4 + v5;
  const q1Avg = Number((sum1 / 5).toFixed(1));

  const q1 = {
    type: "平均（小学5年）",
    kind: "average_problem",
    text: `5つの箱に入っているカードの枚数は、それぞれ<span class="highlight">${v1}枚</span>、<span class="highlight">${v2}枚</span>、<span class="highlight">${v3}枚</span>、<span class="highlight">${v4}枚</span>、<span class="highlight">${v5}枚</span>です。1つの箱あたりの平均は何枚ですか？`,
    unit: "枚",
    answers: [q1Avg],
    explanation: `合計は ${v1} ＋ ${v2} ＋ ${v3} ＋ ${v4} ＋ ${v5} ＝ ${sum1}（枚）。<br>5つの箱でわるので ${sum1} ÷ 5 ＝ ${q1Avg}枚 です。`
  };

  const base2 = rand(35, 80);
  const s1 = base2 - rand(3, 9);
  const s2 = base2 + rand(3, 9);
  const s3 = base2 - rand(2, 8);
  let s4 = base2 + rand(1, 8);
  if ((s1 + s2 + s3 + s4) % 2 !== 0) {
    s4 += 1;
  }
  const sum2 = s1 + s2 + s3 + s4;
  const q2Avg = Number((sum2 / 4).toFixed(1));

  const q2 = {
    type: "平均（小学5年）",
    kind: "average_problem",
    text: `算数のテストを4回受けました。点数はそれぞれ<span class="highlight">${s1}点</span>、<span class="highlight">${s2}点</span>、<span class="highlight">${s3}点</span>、<span class="highlight">${s4}点</span>でした。4回の平均は何点ですか？`,
    unit: "点",
    answers: [q2Avg],
    explanation: `合計は ${s1} ＋ ${s2} ＋ ${s3} ＋ ${s4} ＝ ${sum2}（点）。<br>4回分なので ${sum2} ÷ 4 ＝ ${q2Avg}点 です。`
  };

  return [q1, q2];
}

// 数直線文章題生成テンプレート
function makeWordProblem() {
  const templates = [
    () => {
      const perPerson = rand(6, 12) * 10;
      const basePeople = rand(2, 4);
      const baseGram = perPerson * basePeople;
      let targetPeople = rand(3, 8);
      while (targetPeople === basePeople) targetPeople = rand(3, 8);
      const targetGram = perPerson * targetPeople;
      return {
        type: "数直線文章題",
        kind: "word_problem",
        text: `スパゲッティ<span class="highlight">${baseGram}g</span>で<span class="highlight">${basePeople}人分</span>が作れます。<span class="highlight">${targetPeople}人分</span>を作りたいとき、スパゲッティは何g必要ですか？`,
        topUnit: "g", bottomUnit: "人",
        topValues: [
          { type: "input", answer: perPerson, label: "1人分" },
          { type: "value", value: baseGram },
          { type: "input", answer: targetGram, label: "目標" }
        ],
        bottomValues: [
          { type: "value", value: 1 },
          { type: "value", value: basePeople },
          { type: "value", value: targetPeople }
        ],
        explanation: `1人分の量は ${baseGram} ÷ ${basePeople} ＝ ${perPerson}g。<br>${targetPeople}人分は ${perPerson} × ${targetPeople} ＝ ${targetGram}g です。`
      };
    },
    () => {
      const perMeter = rand(4, 15) * 10;
      const baseMeters = rand(2, 5);
      const baseYen = perMeter * baseMeters;
      let targetMeters = rand(6, 12);
      const targetYen = perMeter * targetMeters;
      return {
        type: "数直線文章題",
        kind: "word_problem",
        text: `リボン<span class="highlight">${baseMeters}m</span>の代金は<span class="highlight">${baseYen}円</span>です。このリボン<span class="highlight">${targetMeters}m</span>を買うと代金はいくらですか？`,
        topUnit: "円", bottomUnit: "m",
        topValues: [
          { type: "input", answer: perMeter, label: "1m分" },
          { type: "value", value: baseYen },
          { type: "input", answer: targetYen, label: "目標" }
        ],
        bottomValues: [
          { type: "value", value: 1 },
          { type: "value", value: baseMeters },
          { type: "value", value: targetMeters }
        ],
        explanation: `1mの値段は ${baseYen} ÷ ${baseMeters} ＝ ${perMeter}円。<br>${targetMeters}m分の代金は ${perMeter} × ${targetMeters} ＝ ${targetYen}円 です。`
      };
    },
    () => {
      const perDl = rand(3, 9);
      const baseDl = rand(2, 6);
      const baseSq = perDl * baseDl;
      let targetDl = rand(7, 12);
      const targetSq = perDl * targetDl;
      return {
        type: "数直線文章題",
        kind: "word_problem",
        text: `<span class="highlight">${baseDl}dL</span>のペンキで壁を<span class="highlight">${baseSq}m²</span>ぬれます。<span class="highlight">${targetDl}dL</span>のペンキでは壁を何m²ぬれますか？`,
        topUnit: "m²", bottomUnit: "dL",
        topValues: [
          { type: "input", answer: perDl, label: "1dL分" },
          { type: "value", value: baseSq },
          { type: "input", answer: targetSq, label: "目標" }
        ],
        bottomValues: [
          { type: "value", value: 1 },
          { type: "value", value: baseDl },
          { type: "value", value: targetDl }
        ],
        explanation: `1dLでぬれる面積は ${baseSq} ÷ ${baseDl} ＝ ${perDl}m²。<br>${targetDl}dLでは ${perDl} × ${targetDl} ＝ ${targetSq}m² ぬれます。`
      };
    }
  ];
  return templates[rand(0, templates.length - 1)]();
}

function renderNumberLineSVG(q) {
  let boxIndex = 0;
  const boxes = [];

  const topItems = q.topValues.map(item => {
    if (item.type === "input") {
      const idx = boxIndex++;
      boxes.push({ index: idx, answer: item.answer });
      return { isInput: true, index: idx, label: item.label };
    }
    return { isInput: false, value: item.value };
  });

  const bottomItems = q.bottomValues.map(item => {
    if (item.type === "input") {
      const idx = boxIndex++;
      boxes.push({ index: idx, answer: item.answer });
      return { isInput: true, index: idx, label: item.label };
    }
    return { isInput: false, value: item.value };
  });

  const startX = 60;
  const endX = 460;
  const positions = [
    startX,
    startX + (endX - startX) * 0.22,
    startX + (endX - startX) * 0.58,
    startX + (endX - startX) * 0.94
  ];

  const yTop = 45;
  const yBottom = 115;

  let html = `<svg class="number-line-svg" viewBox="0 0 500 160" xmlns="http://www.w3.org/2000/svg">`;
  html += `<text x="12" y="${yTop + 6}" fill="#9da6b6" font-size="14" font-weight="700">[ ${q.topUnit} ]</text>`;
  html += `<text x="12" y="${yBottom + 6}" fill="#9da6b6" font-size="14" font-weight="700">[ ${q.bottomUnit} ]</text>`;

  html += `<line x1="${startX}" y1="${yTop}" x2="${endX + 15}" y2="${yTop}" stroke="#4a566d" stroke-width="3" stroke-linecap="round"/>`;
  html += `<line x1="${startX}" y1="${yBottom}" x2="${endX + 15}" y2="${yBottom}" stroke="#4a566d" stroke-width="3" stroke-linecap="round"/>`;

  html += `<path d="M ${endX + 10} ${yTop - 6} L ${endX + 18} ${yTop} L ${endX + 10} ${yTop + 6}" fill="none" stroke="#4a566d" stroke-width="3"/>`;
  html += `<path d="M ${endX + 10} ${yBottom - 6} L ${endX + 18} ${yBottom} L ${endX + 10} ${yBottom + 6}" fill="none" stroke="#4a566d" stroke-width="3"/>`;

  html += `<line x1="${startX}" y1="${yTop - 8}" x2="${startX}" y2="${yBottom + 8}" stroke="#657dff" stroke-width="2.5"/>`;
  html += `<text x="${startX}" y="${yTop - 14}" fill="#f5f7fa" font-size="15" font-weight="700" text-anchor="middle">0</text>`;
  html += `<text x="${startX}" y="${yBottom + 26}" fill="#f5f7fa" font-size="15" font-weight="700" text-anchor="middle">0</text>`;

  for (let i = 0; i < 3; i++) {
    const x = positions[i + 1];
    const top = topItems[i];
    const bottom = bottomItems[i];

    html += `<line x1="${x}" y1="${yTop}" x2="${x}" y2="${yBottom}" stroke="#394252" stroke-width="2" stroke-dasharray="4 3"/>`;
    html += `<line x1="${x}" y1="${yTop - 6}" x2="${x}" y2="${yTop + 6}" stroke="#8096ff" stroke-width="2.5"/>`;

    if (top.isInput) {
      html += `
        <foreignObject x="${x - 40}" y="${yTop - 38}" width="80" height="42">
          <div xmlns="http://www.w3.org/1999/xhtml" style="display:flex; justify-content:center; align-items:center;">
            <div id="box-${top.index}" class="answer-box" data-index="${top.index}"></div>
          </div>
        </foreignObject>
      `;
    } else {
      html += `<text x="${x}" y="${yTop - 14}" fill="#ffffff" font-size="17" font-weight="800" text-anchor="middle">${top.value}</text>`;
    }

    html += `<line x1="${x}" y1="${yBottom - 6}" x2="${x}" y2="${yBottom + 6}" stroke="#8096ff" stroke-width="2.5"/>`;

    if (bottom.isInput) {
      html += `
        <foreignObject x="${x - 40}" y="${yBottom + 10}" width="80" height="42">
          <div xmlns="http://www.w3.org/1999/xhtml" style="display:flex; justify-content:center; align-items:center;">
            <div id="box-${bottom.index}" class="answer-box" data-index="${bottom.index}"></div>
          </div>
        </foreignObject>
      `;
    } else {
      html += `<text x="${x}" y="${yBottom + 26}" fill="#ffffff" font-size="17" font-weight="800" text-anchor="middle">${bottom.value}</text>`;
    }
  }

  html += `</svg>`;
  return { html, boxes };
}

/* ひっ算メモキャンバス */
class Scratchpad {
  constructor(canvasEl) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext("2d");
    this.isDrawing = false;
    this.mode = "pen";
    this.lastX = 0;
    this.lastY = 0;
    this.initCanvas();
    this.bindEvents();
  }

  initCanvas() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";
    this.clear();
  }

  clear() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  setMode(mode) {
    this.mode = mode;
  }

  getPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    let clientX = e.clientX;
    let clientY = e.clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    }
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  startDrawing(e) {
    if (e.cancelable) e.preventDefault();
    this.isDrawing = true;
    const pos = this.getPos(e);
    this.lastX = pos.x;
    this.lastY = pos.y;
  }

  draw(e) {
    if (!this.isDrawing) return;
    if (e.cancelable) e.preventDefault();
    const pos = this.getPos(e);
    this.ctx.beginPath();
    this.ctx.moveTo(this.lastX, this.lastY);
    this.ctx.lineTo(pos.x, pos.y);

    if (this.mode === "pen") {
      this.ctx.globalCompositeOperation = "source-over";
      this.ctx.strokeStyle = "#111827";
      this.ctx.lineWidth = 3;
    } else {
      this.ctx.globalCompositeOperation = "destination-out";
      this.ctx.lineWidth = 20;
    }

    this.ctx.stroke();
    this.lastX = pos.x;
    this.lastY = pos.y;
  }

  stopDrawing(e) {
    if (e && e.cancelable) e.preventDefault();
    this.isDrawing = false;
  }

  bindEvents() {
    this.canvas.addEventListener("pointerdown", (e) => this.startDrawing(e), { passive: false });
    this.canvas.addEventListener("pointermove", (e) => this.draw(e), { passive: false });
    this.canvas.addEventListener("pointerup", (e) => this.stopDrawing(e), { passive: false });
    this.canvas.addEventListener("pointerleave", (e) => this.stopDrawing(e), { passive: false });
    this.canvas.addEventListener("pointercancel", (e) => this.stopDrawing(e), { passive: false });

    this.canvas.addEventListener("touchstart", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    this.canvas.addEventListener("touchmove", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    this.canvas.addEventListener("touchend", (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  }
}

let scratchpadInstance = null;

function bindScratchpadTools() {
  const canvasEl = document.getElementById("scratch-canvas");
  if (!canvasEl) return;
  scratchpadInstance = new Scratchpad(canvasEl);

  const penBtn = document.getElementById("tool-pen");
  const eraserBtn = document.getElementById("tool-eraser");
  const clearBtn = document.getElementById("tool-clear");

  penBtn.addEventListener("click", () => {
    scratchpadInstance.setMode("pen");
    penBtn.classList.add("active");
    eraserBtn.classList.remove("active");
  });

  eraserBtn.addEventListener("click", () => {
    scratchpadInstance.setMode("eraser");
    eraserBtn.classList.add("active");
    penBtn.classList.remove("active");
  });

  clearBtn.addEventListener("click", () => {
    scratchpadInstance.clear();
  });
}

function makeQuestions() {
  const q = [];

  // 1. 1桁同士の足し算・引き算（2問）
  const b1 = [];
  while (b1.length < 2) {
    const isPlus = Math.random() < 0.5;

    if (isPlus) {
      const a = rand(2, 9);
      const b = rand(2, 9);
      b1.push({
        type: "１桁 ＋ １桁",
        kind: "standard",
        promptHtml: `${a} ＋ ${b}`,
        answers: [a + b],
        answerHtml: `${a + b}`
      });
    } else {
      const a = rand(3, 9);
      const b = rand(2, 9);

      const diff = a - b;
      if (diff <= 1) continue;

      b1.push({
        type: "１桁 − １桁",
        kind: "standard",
        promptHtml: `${a} − ${b}`,
        answers: [diff],
        answerHtml: `${diff}`
      });
    }
  }
  q.push(...shuffle(b1));

  // 2. 掛け算（3問、5以下の数字同士の掛け算を除外）
  const b2 = [];
  while (b2.length < 3) {
    const a = rand(2, 9);
    const b = rand(2, 9);
    if (a <= 5 && b <= 5) continue;

    b2.push({
      type: "１桁 × １桁",
      kind: "standard",
      promptHtml: `${a} × ${b}`,
      answers: [a * b],
      answerHtml: `${a * b}`
    });
  }
  q.push(...shuffle(b2));

  // 3. 2桁と1桁の計算（2問、繰り上がり・繰り下がりを含む）
  const b3 = [];
  while (b3.length < 2) {
    const isPlus = Math.random() < 0.5;

    if (isPlus) {
      const a = rand(10, 98);
      const b = rand(2, 9);
      const onesA = a % 10;
      if (onesA + b < 10) continue;

      b3.push({
        type: "２桁 ＋ １桁",
        kind: "standard",
        promptHtml: `${a} ＋ ${b}`,
        answers: [a + b],
        answerHtml: `${a + b}`
      });
    } else {
      const a = rand(12, 99);
      const b = rand(2, 9);
      const onesA = a % 10;
      if (onesA >= b) continue;

      const diff = a - b;
      b3.push({
        type: "２桁 − １桁",
        kind: "standard",
        promptHtml: `${a} − ${b}`,
        answers: [diff],
        answerHtml: `${diff}`
      });
    }
  }
  q.push(...shuffle(b3));

  // 4. 2桁同士の足し算・引き算（3問）
  const b4 = [];
  while (b4.length < 3) {
    const isPlus = Math.random() < 0.5;

    if (isPlus) {
      const a = rand(10, 99);
      const b = rand(10, 99);
      b4.push({
        type: "２桁 ＋ ２桁",
        kind: "standard",
        promptHtml: `${a} ＋ ${b}`,
        answers: [a + b],
        answerHtml: `${a + b}`
      });
    } else {
      const a = rand(10, 99);
      const b = rand(10, a);

      const diff = a - b;
      if (diff === 0 || diff === 1) continue;

      b4.push({
        type: "２桁 − ２桁",
        kind: "standard",
        promptHtml: `${a} − ${b}`,
        answers: [diff],
        answerHtml: `${diff}`
      });
    }
  }
  q.push(...shuffle(b4));

  // 5. 約分（2問）
  const b5 = [];
  while (b5.length < 2) {
    const num = rand(1, 6);
    const den = rand(num + 1, 9);
    if (gcd(num, den) !== 1) continue;

    const k = rand(2, 5);
    const origNum = num * k;
    const origDen = den * k;

    if (origDen > 99) continue;
    if (b5.some(item => item.origNum === origNum && item.origDen === origDen)) continue;

    b5.push({
      type: "約分",
      kind: "reduction",
      origNum, origDen,
      answers: [num, den],
      promptHtml: `
        <span class="fraction">
          <span class="numerator">${origNum}</span>
          <span class="denominator">${origDen}</span>
        </span>
      `,
      answerHtml: `
        <span class="fraction">
          <span class="numerator">${num}</span>
          <span class="denominator">${den}</span>
        </span>
      `
    });
  }
  q.push(...shuffle(b5));

  // 6. 通分（共通の分母を求める）（2問）
  const b6 = [];
  while (b6.length < 2) {
    const d1 = rand(2, 8);
    const d2 = rand(2, 8);
    if (d1 === d2) continue;

    const n1 = rand(1, d1 - 1);
    const n2 = rand(1, d2 - 1);

    const commonDen = lcm(d1, d2);
    if (commonDen > 48) continue;

    if (b6.some(item => item.d1 === d1 && item.d2 === d2)) continue;

    b6.push({
      type: "通分（分母）",
      kind: "common_denominator",
      d1, d2, n1, n2,
      answers: [commonDen],
      promptHtml: `
        <span class="fraction">
          <span class="numerator">${n1}</span>
          <span class="denominator">${d1}</span>
        </span>
        <span style="font-size:20px; color:#9da6b6; margin:0 4px;">と</span>
        <span class="fraction">
          <span class="numerator">${n2}</span>
          <span class="denominator">${d2}</span>
        </span>
        <span style="font-size:20px; color:#9da6b6; margin-left:6px;">の通分した分母は？</span>
      `,
      answerHtml: `<span style="font-size:36px; color:#fff;">${commonDen}</span>`
    });
  }
  q.push(...shuffle(b6));

  // 7. 通分（通分後の分子を答える）（1問）
  const b7 = [];
  while (b7.length < 1) {
    const d1 = rand(2, 6);
    const d2 = rand(2, 6);
    if (d1 === d2) continue;

    const n1 = rand(1, d1 - 1);
    const n2 = rand(1, d2 - 1);

    const commonDen = lcm(d1, d2);
    const ans1 = n1 * (commonDen / d1);
    const ans2 = n2 * (commonDen / d2);

    b7.push({
      type: "通分（分子）",
      kind: "common_numerators",
      d1, d2, n1, n2, commonDen,
      answers: [ans1, ans2],
      promptHtml: `
        <span class="fraction">
          <span class="numerator">${n1}</span>
          <span class="denominator">${d1}</span>
        </span>
        <span style="font-size:20px; color:#9da6b6; margin:0 2px;">と</span>
        <span class="fraction">
          <span class="numerator">${n2}</span>
          <span class="denominator">${d2}</span>
        </span>
        <span style="font-size:28px; color:#8096ff; margin:0 6px;">➔</span>
      `,
      answerHtml: `
        <span class="fraction">
          <span class="numerator">${ans1}</span>
          <span class="denominator">${commonDen}</span>
        </span>
        <span style="font-size:20px; color:#9da6b6; margin:0 4px;">と</span>
        <span class="fraction">
          <span class="numerator">${ans2}</span>
          <span class="denominator">${commonDen}</span>
        </span>
      `
    });
  }
  q.push(...b7);

  // 8. 分数同士の計算問題（3問、帯分数の整数が0にならないように調整）
  const b8 = [];

  while (b8.length < 3) {
    if (b8.length === 0) {
      const d1 = rand(2, 5);
      const d2 = rand(2, 5);
      if (d1 === d2) continue;
      const comD = lcm(d1, d2);
      const n1 = rand(d1 + 1, d1 * 2);
      const n2 = rand(2, d2 * 2 - 1);
      const isPlus = Math.random() < 0.5;

      const expandedN1 = n1 * (comD / d1);
      const expandedN2 = n2 * (comD / d2);
      const ansN = isPlus ? (expandedN1 + expandedN2) : (expandedN1 - expandedN2);
      if (ansN <= 0) continue;

      const g = gcd(ansN, comD);
      const finalN = ansN / g;
      const finalD = comD / g;

      const whole = Math.floor(finalN / finalD);
      const remN = finalN % finalD;

      if (whole === 0) {
        b8.push({
          type: "分数同士の計算 (分数)",
          kind: "fraction_calc_improper",
          answers: [finalN, finalD],
          isMixedAnswer: false,
          promptHtml: `
            <span class="fraction"><span class="numerator">${n1}</span><span class="denominator">${d1}</span></span>
            <span style="font-size:28px; margin:0 4px;">${isPlus ? '＋' : '−'}</span>
            <span class="fraction"><span class="numerator">${n2}</span><span class="denominator">${d2}</span></span>
          `,
          answerHtml: `
            <span class="fraction"><span class="numerator">${finalN}</span><span class="denominator">${finalD}</span></span>
          `
        });
      } else if (remN > 0) {
        b8.push({
          type: "分数同士の計算 (帯分数)",
          kind: "fraction_calc_mixed_ans",
          answers: [whole, remN, finalD],
          isMixedAnswer: true,
          promptHtml: `
            <span class="fraction"><span class="numerator">${n1}</span><span class="denominator">${d1}</span></span>
            <span style="font-size:28px; margin:0 4px;">${isPlus ? '＋' : '−'}</span>
            <span class="fraction"><span class="numerator">${n2}</span><span class="denominator">${d2}</span></span>
          `,
          answerHtml: `
            <span style="font-size:28px; font-weight:800; margin-right:4px;">${whole}</span>
            <span class="fraction"><span class="numerator">${remN}</span><span class="denominator">${finalD}</span></span>
          `
        });
      } else {
        b8.push({
          type: "分数同士の計算 (整数)",
          kind: "fraction_calc_improper",
          answers: [finalN, finalD],
          isMixedAnswer: false,
          promptHtml: `
            <span class="fraction"><span class="numerator">${n1}</span><span class="denominator">${d1}</span></span>
            <span style="font-size:28px; margin:0 4px;">${isPlus ? '＋' : '−'}</span>
            <span class="fraction"><span class="numerator">${n2}</span><span class="denominator">${d2}</span></span>
          `,
          answerHtml: `
            <span class="fraction"><span class="numerator">${finalN}</span><span class="denominator">${finalD}</span></span>
          `
        });
      }
    } else {
      const isPlus = b8.length === 1;
      const w1 = rand(1, 3);
      const w2 = rand(1, 3);
      const d1 = rand(2, 5);
      const d2 = rand(2, 5);
      if (d1 === d2) continue;
      const n1 = rand(1, d1 - 1);
      const n2 = rand(1, d2 - 1);
      const comD = lcm(d1, d2);

      const totalNum1 = w1 * d1 + n1;
      const totalNum2 = w2 * d2 + n2;
      const expN1 = totalNum1 * (comD / d1);
      const expN2 = totalNum2 * (comD / d2);

      if (!isPlus && expN1 <= expN2) continue;

      const ansN = isPlus ? (expN1 + expN2) : (expN1 - expN2);
      const g = gcd(ansN, comD);
      const finalN = ansN / g;
      const finalD = comD / g;

      const whole = Math.floor(finalN / finalD);
      const remN = finalN % finalD;

      if (whole === 0) continue;

      if (remN > 0) {
        b8.push({
          type: isPlus ? "分数同士の計算 (帯分数・足し算)" : "分数同士の計算 (帯分数・引き算)",
          kind: "fraction_calc_mixed_ans",
          answers: [whole, remN, finalD],
          isMixedAnswer: true,
          promptHtml: `
            <span style="font-size:28px; font-weight:800; margin-right:4px;">${w1}</span>
            <span class="fraction"><span class="numerator">${n1}</span><span class="denominator">${d1}</span></span>
            <span style="font-size:28px; margin:0 4px;">${isPlus ? '＋' : '−'}</span>
            <span style="font-size:28px; font-weight:800; margin-right:4px;">${w2}</span>
            <span class="fraction"><span class="numerator">${n2}</span><span class="denominator">${d2}</span></span>
          `,
          answerHtml: `
            <span style="font-size:28px; font-weight:800; margin-right:4px;">${whole}</span>
            <span class="fraction"><span class="numerator">${remN}</span><span class="denominator">${finalD}</span></span>
          `
        });
      } else {
        b8.push({
          type: isPlus ? "分数同士の計算 (整数・足し算)" : "分数同士の計算 (整数・引き算)",
          kind: "fraction_calc_improper",
          answers: [finalN, finalD],
          isMixedAnswer: false,
          promptHtml: `
            <span style="font-size:28px; font-weight:800; margin-right:4px;">${w1}</span>
            <span class="fraction"><span class="numerator">${n1}</span><span class="denominator">${d1}</span></span>
            <span style="font-size:28px; margin:0 4px;">${isPlus ? '＋' : '−'}</span>
            <span style="font-size:28px; font-weight:800; margin-right:4px;">${w2}</span>
            <span class="fraction"><span class="numerator">${n2}</span><span class="denominator">${d2}</span></span>
          `,
          answerHtml: `
            <span class="fraction"><span class="numerator">${finalN}</span><span class="denominator">${finalD}</span></span>
          `
        });
      }
    }
  }
  q.push(...b8);

  // 9. 数直線文章題トレーニング（2問）
  const b9 = [makeWordProblem(), makeWordProblem()];
  q.push(...b9);

  // 10. 平均（小学5年生向け・2問）
  const b10 = makeAverageQuestions();
  q.push(...b10);

  TOTAL = q.length;
  return q;
}

/* スタート画面 */
function showStart() {
  removeKeyListener();
  answered = false;

  document.getElementById("screen").innerHTML = `
    <div class="start">
      <h1>計算トレーニング</h1>
      <div class="subtitle">
        全部で ${TOTAL} 問に挑戦！
      </div>
      <p>
        段階的に難易度が上がります：<br>
        1. 1桁の足し算・引き算 (2問)<br>
        2. 掛け算 (3問)<br>
        3. 2桁と1桁の計算 (2問)<br>
        4. 2桁同士の計算 (3問)<br>
        5. 約分 (2問)<br>
        6. 通分（共通の分母） (2問)<br>
        7. 通分（通分後の分子） (1問)<br>
        8. 分数同士の計算 (3問)<br>
        9. 数直線文章題 (2問)<br>
        10. 平均（小学5年） (2問)
      </p>
      <button id="btn-start" class="btn-primary">
        スタート
      </button>
    </div>
  `;

  document.getElementById("btn-start").addEventListener("click", () => {
    initAudio();
    startGame();
  });
}

/* ゲーム開始 */
function startGame() {
  questions = makeQuestions();
  current = 0;
  score = 0;
  answered = false;
  renderQuestion();
}

/* キーボードイベント解除 */
function removeKeyListener() {
  if (keyListener) {
    window.removeEventListener("keydown", keyListener);
    keyListener = null;
  }
  if (modalKeyListener) {
    window.removeEventListener("keydown", modalKeyListener);
    modalKeyListener = null;
  }
}

/* 問題表示 */
function renderQuestion() {
  removeKeyListener();
  answered = false;

  const q = questions[current];
  activeBoxIndex = 0;

  if (q.kind === "word_problem") {
    const { html: svgHtml, boxes: boxInfo } = renderNumberLineSVG(q);
    userInputs = new Array(boxInfo.length).fill("");
    q.answers = boxInfo.map(b => b.answer);

    document.getElementById("screen").innerHTML = `
      <h1>計算トレーニング</h1>
      <div class="quiz-layout">
        <div class="pane-left">
          <div class="progress-wrap">
            <div class="progress-info">
              <span>第 ${current + 1} 問 / ${TOTAL} 問</span>
              <span>正解 ${score} 問</span>
            </div>
            <div class="bar">
              <span style="width:${(current / TOTAL) * 100}%"></span>
            </div>
          </div>

          <div class="category-wrap">
            <span class="category">${q.type}</span>
          </div>

          <div class="problem-box">
            ${q.text}
          </div>

          <div class="number-line-card">
            ${svgHtml}
          </div>

          <!-- ひっ算手書きメモエリア -->
          <div class="scratchpad-card">
            <div class="scratchpad-header">
              <div class="scratchpad-title">
                ひっ算・計算メモスペース
              </div>
              <div class="scratchpad-tools">
                <button class="tool-btn active" id="tool-pen">ペン</button>
                <button class="tool-btn" id="tool-eraser">消しゴム</button>
                <button class="tool-btn" id="tool-clear">全消去</button>
              </div>
            </div>
            <div class="scratchpad-container">
              <canvas id="scratch-canvas" class="scratchpad-canvas"></canvas>
            </div>
          </div>

          <div id="feedback" class="feedback"></div>
        </div>

        <div class="pane-right">
          <div class="keypad" id="keypad">
            <button class="key" data-key="1">1</button>
            <button class="key" data-key="2">2</button>
            <button class="key" data-key="3">3</button>

            <button class="key" data-key="4">4</button>
            <button class="key" data-key="5">5</button>
            <button class="key" data-key="6">6</button>

            <button class="key" data-key="7">7</button>
            <button class="key" data-key="8">8</button>
            <button class="key" data-key="9">9</button>

            <button class="key action zero" data-key="0">0</button>
            <button class="key action" data-key="back">⌫</button>
          </div>

          <button class="decide" id="submit">決定</button>
        </div>
      </div>
    `;

    bindScratchpadTools();
  } else if (q.kind === "average_problem") {
    userInputs = new Array(q.answers.length).fill("");

    document.getElementById("screen").innerHTML = `
      <h1>計算トレーニング</h1>
      <div class="quiz-layout">
        <div class="pane-left">
          <div class="progress-wrap">
            <div class="progress-info">
              <span>第 ${current + 1} 問 / ${TOTAL} 問</span>
              <span>正解 ${score} 問</span>
            </div>
            <div class="bar">
              <span style="width:${(current / TOTAL) * 100}%"></span>
            </div>
          </div>

          <div class="category-wrap">
            <span class="category">${q.type}</span>
          </div>

          <div class="problem-box">
            ${q.text}
          </div>

          <div class="average-answer-row">
            <div id="box-0" class="answer-box active" data-index="0" style="min-width:110px;"></div>
            <span class="unit-label">${q.unit}</span>
          </div>

          <!-- ひっ算手書きメモエリア -->
          <div class="scratchpad-card" style="margin-top:16px;">
            <div class="scratchpad-header">
              <div class="scratchpad-title">
                ひっ算・計算メモスペース
              </div>
              <div class="scratchpad-tools">
                <button class="tool-btn active" id="tool-pen">ペン</button>
                <button class="tool-btn" id="tool-eraser">消しゴム</button>
                <button class="tool-btn" id="tool-clear">全消去</button>
              </div>
            </div>
            <div class="scratchpad-container" style="height:200px;">
              <canvas id="scratch-canvas" class="scratchpad-canvas"></canvas>
            </div>
          </div>

          <div id="feedback" class="feedback"></div>
        </div>

        <div class="pane-right">
          <div class="keypad" id="keypad">
            <button class="key" data-key="1">1</button>
            <button class="key" data-key="2">2</button>
            <button class="key" data-key="3">3</button>

            <button class="key" data-key="4">4</button>
            <button class="key" data-key="5">5</button>
            <button class="key" data-key="6">6</button>

            <button class="key" data-key="7">7</button>
            <button class="key" data-key="8">8</button>
            <button class="key" data-key="9">9</button>

            <button class="key action" data-key="0">0</button>
            <button class="key action" data-key=".">.</button>
            <button class="key action" data-key="back">⌫</button>
          </div>

          <button class="decide" id="submit">決定</button>
        </div>
      </div>
    `;

    bindScratchpadTools();
  } else {
    userInputs = new Array(q.answers.length).fill("");
    const qTextClass = (q.kind === "common_numerators") ? "q-text full-width" : "q-text";

    let inputHtml = "";
    let showScratchpad = false;

    if (q.kind === "standard") {
      inputHtml = `<div id="box-0" class="answer-box active" data-index="0" style="min-width:100px;"></div>`;
    } else if (q.kind === "reduction") {
      inputHtml = `
        <div class="fraction">
          <div class="numerator">
            <div id="box-0" class="answer-box active" data-index="0"></div>
          </div>
          <div class="denominator">
            <div id="box-1" class="answer-box" data-index="1"></div>
          </div>
        </div>
      `;
    } else if (q.kind === "common_denominator") {
      inputHtml = `
        <div id="box-0" class="answer-box active" data-index="0" style="min-width:90px;"></div>
      `;
    } else if (q.kind === "common_numerators") {
      inputHtml = `
        <div class="fraction">
          <div class="numerator">
            <div id="box-0" class="answer-box active" data-index="0"></div>
          </div>
          <div class="denominator" style="color:#aeb7c6; font-size:28px;">
            ${q.commonDen}
          </div>
        </div>
        <span style="font-size:20px; color:#9da6b6; margin:0 2px;">と</span>
        <div class="fraction">
          <div class="numerator">
            <div id="box-1" class="answer-box" data-index="1"></div>
          </div>
          <div class="denominator" style="color:#aeb7c6; font-size:28px;">
            ${q.commonDen}
          </div>
        </div>
      `;
    } else if (q.kind === "fraction_calc_improper") {
      showScratchpad = true;
      inputHtml = `
        <div class="fraction">
          <div class="numerator">
            <div id="box-0" class="answer-box active" data-index="0"></div>
          </div>
          <div class="denominator">
            <div id="box-1" class="answer-box" data-index="1"></div>
          </div>
        </div>
      `;
    } else if (q.kind === "fraction_calc_mixed_ans") {
      showScratchpad = true;
      inputHtml = `
        <div style="display:inline-flex; align-items:center;">
          <div id="box-0" class="answer-box active" data-index="0" style="min-width:54px; margin-right:6px;"></div>
          <div class="fraction">
            <div class="numerator">
              <div id="box-1" class="answer-box" data-index="1"></div>
            </div>
            <div class="denominator">
              <div id="box-2" class="answer-box" data-index="2"></div>
            </div>
          </div>
        </div>
      `;
    }

    let scratchpadHtml = "";
    if (showScratchpad) {
      scratchpadHtml = `
        <div class="scratchpad-card" style="margin-top:16px;">
          <div class="scratchpad-header">
            <div class="scratchpad-title">
              ひっ算・計算メモスペース
            </div>
            <div class="scratchpad-tools">
              <button class="tool-btn active" id="tool-pen">ペン</button>
              <button class="tool-btn" id="tool-eraser">消しゴム</button>
              <button class="tool-btn" id="tool-clear">全消去</button>
            </div>
          </div>
          <div class="scratchpad-container" style="height:200px;">
            <canvas id="scratch-canvas" class="scratchpad-canvas"></canvas>
          </div>
        </div>
      `;
    }

    document.getElementById("screen").innerHTML = `
      <h1>計算トレーニング</h1>
      <div class="quiz-layout">
        <div class="pane-left">
          <div class="progress-wrap">
            <div class="progress-info">
              <span>第 ${current + 1} 問 / ${TOTAL} 問</span>
              <span>正解 ${score} 問</span>
            </div>
            <div class="bar">
              <span style="width:${(current / TOTAL) * 100}%"></span>
            </div>
          </div>

          <div class="category-wrap">
            <span class="category">${q.type}</span>
          </div>

          <div class="question-container">
            <span class="${qTextClass}">${q.promptHtml}</span>
            <span style="font-size:32px; margin:0 4px;">＝</span>
            ${inputHtml}
          </div>

          ${scratchpadHtml}

          <div id="feedback" class="feedback"></div>
        </div>

        <div class="pane-right">
          <div class="keypad" id="keypad">
            <button class="key" data-key="1">1</button>
            <button class="key" data-key="2">2</button>
            <button class="key" data-key="3">3</button>

            <button class="key" data-key="4">4</button>
            <button class="key" data-key="5">5</button>
            <button class="key" data-key="6">6</button>

            <button class="key" data-key="7">7</button>
            <button class="key" data-key="8">8</button>
            <button class="key" data-key="9">9</button>

            <button class="key action zero" data-key="0">0</button>
            <button class="key action" data-key="back">⌫</button>
          </div>

          <button class="decide" id="submit">決定</button>
        </div>
      </div>
    `;

    if (showScratchpad) {
      bindScratchpadTools();
    }
  }

  const boxes = document.querySelectorAll(".answer-box");
  boxes.forEach(box => {
    box.addEventListener("click", () => {
      if (answered) return;
      initAudio();
      activeBoxIndex = parseInt(box.dataset.index, 10);
      updateBoxHighlights();
    });
  });

  const keys = document.querySelectorAll(".key");
  const btn = document.getElementById("submit");

  const updateBoxHighlights = () => {
    boxes.forEach((b, idx) => {
      b.classList.toggle("active", idx === activeBoxIndex);
    });
  };

  const inputKey = k => {
    initAudio();
    if (answered) return;

    let currentVal = userInputs[activeBoxIndex];

    if (k === "back") {
      if (currentVal.length > 0) {
        userInputs[activeBoxIndex] = currentVal.slice(0, -1);
      } else if (activeBoxIndex > 0) {
        activeBoxIndex--;
        updateBoxHighlights();
      }
    } else if (k === ".") {
      if (q.kind !== "average_problem") return;
      if (currentVal.includes(".") || currentVal.length === 0 || currentVal.length >= 5) return;
      userInputs[activeBoxIndex] += ".";
    } else {
      if (currentVal.length >= 6) return;
      userInputs[activeBoxIndex] += k;

      if (userInputs.length > 1 && activeBoxIndex < userInputs.length - 1) {
        const expectedLen = String(q.answers[activeBoxIndex]).length;
        if (userInputs[activeBoxIndex].length >= expectedLen) {
          activeBoxIndex++;
        }
      }
    }

    boxes.forEach((b, idx) => {
      b.textContent = userInputs[idx];
      if (q.kind === "word_problem" || q.kind.startsWith("fraction_calc") || q.kind === "average_problem") {
        b.classList.toggle("filled", userInputs[idx] !== "");
      }
    });
    updateBoxHighlights();
  };

  keys.forEach(key => {
    key.addEventListener("click", () => {
      inputKey(key.dataset.key);
    });
  });

  keyListener = e => {
    if (answered) return;

    if (e.key >= "0" && e.key <= "9") {
      inputKey(e.key);
    } else if (e.key === "." && q.kind === "average_problem") {
      inputKey(".");
    } else if (e.key === "Backspace") {
      inputKey("back");
    } else if (e.key === "Enter") {
      checkAnswer(keys, btn);
    } else if (e.key === "Tab") {
      e.preventDefault();
      if (userInputs.length > 1) {
        activeBoxIndex = (activeBoxIndex + 1) % userInputs.length;
        updateBoxHighlights();
      }
    }
  };

  window.addEventListener("keydown", keyListener);

  btn.addEventListener("click", () => {
    initAudio();
    checkAnswer(keys, btn);
  });
}

/* 正解時の紙吹雪 */
function celebrate(isLarge = false) {
  if (typeof confetti === "function") {
    try {
      const count = isLarge ? 160 : 100;
      confetti({
        particleCount: count,
        spread: 80,
        startVelocity: 35,
        origin: { y: .65 },
        zIndex: 100000
      });

      setTimeout(() => {
        confetti({
          particleCount: Math.round(count * 0.7),
          spread: 120,
          startVelocity: 28,
          origin: { x: .15, y: .7 },
          zIndex: 100000
        });
      }, 120);

      setTimeout(() => {
        confetti({
          particleCount: Math.round(count * 0.7),
          spread: 120,
          startVelocity: 28,
          origin: { x: .85, y: .7 },
          zIndex: 100000
        });
      }, 220);
    } catch(e) {}
  }
}

/* 答え合わせ */
function checkAnswer(keys, btn) {
  if (answered) return;

  const feedback = document.getElementById("feedback");

  const hasEmpty = userInputs.some(val => val === "" || val.endsWith("."));
  if (hasEmpty) {
    feedback.innerHTML = "答えを正しく入力してください。";
    feedback.className = "feedback wrong";
    return;
  }

  answered = true;
  keys.forEach(k => k.disabled = true);
  btn.disabled = true;

  const q = questions[current];
  const isCorrect = userInputs.every((val, idx) => {
    if (q.kind === "average_problem") {
      const expected = String(q.answers[idx]);
      return val === expected;
    }
    return Number(val) === q.answers[idx];
  });

  if (isCorrect) {
    score++;
    feedback.innerHTML = "正解！すごい！";
    feedback.className = "feedback correct";

    playCorrectSound();
    celebrate(false);

    setTimeout(nextQuestion, 1300);
  } else {
    feedback.innerHTML = "不正解";
    feedback.className = "feedback wrong";
    showWrongModal();
  }
}

/* 不正解モーダル */
function showWrongModal() {
  removeKeyListener();

  const q = questions[current];
  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";

  if (q.kind === "word_problem") {
    let answersHtml = q.answers.map((ans, idx) => `
      <div class="modal-answer-item">
        □ (${idx + 1}つ目) ＝ ${ans}
      </div>
    `).join("");

    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-title">不正解</div>
        <div class="modal-problem">${q.text}</div>
        <div style="color:#adb5c4; font-size:14px; text-align:left; margin-bottom:12px; background:#141821; padding:10px 14px; border-radius:10px;">
          <strong>解き方のコツ:</strong><br>${q.explanation}
        </div>
        <div class="modal-label">正解の数値</div>
        <div class="modal-answer-list">${answersHtml}</div>
        <button class="modal-button" id="modal-next">もう一度挑戦する (Enter)</button>
      </div>
    `;
  } else if (q.kind === "average_problem") {
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-title">不正解</div>
        <div class="modal-problem">${q.text}</div>
        <div style="color:#adb5c4; font-size:14px; text-align:left; margin-bottom:12px; background:#141821; padding:10px 14px; border-radius:10px;">
          <strong>解き方のコツ:</strong><br>${q.explanation}
        </div>
        <div class="modal-label">正しい答え</div>
        <div class="modal-answer">${q.answers[0]} ${q.unit}</div>
        <button class="modal-button" id="modal-next">もう一度挑戦する (Enter)</button>
      </div>
    `;
  } else {
    overlay.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-title">不正解</div>
        <div class="modal-question">${q.promptHtml} ＝</div>
        <div class="modal-label">正しい答え</div>
        <div class="modal-answer">${q.answerHtml}</div>
        <button class="modal-button" id="modal-next">もう一度挑戦する (Enter)</button>
      </div>
    `;
  }

  document.body.appendChild(overlay);

  const closeModal = () => {
    removeKeyListener();
    overlay.remove();
    answered = false;
    userInputs = new Array(q.answers.length).fill("");
    activeBoxIndex = 0;
    renderQuestion();
  };

  const nextBtn = overlay.querySelector("#modal-next");
  nextBtn.addEventListener("click", closeModal);

  modalKeyListener = e => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      closeModal();
    }
  };

  window.addEventListener("keydown", modalKeyListener);

  try {
    nextBtn.focus();
  } catch(e) {}
}

/* 完走モーダル */
function showCompletionModal() {
  removeKeyListener();

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";

  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-title celebrate">がんばったね！</div>
      <div style="font-size:22px; font-weight:800; color:#f2f4f8; margin:14px 0 8px;">
        おつかれさまでした！
      </div>
      <div style="color:#adb5c4; font-size:15px; line-height:1.6; margin-bottom:20px;">
        全 ${TOTAL} 問のトレーニングを完走しました！<br>
        最終結果:
        <strong style="color:#657dff; font-size:26px;">
          ${score} / ${TOTAL}
        </strong>
        問正解
      </div>
      <button class="modal-button" id="modal-result-btn">結果を見る (Enter)</button>
    </div>
  `;

  document.body.appendChild(overlay);

  playCorrectSound();
  celebrate(true);

  const resultBtn = overlay.querySelector("#modal-result-btn");

  const closeModal = () => {
    removeKeyListener();
    overlay.remove();
    showResult();
  };

  resultBtn.addEventListener("click", closeModal);

  modalKeyListener = e => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      closeModal();
    }
  };

  window.addEventListener("keydown", modalKeyListener);

  try {
    resultBtn.focus();
  } catch(e) {}
}

/* 次の問題へ進む */
function nextQuestion() {
  current++;
  if (current >= TOTAL) {
    showCompletionModal();
  } else {
    answered = false;
    renderQuestion();
  }
}

/* 結果画面 */
function showResult() {
  removeKeyListener();

  const totalPlayed = Math.min(current, TOTAL);
  const percent = totalPlayed > 0 ? Math.round((score / totalPlayed) * 100) : 0;

  const message =
    percent === 100
      ? "パーフェクト！すばらしい！"
      : percent >= 80
      ? "よくできました！すごい！"
      : percent >= 60
      ? "がんばったね！"
      : "もう一度チャレンジしてみよう！";

  document.getElementById("screen").innerHTML = `
    <div class="result">
      <h1>トレーニング終了！</h1>
      <div class="score">${score} / ${totalPlayed}</div>
      <div class="subtitle">正解率 ${percent}%</div>
      <p>${message}</p>
      <button id="btn-restart" class="btn-primary">もう一度挑戦</button>
      <button id="btn-end" class="btn-secondary">最初にもどる</button>
    </div>
  `;

  document.getElementById("btn-restart").addEventListener("click", () => {
    initAudio();
    startGame();
  });

  document.getElementById("btn-end").addEventListener("click", () => {
    initAudio();
    showStart();
  });

  if (score === totalPlayed && totalPlayed > 0) {
    playCorrectSound();
    celebrate(true);
  }
}

/* 初期表示 */
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", showStart);
} else {
  showStart();
}