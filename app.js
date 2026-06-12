const icons = {
  layout: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="8" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="15" width="7" height="6" rx="1"/></svg>',
  utensils: '<svg viewBox="0 0 24 24"><path d="M4 3v8"/><path d="M8 3v8"/><path d="M6 3v18"/><path d="M14 3v18"/><path d="M14 3c4 2 5 8 0 10"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11Z"/></svg>',
  body: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.5"/><path d="M5 22c1-5 3.4-8 7-8s6 3 7 8"/><path d="M7 11c3 2 7 2 10 0"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8h4l2-3h4l2 3h4v12H4z"/><circle cx="12" cy="14" r="4"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14"/><path d="M5 12h14"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 14h10l1-14"/><path d="M9 7V4h6v3"/></svg>',
  save: '<svg viewBox="0 0 24 24"><path d="M5 3h12l2 2v16H5z"/><path d="M8 3v6h8"/><path d="M8 21v-7h8v7"/></svg>',
  calendar: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 2v4"/><path d="M16 2v4"/><path d="M3 10h18"/></svg>',
  download: '<svg viewBox="0 0 24 24"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7 15 3-4 4 2 5-7"/></svg>',
  target: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.2-6 8-6s6.5 2 8 6"/></svg>',
  "chevron-left": '<svg viewBox="0 0 24 24"><path d="m15 18-6-6 6-6"/></svg>',
  "chevron-right": '<svg viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></svg>',
};

const defaultTargets = {
  protein: 5,
  starch: 4,
  vegetables: 4,
  snack: 0,
  water: 2000,
};

const currentDateKey = "foodRecordCurrentDate";

const goals = {
  protein: { label: "蛋白質", emoji: "🥩", goal: 5, color: "#2f8f5b" },
  starch: { label: "澱粉", emoji: "🍚", goal: 4, color: "#d4942c" },
  vegetables: { label: "蔬菜", emoji: "🥬", goal: 4, color: "#58a85a" },
  snack: { label: "點心", emoji: "🥐", goal: 0, color: "#ef6b57" },
};

const state = {
  date: localDateString(),
  photo: "",
  records: {},
  cycle: { periodDate: "", cycleLength: 28 },
  targets: { ...defaultTargets },
};

const $ = (selector) => document.querySelector(selector);

function blankDay() {
  return {
    meals: [],
    water: 0,
    body: { weight: "", bodyFat: "", waist: "", otherMetric: "" },
    bowel: { hadMovement: false, note: "" },
  };
}

function currentDay() {
  if (!state.records[state.date]) state.records[state.date] = blankDay();
  state.records[state.date].meals ||= [];
  state.records[state.date].water ||= 0;
  state.records[state.date].body = {
    weight: "",
    bodyFat: "",
    waist: "",
    otherMetric: "",
    ...(state.records[state.date].body || {}),
  };
  state.records[state.date].bowel = {
    hadMovement: false,
    note: "",
    ...(state.records[state.date].bowel || {}),
  };
  return state.records[state.date];
}

function loadRecords() {
  state.date = localStorage.getItem(currentDateKey) || state.date;
  const saved = localStorage.getItem("foodRecordApp");
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      state.records = parsed?.records && typeof parsed.records === "object" ? parsed.records : parsed;
    } catch {
      state.records = {};
    }
  }

  const savedCycle = localStorage.getItem("foodRecordCycle");
  if (savedCycle) {
    try {
      state.cycle = { ...state.cycle, ...JSON.parse(savedCycle) };
    } catch {
      state.cycle = { periodDate: "", cycleLength: 28 };
    }
  }

  const savedTargets = localStorage.getItem("foodRecordTargets");
  if (savedTargets) {
    try {
      state.targets = normalizeTargets(JSON.parse(savedTargets));
    } catch {
      state.targets = { ...defaultTargets };
    }
  }
  applyTargets();
}

function persist() {
  localStorage.setItem(currentDateKey, state.date);
  try {
    localStorage.setItem("foodRecordApp", JSON.stringify(state.records));
    return true;
  } catch (error) {
    console.error("Failed to save records", error);
    showToast("儲存失敗：資料或圖片太大");
    return false;
  }
}

function persistCycle() {
  localStorage.setItem("foodRecordCycle", JSON.stringify(state.cycle));
}

function persistTargets() {
  localStorage.setItem("foodRecordTargets", JSON.stringify(state.targets));
}

function normalizeTargets(targets) {
  return {
    protein: nonNegativeNumber(targets?.protein, defaultTargets.protein),
    starch: nonNegativeNumber(targets?.starch, defaultTargets.starch),
    vegetables: nonNegativeNumber(targets?.vegetables, defaultTargets.vegetables),
    snack: nonNegativeNumber(targets?.snack, defaultTargets.snack),
    water: nonNegativeNumber(targets?.water, defaultTargets.water),
  };
}

function nonNegativeNumber(value, fallback) {
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : fallback;
}

function targetPercent(value, target) {
  if (!target) return Number(value) > 0 ? 100 : 0;
  return Math.min(100, Math.round((Number(value) / target) * 100));
}

function applyTargets() {
  goals.protein.goal = state.targets.protein;
  goals.starch.goal = state.targets.starch;
  goals.vegetables.goal = state.targets.vegetables;
  goals.snack.goal = state.targets.snack;
}

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 1800);
}

function injectIcons() {
  document.querySelectorAll("[data-icon]").forEach((node) => {
    node.innerHTML = icons[node.dataset.icon] || "";
  });
}

function readNumber(id) {
  const value = Number($(id).value);
  return Number.isFinite(value) ? value : 0;
}

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function dateFromString(dateString) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function currentTimeString() {
  return new Date().toTimeString().slice(0, 5);
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (char) => {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" };
    return map[char];
  });
}

function resizeImageFile(file, maxSize = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("圖片讀取失敗"));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("圖片載入失敗"));
      image.onload = () => {
        const ratio = Math.min(1, maxSize / Math.max(image.width, image.height));
        const width = Math.max(1, Math.round(image.width * ratio));
        const height = Math.max(1, Math.round(image.height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function mealTotals() {
  return currentDay().meals.reduce(
    (sum, meal) => {
      sum.protein += meal.protein;
      sum.starch += meal.starch;
      sum.vegetables += meal.vegetables;
      sum.snack += meal.snack;
      return sum;
    },
    { protein: 0, starch: 0, vegetables: 0, snack: 0 },
  );
}

function renderTotals() {
  const totals = mealTotals();
  $("#totals").innerHTML = Object.entries(goals)
    .map(([key, meta]) => {
      const value = totals[key];
      const percent = targetPercent(value, meta.goal);
      return `
        <div class="total-row">
          <header><strong>${meta.emoji} ${meta.label}</strong><span>${value.toFixed(1)} 份</span></header>
          <small>目標 ${meta.goal} 份</small>
          <div class="bar"><span style="width:${percent}%;background:${meta.color}"></span></div>
        </div>
      `;
    })
    .join("");
}

function renderMeals() {
  const meals = currentDay().meals;
  if (!meals.length) {
    $("#mealList").innerHTML = '<div class="empty-state">還沒有餐點紀錄，先新增一餐吧。</div>';
    return;
  }

  $("#mealList").innerHTML = meals
    .map((meal) => {
      const photos = meal.photo ? [meal.photo] : [];
      return `
      <article class="meal-card">
        <div class="meal-card-head">
          <span class="meal-time-pill">${meal.mealTime || "--:--"}</span>
          <h4>${meal.type}</h4>
          <div class="meal-macros">
            <span>🥩 ${meal.protein}</span>
            <span>🍚 ${meal.starch}</span>
            <span>🥬 ${meal.vegetables}</span>
            <span>🥐 ${meal.snack}</span>
          </div>
          <button class="delete-meal" type="button" aria-label="刪除餐點" data-delete="${meal.id}">
            <span class="icon" data-icon="trash"></span>
          </button>
        </div>
        <div class="meal-photo-strip">
          ${
            photos.length
              ? photos.map((photo, index) => `<img src="${photo}" alt="${meal.type}照片 ${index + 1}" />`).join("")
              : `<span class="emoji-tile">${mealEmoji(meal.type)}</span><span class="emoji-tile">🍽️</span><span class="emoji-tile">＋</span>`
          }
        </div>
        ${meal.note ? `<p class="meal-note">${escapeHtml(meal.note)}</p>` : ""}
      </article>
    `;
    })
    .join("");
  injectIcons();
}

function mealEmoji(type) {
  const map = { 早餐: "🍳", 午餐: "🍱", 晚餐: "🐟", 宵夜: "🌙", 點心: "🧁" };
  return map[type] || "🍽️";
}

function setMealType(type) {
  $("#mealType").value = type;
  document.querySelectorAll("[data-meal-type]").forEach((button) => {
    button.classList.toggle("active", button.dataset.mealType === type);
  });
}

function renderWater() {
  const water = currentDay().water;
  const percent = targetPercent(water, state.targets.water);
  $("#waterAmount").textContent = water;
  $("#waterRing").textContent = `${percent}%`;
  $("#waterRing").style.setProperty("--water-deg", `${percent * 3.6}deg`);
}

function renderTargets() {
  $("#targetProtein").value = state.targets.protein;
  $("#targetStarch").value = state.targets.starch;
  $("#targetVegetables").value = state.targets.vegetables;
  $("#targetSnack").value = state.targets.snack;
  $("#targetWater").value = state.targets.water;
  $("#targetSummary").innerHTML = `
    <strong>今日目標</strong>
    <span>蛋白質 ${state.targets.protein} 份 · 蔬菜 ${state.targets.vegetables} 份 · 水 ${state.targets.water} ml</span>
  `;
}

function renderBody() {
  const body = currentDay().body;
  $("#weight").value = body.weight;
  $("#bodyFat").value = body.bodyFat;
  $("#waist").value = body.waist;
  $("#otherMetric").value = body.otherMetric;
}

function addDays(dateString, days) {
  const date = dateFromString(dateString);
  date.setDate(date.getDate() + Number(days || 0));
  return localDateString(date);
}

function formatDate(dateString) {
  if (!dateString) return "尚未設定";
  return new Intl.DateTimeFormat("zh-Hant-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  }).format(dateFromString(dateString));
}

function renderCycle() {
  $("#periodDate").value = state.cycle.periodDate;
  $("#cycleLength").value = state.cycle.cycleLength;
  const nextDate = state.cycle.periodDate ? addDays(state.cycle.periodDate, state.cycle.cycleLength) : "";
  $("#nextPeriod").textContent = formatDate(nextDate);
}

function renderBowel() {
  const bowel = currentDay().bowel;
  $("#bowelMovement").checked = Boolean(bowel.hadMovement);
  $("#bowelNote").value = bowel.note || "";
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

function renderWeekRange() {
  const dates = weekDates();
  const rangeText = `${dates[0]} - ${dates[6]}`;
  const weekRange = $("#weekRange");
  const weeklyRange = $("#weeklyRange");
  if (weekRange) weekRange.textContent = rangeText;
  if (weeklyRange) weeklyRange.textContent = rangeText;
  document.querySelectorAll('a[href^="weekly.html"]').forEach((link) => {
    link.href = `weekly.html?date=${encodeURIComponent(state.date)}`;
  });
}

function renderAll() {
  $("#recordDate").value = state.date;
  renderMeals();
  renderTotals();
  renderWater();
  renderBody();
  renderCycle();
  renderBowel();
  renderTargets();
  renderWeekRange();
  renderWeeklyOverview();
}

function resetMealForm() {
  setMealType("早餐");
  $("#mealTime").value = currentTimeString();
  $("#protein").value = 0;
  $("#starch").value = 0;
  $("#vegetables").value = 0;
  $("#snack").value = 0;
  $("#mealNote").value = "";
  $("#mealPhoto").value = "";
  state.photo = "";
  $("#photoPreview").innerHTML = '<span class="icon" data-icon="camera"></span>';
  injectIcons();
}

function changeDateBy(delta) {
  state.date = addDays(state.date, delta);
  localStorage.setItem(currentDateKey, state.date);
  renderAll();
}

function daySummary(date) {
  const day = state.records[date] || blankDay();
  const meals = day.meals || [];
  const totals = meals.reduce(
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
    mealCount: meals.length,
    ...totals,
    water: day.water || 0,
    weight: day.body?.weight || "",
    bodyFat: day.body?.bodyFat || "",
    waist: day.body?.waist || "",
    otherMetric: day.body?.otherMetric || "",
    mealTimes: meals.map((meal) => `${meal.type}${meal.mealTime ? ` ${meal.mealTime}` : ""}`).join("、"),
    bowelMovement: day.bowel?.hadMovement ? "是" : "否",
    bowelNote: day.bowel?.note || "",
    periodDate: state.cycle.periodDate,
    cycleLength: state.cycle.cycleLength,
    nextPeriod: state.cycle.periodDate ? addDays(state.cycle.periodDate, state.cycle.cycleLength) : "",
  };
}

function weeklySummaries() {
  return weekDates().map(daySummary);
}

function renderWeeklyOverview() {
  const rows = weeklySummaries();
  const total = rows.reduce(
    (sum, row) => {
      sum.protein += row.protein;
      sum.starch += row.starch;
      sum.vegetables += row.vegetables;
      sum.snack += row.snack;
      sum.water += row.water;
      sum.mealCount += row.mealCount;
      return sum;
    },
    { protein: 0, starch: 0, vegetables: 0, snack: 0, water: 0, mealCount: 0 },
  );
  $("#weeklyTotals").innerHTML = `
    ${weeklyStatCard("蛋白質", total.protein, "份", state.targets.protein * 7, "#2f8f5b", "🥩")}
    ${weeklyStatCard("澱粉", total.starch, "份", state.targets.starch * 7, "#d4942c", "🍚")}
    ${weeklyStatCard("蔬菜", total.vegetables, "份", state.targets.vegetables * 7, "#58a85a", "🥬")}
    ${weeklyStatCard("點心", total.snack, "份", state.targets.snack * 7, "#ef6b57", "🥐")}
    ${weeklyStatCard("喝水量", total.water, "ml", state.targets.water * 7, "#3b82b8", "💧")}
  `;

  renderBodyChart(rows);
  renderWeeklyPhotos();
}

function weeklyStatCard(label, value, unit, target, color, emoji) {
  const percent = targetPercent(value, target);
  const displayValue = unit === "ml" ? Math.round(value).toLocaleString("zh-Hant-TW") : Number(value).toFixed(label === "餐數" ? 0 : 1);
  const displayTarget = unit === "ml" ? target.toLocaleString("zh-Hant-TW") : target;
  return `
    <div class="weekly-stat" style="--accent:${color}">
      <div class="weekly-emoji">${emoji}</div>
      <span>${label}</span>
      <strong>${displayValue}<small>${unit}</small></strong>
      <div class="weekly-stat-goal">目標 ${displayTarget}${unit}</div>
      <div class="mini-progress"><i style="width:${percent}%"></i></div>
      <em>${percent}%</em>
    </div>
  `;
}

function renderBodyChart(rows) {
  const metrics = [
    { key: "weight", label: "體重", color: "#2f8f5b", unit: "kg" },
    { key: "bodyFat", label: "體脂", color: "#ef6b57", unit: "%" },
    { key: "waist", label: "腰圍", color: "#3b82b8", unit: "cm" },
  ];
  const series = metrics.map((metric) => ({
    ...metric,
    values: rows.map((row, index) => ({
      index,
      date: row.date,
      value: Number(row[metric.key]),
    })).filter((point) => Number.isFinite(point.value) && point.value > 0),
  }));

  const allValues = series.flatMap((item) => item.values.map((point) => point.value));
  if (!allValues.length) {
    $("#weeklyChart").innerHTML = '<div class="empty-state">這週還沒有身體數據，儲存體重、體脂或腰圍後會出現趨勢圖。</div>';
    return;
  }

  const width = 640;
  const height = 260;
  const pad = { left: 36, right: 20, top: 24, bottom: 42 };
  const min = Math.min(...allValues);
  const max = Math.max(...allValues);
  const span = Math.max(1, max - min);
  const x = (index) => pad.left + (index * (width - pad.left - pad.right)) / 6;
  const y = (value) => pad.top + (max - value) * (height - pad.top - pad.bottom) / span;
  const dayLabels = rows.map((row) => dateFromString(row.date).toLocaleDateString("zh-Hant-TW", { weekday: "short" }));

  const lines = series.map((metric) => {
    if (!metric.values.length) return "";
    const points = metric.values.map((point) => `${x(point.index)},${y(point.value)}`).join(" ");
    const dots = metric.values.map((point) => `<circle cx="${x(point.index)}" cy="${y(point.value)}" r="4" fill="${metric.color}"><title>${metric.label} ${point.value}${metric.unit}</title></circle>`).join("");
    return `<polyline points="${points}" fill="none" stroke="${metric.color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${dots}`;
  }).join("");

  const latest = series.map((metric) => {
    const point = metric.values.at(-1);
    return `<span style="--dot:${metric.color}">${metric.label}${point ? ` ${point.value}${metric.unit}` : " --"}</span>`;
  }).join("");

  $("#weeklyChart").innerHTML = `
    <div class="chart-legend">${latest}</div>
    <svg class="body-chart-svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="一週身體數據圖">
      ${[0, 1, 2, 3].map((tick) => {
        const lineY = pad.top + tick * (height - pad.top - pad.bottom) / 3;
        return `<line x1="${pad.left}" x2="${width - pad.right}" y1="${lineY}" y2="${lineY}" class="grid-line"/>`;
      }).join("")}
      ${dayLabels.map((label, index) => `<text x="${x(index)}" y="${height - 14}" text-anchor="middle">${label}</text>`).join("")}
      ${lines}
    </svg>
  `;
}

function renderWeeklyPhotos() {
  let photos = weekDates().flatMap((date) => {
    const day = state.records[date] || blankDay();
    return (day.meals || [])
      .filter((meal) => meal.photo)
      .map((meal) => ({ ...meal, date }));
  });

  $("#weeklyPhotoCount").textContent = `${photos.length} 張`;
  if (!photos.length) {
    $("#weeklyPhotos").innerHTML = '<div class="empty-state">這週還沒有上傳用餐圖片。</div>';
    return;
  }

  $("#weeklyPhotos").innerHTML = photos
    .map((meal) => `
      <article class="weekly-photo-card">
        <img src="${meal.photo}" alt="${meal.date} ${meal.type}照片" />
        <div>
          <strong>${meal.type}</strong>
          <span>${meal.date}${meal.mealTime ? ` · ${meal.mealTime}` : ""}</span>
        </div>
      </article>
    `)
    .join("");
}

document.addEventListener("DOMContentLoaded", () => {
  injectIcons();
  loadRecords();
  renderAll();
  if (!$("#mealTime").value) $("#mealTime").value = currentTimeString();

  $("#recordDate").addEventListener("change", (event) => {
    state.date = event.target.value || localDateString();
    renderAll();
  });

  $("#prevDay").addEventListener("click", () => changeDateBy(-1));
  $("#nextDay").addEventListener("click", () => changeDateBy(1));
  $("#todayDay").addEventListener("click", () => {
    state.date = localDateString();
    renderAll();
  });

  document.querySelectorAll("[data-meal-type]").forEach((button) => {
    button.addEventListener("click", () => setMealType(button.dataset.mealType));
  });

  $("#mealPhoto").addEventListener("change", async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    $("#photoPreview").innerHTML = '<span class="icon" data-icon="camera"></span>';
    injectIcons();
    try {
      const resizedPhoto = await resizeImageFile(file);
      state.photo = resizedPhoto;
      $("#photoPreview").innerHTML = `<img src="${resizedPhoto}" alt="餐點照片預覽" />`;
      showToast("圖片已壓縮並載入");
    } catch {
      state.photo = "";
      $("#mealPhoto").value = "";
      showToast("圖片讀取失敗，請換一張照片");
    }
  });

  $("#saveMeal").addEventListener("click", () => {
    const day = currentDay();
    const meal = {
      id: crypto.randomUUID(),
      type: $("#mealType").value,
      mealTime: $("#mealTime").value,
      protein: readNumber("#protein"),
      starch: readNumber("#starch"),
      vegetables: readNumber("#vegetables"),
      snack: readNumber("#snack"),
      note: $("#mealNote").value.trim(),
      photo: state.photo,
      createdAt: new Date().toISOString(),
    };
    day.meals.unshift(meal);
    if (!persist()) {
      day.meals = day.meals.filter((item) => item.id !== meal.id);
      renderAll();
      return;
    }
    renderAll();
    resetMealForm();
    showToast("餐點已儲存");
  });

  $("#mealList").addEventListener("click", (event) => {
    const button = event.target.closest("[data-delete]");
    if (!button) return;
    currentDay().meals = currentDay().meals.filter((meal) => meal.id !== button.dataset.delete);
    persist();
    renderAll();
    showToast("餐點已刪除");
  });

  $("#clearMeals").addEventListener("click", () => {
    currentDay().meals = [];
    persist();
    renderAll();
    showToast("今日餐點已清空");
  });

  document.querySelectorAll("[data-water]").forEach((button) => {
    button.addEventListener("click", () => {
      currentDay().water = Math.max(0, currentDay().water + Number(button.dataset.water));
      persist();
      renderWater();
      renderWeeklyOverview();
    });
  });

  $("#customWater").addEventListener("change", (event) => {
    currentDay().water = Math.max(0, Number(event.target.value) || 0);
    event.target.value = "";
    persist();
    renderWater();
    renderWeeklyOverview();
  });

  $("#saveBody").addEventListener("click", () => {
    currentDay().body = {
      weight: $("#weight").value,
      bodyFat: $("#bodyFat").value,
      waist: $("#waist").value,
      otherMetric: $("#otherMetric").value.trim(),
    };
    persist();
    renderWeeklyOverview();
    showToast("身體紀錄已儲存");
  });

  $("#saveCycle").addEventListener("click", () => {
    state.cycle = {
      periodDate: $("#periodDate").value,
      cycleLength: Number($("#cycleLength").value) || 28,
    };
    persistCycle();
    renderCycle();
    showToast("月經週期已儲存");
  });

  $("#saveTargets").addEventListener("click", () => {
    state.targets = normalizeTargets({
      protein: $("#targetProtein").value,
      starch: $("#targetStarch").value,
      vegetables: $("#targetVegetables").value,
      snack: $("#targetSnack").value,
      water: $("#targetWater").value,
    });
    applyTargets();
    persistTargets();
    renderTotals();
    renderWater();
    renderTargets();
    renderWeeklyOverview();
    showToast("餐食目標已儲存");
  });

  $("#saveBowel").addEventListener("click", () => {
    currentDay().bowel = {
      hadMovement: $("#bowelMovement").checked,
      note: $("#bowelNote").value.trim(),
    };
    persist();
    showToast("排便紀錄已儲存");
  });

});
