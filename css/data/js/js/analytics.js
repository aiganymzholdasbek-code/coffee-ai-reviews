import { initLayout, loadReviews } from "./common.js";

initLayout("analytics");

const state = {
  data: [],
  search: "",
  category: "all",
  sentiment: "all",
  sortKey: "id",
  sortDir: "asc"
};

const els = {
  search: document.getElementById("searchInput"),
  category: document.getElementById("categoryFilter"),
  sentiment: document.getElementById("sentimentFilter"),
  exportBtn: document.getElementById("exportCsvBtn"),
  tbody: document.getElementById("reviewsBody"),
  kpiTotal: document.getElementById("kpiTotal"),
  kpiAvg: document.getElementById("kpiAvg"),
  kpiPos: document.getElementById("kpiPos"),
  kpiNeg: document.getElementById("kpiNeg")
};

function sentimentLabel(s) {
  if (s === "positive") return "Позитив";
  if (s === "negative") return "Негатив";
  return "Нейтрально";
}

function getFiltered() {
  const q = state.search.trim().toLowerCase();
  return state.data
    .filter((row) => {
      const matchCat = state.category === "all" || row.category === state.category;
      const matchSent = state.sentiment === "all" || row.sentiment === state.sentiment;
      const matchText =
        !q ||
        row.comment.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q) ||
        row.source.toLowerCase().includes(q);
      return matchCat && matchSent && matchText;
    })
    .sort((a, b) => {
      const av = a[state.sortKey];
      const bv = b[state.sortKey];
      const cmp = typeof av === "number" ? av - bv : String(av).localeCompare(String(bv), "ru");
      return state.sortDir === "asc" ? cmp : -cmp;
    });
}

function renderKpis(rows) {
  const total = rows.length;
  const avg = total ? (rows.reduce((sum, r) => sum + Number(r.rating || 0), 0) / total).toFixed(2) : "0.00";
  const pos = total ? Math.round((rows.filter((r) => r.sentiment === "positive").length / total) * 100) : 0;
  const neg = total ? Math.round((rows.filter((r) => r.sentiment === "negative").length / total) * 100) : 0;

  if (els.kpiTotal) els.kpiTotal.textContent = String(total);
  if (els.kpiAvg) els.kpiAvg.textContent = avg;
  if (els.kpiPos) els.kpiPos.textContent = `${pos}%`;
  if (els.kpiNeg) els.kpiNeg.textContent = `${neg}%`;
}

function renderTable() {
  const rows = getFiltered();
  renderKpis(rows);

  if (!els.tbody) return;
  if (!rows.length) {
    els.tbody.innerHTML = `<tr><td colspan="6">Ничего не найдено по текущим фильтрам.</td></tr>`;
    return;
  }

  els.tbody.innerHTML = rows
    .map(
      (r) => `
      <tr>
        <td>${r.date}</td>
        <td>${r.category}</td>
        <td>★ ${r.rating}</td>
        <td><span class="badge ${r.sentiment}">${sentimentLabel(r.sentiment)}</span></td>
        <td>${r.source}</td>
        <td>${r.comment}</td>
      </tr>`
    )
    .join("");
}

function exportCsv() {
  const rows = getFiltered();
  const header = ["id", "date", "category", "rating", "sentiment", "source", "comment"];
  const lines = [
    header.join(";"),
    ...rows.map((r) =>
      header.map((k) => `"${String(r[k] ?? "").replace(/"/g, '""')}"`).join(";")
    )
  ];
  const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "coffee-reviews-filtered.csv";
  a.click();
  URL.revokeObjectURL(url);
}

async function init() {
  try {
    state.data = await loadReviews();
    const categories = [...new Set(state.data.map((r) => r.category))];
    if (els.category) {
      els.category.innerHTML =
        `<option value="all">Все категории</option>` +
        categories.map((c) => `<option value="${c}">${c}</option>`).join("");
    }
    renderTable();
  } catch (err) {
    if (els.tbody) {
      els.tbody.innerHTML = `<tr><td colspan="6">Ошибка загрузки данных: ${err.message}</td></tr>`;
    }
  }
}

els.search?.addEventListener("input", (e) => {
  state.search = e.target.value;
  renderTable();
});
els.category?.addEventListener("change", (e) => {
  state.category = e.target.value;
  renderTable();
});
els.sentiment?.addEventListener("change", (e) => {
  state.sentiment = e.target.value;
  renderTable();
});
els.exportBtn?.addEventListener("click", exportCsv);

document.querySelectorAll("th[data-sort]").forEach((th) => {
  th.addEventListener("click", () => {
    const key = th.dataset.sort;
    state.sortDir = state.sortKey === key && state.sortDir === "asc" ? "desc" : "asc";
    state.sortKey = key;
    renderTable();
  });
});

init();
