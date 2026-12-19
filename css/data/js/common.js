const NAV_ITEMS = [
  { key: "home", label: "Главная", href: "./index.html" },
  { key: "analytics", label: "Аналитика", href: "./analytics.html" },
  { key: "studio", label: "ИИ-медиа", href: "./ai-studio.html" },
  { key: "agent", label: "ИИ-агент", href: "./ai-agent.html" },
  { key: "about", label: "О проекте", href: "./about.html" }
];

export function initLayout(activeKey, authors = "Narxoz University • ICT Project") {
  const nav = document.querySelector("header nav");
  if (nav) {
    nav.innerHTML = NAV_ITEMS.map(
      (item) => `<a href="${item.href}" class="${item.key === activeKey ? "active" : ""}">${item.label}</a>`
    ).join("");
  }

  const footer = document.querySelector("footer");
  if (footer) {
    footer.textContent = `CoffeePulse AI · ${authors} · 2026`;
  }
}

export async function loadReviews() {
  const res = await fetch("./data/reviews.json", { cache: "no-store" });
  if (!res.ok) {
    throw new Error(`Не удалось загрузить reviews.json (${res.status})`);
  }
  return res.json();
}
