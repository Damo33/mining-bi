const demoDate = `${new Date().toISOString().slice(0, 7)}-01`;
const demoRows = [
  { date: demoDate, site: "Sangaredi", production_t: 72400, transported_t: 69800, revenue_usd: 1885000, opex_usd: 1210000 },
  { date: demoDate, site: "Boké Nord", production_t: 58200, transported_t: 55300, revenue_usd: 1510000, opex_usd: 1010000 },
  { date: demoDate, site: "Dian-Dian", production_t: 34100, transported_t: 32200, revenue_usd: 885000, opex_usd: 590000 },
  { date: demoDate, site: "Kamsar", production_t: 19900, transported_t: 19600, revenue_usd: 540000, opex_usd: 330000 },
];
const monthlyDemo = [139, 151, 146, 162, 171, 184.6];
const monthNames = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Août", "Sep", "Oct", "Nov", "Déc"];
const siteMeta = {
  "Sangaredi": { kind: "Bauxite · Boké", trucks: 42, availability: 94 },
  "Boké Nord": { kind: "Bauxite · Boké", trucks: 36, availability: 91 },
  "Dian-Dian": { kind: "Bauxite · Boké", trucks: 28, availability: 89 },
  "Kamsar": { kind: "Logistique · Littoral", trucks: 19, availability: 96 },
};
let state = { rows: demoRows, source: "demo", view: "dashboard", period: "month" };
const $ = (id) => document.getElementById(id);
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const money = (value, digits = 2) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: "USD", maximumFractionDigits: digits, notation: Math.abs(value) >= 1e6 ? "compact" : "standard" }).format(value);
const number = (value, digits = 0) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: digits }).format(value);
const tonnes = (value) => `${number(value / 1000, value >= 100000 ? 1 : 0)} kt`;
const total = (key, rows = state.rows) => rows.reduce((sum, row) => sum + Number(row[key] || 0), 0);
const groupBySite = () => Object.values(state.rows.reduce((groups, row) => {
  const site = String(row.site);
  if (!groups[site]) groups[site] = { site, production_t: 0, transported_t: 0, revenue_usd: 0, opex_usd: 0 };
  for (const key of ["production_t", "transported_t", "revenue_usd", "opex_usd"]) groups[site][key] += Number(row[key] || 0);
  return groups;
}, {}));
function filteredRows() {
  if (state.source === "demo") return state.rows;
  const now = new Date();
  const limit = state.period === "year" ? 12 : state.period === "quarter" ? 3 : 1;
  const cutoff = new Date(now.getFullYear(), now.getMonth() - limit + 1, 1);
  return state.rows.filter((row) => {
    const date = new Date(`${row.date}T00:00:00`);
    return !Number.isNaN(date.valueOf()) && date >= cutoff && date <= now;
  });
}
function sparkline(color, offset = 0) {
  const points = [18, 15, 17, 10, 13, 6, 9, 3].map((v, i) => `${i * 9.3},${v + offset}`).join(" ");
  return `<svg class="kpi-spark" viewBox="0 0 66 24" aria-hidden="true"><polyline points="${points}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
function kpi(title, value, foot, trend, icon, color = "#78ae5d", down = false) {
  return `<article class="kpi-card"><div class="kpi-head">${title}<span class="kpi-icon">${icon}</span></div><div class="kpi-value">${value}</div><div class="kpi-foot"><span class="trend ${down ? "down" : ""}">${trend}</span>${foot}</div>${sparkline(color, down ? 4 : 0)}</article>`;
}
function chartSvg(rows) {
  let series;
  let labels;
  if (state.source === "demo") {
    series = monthlyDemo;
    labels = Array.from({ length: 6 }, (_, i) => monthNames[(new Date().getMonth() - 5 + i + 12) % 12]);
  } else {
    const monthBins = new Map();
    for (const row of rows) {
      const date = new Date(`${row.date}T00:00:00`);
      if (Number.isNaN(date.valueOf())) continue;
      const key = `${date.getFullYear()}-${date.getMonth()}`;
      monthBins.set(key, (monthBins.get(key) || 0) + Number(row.production_t || 0) / 1000);
    }
    const recent = [...monthBins.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-6);
    series = recent.map((item) => item[1]);
    labels = recent.map((item) => monthNames[Number(item[0].split("-")[1])]);
    if (!series.length) { series = [0, 0, 0, 0, 0, 0]; labels = ["—", "—", "—", "—", "—", "—"]; }
  }
  const max = Math.max(...series, 1) * 1.18;
  const points = series.map((value, index) => ({ x: 42 + index * (500 / Math.max(1, series.length - 1)), y: 140 - (value / max) * 116 }));
  const path = points.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
  const area = `${path} L ${points.at(-1).x} 145 L ${points[0].x} 145 Z`;
  const grid = [30, 66, 102, 140].map((y) => `<line class="chart-grid" x1="39" y1="${y}" x2="548" y2="${y}"/>`).join("");
  const labelsSvg = labels.map((label, i) => `<text class="chart-label" x="${points[i].x}" y="163" text-anchor="middle">${escapeHtml(label)}</text>`).join("");
  return `<svg viewBox="0 0 565 170" role="img" aria-label="Évolution de la production sur six mois"><defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#92c96e" stop-opacity=".2"/><stop offset="100%" stop-color="#92c96e" stop-opacity="0"/></linearGradient></defs>${grid}<path class="chart-area" d="${area}"/><path class="chart-line-2" d="M 42 94 C 105 80 130 109 192 83 S 275 91 342 64 S 440 72 542 44"/><path class="chart-line" d="${path}"/>${points.map((point) => `<circle class="chart-dot" cx="${point.x}" cy="${point.y}" r="3.5"/>`).join("")}${labelsSvg}</svg>`;
}
function renderDashboard() {
  const rows = filteredRows();
  const sites = groupBySite();
  const revenue = total("revenue_usd", rows);
  const opex = total("opex_usd", rows);
  const production = total("production_t", rows);
  const transported = total("transported_t", rows);
  const ebitda = revenue - opex;
  const avgCost = transported ? opex / transported : 0;
  const sorted = [...sites].sort((a, b) => (b.revenue_usd - b.opex_usd) - (a.revenue_usd - a.opex_usd));
  const maxProfit = Math.max(...sorted.map((row) => row.revenue_usd - row.opex_usd), 1);
  const siteRows = sorted.slice(0, 3).map((site) => {
    const meta = siteMeta[site.site] || { kind: "Site minier", trucks: "—", availability: "—" };
    const profit = site.revenue_usd - site.opex_usd;
    return `<div class="site-row"><div><div class="site-name">${escapeHtml(site.site)}</div><div class="site-kind">${escapeHtml(meta.kind)}</div></div><div class="site-val">${money(profit, 0)}<small>${tonnes(site.production_t)} produits</small></div><div class="bar-track"><div class="bar-fill" style="width:${Math.max(4, profit / maxProfit * 100)}%"></div></div></div>`;
  }).join("") || `<div class="empty-source"><strong>Aucune donnée sur la période</strong><p>Élargissez la période ou importez un autre fichier CSV.</p></div>`;
  const recent = [...rows].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 4);
  const tableRows = recent.map((row) => `<tr><td>${escapeHtml(row.site)}</td><td>${escapeHtml(row.date)}</td><td>${tonnes(Number(row.production_t))}</td><td>${tonnes(Number(row.transported_t))}</td><td>${money(Number(row.revenue_usd) - Number(row.opex_usd), 0)}</td><td><span class="status-pill">Enregistré</span></td></tr>`).join("");
  const alerts = state.source === "demo" ? [
    ["!", "Disponibilité flotte en baisse", "Dian-Dian · 89 % de disponibilité sur la période", "08:42", ""],
    ["↗", "Production au-dessus du plan", "Sangaredi · tendance indicative de démonstration", "Hier", "green"],
    ["◷", "Maintenance à planifier", "Vérifiez les échéances des équipements", "Hier", "red"],
  ] : [["✓", "Import chargé", `${rows.length} ligne${rows.length > 1 ? "s" : ""} incluse${rows.length > 1 ? "s" : ""} dans la période sélectionnée`, "Maintenant", "green"]];
  return `<div class="kpi-grid">${kpi("Chiffre d’affaires", `${money(revenue, 2)}<small>USD</small>`, "vs période précédente", state.source === "demo" ? "+ 8,4 %" : "Importé", "↗")}${kpi("Dépenses opérationnelles", `${money(opex, 2)}<small>USD</small>`, "coût moyen / tonne transportée", `${money(avgCost, 2)}`, "⌁", "#d6a15e", true)}${kpi("EBITDA estimé", `${money(ebitda, 2)}<small>USD</small>`, "marge opérationnelle", `${revenue ? number(ebitda / revenue * 100, 1) : 0} %`, "◒")}${kpi("Production totale", `${tonnes(production)}<small>t</small>`, `${tonnes(transported)} transportées`, state.source === "demo" ? "+ 12,6 %" : `${rows.length} lignes`, "⛏")}</div>
  <div class="panel-grid"><section class="panel"><div class="panel-head"><div><div class="panel-title">Évolution de la production</div><div class="panel-subtitle">Tonnes extraites · six derniers mois</div></div><div class="legend"><span><i></i>Réalisé</span><span><i class="legend-muted"></i>Objectif</span></div></div><div class="chart-wrap">${chartSvg(rows)}</div></section><section class="panel"><div class="panel-head"><div><div class="panel-title">Rentabilité par site</div><div class="panel-subtitle">EBITDA estimé · ${sites.length} sites actifs</div></div><a class="panel-footer-link" style="border:0;margin:0;padding:2px 0 0" href="#finance" data-shortcut="finance">Détails ↗</a></div><div class="site-list">${siteRows}</div></section></div>
  <div class="bottom-grid"><section class="panel"><div class="panel-head"><div><div class="panel-title">Derniers relevés</div><div class="panel-subtitle">Production et transport par site</div></div><div class="table-tools"><span class="file-tag">${state.source === "demo" ? "DÉMO" : "CSV IMPORTÉ"}</span><a href="#production" data-shortcut="production">Tout voir ↗</a></div></div><div class="section-table"><table class="data-table"><thead><tr><th>SITE</th><th>DATE</th><th>PRODUCTION</th><th>TRANSPORT</th><th>EBITDA EST.</th><th>STATUT</th></tr></thead><tbody>${tableRows || `<tr><td colspan="6">Aucun relevé pour cette période.</td></tr>`}</tbody></table></div></section><section class="panel"><div class="panel-head"><div><div class="panel-title">À surveiller</div><div class="panel-subtitle">Points d’attention opérationnels</div></div><span class="nav-badge">${alerts.length}</span></div><div class="alert-list">${alerts.map(([icon, title, desc, time, tone]) => `<div class="alert-item"><span class="alert-icon ${tone}">${icon}</span><div class="alert-copy"><b>${title}</b><span>${desc}</span></div><span class="alert-time">${time}</span></div>`).join("")}</div></section></div>`;
}
function renderDetail(view) {
  const rows = filteredRows();
  const sites = groupBySite();
  const titles = {
    production: ["Production minière", "Volumes extraits et relevés par site."],
    fleet: ["Flotte & transport", "Volumes transportés et coût moyen par tonne."],
    finance: ["Intelligence financière", "Lecture synthétique des revenus, coûts et marges."],
    equipment: ["Équipements & maintenance", "Vue préliminaire de la disponibilité opérationnelle."],
    contracts: ["Contrats & achats", "Espace de suivi prêt à accueillir vos données contractuelles."],
    market: ["Intelligence marché", "Les références de prix restent vides tant qu’une source vérifiée n’est pas configurée."],
    analyst: ["Analyste local", "Synthèse calculée à partir des données actuellement affichées."],
  };
  const [title, subtitle] = titles[view] || titles.production;
  $("pageTitle").textContent = title;
  $("pageSubtitle").textContent = subtitle;
  $("crumbCurrent").textContent = title;
  const prod = total("production_t", rows), hauled = total("transported_t", rows), revenue = total("revenue_usd", rows), cost = total("opex_usd", rows);
  const cards = view === "market" ? `<section class="panel"><div class="modal-kicker">COTATIONS NON CONFIGURÉES</div><div class="empty-source"><strong>Aucune cotation publiée</strong><p>MINING BI n’affichera aucun prix FOB ou CIF tant qu’une source identifiable n’aura pas été configurée. Chaque future cotation devra inclure la source, la date, la devise et la référence.</p></div></section>` : view === "analyst" ? `<section class="panel"><div class="modal-kicker">ANALYSE LOCALE · ${state.source === "demo" ? "DONNÉES FICTIVES" : "DONNÉES IMPORTÉES"}</div><div class="analyst-box"><h3>Résumé des opérations</h3><p>La période sélectionnée totalise <b>${tonnes(prod)}</b> de production et <b>${tonnes(hauled)}</b> transportées. Le chiffre d’affaires importé ou présenté en démonstration s’élève à <b>${money(revenue, 0)}</b>, pour des charges opérationnelles de <b>${money(cost, 0)}</b>. L’EBITDA estimé est de <b>${money(revenue - cost, 0)}</b>. Cette synthèse est calculée localement à partir des lignes disponibles; aucun modèle d’IA externe n’est connecté dans ce MVP.</p><p>Pour une analyse fiable, importez des données validées et vérifiez les unités et la devise de chaque colonne.</p></div></section>` : `<div class="section-grid"><section class="section-card"><small>Production totale</small><strong>${tonnes(prod)}</strong><span>sur la période</span></section><section class="section-card"><small>Tonnes transportées</small><strong>${tonnes(hauled)}</strong><span>coût ${money(hauled ? cost / hauled : 0, 2)} / tonne</span></section><section class="section-card"><small>${view === "finance" ? "EBITDA estimé" : "Chiffre d’affaires"}</small><strong>${money(view === "finance" ? revenue - cost : revenue, 2)}</strong><span>USD · données ${state.source === "demo" ? "fictives" : "importées"}</span></section></div>`;
  const table = view === "market" || view === "analyst" ? "" : `<section class="panel section-table"><div class="panel-head"><div><div class="panel-title">${view === "production" ? "Relevés par site" : view === "fleet" ? "Transport par site" : view === "finance" ? "Synthèse financière par site" : view === "equipment" ? "Disponibilité indicative" : "Données opérationnelles"}</div><div class="panel-subtitle">${rows.length} ligne${rows.length > 1 ? "s" : ""} · source ${state.source === "demo" ? "démonstration" : "CSV"}</div></div></div><table class="data-table"><thead><tr><th>SITE</th><th>PRODUCTION</th><th>TRANSPORT</th><th>REVENUS</th><th>CHARGES OPEX</th><th>EBITDA EST.</th></tr></thead><tbody>${sites.map((site) => `<tr><td>${escapeHtml(site.site)}</td><td>${tonnes(site.production_t)}</td><td>${tonnes(site.transported_t)}</td><td>${money(site.revenue_usd, 0)}</td><td>${money(site.opex_usd, 0)}</td><td>${money(site.revenue_usd - site.opex_usd, 0)}</td></tr>`).join("") || `<tr><td colspan="6">Aucune donnée disponible.</td></tr>`}</tbody></table><div class="csv-help">Les coûts, marges et taux calculés sont des estimations arithmétiques à partir des données fournies.</div></section>`;
  return `${cards}${table}`;
}
function render() {
  $("viewContent").innerHTML = state.view === "dashboard" ? renderDashboard() : renderDetail(state.view);
  if (state.view === "dashboard") { $("pageTitle").textContent = "Vue exécutive"; $("pageSubtitle").textContent = "La performance de vos opérations, en un seul regard."; $("crumbCurrent").textContent = "Vue exécutive"; }
  document.querySelectorAll(".nav-item[data-view]").forEach((button) => button.classList.toggle("active", button.dataset.view === state.view));
  $("demoBanner").hidden = state.source !== "demo" || sessionStorage.getItem("hideDemoBanner") === "1";
  $("sourceLabel").textContent = state.source === "demo" ? "Mode démonstration" : "Données importées";
  $("sourceDetail").textContent = state.source === "demo" ? "Données fictives · à remplacer" : `${state.rows.length} lignes · stockées localement`;
  $("updatedAt").textContent = state.source === "demo" ? "Actualisé à l’instant" : "Import local · actualisé à l’instant";
  document.querySelectorAll("[data-shortcut]").forEach((link) => link.addEventListener("click", (event) => { event.preventDefault(); navigate(link.dataset.shortcut); }));
}
function navigate(view) { state.view = view; render(); }
function toast(message) { const node = $("toast"); node.textContent = message; node.classList.add("show"); clearTimeout(toast.timer); toast.timer = setTimeout(() => node.classList.remove("show"), 3200); }
function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) throw new Error("Le CSV doit inclure une ligne d’en-tête et au moins une donnée.");
  const split = (line) => { const cells = []; let cell = "", quoted = false; for (let i = 0; i < line.length; i++) { const char = line[i]; if (char === '"' && line[i + 1] === '"' && quoted) { cell += '"'; i++; } else if (char === '"') quoted = !quoted; else if ((char === "," || char === ";" || char === "\t") && !quoted) { cells.push(cell.trim()); cell = ""; } else cell += char; } cells.push(cell.trim()); return cells; };
  const headers = split(lines[0]).map((name) => name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "_").replace(/\(.*?\)/g, "").replace(/_+$/, ""));
  const aliases = { production: "production_t", production_tonnes: "production_t", tonnes_produites: "production_t", transport: "transported_t", tonnes_transportees: "transported_t", transported: "transported_t", chiffre_d_affaires: "revenue_usd", revenus_usd: "revenue_usd", revenue: "revenue_usd", opex: "opex_usd", charges: "opex_usd", couts_usd: "opex_usd" };
  const keys = headers.map((header) => aliases[header] || header);
  const required = ["date", "site", "production_t", "transported_t", "revenue_usd", "opex_usd"];
  const missing = required.filter((key) => !keys.includes(key));
  if (missing.length) throw new Error(`Colonnes manquantes : ${missing.join(", ")}`);
  const rows = lines.slice(1).map((line, index) => {
    const cells = split(line);
    const row = Object.fromEntries(keys.map((key, i) => [key, cells[i] ?? ""]));
    for (const key of ["production_t", "transported_t", "revenue_usd", "opex_usd"]) row[key] = Number(String(row[key]).replace(/\s/g, "").replace(",", ".").replace(/[^\d.-]/g, ""));
    if (!row.date || !row.site || [row.production_t, row.transported_t, row.revenue_usd, row.opex_usd].some((value) => !Number.isFinite(value))) throw new Error(`Ligne ${index + 2} invalide : vérifiez la date, le site et les colonnes numériques.`);
    return row;
  });
  return rows;
}
$("csvInput").addEventListener("change", async (event) => {
  const file = event.target.files[0]; if (!file) return;
  try {
    const rows = parseCsv(await file.text());
    const response = await fetch("/api/v1/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rows }) });
    const result = await response.json(); if (!response.ok) throw new Error(result.error || "Import impossible.");
    state = { ...state, rows, source: "import", view: "dashboard" }; render(); toast(`${rows.length} lignes importées sur cet ordinateur.`);
  } catch (error) { toast(error.message || "Impossible de lire ce CSV."); }
  event.target.value = "";
});
$("exportButton").addEventListener("click", () => {
  const rows = filteredRows();
  const columns = ["date", "site", "production_t", "transported_t", "revenue_usd", "opex_usd"];
  const content = [columns.join(","), ...rows.map((row) => columns.map((key) => {
    let value = String(row[key] ?? "");
    if (["site", "date"].includes(key) && /^[=+\-@\t\r]/.test(value)) value = `'${value}`;
    return `"${value.replace(/"/g, '""')}"`;
  }).join(","))].join("\r\n");
  const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8" })); link.download = "mining-bi-export.csv"; link.click(); URL.revokeObjectURL(link.href); toast("Export CSV téléchargé.");
});
document.querySelectorAll(".nav-item[data-view]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.view)));
$("periodSelect").addEventListener("change", (event) => { state.period = event.target.value; render(); });
$("dismissBanner").addEventListener("click", () => { sessionStorage.setItem("hideDemoBanner", "1"); render(); });
$("dataInfo").addEventListener("click", () => { $("modalBackdrop").hidden = false; });
$("modalClose").addEventListener("click", () => { $("modalBackdrop").hidden = true; });
$("modalBackdrop").addEventListener("click", (event) => { if (event.target === $("modalBackdrop")) $("modalBackdrop").hidden = true; });
$("sitePicker").addEventListener("click", () => toast("La sélection de site sera disponible dans une prochaine version."));
fetch("/api/v1/dashboard").then((response) => response.json()).then((data) => { if (data.source === "import" && data.rows?.length) state = { ...state, rows: data.rows, source: "import" }; render(); }).catch(() => render());
