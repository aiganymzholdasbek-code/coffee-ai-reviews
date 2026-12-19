import { initLayout, loadReviews } from "./common.js";

initLayout("agent");

const chatLog = document.getElementById("chatLog");
const chatInput = document.getElementById("chatInput");
const sendBtn = document.getElementById("sendBtn");

let reviews = [];

function addMsg(text, role = "bot") {
  if (!chatLog) return;
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function buildLocalAnswer(question) {
  if (!reviews.length) {
    return "Датасет reviews.json ещё не загружен. Проверьте путь ./data/reviews.json.";
  }

  const q = question.toLowerCase();
  const byCategory = {};
  for (const r of reviews) {
    byCategory[r.category] ??= { total: 0, sum: 0, neg: [] };
    byCategory[r.category].total += 1;
    byCategory[r.category].sum += Number(r.rating || 0);
    if (r.sentiment === "negative") byCategory[r.category].neg.push(r.comment);
  }

  const stats = Object.entries(byCategory)
    .map(([cat, info]) => ({
      cat,
      avg: info.sum / info.total,
      negCount: info.neg.length,
      neg: info.neg
    }))
    .sort((a, b) => a.avg - b.avg);

  const weakest = stats[0];
  const strongest = stats[stats.length - 1];

  if (q.includes("цен") || q.includes("прайс") || q.includes("дорог")) {
    const priceNotes = reviews.filter((r) => r.source === "Прайс-лист" || /цен|дорог|комбо/i.test(r.comment));
    return (
      `Замечаний по ценам и прайсу найдено: ${priceNotes.length}.\n` +
      priceNotes.slice(0, 3).map((r) => `• [${r.category}] ${r.comment}`).join("\n") +
      `\nРекомендация: ввести утренние комбо-наборы и пояснить ценность в карточках напитков.`
    );
  }

  if (q.includes("лучш") || q.includes("сильн") || q.includes("плюс")) {
    return `Сильнейшая категория: «${strongest.cat}» (средний балл ${strongest.avg.toFixed(2)}).`;
  }

  return (
    `Самая проблемная категория: «${weakest.cat}» (средний балл ${weakest.avg.toFixed(2)}, негативных отзывов: ${weakest.negCount}).\n` +
    (weakest.neg.length ? `Примеры жалоб: ${weakest.neg.join("; ")}.\n` : "") +
    `Рекомендация: разберите причины жалоб в этой категории и сверьте их с таблицей на странице «Аналитика».`
  );
}

async function handleAsk() {
  const question = chatInput?.value.trim();
  if (!question) return;
  addMsg(question, "user");
  chatInput.value = "";
  const answer = buildLocalAnswer(question);
  addMsg(answer, "bot");
}

loadReviews()
  .then((data) => {
    reviews = data;
    addMsg(
      `Загружено ${reviews.length} отзывов. Спросите о слабых местах, ценах или сильных категориях.`
    );
  })
  .catch(() => {
    addMsg("Не удалось прочитать data/reviews.json. Проверьте, что файл лежит в папке data/.");
  });

sendBtn?.addEventListener("click", handleAsk);
chatInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") handleAsk();
});
