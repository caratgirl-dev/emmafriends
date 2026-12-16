// ------------------------------------------------------------
//  Lettres de fin d'année
//  1. La chambre : chaque objet cache la lettre d'une amie
//  2. Le carnet : code à 4 chiffres → petites scènes → bonne année
//     → souvenirs / lettre / chanson → vœu
//  Tout le contenu perso est chiffré (lettres.json + souvenirs/*.txt)
// ------------------------------------------------------------

const IMG_L = 1344, IMG_H = 756; // taille de chambre.jpg

const OBJETS = {
  "etoile":       { nom: "l'étoile du sapin",       zone: [1206, 290, 1260, 342] },
  "platine":      { nom: "la platine vinyle",       zone: [64, 530, 262, 705] },
  "enveloppe":    { nom: "l'enveloppe sur le lit",  zone: [413, 440, 481, 488] },
  "chocolat":     { nom: "le chocolat chaud",       zone: [386, 334, 426, 373] },
  "cadeau-rouge": { nom: "le cadeau rouge",         zone: [600, 538, 681, 612] },
  "cadeau-rose":  { nom: "le cadeau rose",          zone: [550, 614, 665, 666] },
  "cadeau-vert":  { nom: "le cadeau vert",          zone: [732, 628, 830, 693] },
  "cadeau-dore":  { nom: "le cadeau doré",          zone: [836, 616, 906, 685] },
  "carnet":       { nom: "le carnet sur le bureau", zone: [922, 384, 1032, 423] },
  "boule-neige":  { nom: "la boule à neige",        zone: [811, 288, 853, 341] },
  "ourson":       { nom: "le gros nounours",        zone: [550, 342, 623, 423] },
  "bougies":      { nom: "les bougies",             zone: [911, 298, 967, 349] },
  "chaussons":    { nom: "les chaussons",           zone: [326, 590, 419, 649] },
  "polaroid":     { nom: "l'appareil polaroid",     zone: [1127, 188, 1209, 243] },
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
const stock = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch {} },
};
const annee = (() => { const d = new Date(); return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear(); })();

let DATA = null;
let actuelle = null;   // entrée de lettres.json ouverte
let cle = null;        // clé AES de l'amie, une fois le code bon
let contenu = null;    // { message, voeu, chanson, photos }
let saisie = "";
let urlsPhotos = [];

// =================== Chiffrement ===================
async function deriver(code, sel) {
  const base = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: sel, iterations: DATA.iterations, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
}
async function essayer(entree, code) {
  try {
    const k = await deriver(code, b64(entree.s));
    const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(entree.i) }, k, b64(entree.c));
    return { k, contenu: JSON.parse(dec.decode(clair)) };
  } catch { return null; }
}
async function urlPhoto(n) {
  if (urlsPhotos[n]) return urlsPhotos[n];
  const p = contenu.photos[n];
  const brut = b64((await fetch(p.f).then((r) => r.text())).trim());
  const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(p.i) }, cle, brut);
  return (urlsPhotos[n] = URL.createObjectURL(new Blob([clair], { type: p.t })));
}

// =================== Dessins (SVG originaux) ===================
// Le chat roux de la chambre, en autocollant, avec plusieurs humeurs
function chien(humeur = "heureux") {
  const trait = 'stroke="#3a2420" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"';
  const yeux = {
    fache: `<path d="M68 92l20 6M132 92l-20 6" ${trait}/><ellipse cx="80" cy="106" rx="6" ry="6.5" fill="#3a2420"/><ellipse cx="120" cy="106" rx="6" ry="6.5" fill="#3a2420"/>`,
    content: `<path d="M70 106q10-11 20 0M110 106q10-11 20 0" ${trait}/>`,
    dort: `<path d="M70 106q10 8 20 0M110 106q10 8 20 0" ${trait}/>`,
    perplexe: `<ellipse cx="80" cy="105" rx="6" ry="7" fill="#3a2420"/><ellipse cx="120" cy="103" rx="8.5" ry="9.5" fill="#3a2420"/><circle cx="123" cy="100" r="2.6" fill="#fff"/><path d="M110 86l18-5" ${trait}/>`,
  }[humeur] || `<ellipse cx="80" cy="104" rx="8" ry="9" fill="#3a2420"/><ellipse cx="120" cy="104" rx="8" ry="9" fill="#3a2420"/><circle cx="83" cy="100" r="2.8" fill="#fff"/><circle cx="123" cy="100" r="2.8" fill="#fff"/>`;
  const bouche = {
    fache: `<path d="M90 136q10-8 20 0" ${trait}/>`,
    perplexe: `<path d="M89 132q5-4 11 0t11 0" ${trait}/>`,
    dort: `<path d="M94 128q6 5 12 0" ${trait}/>`,
  }[humeur] || `<path d="M100 123v4M88 127q6 7 12 0q6 7 12 0" ${trait}/><path d="M95 131q5 12 10 0z" fill="#ec7b8c" stroke="#3a2420" stroke-width="3"/>`;
  const extra = {
    heureux: `<rect x="72" y="160" width="56" height="34" rx="5" fill="#c0505a" stroke="#3a2420" stroke-width="3.5"/><rect x="95" y="160" width="10" height="34" fill="#f6c766"/><path d="M100 160c-10-14-24-6-12 0M100 160c10-14 24-6 12 0" fill="#f6c766" stroke="#3a2420" stroke-width="3"/>
      <ellipse cx="74" cy="170" rx="11" ry="8" fill="#f2c48f" stroke="#3a2420" stroke-width="3"/><ellipse cx="126" cy="170" rx="11" ry="8" fill="#f2c48f" stroke="#3a2420" stroke-width="3"/>`,
    perplexe: `<text x="168" y="76" font-family="Fredoka, sans-serif" font-weight="700" font-size="62" fill="#c0505a" stroke="#fffaf0" stroke-width="5" paint-order="stroke" text-anchor="middle">?</text>`,
    fache: `<g stroke="#c0505a" stroke-width="5" stroke-linecap="round" fill="none"><path d="M152 48q6 8 0 14M172 48q-6 8 0 14M154 46q8 6 16 0M154 64q8-6 16 0"/></g>`,
    content: `<path d="M158 56c-6-10 8-14 10-4c2-10 16-6 10 4l-10 12z" fill="#e89aa6" stroke="#3a2420" stroke-width="2.5"/><path d="M28 74c-4-7 6-10 7-3c1-7 11-4 7 3l-7 8z" fill="#f6c766" stroke="#3a2420" stroke-width="2.5"/>`,
    dort: `<text x="160" y="64" font-family="Fredoka, sans-serif" font-weight="700" font-size="30" fill="#2e3866" stroke="#fffaf0" stroke-width="4" paint-order="stroke">z</text><text x="176" y="40" font-family="Fredoka, sans-serif" font-weight="700" font-size="22" fill="#2e3866" stroke="#fffaf0" stroke-width="4" paint-order="stroke">z</text>`,
    fete: `<path d="M100 8L80 58h40z" fill="#c0505a" stroke="#3a2420" stroke-width="3.5" stroke-linejoin="round"/><path d="M91 34h18M86 46h28" stroke="#f6c766" stroke-width="5"/><circle cx="100" cy="8" r="7" fill="#f6c766" stroke="#3a2420" stroke-width="3"/>`,
  }[humeur] || "";
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><g filter="url(#sticker)">
    <path d="M48 84L56 26l40 32z" fill="#e9a964" stroke="#3a2420" stroke-width="4" stroke-linejoin="round"/>
    <path d="M152 84l-8-58l-40 32z" fill="#e9a964" stroke="#3a2420" stroke-width="4" stroke-linejoin="round"/>
    <path d="M60 68l3-26l20 18zM140 68l-3-26l-20 18z" fill="#f4b8b8"/>
    <ellipse cx="100" cy="110" rx="60" ry="50" fill="#f2c48f" stroke="#3a2420" stroke-width="4"/>
    <path d="M88 64q4 9 0 17M100 61v19M112 64q-4 9 0 17M42 104h14M44 116h12M158 104h-14M156 116h-12" stroke="#c98546" stroke-width="5" stroke-linecap="round"/>
    <ellipse cx="100" cy="128" rx="27" ry="17" fill="#fff4e4"/>
    <ellipse cx="66" cy="124" rx="9" ry="5.5" fill="#f19aa8" opacity=".6"/><ellipse cx="134" cy="124" rx="9" ry="5.5" fill="#f19aa8" opacity=".6"/>
    ${yeux}<path d="M93 116h14l-7 7z" fill="#e57a8a" stroke="#3a2420" stroke-width="2.5" stroke-linejoin="round"/>${bouche}
    <path d="M74 126L40 120M74 132L42 136M126 126l34-6M126 132l32 4" stroke="#3a2420" stroke-width="2" stroke-linecap="round" opacity=".55"/>
    ${extra}
  </g></svg>`;
}

const DESSINS = {
  // le polaroid de l'étagère
  appareil: `<svg viewBox="0 0 200 200"><g filter="url(#sticker)" stroke="#3a2420" stroke-width="4" stroke-linejoin="round">
    <rect x="22" y="50" width="156" height="118" rx="18" fill="#f4ead9"/><rect x="22" y="50" width="156" height="40" rx="16" fill="#5a3a30"/>
    <path d="M22 96h156" stroke-width="3"/><path d="M30 100h140" stroke="#c0505a" stroke-width="5"/><path d="M30 108h140" stroke="#f6c766" stroke-width="5"/>
    <rect x="132" y="60" width="32" height="20" rx="4" fill="#2e3866"/>
    <circle cx="100" cy="128" r="32" fill="#3a2420"/><circle cx="100" cy="128" r="20" fill="#2e3866"/><circle cx="93" cy="121" r="6" fill="#a8c6f0" stroke="none"/>
    <rect x="40" y="148" width="40" height="8" rx="3" fill="#3a2420"/></g></svg>`,
  // l'enveloppe à cachet de cire posée sur le lit
  enveloppe: `<svg viewBox="0 0 200 200"><g filter="url(#sticker)" stroke="#3a2420" stroke-width="4" stroke-linejoin="round">
    <rect x="18" y="52" width="164" height="112" rx="10" fill="#f5ead6"/><path d="M18 164l68-54M182 164l-68-54" fill="none" stroke-width="3"/>
    <path d="M18 60l82 64l82-64" fill="#efe0c6"/>
    <circle cx="100" cy="122" r="20" fill="#b8323f"/><circle cx="100" cy="122" r="12" fill="none" stroke="#e07b88" stroke-width="2.5"/>
    <text x="100" y="129" font-size="18" text-anchor="middle" fill="#ffd9de" stroke="none">✦</text></g></svg>`,
  // un vinyle comme sur la platine
  vinyle: `<svg viewBox="0 0 200 200"><g filter="url(#sticker)" stroke="#3a2420" stroke-width="4" stroke-linejoin="round">
    <rect x="16" y="40" width="120" height="120" rx="6" fill="#e89aa6"/><path d="M30 60h60M30 72h40" stroke="#fffaf0" stroke-width="5"/>
    <circle cx="124" cy="100" r="62" fill="#231f26"/>
    <circle cx="124" cy="100" r="48" fill="none" stroke="#3d3842" stroke-width="2"/><circle cx="124" cy="100" r="38" fill="none" stroke="#3d3842" stroke-width="2"/>
    <circle cx="124" cy="100" r="20" fill="#c0505a"/><circle cx="124" cy="100" r="4" fill="#231f26"/></g></svg>`,
};

function etoile(c) {
  return `<svg class="etoile-deco" viewBox="0 0 24 24" style="${c.style}"><path d="M12 1.5l3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3 5.7 20.9l1.5-7.1L1.8 8.9 9 8.1z" fill="${c.coul}"/></svg>`;
}
function decorer() {
  // étoiles éparpillées (toujours les mêmes positions)
  let g = 7;
  const alea = () => ((g = (g * 9301 + 49297) % 233280) / 233280);
  const coul = ["#f6c766", "#f6c766", "#e89aa6", "#c0505a", "#fffaf0", "#4f7a4e"];
  $("#etoiles").innerHTML = Array.from({ length: 22 }, () =>
    etoile({ coul: coul[(alea() * coul.length) | 0], style: `left:${alea() * 96}%;top:${8 + alea() * 88}%;transform:rotate(${alea() * 60 - 30}deg) scale(${0.7 + alea() * 0.8});animation-delay:${(alea() * 3).toFixed(2)}s` })).join("");
  // guirlande : 4 festons, ampoules le long du fil
  const fil = (x) => 2 + 6 * Math.sin(Math.PI * ((x / 25) % 1));
  let dFil = "M0 2";
  for (let x = 1; x <= 100; x++) dFil += `L${x} ${fil(x).toFixed(2)}`;
  $("#fil").setAttribute("d", dFil);
  $("#ampoules").innerHTML = Array.from({ length: 23 }, (_, k) => {
    const x = 2 + k * 4.3;
    return `<span class="ampoule" style="left:${x}%;top:${(fil(x) * 10).toFixed(1)}%;animation-delay:${((k * 0.53) % 2.4).toFixed(2)}s"></span>`;
  }).join("");
  // bord festonné du médaillon
  const n = 18, R = 92, r = 12;
  let d = "";
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * 2 * Math.PI, a1 = ((k + 1) / n) * 2 * Math.PI, am = (a0 + a1) / 2;
    const p0 = [100 + (R - r) * Math.cos(a0), 100 + (R - r) * Math.sin(a0)];
    const pm = [100 + (R + r) * Math.cos(am), 100 + (R + r) * Math.sin(am)];
    const p1 = [100 + (R - r) * Math.cos(a1), 100 + (R - r) * Math.sin(a1)];
    d += (k ? "" : `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)}`) + `Q${pm[0].toFixed(1)} ${pm[1].toFixed(1)} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
  }
  $("#festons").setAttribute("d", d + "Z");
  $$("[data-chien]").forEach((el) => (el.innerHTML = chien(el.dataset.chien)));
  $$("[data-dessin]").forEach((el) => (el.innerHTML = DESSINS[el.dataset.dessin]));
  // pavé numérique
  $("#pave").innerHTML = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"]
    .map((t) => `<button type="button" data-touche="${t}" aria-label="${t === "#" ? "Effacer" : t === "*" ? "Tout effacer" : t}">${t}</button>`).join("");
}

function ransom(el, texte, depart = 0) {
  const fonds = ["#f6c766", "#c0505a", "#fffaf0", "#2e3866", "#e89aa6", "#4f7a4e", "#f5ead6", "#b07b52", "#f3dfd9"];
  const sombres = ["#c0505a", "#2e3866", "#4f7a4e", "#b07b52"];
  const polices = ["Abril Fatface", "Permanent Marker", "Special Elite", "Fredoka", "Georgia", "Courier New"];
  el.innerHTML = "";
  [...texte].forEach((ch, k) => {
    const s = document.createElement("span");
    if (ch === " ") { s.className = "espace"; el.append(s); return; }
    const f = fonds[(k * 5 + depart) % fonds.length];
    s.textContent = ch;
    s.style.cssText = `background:${f};color:${sombres.includes(f) ? "#fffaf0" : "#3a2420"};font-family:"${polices[(k * 7 + depart) % polices.length]}",serif;transform:rotate(${((k * 37 + depart * 13) % 17) - 8}deg);animation-delay:${0.1 + (depart + k) * 0.06}s`;
    el.append(s);
  });
}

// =================== La chambre ===================
const ouverture = () => (DATA.ouverture ? new Date(DATA.ouverture) : null);
const estOuvert = () => !ouverture() || Date.now() >= ouverture().getTime();
function tempsRestant() {
  const ms = Math.max(0, ouverture() - Date.now());
  const j = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
  const p = (n) => String(n).padStart(2, "0");
  return (j ? `${j} j ` : "") + `${p(h)}:${p(m)}:${p(s)}`;
}
const visiteuse = () => DATA.lettres.find((l) => l.slug && l.slug === decodeURIComponent(location.hash.slice(1)).toLowerCase());

function construireObjets() {
  const conteneur = $("#objets");
  DATA.lettres.forEach((l, n) => {
    const o = OBJETS[l.objet];
    if (!o) return console.warn("Objet inconnu :", l.objet);
    const [x1, y1, x2, y2] = o.zone;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "objet";
    b.dataset.objet = l.objet;
    b.style.cssText = `left:${(x1 / IMG_L) * 100}%;top:${(y1 / IMG_H) * 100}%;width:${((x2 - x1) / IMG_L) * 100}%;height:${((y2 - y1) / IMG_H) * 100}%;--delai:${(n * 0.37) % 2.8}s`;
    b.setAttribute("aria-label", `Lettre pour ${l.prenom} (${o.nom})`);
    const tag = document.createElement("span");
    tag.className = "etiquette";
    tag.textContent = l.prenom;
    b.append(tag);
    if (stock.get("lu:" + l.objet)) b.classList.add("lu");
    b.addEventListener("click", () => ouvrirCarnet(l, b));
    conteneur.append(b);
  });
}

function majBandeau() {
  const t = $("#bandeau-texte");
  const v = visiteuse();
  $$(".objet.le-mien").forEach((b) => b.classList.remove("le-mien"));
  if (!estOuvert()) {
    t.innerHTML = `Les lettres s'ouvrent dans <span class="temps">${tempsRestant()}</span>`;
  } else if (v) {
    t.textContent = "";
    t.append("Coucou ", Object.assign(document.createElement("strong"), { textContent: v.prenom }),
      ` ✨ ta lettre est cachée dans ${OBJETS[v.objet].nom}`);
    $(`.objet[data-objet="${v.objet}"]`)?.classList.add("le-mien");
  } else {
    t.textContent = "Une lettre est cachée pour chacune ✨ Trouve ton prénom";
  }
}

let minuteurToast;
function toast(msg) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("visible");
  clearTimeout(minuteurToast);
  minuteurToast = setTimeout(() => el.classList.remove("visible"), 3200);
}

function centrerSur(objet) {
  const scene = $("#scene");
  if (scene.scrollWidth <= scene.clientWidth) return;
  const [x1, , x2] = OBJETS[objet].zone;
  scene.scrollTo({ left: ((x1 + x2) / 2 / IMG_L) * scene.scrollWidth - scene.clientWidth / 2, behavior: reduit ? "auto" : "smooth" });
}

// =================== Le carnet ===================
function aller(nom) {
  $$(".ec").forEach((e) => e.classList.toggle("actif", e.dataset.ecran === nom));
  if (nom === "clavier") { saisie = ""; majCases(); }
  if (nom === "titre") preparerTitre();
  if (nom === "souvenirs") { $("#item-souvenirs").classList.add("vu"); preparerSouvenirs(); }
  if (nom === "lettre") { $("#item-lettre").classList.add("vu"); preparerLettre(); }
  if (nom === "chanson") $("#item-chanson").classList.add("vu");
  if (nom !== "chanson") arreterChanson();
  if (nom === "oui" || nom === "voeu") confettis(nom === "voeu" ? 90 : 60);
  if (nom === "titre") setTimeout(() => confettis(140), 350);
}

async function ouvrirCarnet(l, bouton) {
  if (!estOuvert()) return toast(`Patience… encore ${tempsRestant()} ⏳`);
  // le carnet s'ouvre en zoomant depuis l'objet cliqué
  const carnet = $("#carnet");
  if (bouton) {
    const r = bouton.getBoundingClientRect();
    carnet.style.setProperty("--dx", `${r.left + r.width / 2 - innerWidth / 2}px`);
    carnet.style.setProperty("--dy", `${r.top + r.height / 2 - innerHeight / 2}px`);
  }
  carnet.style.animation = "none"; void carnet.offsetWidth; carnet.style.animation = "";
  actuelle = l; cle = null; contenu = null;
  urlsPhotos.forEach((u) => u && URL.revokeObjectURL(u));
  urlsPhotos = [];
  $$(".item").forEach((i) => i.classList.remove("vu"));
  $("#pour-prenom").textContent = l.prenom;
  $$(".prenom-ici").forEach((s) => (s.textContent = l.prenom));
  $("#scrap").hidden = false;

  const memo = stock.get("code:" + l.objet);
  if (memo) {
    aller("patiente");
    const r = await essayer(l, memo);
    if (actuelle !== l) return;
    if (r) { deverrouiller(r); return aller("titre"); }
  }
  aller("clavier");
}

function fermerCarnet() {
  $("#scrap").hidden = true;
  arreterChanson();
  $("#loupe").hidden = true;
  actuelle = null;
}

// ---- clavier ----
function majCases() {
  $$("#cases span").forEach((c, i) => c.classList.toggle("pleine", i < saisie.length));
  $("#deverrouiller").hidden = saisie.length < 4;
}
function touche(t) {
  if (t === "#") saisie = saisie.slice(0, -1);
  else if (t === "*") saisie = "";
  else if (saisie.length < 4) saisie += t;
  majCases();
}
async function valider() {
  if (saisie.length < 4 || !actuelle) return;
  const bouton = $("#deverrouiller");
  bouton.disabled = true; bouton.textContent = "…";
  const r = await essayer(actuelle, saisie);
  bouton.disabled = false; bouton.textContent = "Déverrouiller";
  if (!r) {
    const cases = $("#cases");
    cases.classList.remove("secoue"); void cases.offsetWidth; cases.classList.add("secoue");
    setTimeout(() => aller("faux"), 450);
    return;
  }
  stock.set("code:" + actuelle.objet, saisie);
  deverrouiller(r);
  aller("question");
}

function deverrouiller(r) {
  cle = r.k; contenu = r.contenu;
  stock.set("lu:" + actuelle.objet, "1");
  $(`.objet[data-objet="${actuelle.objet}"]`)?.classList.add("lu");
  $("#item-souvenirs").hidden = !contenu.photos?.length;
  $("#item-chanson").hidden = !contenu.chanson;
  $("#voeu").textContent = contenu.voeu || "Que toutes les belles choses que tu attends te trouvent enfin cette année ✨";
  preparerChanson();
}

// ---- écrans de contenu ----
async function preparerTitre() {
  ransom($("#ransom-haut"), "BONNE", 0);
  ransom($("#ransom-bas"), `ANNÉE ${annee}`, 5);
  $("#polaroid-legende").textContent = actuelle.prenom;
  const cadre = $("#polaroid-image");
  if (contenu.photos?.length) {
    cadre.innerHTML = "";
    cadre.style.backgroundImage = "";
    try { cadre.style.backgroundImage = `url("${await urlPhoto(0)}")`; } catch { cadre.innerHTML = `<div class="perso">${chien("fete")}</div>`; }
  } else {
    cadre.style.backgroundImage = "";
    cadre.innerHTML = `<div class="perso">${chien("fete")}</div>`;
  }
}

function preparerSouvenirs() {
  const t = $(".arcenciel");
  const c = ["#c0505a", "#2e3866", "#e0a640", "#4f7a4e", "#c0505a", "#b07b52", "#2e3866", "#e89aa6", "#4f7a4e"];
  t.innerHTML = [..."Souvenirs"].map((ch, i) => `<span style="color:${c[i % c.length]}">${ch}</span>`).join("");
  const g = $("#grille");
  g.innerHTML = "";
  (contenu.photos || []).forEach((_, n) => {
    const b = document.createElement("button");
    b.type = "button";
    b.setAttribute("aria-label", `Photo ${n + 1}`);
    b.addEventListener("click", () => loupe(n));
    g.append(b);
    urlPhoto(n).then((u) => (b.style.backgroundImage = `url("${u}")`)).catch(() => {});
  });
}
let loupeN = 0;
async function loupe(n) {
  const total = contenu.photos.length;
  loupeN = (n + total) % total;
  $("#loupe").hidden = false;
  $("#loupe-img").src = await urlPhoto(loupeN);
  $("#loupe-img").alt = `Photo ${loupeN + 1} sur ${total}`;
  $("#loupe-prec").hidden = $("#loupe-suiv").hidden = total < 2;
}

function preparerLettre() {
  $("#lettre-entete").textContent = `Bonne année ${actuelle.prenom} ❤️`;
  const corps = $("#lettre-corps");
  corps.innerHTML = "";
  const paras = contenu.message.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  paras.forEach((txt, i) => {
    const p = document.createElement("p");
    p.textContent = txt;
    p.style.animationDelay = `${0.2 + i * 0.45}s`;
    corps.append(p);
  });
  const sig = $("#lettre-signature");
  sig.textContent = DATA.signature ? `— ${DATA.signature}` : "";
  sig.style.animationDelay = `${0.3 + paras.length * 0.45}s`;
  $(".feuille").scrollTop = 0;
}

function lienIntegre(lien = "") {
  let m = lien.match(/(?:youtu\.be\/|[?&]v=|shorts\/|embed\/)([\w-]{11})/);
  if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1`;
  m = lien.match(/open\.spotify\.com\/(?:intl-[\w-]+\/)?(track|album|playlist)\/(\w+)/);
  if (m) return `https://open.spotify.com/embed/${m[1]}/${m[2]}?autoplay=1`;
  return null;
}
function preparerChanson() {
  const c = contenu.chanson;
  if (!c) return;
  $("#chanson-titre").textContent = c.titre || "Ta chanson";
  $("#chanson-artiste").textContent = c.artiste || "";
  const a = $("#lien-chanson");
  a.hidden = !c.lien;
  if (c.lien) a.href = c.lien;
}
function jouerChanson() {
  const c = contenu?.chanson;
  if (!c?.lien) return toast("Le lien de la chanson n'a pas encore été ajouté 🎵");
  const src = lienIntegre(c.lien);
  $(".ec-chanson").classList.add("joue");
  if (!src) { window.open(c.lien, "_blank", "noopener"); return; }
  const v = $("#video");
  v.querySelector("iframe")?.remove();
  const f = document.createElement("iframe");
  f.src = src;
  f.allow = "autoplay; encrypted-media; picture-in-picture";
  f.title = c.titre || "Chanson";
  v.append(f);
}
function arreterChanson() {
  $("#video iframe")?.remove();
  $(".ec-chanson")?.classList.remove("joue");
}

// =================== Effets ===================
function confettis(n = 100) {
  if (reduit) return;
  const cv = $("#confettis"), ctx = cv.getContext("2d");
  const dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const coul = ["#c0505a", "#e89aa6", "#f6c766", "#f6c766", "#fffaf0", "#4f7a4e", "#2e3866"];
  const p = Array.from({ length: n }, () => ({
    x: cv.width * (0.2 + Math.random() * 0.6), y: cv.height * 0.45,
    vx: (Math.random() - 0.5) * 16 * dpr, vy: (-6 - Math.random() * 12) * dpr,
    r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
    t: (4 + Math.random() * 5) * dpr, c: coul[(Math.random() * coul.length) | 0], f: Math.random() < 0.3,
  }));
  let vie = 0;
  (function boucle() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const q of p) {
      q.x += q.vx; q.y += q.vy; q.vy += 0.35 * dpr; q.vx *= 0.985; q.r += q.vr;
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.fillStyle = q.c;
      if (q.f) { ctx.beginPath(); ctx.arc(0, 0, q.t * 0.6, 0, 7); ctx.fill(); }
      else ctx.fillRect(-q.t / 2, -q.t / 4, q.t, q.t / 2);
      ctx.restore();
    }
    if (++vie < 200) requestAnimationFrame(boucle); else ctx.clearRect(0, 0, cv.width, cv.height);
  })();
}

// Petits feux d'artifice derrière la fenêtre de la chambre
function feuxFenetre() {
  const cv = $("#fenetre");
  if (reduit) return;
  const ctx = cv.getContext("2d");
  const coul = ["#ffd27a", "#ff8fab", "#ffffff", "#a8e6ff", "#c9a7ff"];
  let parts = [], dpr = 1;
  const redim = () => { dpr = Math.min(devicePixelRatio || 1, 2); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; };
  redim(); addEventListener("resize", redim);
  (function boucle() {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = "lighter";
    if (Math.random() < 0.012) {
      const x = cv.width * (0.15 + Math.random() * 0.7), y = cv.height * (0.15 + Math.random() * 0.45), c = coul[(Math.random() * coul.length) | 0];
      for (let k = 0; k < 40; k++) { const a = (k / 40) * 6.283, v = (0.5 + Math.random()) * 1.1 * dpr; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 1, c }); }
    }
    parts = parts.filter((p) => p.vie > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.035 * dpr; p.vie -= 0.012;
      ctx.globalAlpha = p.vie; ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * dpr, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(boucle);
  })();
}

// =================== Intro : bienvenue + chargement ===================
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const de = (nom) => (/^[aeiouyhàâäéèêëîïôöûüù]/i.test(nom) ? "d'" : "de ") + nom;

function lettresAnimees(el, morceaux) {
  // chaque mot reste entier (pas de coupure au milieu d'un prénom)
  el.innerHTML = "";
  let k = 0;
  morceaux.forEach(({ texte, classe }) => {
    texte.split(" ").filter(Boolean).forEach((mot) => {
      const m = document.createElement("span");
      m.className = "mot" + (classe ? " " + classe : "");
      [...mot].forEach((ch) => {
        const s = document.createElement("span");
        s.textContent = ch;
        s.style.animationDelay = `${0.45 + k++ * 0.06}s`;
        m.append(s);
      });
      el.append(m, " ");
    });
  });
}

function coeursFlottants() {
  if (reduit) return;
  $("#coeurs-flottants").innerHTML = Array.from({ length: 16 }, (_, i) => {
    const sym = i % 3 ? "♥" : "✦";
    return `<span style="left:${(i * 37) % 100}%;font-size:${12 + (i * 7) % 18}px;animation-duration:${7 + (i * 3) % 6}s;animation-delay:-${(i * 1.3) % 8}s;--vx:${((i * 23) % 60) - 30}px;--r:${((i * 41) % 80) - 40}deg">${sym}</span>`;
  }).join("");
}

async function intro(chargement) {
  const el = $("#intro");
  $$("[data-intro-chat]").forEach((c) => (c.innerHTML = chien(c.dataset.introChat)));
  const nom = (DATA.chambre || "").trim();
  lettresAnimees($("#intro-titre"), nom
    ? [{ texte: "la chambre " }, { texte: de(nom), classe: "nom" }]
    : [{ texte: "ma chambre" }]);
  coeursFlottants();

  // 1. Bienvenue (on peut passer en touchant l'écran)
  let passer;
  const clic = new Promise((r) => (passer = r));
  el.addEventListener("click", () => passer(), { once: true });
  await Promise.race([attendre(reduit ? 900 : 3200), clic]);

  // 2. Chargement avec le chat qui tourne
  $("#intro-bienvenue").classList.remove("actif");
  $("#intro-chargement").classList.add("actif");
  const phrases = ["On range la chambre…", "On allume la guirlande…", "On cache les lettres…", "Le chat se réveille…"];
  let i = 0, p = 0, fini = false;
  const phrase = setInterval(() => ($("#intro-charge").textContent = phrases[++i % phrases.length]), 1100);
  const majBarre = (v) => {
    $("#intro-progres").style.width = `${v}%`;
    $("#intro-pourcent").textContent = `${Math.round(v)} %`;
    $("#intro-barre").setAttribute("aria-valuenow", Math.round(v));
  };
  (function avance() {
    if (fini) return;
    p += (92 - p) * 0.035;
    majBarre(p);
    requestAnimationFrame(avance);
  })();
  await Promise.all([chargement, attendre(reduit ? 400 : 2200)]);
  fini = true;
  clearInterval(phrase);
  majBarre(100);
  $("#intro-charge").textContent = "C'est prêt ✨";
  await attendre(550);

  // 3. Les rideaux s'ouvrent sur la chambre
  el.classList.add("ouvert");
  document.body.classList.add("pret");
  await attendre(1200);
  el.remove();
}

// =================== Démarrage ===================
async function demarrer() {
  DATA = await fetch("lettres.json", { cache: "no-store" }).then((r) => r.json());
  const img = $("#chambre img");
  const imagePrete = img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r; });
  const policesPretes = document.fonts?.ready.catch(() => {}) ?? Promise.resolve();
  const entree = intro(Promise.all([imagePrete, Promise.race([policesPretes, attendre(2500)])]));
  decorer();
  construireObjets();
  feuxFenetre();

  const scene = $("#scene");
  scene.scrollLeft = (scene.scrollWidth - scene.clientWidth) / 2;
  majBandeau();
  const v = visiteuse();
  entree.then(() => { if (v) centrerSur(v.objet); });
  addEventListener("hashchange", majBandeau);
  if (!estOuvert()) {
    const t = setInterval(() => { majBandeau(); if (estOuvert()) { clearInterval(t); toast("C'est l'heure ! Bonne année ✨"); } }, 1000);
  }

  // navigation du carnet
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-aller]");
    if (b && actuelle) aller(b.dataset.aller);
  });
  $("#pave").addEventListener("click", (e) => { const b = e.target.closest("[data-touche]"); if (b) touche(b.dataset.touche); });
  $("#deverrouiller").addEventListener("click", valider);
  $("#quitter").addEventListener("click", fermerCarnet);
  $("#fin").addEventListener("click", () => { fermerCarnet(); toast("Bonne année ✨"); });
  $("#lecture").addEventListener("click", jouerChanson);
  $("#loupe-prec").addEventListener("click", () => loupe(loupeN - 1));
  $("#loupe-suiv").addEventListener("click", () => loupe(loupeN + 1));
  $("#loupe-fermer").addEventListener("click", () => ($("#loupe").hidden = true));

  addEventListener("keydown", (e) => {
    if ($("#scrap").hidden) return;
    const ecran = $(".ec.actif")?.dataset.ecran;
    if (e.key === "Escape") { if (!$("#loupe").hidden) $("#loupe").hidden = true; else fermerCarnet(); return; }
    if (ecran === "clavier") {
      if (/^\d$/.test(e.key)) touche(e.key);
      else if (e.key === "Backspace") touche("#");
      else if (e.key === "Enter") valider();
    }
    if (!$("#loupe").hidden) {
      if (e.key === "ArrowLeft") loupe(loupeN - 1);
      if (e.key === "ArrowRight") loupe(loupeN + 1);
    }
  });
}

demarrer().catch((err) => {
  console.error(err);
  $("#intro")?.remove();
  document.body.classList.add("pret");
  $("#bandeau-texte").textContent = "Oups, la chambre n'a pas pu charger. Réessaie dans un instant.";
});
