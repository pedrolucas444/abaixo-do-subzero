const STORAGE_KEY = "abaixo-do-subzero:v6";

const lolRanks = [
  "Ferro IV", "Ferro III", "Ferro II", "Ferro I",
  "Bronze IV", "Bronze III", "Bronze II", "Bronze I",
  "Prata IV", "Prata III", "Prata II", "Prata I",
  "Ouro IV", "Ouro III", "Ouro II", "Ouro I",
  "Platina IV", "Platina III", "Platina II", "Platina I",
  "Esmeralda IV", "Esmeralda III", "Esmeralda II", "Esmeralda I",
  "Diamante IV", "Diamante III", "Diamante II", "Diamante I",
  "Mestre", "Grão-Mestre", "Desafiante"
];

const apexRanks = new Set(["Mestre", "Grão-Mestre", "Desafiante"]);

const valRanks = [
  "Sem elo", "Ferro 1", "Ferro 2", "Ferro 3", "Bronze 1", "Bronze 2", "Bronze 3",
  "Prata 1", "Prata 2", "Prata 3", "Ouro 1", "Ouro 2", "Ouro 3",
  "Platina 1", "Platina 2", "Platina 3", "Diamante 1", "Diamante 2", "Diamante 3",
  "Ascendente 1", "Ascendente 2", "Ascendente 3", "Imortal 1", "Imortal 2", "Imortal 3", "Radiante"
];

const reference = {
  current: { lolRank: "Diamante I", lolLp: 75, valRank: "Diamante 3", gcLevel: 20 },
  peak: { lolRank: "Mestre", lolLp: 217, valRank: "Imortal 1", gcLevel: 20 }
};

const defaults = { lolRank: "Prata II", lolLp: 0, valRank: "Prata 3", gcLevel: 10 };

// Cor única da série "você" nos gráficos (validada contra a superfície escura).
const CHART_COLOR = "#8a76ff";

const $ = (selector) => document.querySelector(selector);

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------- Dados do jogador ---------- */

const maxLpFor = (rank) => (apexRanks.has(rank) ? 3000 : 100);

const sanitize = (data) => {
  const lolRank = lolRanks.includes(data.lolRank) ? data.lolRank : defaults.lolRank;
  const valRank = valRanks.includes(data.valRank) ? data.valRank : defaults.valRank;
  const lolLp = clamp(Math.round(Number(data.lolLp) || 0), 0, maxLpFor(lolRank));
  const gcLevel = clamp(Math.round(Number(data.gcLevel) || defaults.gcLevel), 1, 20);
  return { lolRank, lolLp, valRank, gcLevel };
};

const loadPlayer = () => {
  try {
    return sanitize({ ...defaults, ...(JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}) });
  } catch {
    return { ...defaults };
  }
};

const savePlayer = () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
  } catch {
    // Navegação privada pode bloquear o localStorage; o cálculo segue funcionando.
  }
};

let player = loadPlayer();

/* ---------- Cálculo ---------- */

const lolScore = (rank, lp) => {
  const points = Math.max(0, Number(lp) || 0);
  if (rank === "Mestre") return 2800 + points;
  if (rank === "Grão-Mestre") return 4000 + points;
  if (rank === "Desafiante") return 6000 + points;
  return Math.max(0, lolRanks.indexOf(rank)) * 100 + Math.min(points, 99);
};

const valScore = (rank) => Math.max(0, valRanks.indexOf(rank));

const percentOf = (score, target) => Math.max(0, Math.round((score / Math.max(target, 1)) * 100));

const calculate = (data) => {
  const games = [
    {
      id: "lol",
      name: "League of Legends",
      short: "LoL",
      value: `${data.lolRank} · ${data.lolLp} LP`,
      percent: percentOf(lolScore(data.lolRank, data.lolLp), lolScore(reference.current.lolRank, reference.current.lolLp)),
      peak: percentOf(lolScore(data.lolRank, data.lolLp), lolScore(reference.peak.lolRank, reference.peak.lolLp))
    },
    {
      id: "val",
      name: "VALORANT",
      short: "VALORANT",
      value: data.valRank,
      percent: percentOf(valScore(data.valRank), valScore(reference.current.valRank)),
      peak: percentOf(valScore(data.valRank), valScore(reference.peak.valRank))
    },
    {
      id: "gc",
      name: "Gamers Club",
      short: "GC",
      value: `Nível ${data.gcLevel}`,
      percent: percentOf(data.gcLevel, reference.current.gcLevel),
      peak: percentOf(data.gcLevel, reference.peak.gcLevel)
    }
  ];
  const mean = (key) => Math.round(games.reduce((sum, game) => sum + game[key], 0) / games.length);
  const average = mean("percent");
  return { games, average, averagePeak: mean("peak"), tier: isFraud(data) ? fraudTier : tierFor(average) };
};

/* ---------- Níveis (segredo até o cálculo) ---------- */

const tiers = [
  {
    id: "bosta", max: 20, name: "Bola de bosta", color: "#b07a3f",
    copy: "Desinstala. Sério. Não tem treino, coach ou duo que salve isso. Seu elo é uma ofensa aos três jogos ao mesmo tempo, e o Subzero nem sabe que você existe. Não tem salvação: aperta Alt+F4 e vai procurar outro hobby."
  },
  {
    id: "feio", max: 40, name: "Feio demais", color: "#a3c45a",
    copy: "Você não é nem metade do homem que o Subzero é. Dói ler isso, a gente sabe. Mas respira: chegar perto dele é uma tarefa difícil, e a maioria morre tentando. Pelo menos você já saiu do fundo do poço. Agora só falta todo o resto."
  },
  {
    id: "soldado", max: 60, name: "Soldado", color: "#7fa35c",
    copy: "Hoje você é metade do que o Subzero é. Pode parecer pouco, mas são poucos os que têm esse privilégio: a maioria nem chega perto dessa marca. Você já tem farda e já entra em campo. Só falta aprender a comandar a tropa do jeito que ele comanda."
  },
  {
    id: "genio", max: 89, name: "Gênio", color: "#ffd84d",
    copy: "Você está chegando muito perto do que é o Subzero. Seu jogo já tem cabeça, mão e leitura de partida, e quem vê de fora começa a confundir os dois. Falta pouco, mas esse pouco é justamente o que separa os bons dos lendários."
  },
  {
    id: "subzero", max: Infinity, name: "Subzero", color: "#5cc8ff",
    copy: "Você chegou no nível Subzero. Elo, mecânica e constância na mesma prateleira que a dele, coisa que quase ninguém consegue. Pode comemorar, mas sem exagero: lembre-se que o Subzero não está no seu auge, e isso é importante ressaltar."
  }
];

// Fraude não depende da média: aparece quando alguém declara um elo igual ou acima
// do auge do Subzero (Mestre no LoL, Imortal 1 no VALORANT).
const fraudTier = {
  id: "fraude", name: "Fraude", color: "#ff4d4d", cancelled: true,
  copy: "Identificamos que você tentou utilizar dados falsos para conseguir um elo maior. Você foi identificado como golpista e não passa de um fã que sonha em ser o que o Subzero já foi."
};

const isFraud = (data) =>
  lolRanks.indexOf(data.lolRank) >= lolRanks.indexOf(reference.peak.lolRank) ||
  valRanks.indexOf(data.valRank) >= valRanks.indexOf(reference.peak.valRank);

const tierFor = (percent) => tiers.find((tier) => percent <= tier.max);

// Ícones desenhados numa caixa de 60x60, centralizados dentro do escudo.
const tierIcons = {
  bosta: `
    <path d="M30 5c7 5 9 11 4 15h-9c-3-4-1-10 5-15Z" fill="#a0672f"/>
    <ellipse cx="30" cy="24" rx="14" ry="7" fill="#8b5a2b"/>
    <ellipse cx="30" cy="35" rx="21" ry="9" fill="#7a4d24"/>
    <ellipse cx="30" cy="47" rx="27" ry="10" fill="#6a421f"/>
    <path d="M14 24c3 2 7 3 11 3M9 36c4 2 9 3 14 3M6 48c5 2 10 3 16 3" stroke="#b98048" stroke-width="2" stroke-linecap="round" fill="none" opacity=".55"/>
    <circle cx="23" cy="36" r="4.2" fill="#fff"/><circle cx="37" cy="36" r="4.2" fill="#fff"/>
    <circle cx="24" cy="37" r="2" fill="#1a1a1a"/><circle cx="36" cy="37" r="2" fill="#1a1a1a"/>
    <path d="M22 45c5 4 11 4 16 0" stroke="#1a1a1a" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,
  feio: `
    <path d="M30 6c14 0 24 11 23 25-1 15-10 24-23 24S6 46 7 31C8 16 17 6 30 6Z" fill="#9fbf5a"/>
    <path d="M16 12c4-6 10-7 13-4M33 8c5-3 11-1 13 4" stroke="#3d4a22" stroke-width="3" stroke-linecap="round" fill="none"/>
    <circle cx="21" cy="26" r="7" fill="#fff"/><circle cx="40" cy="28" r="4" fill="#fff"/>
    <circle cx="23" cy="27" r="3" fill="#1a1a1a"/><circle cx="39" cy="29" r="1.8" fill="#1a1a1a"/>
    <path d="M14 19l12 3M35 24l10-4" stroke="#3d4a22" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M19 45c4-5 9 2 13-2s8 1 10-2" stroke="#1a1a1a" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    <path d="M26 44v4h4v-3" fill="#fff" stroke="#1a1a1a" stroke-width="1.2"/>
    <circle cx="44" cy="40" r="2.6" fill="#6e8a35"/><circle cx="45" cy="38.6" r=".9" fill="#3d4a22"/>`,
  soldado: `
    <path d="M7 36C7 18 17 7 30 7s23 11 23 29Z" fill="#5f7f45"/>
    <path d="M12 30c2-11 9-18 18-18" stroke="#86a868" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/>
    <rect x="3" y="34" width="54" height="8" rx="4" fill="#4a6435"/>
    <path d="M30 16l3 6.3 7 .8-5.2 4.7 1.5 6.9L30 31.3l-6.3 3.4 1.5-6.9-5.2-4.7 7-.8Z" fill="#f2c94c"/>
    <path d="M18 46l12 6 12-6M18 53l12 6 12-6" stroke="#f2c94c" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
  genio: `
    <path d="M30 6a17 17 0 0 0-10 30.7c2 1.6 3 3.6 3 5.8V45h14v-2.5c0-2.2 1-4.2 3-5.8A17 17 0 0 0 30 6Z" fill="#ffd84d"/>
    <path d="M23 18a10 10 0 0 1 8-5" stroke="#fff6c7" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M26 44V33l4-4 4 4v11" stroke="#b88a00" stroke-width="2" fill="none" stroke-linejoin="round"/>
    <rect x="22" y="45" width="16" height="5" rx="2" fill="#9aa0a6"/>
    <rect x="23.5" y="51" width="13" height="5" rx="2" fill="#7d838a"/>
    <path d="M4 22h-4M60 22h-4M9 5l-3-3M51 5l3-3" stroke="#ffd84d" stroke-width="3" stroke-linecap="round" transform="translate(2 2)"/>`,
  subzero: `
    <g stroke="#bfeaff" stroke-width="4" stroke-linecap="round" fill="none">
      <path d="M30 4v52M7.5 17l45 26M7.5 43l45-26"/>
      <path d="M23 9l7 6 7-6M23 51l7-6 7 6M7 26l9-1 3-8M53 34l-9 1-3 8M7 34l9 1 3 8M53 26l-9-1-3-8"/>
    </g>
    <circle cx="30" cy="30" r="6" fill="#5cc8ff"/>`,
  fraude: `
    <path d="M12 18l4-13h28l4 13Z" fill="#2b2b30"/>
    <rect x="16" y="13" width="28" height="4" fill="#ff4d4d"/>
    <ellipse cx="30" cy="19" rx="27" ry="4.5" fill="#1f1f23"/>
    <path d="M3 33c6-9 17-8 27-3 10-5 21-6 27 3-2 10-14 12-27 5-13 7-25 5-27-5Z" fill="#141416"/>
    <ellipse cx="18" cy="33" rx="6" ry="3.6" fill="#f4f4f1"/><ellipse cx="42" cy="33" rx="6" ry="3.6" fill="#f4f4f1"/>
    <circle cx="19" cy="33" r="2.2" fill="#141416"/><circle cx="43" cy="33" r="2.2" fill="#141416"/>
    <path d="M20 50c6-3 14-3 20 1" stroke="#f4f4f1" stroke-width="3" stroke-linecap="round" fill="none"/>
    <path d="M38 47l4 4-4 3" stroke="#f4f4f1" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
};

const SHIELD_OUTER = "M60 4 110 20v44c0 36-22 60-50 72C32 124 10 100 10 64V20Z";
const SHIELD_INNER = "M60 12 102 26v38c0 31-18 52-42 63-24-11-42-32-42-63V26Z";
const SHIELD_LINE = "M60 18 96 30v34c0 28-16 46-36 56-20-10-36-28-36-56V30Z";

const shieldSvg = (tier, size = 120) => `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140" width="${size}" height="${Math.round(size * 140 / 120)}" aria-hidden="true">
    <defs>
      <linearGradient id="shieldFill-${tier.id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${tier.color}" stop-opacity=".32"/>
        <stop offset="1" stop-color="#0c0c0f" stop-opacity="1"/>
      </linearGradient>
    </defs>
    <path d="${SHIELD_OUTER}" fill="${tier.color}"/>
    <path d="${SHIELD_INNER}" fill="#0f0f12"/>
    <path d="${SHIELD_INNER}" fill="url(#shieldFill-${tier.id})"/>
    <path d="${SHIELD_LINE}" fill="none" stroke="${tier.color}" stroke-opacity=".45" stroke-width="1.5"/>
    <g transform="translate(30 40)">${tierIcons[tier.id]}</g>
    <path d="M42 26h36" stroke="${tier.color}" stroke-width="3" stroke-linecap="round" opacity=".8"/>
  </svg>`;

const mysteryShieldSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 140" aria-hidden="true">
    <path d="${SHIELD_OUTER}" fill="#3a3a42"/>
    <path d="${SHIELD_INNER}" fill="#16161a"/>
    <path d="${SHIELD_LINE}" fill="none" stroke="#55555e" stroke-width="1.5" stroke-dasharray="4 4"/>
    <text x="60" y="92" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="62" font-weight="800" fill="#6b6b75">?</text>
  </svg>`;

/* ---------- Formulário ---------- */

const fillSelect = (select, options, selected) => {
  select.replaceChildren(...options.map((label) => new Option(label, label, false, label === selected)));
};

const syncForm = () => {
  $("#lolRank").value = player.lolRank;
  $("#valRank").value = player.valRank;
  const lpInput = $("#lolLp");
  lpInput.max = String(maxLpFor(player.lolRank));
  lpInput.value = String(player.lolLp);
  $("#gcLevel").value = String(player.gcLevel);
  $("#gcOutput").value = String(player.gcLevel);
};

const update = (changes) => {
  player = sanitize({ ...player, ...changes });
  savePlayer();
};

/* ---------- Revelação ---------- */

let lastResult = null;
let counterFrame = 0;
let counterTimer = 0;

const animateCounter = (target, delay) => {
  const output = $("#overallPercent");
  cancelAnimationFrame(counterFrame);
  clearTimeout(counterTimer);
  if (prefersReducedMotion()) {
    output.textContent = `${target}%`;
    return;
  }
  output.textContent = "0%";
  const duration = 900;
  counterTimer = setTimeout(() => {
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      output.textContent = `${Math.round(target * eased)}%`;
      if (progress < 1) counterFrame = requestAnimationFrame(step);
    };
    counterFrame = requestAnimationFrame(step);
  }, delay);
};

const distanceText = (percent) => {
  if (percent < 100) return `faltam ${100 - percent}%`;
  if (percent === 100) return "empatou";
  return `passou ${percent - 100}%`;
};

const chartRows = (result, key) => [
  ...result.games.map((game) => ({ label: game.short, detail: game.value, percent: game[key] })),
  { label: "Média", detail: "três jogos", percent: key === "percent" ? result.average : result.averagePeak, total: true }
];

// Escala até 100% (o Subzero) ou um pouco além, para mostrar quem passou dele.
const chartScale = (rows) => clamp(Math.ceil(Math.max(100, ...rows.map((row) => row.percent)) / 25) * 25, 100, 150);

const element = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
};

const renderChart = (container, rows, refName) => {
  const scale = chartScale(rows);
  const position = (percent) => (Math.min(percent, scale) / scale) * 100;
  container.style.setProperty("--ref", `${position(100)}%`);

  const head = element("div", "chart-head");
  const refLabel = element("span", "chart-ref-label");
  refLabel.append(element("i", "", "Subzero · 100%"));
  refLabel.classList.toggle("at-end", position(100) > 80);
  head.append(element("span"), refLabel, element("span"));

  const body = rows.map((row, index) => {
    const tip = `${row.label} (${row.detail}): ${row.percent}% do ${refName}, ${distanceText(row.percent)}.`;
    const line = element("div", `chart-row${row.total ? " total" : ""}`);
    line.tabIndex = 0;
    line.setAttribute("aria-label", tip);
    line.style.setProperty("--i", index);

    const label = element("div", "chart-label");
    label.append(element("b", "", row.label), element("small", "", row.detail));

    const plot = element("div", "chart-plot");
    const fill = element("span", "chart-fill");
    fill.style.width = `${position(row.percent)}%`;
    if (row.percent < 100) {
      const gap = element("span", "chart-gap");
      gap.style.left = `${position(row.percent)}%`;
      gap.style.width = `${position(100) - position(row.percent)}%`;
      plot.append(gap);
    }
    plot.append(fill, element("span", "chart-tip", tip));

    const value = element("div", "chart-value");
    value.append(element("strong", "", `${row.percent}%`), element("small", "", distanceText(row.percent)));

    line.append(label, plot, value);
    return line;
  });

  container.replaceChildren(head, ...body);
};

const openResult = (result) => {
  const { tier } = result;
  const card = $("#resultCard");
  card.style.setProperty("--tier", tier.color);
  $("#shieldMystery").innerHTML = mysteryShieldSvg;
  $("#shield").innerHTML = shieldSvg(tier);
  $("#tierName").textContent = `Nível ${tier.name}`;
  $("#tierCopy").textContent = tier.copy;
  renderChart($("#chartNow"), chartRows(result, "percent"), "Subzero de hoje");
  renderChart($("#chartPeak"), chartRows(result, "peak"), "Subzero no auge");
  const cancelled = Boolean(tier.cancelled);
  $(".charts").classList.toggle("cancelled", cancelled);
  $(".tier-stats").classList.toggle("cancelled", cancelled);
  $("#overallLabel").textContent = cancelled ? "cálculo cancelado: dados falsos" : "do Subzero de hoje";

  const dialog = $("#resultDialog");
  card.classList.remove("revealing");
  if (!dialog.open) dialog.showModal();
  void card.offsetWidth;
  card.classList.add("revealing");
  card.scrollTop = 0;
  animateCounter(result.average, 1450);
};

const closeResult = () => {
  cancelAnimationFrame(counterFrame);
  clearTimeout(counterTimer);
  $("#resultDialog").close();
};

const calculateAndReveal = async () => {
  const button = $("#calcButton");
  if (button.disabled) return;
  button.disabled = true;
  button.classList.add("loading");
  $(".calc-label").textContent = "Calculando…";
  await wait(prefersReducedMotion() ? 0 : 900);
  lastResult = calculate(player);
  openResult(lastResult);
  button.disabled = false;
  button.classList.remove("loading");
  $(".calc-label").textContent = "Calcular meu nível";
};

/* ---------- PDF ---------- */

const loadSvgImage = async (svg) => {
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
};

const wrapLines = (ctx, text, maxWidth) => {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    const candidate = line ? `${line} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
};

const FONT = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif";

const drawChart = (ctx, x, y, width, title, rows, cancelled = false) => {
  const scale = chartScale(rows);
  const toX = (percent) => x + (Math.min(percent, scale) / scale) * width;
  const refX = toX(100);
  const rowHeight = 80;
  const barHeight = 16;
  const top = y + 62;
  const bottom = top + rows.length * rowHeight - 10;

  ctx.save();
  if (cancelled) ctx.globalAlpha = 0.35;
  ctx.textAlign = "left";
  ctx.fillStyle = "#f4f4f1";
  ctx.font = `700 28px ${FONT}`;
  ctx.fillText(title, x, y + 24);
  ctx.textAlign = refX > x + width - 60 ? "right" : "center";
  ctx.fillStyle = "#9a9aa2";
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText("- - Subzero (100%)", refX > x + width - 60 ? x + width : refX, y + 52);

  rows.forEach((row, index) => {
    const rowY = top + index * rowHeight;
    if (row.total) {
      ctx.strokeStyle = "#26262b";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, rowY - 8);
      ctx.lineTo(x + width, rowY - 8);
      ctx.stroke();
    }
    ctx.textAlign = "left";
    ctx.fillStyle = row.total ? "#f4f4f1" : "#c9c9ce";
    ctx.font = `${row.total ? 800 : 600} 24px ${FONT}`;
    ctx.fillText(row.label, x, rowY + 24);
    ctx.textAlign = "right";
    ctx.fillStyle = "#f4f4f1";
    ctx.font = `800 24px ${FONT}`;
    ctx.fillText(`${row.percent}%`, x + width, rowY + 24);
    const percentWidth = ctx.measureText(`${row.percent}%`).width;
    ctx.fillStyle = "#9a9aa2";
    ctx.font = `500 19px ${FONT}`;
    ctx.fillText(distanceText(row.percent), x + width - percentWidth - 14, rowY + 24);

    const barY = rowY + 38;
    ctx.fillStyle = "#26262b";
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, barY, width, barHeight, 5);
    else ctx.rect(x, barY, width, barHeight);
    ctx.fill();
    const fillWidth = Math.max(toX(row.percent) - x, 0);
    if (fillWidth > 0) {
      ctx.fillStyle = CHART_COLOR;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, barY, fillWidth, barHeight, 5);
      else ctx.rect(x, barY, fillWidth, barHeight);
      ctx.fill();
    }

    ctx.save();
    ctx.strokeStyle = "#c9c9ce";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(refX, barY - 7);
    ctx.lineTo(refX, barY + barHeight + 7);
    ctx.stroke();
    ctx.restore();
  });
  ctx.restore();
  if (cancelled) drawCancelMark(ctx, x, y + 40, width, bottom - y - 40);
  ctx.textAlign = "center";
};

// Risco vermelho e carimbo que anulam o gráfico de quem declarou elo falso.
const drawCancelMark = (ctx, x, y, width, height) => {
  ctx.save();
  ctx.strokeStyle = "#ff4d4d";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - 6, y + height);
  ctx.lineTo(x + width + 6, y);
  ctx.stroke();

  ctx.translate(x + width / 2, y + height / 2);
  ctx.rotate(-0.16);
  ctx.font = `900 26px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const label = "CÁLCULO CANCELADO";
  const labelWidth = ctx.measureText(label).width + 36;
  ctx.fillStyle = "#09090b";
  ctx.strokeStyle = "#ff4d4d";
  ctx.lineWidth = 4;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-labelWidth / 2, -26, labelWidth, 52, 8);
  else ctx.rect(-labelWidth / 2, -26, labelWidth, 52);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ff4d4d";
  ctx.fillText(label, 0, 2);
  ctx.restore();
};

const drawCertificate = async (result) => {
  const W = 1240;
  const H = 1754;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const { tier } = result;

  ctx.fillStyle = "#09090b";
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, 520, 40, W / 2, 520, 760);
  glow.addColorStop(0, `${tier.color}40`);
  glow.addColorStop(1, "#09090b00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = `${tier.color}88`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(48, 48, W - 96, H - 96, 36);
  else ctx.rect(48, 48, W - 96, H - 96);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#d8ff37";
  ctx.font = `800 30px ${FONT}`;
  ctx.fillText("ABAIXO DO SUBZERO", W / 2, 140);
  ctx.fillStyle = "#9a9aa2";
  ctx.font = `500 30px ${FONT}`;
  ctx.fillText("Certificado oficial de nível", W / 2, 188);

  const shield = await loadSvgImage(shieldSvg(tier, 280));
  ctx.drawImage(shield, (W - 280) / 2, 220, 280, 327);

  ctx.fillStyle = tier.color;
  ctx.font = `800 84px ${FONT}`;
  ctx.fillText(`Nível ${tier.name}`, W / 2, 650);

  ctx.fillStyle = "#d0d0d6";
  ctx.font = `400 30px ${FONT}`;
  let y = 715;
  for (const line of wrapLines(ctx, tier.copy, 960)) {
    ctx.fillText(line, W / 2, y);
    y += 44;
  }

  y += 30;
  ctx.fillStyle = "#f4f4f1";
  ctx.font = `800 100px ${FONT}`;
  const cancelled = Boolean(tier.cancelled);
  if (cancelled) ctx.fillStyle = "#6e6e76";
  ctx.fillText(`${result.average}%`, W / 2, y + 70);
  if (cancelled) {
    const numberWidth = ctx.measureText(`${result.average}%`).width;
    ctx.fillStyle = "#ff4d4d";
    ctx.fillRect(W / 2 - numberWidth / 2 - 12, y + 34, numberWidth + 24, 7);
  }
  ctx.fillStyle = cancelled ? "#ff4d4d" : "#9a9aa2";
  ctx.font = `${cancelled ? 700 : 500} 28px ${FONT}`;
  ctx.fillText(cancelled ? "Cálculo cancelado: dados falsos" : "do Subzero de hoje, na média dos três jogos", W / 2, y + 115);

  y += 175;
  drawChart(ctx, 150, y, 440, "Até o Subzero de hoje", chartRows(result, "percent"), cancelled);
  drawChart(ctx, 650, y, 440, "Até o Subzero no auge", chartRows(result, "peak"), cancelled);

  const date = new Date().toLocaleDateString("pt-BR");
  ctx.fillStyle = "#6e6e76";
  ctx.font = `500 24px ${FONT}`;
  ctx.fillText(`Emitido em ${date} · Régua: fr0sty#BR4, o Subzero`, W / 2, H - 120);
  ctx.fillText("Projeto independente, feito de brincadeira.", W / 2, H - 84);

  return canvas;
};

const buildPdf = (jpeg, imageWidth, imageHeight) => {
  const encoder = new TextEncoder();
  const pageWidth = 595.28;
  const pageHeight = 841.89;
  const content = encoder.encode(`q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`);
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (part) => {
    const bytes = typeof part === "string" ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };
  const object = (id, ...parts) => {
    offsets[id] = length;
    push(`${id} 0 obj\n`);
    parts.forEach(push);
    push("\nendobj\n");
  };

  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  object(4, `<< /Type /XObject /Subtype /Image /Width ${imageWidth} /Height ${imageHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`, jpeg, "\nendstream");
  object(5, `<< /Length ${content.length} >>\nstream\n`, content, "\nendstream");

  const xrefOffset = length;
  push(`xref\n0 6\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);
  return new Blob(chunks, { type: "application/pdf" });
};

const exportPdf = async () => {
  if (!lastResult) return;
  const button = $("#pdfButton");
  button.disabled = true;
  button.textContent = "Gerando PDF…";
  try {
    await document.fonts?.ready;
    const canvas = await drawCertificate(lastResult);
    const jpegBlob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    const jpeg = new Uint8Array(await jpegBlob.arrayBuffer());
    const pdf = buildPdf(jpeg, canvas.width, canvas.height);
    const url = URL.createObjectURL(pdf);
    const link = document.createElement("a");
    link.href = url;
    link.download = `nivel-${lastResult.tier.id}-abaixo-do-subzero.pdf`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } finally {
    button.disabled = false;
    button.textContent = "Exportar PDF";
  }
};

/* ---------- Início ---------- */

fillSelect($("#lolRank"), lolRanks, player.lolRank);
fillSelect($("#valRank"), valRanks, player.valRank);
syncForm();

$("#lolRank").addEventListener("change", (event) => {
  update({ lolRank: event.target.value });
  syncForm();
});

$("#lolLp").addEventListener("input", (event) => {
  if (event.target.value === "") return;
  update({ lolLp: event.target.value });
});

$("#lolLp").addEventListener("change", syncForm);

$("#valRank").addEventListener("change", (event) => update({ valRank: event.target.value }));

$("#gcLevel").addEventListener("input", (event) => {
  update({ gcLevel: event.target.value });
  $("#gcOutput").value = String(player.gcLevel);
});

$("#playerForm").addEventListener("submit", (event) => {
  event.preventDefault();
  update({ lolLp: $("#lolLp").value });
  syncForm();
  calculateAndReveal();
});

$("#resetButton").addEventListener("click", () => {
  player = { ...defaults };
  savePlayer();
  syncForm();
});

$("#pdfButton").addEventListener("click", exportPdf);
$("#closeButton").addEventListener("click", closeResult);
$("#againButton").addEventListener("click", closeResult);

$("#resultDialog").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) closeResult();
});

$("#resultDialog").addEventListener("close", () => {
  cancelAnimationFrame(counterFrame);
  clearTimeout(counterTimer);
});
