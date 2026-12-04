/* Shared script for the state pages. Edit each page's STATE block for its data. */
const CATEGORIES = {
  "Beetle-affected": { color: "#c24e00", symbol: "▲" },
  "Burn area":       { color: "#5e3a28", symbol: "■" },
  "Monitoring site": { color: "#1b6f8a", symbol: "●" }
};
const FALLBACK = { color: "#3a281c", symbol: "●" };
const cat = s => CATEGORIES[s.category] || FALLBACK;
const esc = t => String(t).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const map = L.map("map").setView(STATE.center, STATE.zoom);
const streets = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
}).addTo(map);
const satellite = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
  maxZoom: 19, attribution: "Tiles &copy; Esri"
});
L.control.layers({ Streets: streets, Satellite: satellite }, null, { position: "topleft" }).addTo(map);
L.control.scale({ imperial: true }).addTo(map);

function icon(s, active) {
  const c = cat(s);
  return L.divIcon({
    className: "",
    html: `<div class="pin${active ? " active" : ""}" style="--c:${c.color}"><span aria-hidden="true">${c.symbol}</span></div>`,
    iconSize: [26, 26], iconAnchor: [13, 26], popupAnchor: [0, -28]
  });
}

const rowsEl = document.getElementById("rows");
const markers = [];
let active = -1;

function setActive(i) {
  if (active >= 0) markers[active].setIcon(icon(STATE.sites[active], false));
  active = i;
  markers[i].setIcon(icon(STATE.sites[i], true));
  rowsEl.querySelectorAll("button").forEach((b, j) => j === i ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"));
}

STATE.sites.forEach((s, i) => {
  const m = L.marker([s.lat, s.lng], { icon: icon(s, false), title: s.name })
    .addTo(map)
    .bindPopup(`<strong>${esc(s.name)}</strong><br>${esc(s.category)}<br>${esc(s.desc || "")}`);
  m.on("click", () => setActive(i));
  markers.push(m);

  const tr = document.createElement("tr");
  const td1 = document.createElement("td");
  const td2 = document.createElement("td");
  const b = document.createElement("button");
  b.type = "button"; b.textContent = s.name;
  b.style.setProperty("--c", cat(s).color);
  b.onclick = () => { setActive(i); map.flyTo([s.lat, s.lng], 10, { duration: 0.8 }); m.openPopup(); };
  td1.appendChild(b);
  td2.textContent = cat(s).symbol + " " + s.category;
  tr.append(td1, td2);
  rowsEl.appendChild(tr);
});
map.on("popupclose", () => { if (active >= 0) { markers[active].setIcon(icon(STATE.sites[active], false)); active = -1; rowsEl.querySelectorAll("button").forEach(b => b.removeAttribute("aria-current")); } });

// Summary counts by category
const stats = document.getElementById("stats");
stats.innerHTML = `<div class="stat"><b>${STATE.sites.length}</b><span>Total sites</span></div>` +
  Object.entries(CATEGORIES).map(([n, c]) =>
    `<div class="stat" style="--c:${c.color}"><b>${STATE.sites.filter(s => s.category === n).length}</b><span>${c.symbol} ${n}</span></div>`).join("");

map.fitBounds(L.latLngBounds(STATE.sites.map(s => [s.lat, s.lng])), { padding: [50, 50], maxZoom: 9 });
