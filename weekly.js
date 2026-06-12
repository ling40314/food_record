const icons = {
  layout: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 3-4 4 2 5-7"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/></svg>',
  "chevron-left": '<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
  "chevron-right": '<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
};

const defaultTargets = { protein: 5, starch: 4, vegetables: 4, snack: 0, water: 2000 };
const currentDateKey = "foodRecordCurrentDate";
const metricMeta = {
  protein: { label: "蛋白質", emoji: "🥩", color: "#2f8f5b", unit: "份" },
  starch: { label: "澱粉", emoji: "🍚", color: "#d4942c", unit: "份" },
  vegetables: { label: "蔬菜", emoji: "🥬", color: "#58a85a", unit: "份" },
  snack: { label: "點心", emoji: "🥐", color: "#ef6b57", unit: "份" },
  water: { label: "喝水量", emoji: "💧", color: "#3b82b8", unit: "ml" },
};

const state = {
  date: initialDate(),
  records: {},
  targets: { ...defaultTargets },
};

const $ = (selector) => document.querySelector(selector);

function injectIcons() {
  document.querySelectorAll("[data-icon]").forEach((node) => {
    node.innerHTML = icons[node.dataset.icon] || "";
  });
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function initialDate() {
  const params = new URLSearchParams(window.location.search);
  return params.get("date") || localStorage.getItem(currentDateKey) || localDateString();
}

function dateFromString(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(dateString, days) {
  const date = dateFromString(dateString);
  date.setDate(date.getDate() + days);
  return localDateString(date);
}

function blankDay() {
  return {
    meals: [],
    water: 0,
    body: { weight: "", bodyFat: "", waist: "", otherMetric: "" },
  };
}

function loadData() {
  try {
    const parsed = JSON.parse(localStorage.getItem("foodRecordApp") || "{}");
    state.records = parsed?.records && typeof parsed.records === "object" ? parsed.records : parsed;
  } catch {
    state.records = {};
  }

  try {
    state.targets = { ...defaultTargets, ...JSON.parse(localStorage.getItem("foodRecordTargets") || "{}") };
  } catch {
    state.targets = { ...defaultTargets };
  }
}

function refreshAndRender() {
  loadData();
  localStorage.setItem(currentDateKey, state.date);
  render();
}

function weekDates(anchorDate = state.date) {
  const anchor = dateFromString(anchorDate);
  const day = anchor.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() + mondayOffset);
  return Array.from({ length: 7 }, (_, index) => {
    const next = new Date(monday);
    next.setDate(monday.getDate() + index);
    return localDateString(next);
  });
}

function daySummary(date) {
  const day = { ...blankDay(), ...(state.records[date] || {}) };
  day.meals ||= [];
  day.body = { ...blankDay().body, ...(day.body || {}) };
  const totals = day.meals.reduce(
    (sum, meal) => {
      sum.protein += Number(meal.protein) || 0;
      sum.starch += Number(meal.starch) || 0;
      sum.vegetables += Number(meal.vegetables) || 0;
      sum.snack += Number(meal.snack) || 0;
      return sum;
    },
    { protein: 0, starch: 0, vegetables: 0, snack: 0 },
  );

  return {
    date,
    day,
    meals: day.meals,
    water: Number(day.water) || 0,
    ...totals,
    weight: day.body.weight || "",
    bodyFat: day.body.bodyFat || "",
    waist: day.body.waist || "",
    otherMetric: day.body.otherMetric || "",
  };
}

function weeklyRows() {
  return weekDates().map(daySummary);
}

function render() {
  $("#weekAnchorDate").value = state.date;
  const dates = weekDates();
  $("#weekPageRange").textContent = `${dates[0]} - ${dates[6]}`;
  renderTotals();
  renderBodyChart();
  renderDayList();
}

function renderTotals() {
  const rows = weeklyRows();
  const totals = rows.reduce(
    (sum, row) => {
      sum.protein += row.protein;
      sum.starch += row.starch;
      sum.vegetables += row.vegetables;
      sum.snack += row.snack;
      sum.water += row.water;
      sum.meals += row.meals.length;
      return sum;
    },
    { protein: 0, starch: 0, vegetables: 0, snack: 0, water: 0, meals: 0 },
  );

  $("#weekSidebarSummary").innerHTML = `<strong>本週總覽</strong><span>${totals.meals} 餐 · 水 ${totals.water} ml</span>`;
  $("#weekTotalCards").innerHTML = ["protein", "starch", "vegetables", "snack", "water"]
    .map((key) => weeklyStatCard(key, totals[key]))
    .join("");
}

function targetPercent(value, target) {
  if (!target) return Number(value) > 0 ? 100 : 0;
  return Math.min(100, Math.round((Number(value) / target) * 100));
}

function weeklyStatCard(key, value) {
  const meta = metricMeta[key];
  const target = state.targets[key] * 7;
  const percent = targetPercent(value, target);
  const displayValue = key === "water" ? Math.round(value).toLocaleString("zh-Hant-TW") : Number(value).toFixed(1);
  const displayTarget = key === "water" ? target.toLocaleString("zh-Hant-TW") : target;
  return `
    <div class="weekly-stat" style="--accent:${meta.color}">
      <div class="weekly-emoji">${meta.emoji}</div>
      <span>${meta.label}</span>
      <strong>${displayValue}<small>${meta.unit}</small></strong>
      <div class="weekly-stat-goal">目標 ${displayTarget}${meta.unit}</div>
      <div class="mini-progress"><i style="width:${percent}%"></i></div>
      <em>${percent}%</em>
    </div>
  `;
}

function renderBodyChart() {
  const rows = weeklyRows();
  const metrics = [
    { key: "weight", label: "體重", color: "#2f8f5b", unit: "kg" },
    { key: "bodyFat", label: "體脂", color: "#ef6b57", unit: "%" },
    { key: "waist", label: "腰圍", color: "#3b82b8", unit: "cm" },
  ];
  const series = metrics.map((metric) => ({
    ...metric,
    values: rows
      .map((row, index) => ({ index, value: Number(row[metric.key]) }))
      .filter((point) => Number.isFinite(point.value) && point.value > 0),
  }));
  const allValues = series.flatMap((item) => item.values.map((point) => point.value));
  if (!allValues.length) {
    $("#weekBodyChart").innerHTML = '<div class="empty-state">這週還沒有身體數據。</div>';
    return;
  }

  const width = 640;
  const height = 260;
  const pad = { left: 36, right: 20, top: 24, bottom: 42 };
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const span = Math.max(1, max - min);
  const x = (index) => pad.left + (index * (width - pad.left - pad.right)) / 6;
  const y = (value) => pad.top + ((max - value) * (height - pad.top - pad.bottom)) / span;
  const labels = rows.map((row) => dateFromString(row.date).toLocaleDateString("zh-Hant-TW", { weekday: "short" }));
  const lines = series
    .map((metric) => {
      if (!metric.values.length) return "";
      const points = metric.values.map((point) => `${x(point.index)},${y(point.value)}`).join(" ");
      const dots = metric.values.map((point) => `<circle cx="${x(point.index)}" cy="${y(point.value)}" r="4" fill="${metric.color}"></circle>`).join("");
      return `<polyline points="${points}" fill="none" stroke="${metric.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${dots}`;
    })
    .join("");
  const legend = series
    .map((metric) => `<span style="--dot:${metric.color}">${metric.label}</span>`)
    .join("");

  $("#weekBodyChart").innerHTML = `
    <div class="chart-legend">${legend}</div>
    <svg class="body-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="一週身體數據圖">
      ${[0, 1, 2, 3].map((tick) => {
        const lineY = pad.top + (tick * (height - pad.top - pad.bottom)) / 3;
        return `<line x1="${pad.left}" x2="${width - pad.right}" y1="${lineY}" y2="${lineY}" class="grid-line"/>`;
      }).join("")}
      ${labels.map((label, index) => `<text x="${x(index)}" y="${height - 14}" text-anchor="middle">${label}</text>`).join("")}
      ${lines}
    </svg>
  `;
}

function renderDayList() {
  const rows = weeklyRows();
  $("#weekDayList").innerHTML = rows.map(renderDayCard).join("");
}

function renderDayCard(row) {
  const total = row.protein + row.starch + row.vegetables + row.snack;
  return `
    <article class="week-day-card">
      <header>
        <div>
          <strong>${formatDate(row.date)}</strong>
          <span>${row.meals.length} 餐 · 總份量 ${total.toFixed(1)}</span>
        </div>
        <div class="week-body-mini">
          <span>體重 ${row.weight || "--"} kg</span>
          <span>體脂 ${row.bodyFat || "--"}%</span>
          <span>腰圍 ${row.waist || "--"} cm</span>
        </div>
      </header>
      <div class="week-day-totals">
        <span>🥩 ${row.protein.toFixed(1)}</span>
        <span>🍚 ${row.starch.toFixed(1)}</span>
        <span>🥬 ${row.vegetables.toFixed(1)}</span>
        <span>🥐 ${row.snack.toFixed(1)}</span>
        <span>💧 ${row.water} ml</span>
      </div>
      <div class="week-meal-grid">
        ${row.meals.length ? row.meals.map((meal) => renderMealTile(meal)).join("") : '<div class="empty-state">這天還沒有餐點紀錄。</div>'}
      </div>
    </article>
  `;
}

function renderMealTile(meal) {
  return `
    <section class="week-meal-tile">
      <div class="week-meal-title">
        <span>${meal.mealTime || "--:--"}</span>
        <strong>${meal.type}</strong>
      </div>
      <div class="week-meal-photo">
        ${meal.photo ? `<img src="${meal.photo}" alt="${meal.type}照片" />` : `<span>${mealEmoji(meal.type)}</span>`}
      </div>
      <div class="week-meal-macros">
        <span>🥩 ${meal.protein || 0}</span>
        <span>🍚 ${meal.starch || 0}</span>
        <span>🥬 ${meal.vegetables || 0}</span>
        <span>🥐 ${meal.snack || 0}</span>
      </div>
    </section>
  `;
}

function mealEmoji(type) {
  const map = { 早餐: "🍳", 午餐: "🍱", 晚餐: "🐟", 宵夜: "🌙" };
  return map[type] || "🍽️";
}

function formatDate(date) {
  return new Intl.DateTimeFormat("zh-Hant-TW", { month: "2-digit", day: "2-digit", weekday: "short" }).format(dateFromString(date));
}

document.addEventListener("DOMContentLoaded", () => {
  injectIcons();
  refreshAndRender();

  $("#weekAnchorDate").addEventListener("change", (event) => {
    state.date = event.target.value || localDateString();
    localStorage.setItem(currentDateKey, state.date);
    refreshAndRender();
  });
  $("#prevWeek").addEventListener("click", () => {
    state.date = addDays(state.date, -7);
    localStorage.setItem(currentDateKey, state.date);
    refreshAndRender();
  });
  $("#nextWeek").addEventListener("click", () => {
    state.date = addDays(state.date, 7);
    localStorage.setItem(currentDateKey, state.date);
    refreshAndRender();
  });
  $("#thisWeek").addEventListener("click", () => {
    state.date = localDateString();
    localStorage.setItem(currentDateKey, state.date);
    refreshAndRender();
  });
});

window.addEventListener("pageshow", refreshAndRender);
window.addEventListener("focus", refreshAndRender);
window.addEventListener("storage", (event) => {
  if (["foodRecordApp", "foodRecordTargets"].includes(event.key)) refreshAndRender();
});
