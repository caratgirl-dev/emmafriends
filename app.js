// ------------------------------------------------------------
//  Lettres de fin d'année
//  1. La chambre : chaque objet cache la lettre d'une amie
//  2. Le carnet : code à 4 chiffres → petites scènes → bonne année
//     → souvenirs / lettre / chanson → vœu
//  Tout le contenu perso est chiffré (lettres.json + souvenirs/*.txt)
// ------------------------------------------------------------

import { son } from "./son.js";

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
// Sur téléphone, tout va un peu plus lentement pour avoir le temps de lire et de profiter
const mobile = matchMedia("(pointer: coarse)").matches;
const LENT = mobile ? 1.6 : 1.25;
document.documentElement.style.setProperty("--lent", LENT);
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
async function dechiffrerFichier(p) {
  const brut = b64((await fetch(p.f).then((r) => r.text())).trim());
  const clair = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64(p.i) }, cle, brut);
  return URL.createObjectURL(new Blob([clair], { type: p.t }));
}
async function urlPhoto(n) {
  if (urlsPhotos[n]) return urlsPhotos[n];
  return (urlsPhotos[n] = await dechiffrerFichier(contenu.photos[n]));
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

DESSINS.cassette = `<svg viewBox="0 0 200 200"><g filter="url(#sticker)" stroke="#3a2420" stroke-width="4" stroke-linejoin="round">
    <rect x="14" y="48" width="172" height="112" rx="12" fill="#e89aa6"/><rect x="30" y="62" width="140" height="56" rx="8" fill="#fffaf0"/>
    <path d="M40 74h64" stroke="#c0505a" stroke-width="3"/><rect x="50" y="86" width="100" height="26" rx="13" fill="#3a2420"/>
    <g class="bobine"><circle cx="72" cy="99" r="10" fill="#fffaf0"/><path d="M72 91v16M64 99h16" stroke-width="2.5"/></g>
    <g class="bobine"><circle cx="128" cy="99" r="10" fill="#fffaf0"/><path d="M128 91v16M120 99h16" stroke-width="2.5"/></g>
    <path d="M46 160l12-24h84l12 24z" fill="#c0505a"/><circle cx="74" cy="148" r="4" fill="#3a2420"/><circle cx="126" cy="148" r="4" fill="#3a2420"/></g></svg>`;

// Cristal en forme de cœur à facettes, qui flotte au-dessus de « son » objet
function cristal() {
  return `<span class="cristal"><svg class="tourne" viewBox="0 0 60 80" aria-hidden="true">
    <path d="M30 76L6 34C0 22 6 8 18 8c6 0 10 4 12 8z" fill="url(#cristal-a)"/>
    <path d="M30 76l24-42c6-12 0-26-12-26c-6 0-10 4-12 8z" fill="url(#cristal-b)"/>
    <path d="M30 16v60M6 34l24 7l24-7M18 8l12 33l12-33" stroke="#fff" stroke-width=".8" fill="none" opacity=".7"/>
    <ellipse cx="17" cy="20" rx="5" ry="3" fill="#fff" opacity=".75" transform="rotate(-30 17 20)"/>
  </svg></span>`;
}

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
  $$("[data-cristal]").forEach((el) => (el.innerHTML = cristal()));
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
    s.style.cssText = `background:${f};color:${sombres.includes(f) ? "#fffaf0" : "#3a2420"};font-family:"${polices[(k * 7 + depart) % polices.length]}",serif;transform:rotate(${((k * 37 + depart * 13) % 17) - 8}deg);animation-delay:${0.15 + (depart + k) * 0.09 * LENT}s`;
    el.append(s);
  });
}


// =================== Chambre vivante ===================
const pc = (x, y) => `left:${(x / IMG_L) * 100}%;top:${(y / IMG_H) * 100}%`;
// ampoules des guirlandes repérées dans chambre.jpg
const AMPOULES = [[1101, 45], [1144, 59], [1120, 65], [184, 68], [208, 71], [256, 77], [1169, 75], [657, 78], [235, 81], [678, 80], [159, 82], [1147, 84], [184, 90], [420, 90], [1203, 89], [465, 90], [280, 94], [434, 94], [450, 93], [633, 94], [131, 95], [1308, 96], [259, 99], [1238, 97], [653, 101], [1176, 99], [1276, 100], [39, 103], [99, 102], [399, 102], [485, 102], [154, 106], [304, 105], [608, 106], [298, 106], [468, 108], [378, 109], [417, 109], [507, 109], [1328, 110], [352, 113], [1215, 112], [283, 114], [345, 114], [123, 116], [532, 115], [561, 115], [628, 115], [19, 118], [490, 118], [1258, 119], [1295, 118], [53, 123], [86, 123], [312, 126], [392, 121], [600, 125], [371, 128], [515, 127], [547, 131], [576, 129]];
const FLAMMES = [[926, 313], [951, 306]];
const LAMPES = { chevet: [442, 312], bureau: [1086, 340] };
const TASSES = [[408, 338], [893, 368]];
const SAPIN = { sommet: [1228, 335], base: 545, gauche: 1152, droite: 1306 };

function animerChambre() {
  const vie = $("#vie");
  let h = "";
  AMPOULES.forEach(([x, y], k) => { h += `<span class="lumiere" style="${pc(x, y)};--d:${(2 + (k * 7) % 13 / 5).toFixed(2)}s;--del:-${((k * 0.37) % 3).toFixed(2)}s"></span>`; });
  // petites lumières du sapin, placées au hasard dans le triangle
  let g = 3;
  const alea = () => ((g = (g * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < 22; k++) {
    const t = 0.12 + alea() * 0.88, y = SAPIN.sommet[1] + t * (SAPIN.base - SAPIN.sommet[1]);
    const demi = (t * (SAPIN.droite - SAPIN.gauche)) / 2, x = SAPIN.sommet[0] + (alea() * 2 - 1) * demi * 0.85;
    h += `<span class="lumiere sapin" style="${pc(x, y)};--del:-${(alea() * 2).toFixed(2)}s"></span>`;
  }
  FLAMMES.forEach(([x, y]) => (h += `<span class="flamme" style="${pc(x, y)}"></span>`));
  Object.entries(LAMPES).forEach(([nom, [x, y]]) => (h += `<span class="halo-lampe" data-lampe="${nom}" style="${pc(x, y)}"></span>`));
  TASSES.forEach(([x, y]) => (h += `<span class="vapeur" style="${pc(x, y)}"><span></span><span></span><span></span></span>`));
  h += `<span class="zzz" id="zzz" style="${pc(742, 566)}"><span>z</span><span>z</span><span>z</span></span>`;
  vie.innerHTML = h;
  neigeFenetre();
  parallaxe();
}

// neige qui tombe derrière la fenêtre
function neigeFenetre() {
  if (reduit) return;
  const cv = $("#neige"), ctx = cv.getContext("2d");
  let flocons = [], dpr = 1;
  const redim = () => {
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
    flocons = Array.from({ length: 70 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: (0.6 + Math.random() * 1.6) * dpr, v: (0.25 + Math.random() * 0.6) * dpr, o: Math.random() * 6 }));
  };
  redim(); addEventListener("resize", redim);
  (function boucle(t) {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "rgba(255,255,255,.85)";
    for (const f of flocons) {
      f.y += f.v; f.x += Math.sin(t / 900 + f.o) * 0.25 * dpr;
      if (f.y > cv.height + 4) { f.y = -4; f.x = Math.random() * cv.width; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill();
    }
    requestAnimationFrame(boucle);
  })(0);
}

// léger effet de profondeur quand on bouge la souris (ou qu'on penche un téléphone Android)
function parallaxe() {
  if (reduit) return;
  const ch = $("#chambre");
  const incliner = (nx, ny) => {
    if (!$("#scrap").hidden) return;
    ch.style.transform = `perspective(1600px) rotateY(${(nx * 1.6).toFixed(2)}deg) rotateX(${(-ny * 1.1).toFixed(2)}deg) scale(1.012)`;
  };
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    addEventListener("pointermove", (e) => incliner(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1));
  } else if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission !== "function") {
    addEventListener("deviceorientation", (e) => {
      if (e.gamma == null) return;
      incliner(Math.max(-1, Math.min(1, e.gamma / 25)), Math.max(-1, Math.min(1, (e.beta - 45) / 25)));
    });
  }
}

// =================== Notifications (façon jeu de simulation) ===================
function notif({ icone = "✨", titre = "", texte = "", c = "#f4d3d3", duree = 5200 } = {}) {
  duree *= LENT;
  const n = document.createElement("div");
  n.className = "notif";
  n.style.setProperty("--c", c);
  n.innerHTML = `<span class="notif-icone" aria-hidden="true"></span><div class="notif-corps"><b></b><span class="notif-texte"></span></div>`;
  n.querySelector(".notif-icone").textContent = icone;
  n.querySelector("b").textContent = titre;
  n.querySelector(".notif-texte").textContent = texte;
  const pile = $("#notifs");
  pile.append(n);
  while (pile.children.length > 3) pile.firstElementChild.remove();
  son.jouer("notif");
  const fermer = () => { n.classList.add("sort"); setTimeout(() => n.remove(), 400); };
  n.addEventListener("click", fermer);
  setTimeout(fermer, duree);
}

// =================== Surprises cachées dans la chambre ===================
const SURPRISES = {
  chat:      { zone: [664, 562, 778, 626], nom: "le chat" },
  chevet:    { zone: [418, 288, 468, 331], nom: "la lampe de chevet" },
  bureau:    { zone: [1058, 305, 1130, 362], nom: "la lampe du bureau" },
  calendrier:{ zone: [350, 172, 416, 292], nom: "le calendrier" },
  miroir:    { zone: [28, 208, 160, 520], nom: "le miroir" },
  fenetre:   { zone: [772, 108, 1024, 282], nom: "la fenêtre" },
  sapin:     { zone: [1150, 346, 1310, 560], nom: "le sapin" },
};
const trouvees = new Set(JSON.parse(stock.get("surprises") || "[]"));
let faimDuChat = 0, calendrierArrache = false;

function placer(el, x, y) { el.style.cssText += `;${pc(x, y)}`; $("#chambre").append(el); return el; }
function bulle(texte, x, y) {
  const b = document.createElement("span");
  b.className = "bulle"; b.textContent = texte;
  placer(b, x, y);
  setTimeout(() => b.remove(), 2900 * LENT);
}
function envol(symboles, x, y, n = 6) {
  for (let k = 0; k < n; k++) {
    const e = document.createElement("span");
    e.className = "vole";
    e.textContent = symboles[k % symboles.length];
    e.style.cssText = `--vx:${(Math.random() * 2 - 1) * 60}px;--r:${(Math.random() * 2 - 1) * 40}deg;animation-delay:${k * 0.07}s`;
    placer(e, x + (Math.random() * 2 - 1) * 20, y);
    setTimeout(() => e.remove(), 1700);
  }
}
function etincelles(zone, n = 12) {
  const [x1, y1, x2, y2] = zone;
  for (let k = 0; k < n; k++) {
    const e = document.createElement("span");
    e.className = "etincelle";
    e.style.setProperty("--del", `${(k * 0.06).toFixed(2)}s`);
    placer(e, x1 + Math.random() * (x2 - x1), y1 + Math.random() * (y2 - y1));
    setTimeout(() => e.remove(), 1700);
  }
}
function surpriseTrouvee(nom) {
  if (trouvees.has(nom)) return;
  trouvees.add(nom);
  stock.set("surprises", JSON.stringify([...trouvees]));
  const total = Object.keys(SURPRISES).length;
  if (trouvees.size === total && DATA.mot_secret) setTimeout(() => {
    afficherPostit(true);
    notif({ icone: "💛", titre: "Un mot secret est apparu", texte: "Regarde sur le miroir…", c: "#fff6a8", duree: 6000 });
  }, 2600);
  setTimeout(() => notif(trouvees.size === total
    ? { icone: "🏆", titre: "Toutes les surprises trouvées !", texte: `${total}/${total} · Tu connais cette chambre par cœur`, c: "#f6c766" }
    : { icone: "👀", titre: `Surprise trouvée (${trouvees.size}/${total})`, texte: "Il en reste d'autres dans la chambre…", c: "#e5f1e1" }), 900);
}

// post-it secret, collé sur le miroir quand les 7 surprises sont trouvées
function afficherPostit(nouveau = false) {
  if (!DATA.mot_secret || $(".postit")) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "postit";
  b.textContent = "Pour toi 💛";
  b.setAttribute("aria-label", "Lire le mot secret");
  b.style.cssText = pc(96, 300);
  if (!nouveau) b.style.animation = "balance 3s ease-in-out infinite";
  b.addEventListener("click", () => {
    son.jouer("papier");
    $("#postit-texte").textContent = DATA.mot_secret;
    $("#postit-signe").textContent = DATA.signature ? `— ${DATA.signature}` : "";
    $("#postit-grand").hidden = false;
  });
  $("#chambre").append(b);
  if (nouveau) son.jouer("scintille");
}

const CHARABIA = ["Mrrp ? Bloup miaou !", "Nyah flibbi ✨", "Prrrt… shmoo-shmoo", "Miaou glorp ?", "Mrrrou nibblé !", "Fliiip miaou 💕"];
const ACTIONS = {
  chat() {
    const [x, y] = [720, 560];
    $("#zzz")?.classList.add("reveille");
    setTimeout(() => $("#zzz")?.classList.remove("reveille"), 6000);
    if (faimDuChat === 0) {
      son.jouer("miaou");
      bulle("Mrrp ?! Miaou glorp…", x, y);
      setTimeout(() => notif({ icone: "🐟", titre: "Le chat a faim", texte: "Clique encore sur lui pour le nourrir", c: "#ffe2c4" }), 500);
      faimDuChat = 1;
    } else if (faimDuChat === 1) {
      envol(["🐟"], x, y + 10, 1);
      setTimeout(() => { son.jouer("ronron"); envol(["💕", "✨", "💕"], x, y, 7); bulle("Prrrrr… shmoo 💕", x, y); }, 500);
      setTimeout(() => notif({ icone: "😺", titre: "Le chat est rassasié", texte: "+50 câlins", c: "#e5f1e1" }), 1100);
      faimDuChat = 2;
    } else {
      son.jouer(Math.random() < 0.5 ? "miaou" : "ronron");
      envol(["💕", "✨"], x, y, 5);
      bulle(CHARABIA[(Math.random() * CHARABIA.length) | 0], x, y);
    }
  },
  chevet() { basculerLumiere("chevet"); },
  bureau() { basculerLumiere("bureau"); },
  calendrier() {
    son.jouer("papier");
    const [x1, y1, x2, y2] = [356, 196, 412, 286];
    const page = (contenu, cls = "") => {
      const d = document.createElement("div");
      d.className = "page-cal " + cls;
      d.innerHTML = contenu;
      d.style.cssText = `left:${(x1 / IMG_L) * 100}%;top:${(y1 / IMG_H) * 100}%;width:${((x2 - x1) / IMG_L) * 100}%;height:${((y2 - y1) / IMG_H) * 100}%`;
      $("#chambre").append(d);
      return d;
    };
    $$(".page-cal").forEach((p) => p.remove());
    if (!calendrierArrache) {
      page(`<b>JANV.</b><span>${annee}</span>`);
      const dec = page(`<b>DÉC.</b><span>31</span><small>${annee - 1}</small>`);
      requestAnimationFrame(() => dec.classList.add("arrachee"));
      setTimeout(() => dec.remove(), 1200);
      bulle(`Bienvenue en ${annee} !`, 383, 180);
    }
    calendrierArrache = !calendrierArrache;
  },
  miroir() {
    son.jouer("scintille");
    etincelles([45, 230, 140, 500], 16);
    bulle(["Tu es magnifique ✨", "Quelle beauté 💅", "Rayonnement maximal ☀️"][(Math.random() * 3) | 0], 95, 230);
  },
  fenetre() {
    son.jouer("feuxArtifice");
    for (let k = 0; k < 4; k++) setTimeout(() => explosionFenetre(), k * 350);
  },
  sapin() {
    son.jouer("scintille");
    etincelles([1165, 350, 1295, 545], 20);
    bulle("Joyeuses fêtes ! 🎄", 1228, 350);
  },
};

function basculerLumiere(nom) {
  son.jouer("clic");
  const tamise = document.body.classList.toggle("tamise");
  $$(".halo-lampe").forEach((h) => h.classList.toggle("eteinte", tamise));
  if (tamise && !stock.get("astuce-tamise")) {
    stock.set("astuce-tamise", "1");
    notif({ icone: "🕯️", titre: "Ambiance tamisée", texte: "Les guirlandes brillent encore plus dans le noir", c: "#2e3866" });
  }
}

function construireSurprises() {
  const conteneur = $("#surprises");
  Object.entries(SURPRISES).forEach(([cle, { zone, nom }]) => {
    const [x1, y1, x2, y2] = zone;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "surprise";
    b.setAttribute("aria-label", nom);
    b.style.cssText = `left:${(x1 / IMG_L) * 100}%;top:${(y1 / IMG_H) * 100}%;width:${((x2 - x1) / IMG_L) * 100}%;height:${((y2 - y1) / IMG_H) * 100}%`;
    b.addEventListener("click", () => { ACTIONS[cle](); surpriseTrouvee(cle); });
    conteneur.append(b);
  });
}


// =================== Tableau des lettres ouvertes ===================
// Sur Vercel : lu et écrit par /api/vues (Upstash Redis).
// Sans base branchée : le tableau ne s'affiche pas. Dans la version de test : simulé sur l'appareil.
const LIEGE = { x1: 528, y1: 172, x2: 668, y2: 282, compteur: [598, 292] };
let VUES = null, modeTableau = null;

async function chargerTableau() {
  try {
    const r = await fetch("api/vues", { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    VUES = (await r.json()).vues || {};
    modeTableau = "serveur";
  } catch {
    if (window.MODE_TEST) { VUES = JSON.parse(stock.get("vues-test") || "{}"); modeTableau = "local"; }
    else modeTableau = null;
  }
  dessinerTableau();
}

async function epingler(slug) {
  if (!modeTableau || !slug) return;
  const deja = !!VUES?.[slug];
  if (modeTableau === "serveur") {
    try {
      const r = await fetch("api/vues", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slug }) });
      if (r.ok) VUES = (await r.json()).vues || VUES;
    } catch {}
  } else {
    VUES[slug] = VUES[slug] || Date.now();
    stock.set("vues-test", JSON.stringify(VUES));
  }
  dessinerTableau();
  if (!deja && VUES?.[slug]) setTimeout(() => notif({ icone: "📌", titre: "Ton polaroid est sur le tableau", texte: "Va voir le panneau en liège de la chambre", c: "#e8c9a0" }), 1600);
}

const ouvertes = () => DATA.lettres.filter((l) => VUES?.[l.slug]).sort((a, b) => VUES[a.slug] - VUES[b.slug]);

function dessinerTableau() {
  const calque = $("#tableau-chambre"), bouton = $("#bouton-tableau");
  bouton.hidden = !modeTableau;
  if (!modeTableau) { calque.innerHTML = ""; return; }
  const { x1, y1, x2, y2 } = LIEGE;
  bouton.style.cssText = `left:${(x1 / IMG_L) * 100}%;top:${(y1 / IMG_H) * 100}%;width:${((x2 - x1) / IMG_L) * 100}%;height:${((y2 - y1 + 18) / IMG_H) * 100}%`;
  const liste = ouvertes();
  const cols = 5, lignes = 3, cw = (x2 - x1) / cols, ch = (y2 - y1) / lignes;
  calque.innerHTML = liste.slice(0, cols * lignes).map((l, k) => {
    const x = x1 + cw * (k % cols + 0.5), y = y1 + ch * (Math.floor(k / cols) + 0.5) + 2;
    const r = ((k * 37) % 17) - 8;
    return `<span class="epingle" style="${pc(x, y)};--r:${r}deg"><span></span></span>`;
  }).join("") + `<span class="compteur-tableau" style="${pc(...LIEGE.compteur)}">📌 ${liste.length}/${DATA.lettres.length}</span>`;
  $$(".epingle > span", calque).forEach((s, k) => (s.textContent = liste[k].prenom));
}

function dateCourte(ms) {
  const d = new Date(ms);
  return `le ${d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} à ${d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }).replace(":", " h ")}`;
}
function ouvrirTableau() {
  son.jouer("papier");
  const liste = ouvertes(), moi = visiteuse()?.slug;
  const n = liste.length, total = DATA.lettres.length;
  $("#liege-compte").textContent = n === 0 ? "Personne n'a encore ouvert sa lettre… sois la première ✨"
    : n === total ? `Les ${total} lettres ont été ouvertes ✨` : `${n} lettre${n > 1 ? "s" : ""} ouverte${n > 1 ? "s" : ""} sur ${total}`;
  const ordre = [...liste, ...DATA.lettres.filter((l) => !VUES[l.slug])];
  const ul = $("#liege-grille");
  ul.innerHTML = "";
  ordre.forEach((l, k) => {
    const li = document.createElement("li");
    const vu = VUES[l.slug];
    li.className = (vu ? "ouvert" : "attente") + (l.slug === moi ? " moi" : "");
    li.style.cssText = `--r:${((k * 41) % 9) - 4}deg;--del:${(k * 0.05).toFixed(2)}s`;
    li.innerHTML = `<div class="photo"></div><b></b><small></small>`;
    li.querySelector(".photo").innerHTML = vu ? chien(k % 3 === 0 ? "content" : k % 3 === 1 ? "heureux" : "fete") : "?";
    li.querySelector("b").textContent = l.prenom;
    li.querySelector("small").textContent = vu ? dateCourte(vu) : "pas encore…";
    ul.append(li);
  });
  $("#modale-tableau").hidden = false;
}
function fermerTableau() { $("#modale-tableau").hidden = true; }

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
  $$(".cristal-objet").forEach((c) => c.remove());
  if (!estOuvert()) {
    t.innerHTML = `Les lettres s'ouvrent dans <span class="temps">${tempsRestant()}</span>`;
  } else if (v) {
    t.textContent = "";
    t.append("Coucou ", Object.assign(document.createElement("strong"), { textContent: v.prenom }),
      ` ✨ ta lettre est cachée dans ${OBJETS[v.objet].nom}`);
    const mien = $(`.objet[data-objet="${v.objet}"]`);
    if (mien) {
      mien.classList.add("le-mien");
      const c = document.createElement("span");
      c.className = "cristal-objet";
      c.innerHTML = cristal();
      mien.append(c);
    }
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
  const avant = $(".ec.actif")?.dataset.ecran;
  $$(".ec").forEach((e) => e.classList.toggle("actif", e.dataset.ecran === nom));
  if (avant === "lettre" && nom !== "lettre") arreterEcriture(true);
  if (nom !== "chanson") arreterChanson();
  if (nom !== "vocal") arreterVocal();
  if (nom === "clavier") { saisie = ""; majCases(); }
  if (nom === "fiche") preparerFiche();
  if (nom === "non") son.jouer("miaou");
  if (nom === "oui") { confettis(60); son.jouer("confettis"); }
  if (nom === "titre") { preparerTitre(); setTimeout(() => { confettis(140); son.jouer("fanfare"); }, 350); }
  if (nom === "souvenirs") { $("#item-souvenirs").classList.add("vu"); preparerSouvenirs(); son.jouer("clic"); }
  if (nom === "lettre") { $("#item-lettre").classList.add("vu"); preparerLettre(); son.jouer("papier"); }
  if (nom === "chanson") { $("#item-chanson").classList.add("vu"); son.jouer("clic"); }
  if (nom === "vocal") { $("#item-vocal").classList.add("vu"); preparerVocal(); son.jouer("clic"); }
  if (nom === "menu") verifierObjectifs();
  if (nom === "voeu") preparerGrattage();
}

// objectif « tout ouvrir »
let objectifAnnonce = false;
function verifierObjectifs() {
  const items = $$(".item").filter((i) => !i.hidden);
  if (!objectifAnnonce && items.length && items.every((i) => i.classList.contains("vu"))) {
    objectifAnnonce = true;
    notif({ icone: "🎯", titre: "Objectif accompli", texte: "Tout ouvrir · +100 💖", c: "#f6c766" });
  }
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
  son.jouer("whoosh");
  $("#chambre").style.transform = "";
  objectifAnnonce = false;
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
  if (!$("#scrap").hidden) son.jouer("whoosh");
  $("#scrap").hidden = true;
  arreterChanson();
  arreterVocal();
  arreterEcriture(true);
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
  son.jouer("bip", saisie.length);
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
    son.jouer("erreur");
    cases.classList.remove("secoue"); void cases.offsetWidth; cases.classList.add("secoue");
    setTimeout(() => aller("faux"), 450);
    return;
  }
  stock.set("code:" + actuelle.objet, saisie);
  son.jouer("ouvert");
  deverrouiller(r);
  aller("fiche");
  setTimeout(() => notif({ icone: "💌", titre: "Objectif accompli", texte: "Trouver ta lettre · +100 💖", c: "#f4d3d3" }), 700);
}

function deverrouiller(r) {
  cle = r.k; contenu = r.contenu;
  epingler(actuelle.slug);
  stock.set("lu:" + actuelle.objet, "1");
  $(`.objet[data-objet="${actuelle.objet}"]`)?.classList.add("lu");
  $("#item-souvenirs").hidden = !contenu.photos?.length;
  $("#item-chanson").hidden = !contenu.chanson;
  $("#item-vocal").hidden = !contenu.vocal;
  $("#item-vocal-texte").textContent = DATA.signature ? `Un mot ${de(DATA.signature)}` : "Un mot vocal";
  $("#vocal-titre").textContent = DATA.signature ? `Un petit mot ${de(DATA.signature)} 🎙️` : "Un petit mot pour toi 🎙️";
  $("#vocal-audio").removeAttribute("src");
  $("#voeu").textContent = contenu.voeu || "Que toutes les belles choses que tu attends te trouvent enfin cette année ✨";
  const lv = $("#voeu").textContent.length;
  $("#voeu").classList.toggle("long", lv > 80);
  $("#voeu").classList.toggle("tres-long", lv > 150);
  preparerChanson();
}

// ---- fiche de l'amie (traits, aspiration, jauges) ----
const FICHE_DEFAUT = {
  traits: ["✨ Rayon de soleil", "😂 Fou rire contagieux", "💛 Cœur en or"],
  aspiration: "👑 Faire de cette année la meilleure de toutes",
  humeur: "✨ D'humeur festive",
  jauges: [["Fou rire", 96], ["Besoin de câlins", 88], ["Énergie pour l'année", 92]],
  relation: "Amitié légendaire 💖",
};
let animJauges = [];
async function preparerFiche() {
  animJauges.forEach(clearTimeout); animJauges = [];
  const f = { ...FICHE_DEFAUT, ...(contenu.fiche || {}) };
  $("#fiche-nom").textContent = actuelle.prenom;
  $("#fiche-humeur").textContent = f.humeur;
  $("#fiche-aspiration").textContent = f.aspiration || "";
  $("#fiche-aspiration").hidden = $("#fiche-aspiration-titre").hidden = !f.aspiration;
  $$(".annee-ici").forEach((e) => (e.textContent = annee));
  const traits = $("#fiche-traits");
  traits.innerHTML = "";
  f.traits.forEach((t, k) => {
    const li = document.createElement("li");
    li.textContent = t;
    li.style.animationDelay = `${(0.4 + k * 0.22) * LENT}s`;
    traits.append(li);
  });
  const portrait = $("#fiche-portrait");
  portrait.style.backgroundImage = "";
  portrait.innerHTML = `<div class="perso">${chien("content")}</div>`;
  if (contenu.photos?.length) urlPhoto(0).then((u) => { portrait.innerHTML = ""; portrait.style.backgroundImage = `url("${u}")`; }).catch(() => {});

  const jauges = [[`Amitié avec ${DATA.signature || "moi"}`, 100], ...f.jauges];
  const ul = $("#fiche-jauges");
  ul.innerHTML = "";
  const lignes = jauges.map(([nom, val]) => {
    const li = document.createElement("li");
    li.innerHTML = `<span></span><span class="jauge"><span></span></span><span class="valeur">0</span>`;
    li.firstChild.textContent = nom;
    ul.append(li);
    return { li, val: Math.max(0, Math.min(100, +val || 0)) };
  });
  // les jauges se remplissent une par une, avec un petit son qui monte
  let t = 900 * LENT;
  lignes.forEach(({ li, val }) => {
    animJauges.push(setTimeout(() => {
      li.querySelector(".jauge span").style.width = `${val}%`;
      const v = li.querySelector(".valeur");
      let n = 0;
      const pas = setInterval(() => {
        n = Math.min(val, n + 4);
        v.textContent = n;
        if (n % 12 === 0) son.jouer("jauge", n);
        if (n >= val) {
          clearInterval(pas);
          if (val >= 100) { li.classList.add("max"); v.textContent = "MAX"; }
          const plus = document.createElement("span");
          plus.className = "plus"; plus.textContent = `+${val}`;
          li.append(plus);
          setTimeout(() => plus.remove(), 1300);
        }
      }, 28 * LENT);
    }, t));
    t += 900 * LENT;
  });
  animJauges.push(setTimeout(() => {
    notif({ icone: "💞", titre: "Nouvelle relation débloquée", texte: f.relation, c: "#f4d3d3", duree: 5200 });
    confettis(50);
  }, t + 200));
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

// La lettre s'écrit à la main, lettre par lettre, avec une petite plume
let ecriture = null, finEcriture = null;
const lettresEcrites = new Set();
function arreterEcriture(complete = false) {
  clearInterval(ecriture); ecriture = null;
  if (complete && finEcriture) finEcriture();
}
function preparerLettre() {
  arreterEcriture();
  $("#lettre-entete").textContent = `Bonne année ${actuelle.prenom} ❤️`;
  const corps = $("#lettre-corps");
  corps.innerHTML = "";
  const paras = contenu.message.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const ps = paras.map(() => corps.appendChild(document.createElement("p")));
  const sig = $("#lettre-signature");
  sig.innerHTML = "";
  if (DATA.signature) {
    sig.innerHTML = `<svg viewBox="0 0 400 100" aria-hidden="true"><text class="sig-trace" x="190" y="70" text-anchor="middle"></text>
      <path class="sig-coeur" d="M352 62c-14-10-22-17-22-26c0-6 5-11 11-11c5 0 9 3 11 7c2-4 6-7 11-7c6 0 11 5 11 11c0 9-8 16-22 26z"/></svg>`;
    sig.querySelector("text").textContent = DATA.signature;
    sig.setAttribute("aria-label", `Signé ${DATA.signature}`);
  }
  sig.classList.remove("visible");
  const feuille = $(".feuille");
  feuille.scrollTop = 0;
  const plume = document.createElement("span");
  plume.className = "plume";
  const objet = actuelle.objet;

  finEcriture = () => {
    clearInterval(ecriture); ecriture = null; finEcriture = null;
    ps.forEach((p, k) => (p.textContent = paras[k]));
    sig.classList.add("visible");
    $("#tout-afficher").hidden = true;
    lettresEcrites.add(objet);
  };
  if (reduit || lettresEcrites.has(objet)) return finEcriture();

  $("#tout-afficher").hidden = false;
  const total = paras.join("").length || 1;
  const pas = Math.max(22, Math.min(55, (mobile ? 42000 : 34000) / total));
  let i = 0, j = 0;
  ecriture = setInterval(() => {
    if (i >= paras.length) return finEcriture();
    j = Math.min(paras[i].length, j + 1);
    ps[i].textContent = paras[i].slice(0, j);
    ps[i].append(plume);
    if (j % 5 === 0) son.jouer("plume");
    if (j >= paras[i].length) { i++; j = 0; }
    const r = plume.getBoundingClientRect(), fr = feuille.getBoundingClientRect();
    if (r.bottom > fr.bottom - 24) feuille.scrollTop += r.bottom - fr.bottom + 48;
  }, pas);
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
  son.sourdine(true);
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
  const jouait = $(".ec-chanson")?.classList.contains("joue");
  $("#video iframe")?.remove();
  $(".ec-chanson")?.classList.remove("joue");
  if (jouait) son.sourdine(false);
}

// ---------- vocal ----------
async function preparerVocal() {
  const a = $("#vocal-audio");
  const onde = $("#vocal-onde");
  if (!onde.children.length) {
    onde.innerHTML = Array.from({ length: 32 }, (_, k) =>
      `<i style="--h:${(25 + Math.abs(Math.sin(k * 1.7) * 60) + (k % 3) * 6).toFixed(0)}%;--del:-${((k * 0.13) % 0.9).toFixed(2)}s"></i>`).join("");
  }
  if (!a.getAttribute("src") && contenu.vocal) {
    try { a.src = await dechiffrerFichier(contenu.vocal); } catch { notif({ icone: "🎙️", titre: "Vocal indisponible", texte: "Le fichier n'a pas pu être lu" }); }
  }
}
function majVocal() {
  const a = $("#vocal-audio");
  const p = a.duration ? a.currentTime / a.duration : 0;
  const barres = $$("#vocal-onde i");
  barres.forEach((b, k) => b.classList.toggle("passe", k / barres.length < p));
  const t = Math.floor(a.duration && !a.paused ? a.currentTime : a.duration || 0);
  $("#vocal-temps").textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}
function basculerVocal() {
  const a = $("#vocal-audio");
  if (!a.getAttribute("src")) return;
  if (a.paused) { a.play().catch(() => {}); } else a.pause();
}
function arreterVocal() {
  const a = $("#vocal-audio");
  if (a && !a.paused) a.pause();
}

// ---- vœu à gratter ----
let grattage = null;
function preparerGrattage() {
  const ticket = $("#ticket"), cv = $("#grattage");
  ticket.classList.remove("revele");
  $("#consigne-gratter").classList.remove("cache");
  requestAnimationFrame(() => {
    const r = cv.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr);
    const ctx = cv.getContext("2d");
    const g = ctx.createLinearGradient(0, 0, cv.width, cv.height);
    g.addColorStop(0, "#f8dc8f"); g.addColorStop(0.35, "#e9b95a"); g.addColorStop(0.55, "#fbe7b0"); g.addColorStop(1, "#d99a3a");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, cv.width, cv.height, 20 * dpr) : ctx.rect(0, 0, cv.width, cv.height); ctx.fill();
    for (let k = 0; k < 140; k++) {
      ctx.fillStyle = `rgba(255,255,255,${(0.2 + Math.random() * 0.6).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(Math.random() * cv.width, Math.random() * cv.height, (0.6 + Math.random() * 1.8) * dpr, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "rgba(120,72,20,.55)";
    ctx.font = `600 ${Math.round(Math.min(cv.height * 0.22, 30 * dpr))}px Fredoka, sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("✨ Gratte ici ✨", cv.width / 2, cv.height / 2);
    grattage = { ctx, dpr, actif: false, dernier: null, son: 0, verif: 0 };
  });
}
function gratter(e) {
  if (!grattage?.actif) return;
  const cv = $("#grattage"), r = cv.getBoundingClientRect(), { ctx, dpr } = grattage;
  const x = (e.clientX - r.left) * dpr, y = (e.clientY - r.top) * dpr;
  ctx.globalCompositeOperation = "destination-out";
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.lineWidth = 46 * dpr;
  ctx.beginPath();
  const [px, py] = grattage.dernier || [x, y];
  ctx.moveTo(px, py); ctx.lineTo(x + 0.1, y);
  ctx.stroke();
  grattage.dernier = [x, y];
  const now = performance.now();
  if (now - grattage.son > 70) { son.jouer("gratte"); grattage.son = now; }
  if (now - grattage.verif > 250) {
    grattage.verif = now;
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let vides = 0, total = 0;
    for (let k = 3; k < d.length; k += 64) { total++; if (d[k] < 100) vides++; }
    if (vides / total > 0.5) revelerVoeu();
  }
}
function revelerVoeu() {
  const ticket = $("#ticket");
  if (ticket.classList.contains("revele")) return;
  ticket.classList.add("revele");
  $("#consigne-gratter").classList.add("cache");
  if (grattage) grattage.actif = false;
  confettis(130);
  son.jouer("fanfare");
  setTimeout(() => notif({ icone: "🌟", titre: "Vœu révélé", texte: `Bonne année ${actuelle?.prenom || ""} !`, c: "#f6c766" }), 600);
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
    t: (5 + Math.random() * 6) * dpr, c: coul[(Math.random() * coul.length) | 0], f: ["coeur", "etoile", "flocon", "rond"][(Math.random() * 4) | 0],
  }));
  const formes = {
    coeur(t) { ctx.beginPath(); ctx.moveTo(0, t * 0.35); ctx.bezierCurveTo(-t, -t * 0.3, -t * 0.45, -t, 0, -t * 0.45); ctx.bezierCurveTo(t * 0.45, -t, t, -t * 0.3, 0, t * 0.35); ctx.fill(); },
    etoile(t) { ctx.beginPath(); for (let k = 0; k < 10; k++) { const a = (k * Math.PI) / 5 - Math.PI / 2, r = k % 2 ? t * 0.3 : t * 0.75; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); },
    flocon(t) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = Math.max(1, t * 0.14); ctx.lineCap = "round"; ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = (k * Math.PI) / 3; ctx.moveTo(Math.cos(a) * t * 0.7, Math.sin(a) * t * 0.7); ctx.lineTo(-Math.cos(a) * t * 0.7, -Math.sin(a) * t * 0.7); } ctx.stroke(); },
    rond(t) { ctx.beginPath(); ctx.arc(0, 0, t * 0.4, 0, 7); ctx.fill(); },
  };
  let vie = 0;
  (function boucle() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    for (const q of p) {
      q.x += q.vx; q.y += q.vy; q.vy += 0.22 * dpr; q.vx *= 0.985; q.r += q.vr;
      ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.fillStyle = q.c;
      formes[q.f](q.t);
      ctx.restore();
    }
    if (++vie < 300) requestAnimationFrame(boucle); else ctx.clearRect(0, 0, cv.width, cv.height);
  })();
}

// Petits feux d'artifice derrière la fenêtre de la chambre
let explosionFenetre = () => {};
function feuxFenetre() {
  const cv = $("#fenetre");
  if (reduit) return;
  const ctx = cv.getContext("2d");
  const coul = ["#ffd27a", "#ff8fab", "#ffffff", "#a8e6ff", "#c9a7ff"];
  let parts = [], dpr = 1;
  const redim = () => { dpr = Math.min(devicePixelRatio || 1, 2); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; };
  redim(); addEventListener("resize", redim);
  explosionFenetre = () => {
    const x = cv.width * (0.15 + Math.random() * 0.7), y = cv.height * (0.15 + Math.random() * 0.45), c = coul[(Math.random() * coul.length) | 0];
    for (let k = 0; k < 40; k++) { const a = (k / 40) * 6.283, v = (0.5 + Math.random()) * 1.1 * dpr; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 1, c }); }
  };
  (function boucle() {
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,.22)"; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.globalCompositeOperation = "lighter";
    if (Math.random() < 0.012) explosionFenetre();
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
        s.style.animationDelay = `${0.5 + k++ * 0.06 * LENT}s`;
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
  el.addEventListener("click", () => { passer(); if (!son.coupe) son.activer().then(majBoutonSon); }, { once: true });
  await Promise.race([attendre(reduit ? 900 : 3600 * LENT), clic]);

  // 2. Chargement avec le chat qui tourne
  $("#intro-bienvenue").classList.remove("actif");
  $("#intro-chargement").classList.add("actif");
  const phrases = ["On range la chambre…", "Calibrage des câlins…", "Réticulation des guirlandes…", "Le chat négocie ses croquettes…", "Pliage des souvenirs en origami…", "On cache les lettres…", "Chargement des fous rires…"];
  let i = 0, p = 0, fini = false;
  const phrase = setInterval(() => ($("#intro-charge").textContent = phrases[++i % phrases.length]), 950);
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
  await Promise.all([chargement, attendre(reduit ? 400 : 2600 * LENT)]);
  fini = true;
  clearInterval(phrase);
  majBarre(100);
  $("#intro-charge").textContent = "C'est prêt ✨";
  await attendre(550);

  // 3. Les rideaux s'ouvrent sur la chambre
  el.classList.add("ouvert");
  document.body.classList.add("pret");
  await attendre(1300 * LENT);
  el.remove();
}

// Fin : les rideaux se referment sur « Bonne année », puis se rouvrent sur la chambre
async function finAvecRideaux() {
  const f = document.createElement("div");
  f.className = "fin-rideaux";
  f.innerHTML = `<div class="rideau gauche"></div><div class="rideau droite"></div>
    <div class="intro-phase"><div class="intro-chat">${chien("content")}</div><h1 class="intro-titre"></h1><p class="fin-signe"></p></div>`;
  document.body.append(f);
  son.jouer("whoosh");
  requestAnimationFrame(() => requestAnimationFrame(() => f.classList.add("ferme")));
  await attendre(1250 * LENT);
  fermerCarnet();
  const phase = f.querySelector(".intro-phase");
  lettresAnimees(phase.querySelector(".intro-titre"), [{ texte: `Bonne année ${annee}` }]);
  phase.querySelector(".fin-signe").textContent = DATA.signature ? `avec tout mon amour, ${DATA.signature} 💛` : "avec tout mon amour 💛";
  phase.classList.add("actif");
  son.jouer("fanfare");
  setTimeout(() => confettis(120), 600);
  let passer;
  const clic = new Promise((r) => (passer = r));
  f.addEventListener("click", () => passer(), { once: true });
  await Promise.race([attendre(4500 * LENT), clic]);
  phase.classList.remove("actif");
  await attendre(350);
  f.classList.remove("ferme");
  son.jouer("whoosh");
  await attendre(1300 * LENT);
  f.remove();
}

// Traînée de paillettes qui suit la souris ou le doigt
function paillettes() {
  if (reduit) return;
  const cv = $("#paillettes"), ctx = cv.getContext("2d");
  const coul = ["#f6c766", "#fff1b8", "#ffd6de", "#fffaf0"];
  let parts = [], dpr = 1, enMarche = false, dernier = 0;
  const redim = () => { dpr = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  redim(); addEventListener("resize", redim);
  const etoile4 = (x, y, r) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y); ctx.quadraticCurveTo(x, y, x, y - r); ctx.fill();
  };
  const boucle = () => {
    ctx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter((p) => p.vie > 0);
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.04 * dpr; p.vie -= 0.022;
      ctx.globalAlpha = Math.max(0, p.vie);
      ctx.fillStyle = p.c;
      etoile4(p.x, p.y, p.r * (0.5 + p.vie * 0.6));
    }
    ctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(boucle); else enMarche = false;
  };
  addEventListener("pointermove", (e) => {
    const t = performance.now();
    if (t - dernier < 16) return;
    dernier = t;
    for (let k = 0; k < 2; k++) parts.push({
      x: e.clientX * dpr + (Math.random() - 0.5) * 10 * dpr, y: e.clientY * dpr + (Math.random() - 0.5) * 10 * dpr,
      vx: (Math.random() - 0.5) * 0.8 * dpr, vy: (Math.random() * 0.6 + 0.2) * dpr,
      r: (2.5 + Math.random() * 4) * dpr, vie: 1, c: coul[(Math.random() * coul.length) | 0],
    });
    if (parts.length > 160) parts.splice(0, parts.length - 160);
    if (!enMarche) { enMarche = true; requestAnimationFrame(boucle); }
  }, { passive: true });
}

function majBoutonSon() {
  const b = $("#bouton-son");
  b.setAttribute("aria-pressed", son.actif);
  b.setAttribute("aria-label", son.actif ? "Couper le son" : "Activer le son");
  b.firstElementChild.textContent = son.actif ? "🔊" : "🔇";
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
  construireSurprises();
  animerChambre();
  const tableauPret = chargerTableau();
  feuxFenetre();

  const scene = $("#scene");
  scene.scrollLeft = (scene.scrollWidth - scene.clientWidth) / 2;
  majBandeau();
  const v = visiteuse();
  entree.then(() => {
    if (v) centrerSur(v.objet);
    setTimeout(() => {
      if (v) notif({ icone: "💌", titre: `Objectif : trouver ta lettre`, texte: `Elle est cachée dans ${OBJETS[v.objet].nom}`, c: "#f4d3d3", duree: 6000 });
      setTimeout(() => notif({ icone: "💡", titre: "Astuce", texte: "Certains objets de la chambre cachent des surprises… 👀", c: "#fff3d6", duree: 6000 }), v ? 1800 : 0);
      tableauPret.then(() => {
        const autres = modeTableau ? ouvertes().filter((l) => l.slug !== v?.slug) : [];
        if (!autres.length) return;
        const noms = autres.length === 1 ? autres[0].prenom
          : autres.length === 2 ? `${autres[0].prenom} et ${autres[1].prenom}`
          : `${autres[0].prenom}, ${autres[1].prenom} et ${autres.length - 2} autre${autres.length > 3 ? "s" : ""}`;
        setTimeout(() => notif({ icone: "📌", titre: `Déjà ${autres.length} lettre${autres.length > 1 ? "s" : ""} ouverte${autres.length > 1 ? "s" : ""}`, texte: `${noms} · regarde le tableau en liège`, c: "#e8c9a0", duree: 6000 }), v ? 3600 : 1800);
      });
    }, 900);
  });

  // son : bouton + activation à la première interaction (exigence des navigateurs)
  $("#bouton-son").addEventListener("click", async () => {
    if (son.actif) son.couper(); else await son.activer();
    majBoutonSon();
  });
  addEventListener("pointerdown", function premier(e) {
    if (e.target.closest("#bouton-son")) return removeEventListener("pointerdown", premier);
    if (!son.actif && !son.coupe) son.activer().then(majBoutonSon);
    removeEventListener("pointerdown", premier);
  });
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
  $("#fin").addEventListener("click", finAvecRideaux);
  $("#postit-grand").addEventListener("click", () => ($("#postit-grand").hidden = true));
  if (trouvees.size === Object.keys(SURPRISES).length) afficherPostit();
  paillettes();
  $("#lecture").addEventListener("click", jouerChanson);
  $("#bouton-tableau").addEventListener("click", ouvrirTableau);
  $("#fermer-tableau").addEventListener("click", fermerTableau);
  $("#modale-tableau").addEventListener("click", (e) => { if (e.target.id === "modale-tableau") fermerTableau(); });
  $("#tout-afficher").addEventListener("click", () => arreterEcriture(true));
  // vocal
  const audio = $("#vocal-audio");
  $("#vocal-lecture").addEventListener("click", basculerVocal);
  audio.addEventListener("play", () => { $(".ec-vocal").classList.add("joue"); $("#vocal-lecture").textContent = "❚❚"; son.sourdine(true); });
  audio.addEventListener("pause", () => { $(".ec-vocal").classList.remove("joue"); $("#vocal-lecture").textContent = "▶"; son.sourdine(false); });
  audio.addEventListener("timeupdate", majVocal);
  audio.addEventListener("loadedmetadata", majVocal);
  // ticket à gratter
  const cv = $("#grattage");
  cv.addEventListener("pointerdown", (e) => { if (!grattage) return; grattage.actif = true; grattage.dernier = null; cv.setPointerCapture(e.pointerId); gratter(e); });
  cv.addEventListener("pointermove", gratter);
  const lacher = () => { if (grattage) { grattage.actif = false; grattage.dernier = null; } };
  cv.addEventListener("pointerup", lacher); cv.addEventListener("pointercancel", lacher);
  $("#reveler").addEventListener("click", revelerVoeu);
  $("#loupe-img").addEventListener("load", () => son.jouer("papier"));
  $("#loupe-prec").addEventListener("click", () => loupe(loupeN - 1));
  $("#loupe-suiv").addEventListener("click", () => loupe(loupeN + 1));
  $("#loupe-fermer").addEventListener("click", () => ($("#loupe").hidden = true));

  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("#modale-tableau").hidden) return fermerTableau();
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
