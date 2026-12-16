// ------------------------------------------------------------
//  Chiffre amies.json (+ photos) → lettres.json + souvenirs/*.txt
//
//  Usage :  node scripts/chiffrer.mjs https://ton-site.vercel.app
//
//  - Donne un code à 4 chiffres à chaque amie qui n'en a pas
//    (et l'enregistre dans amies.json pour qu'il reste le même)
//  - Chiffre lettre, vœu, chanson et photos avec le code de chaque amie
//  - Affiche le lien et le code à envoyer à chacune
// ------------------------------------------------------------
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import { webcrypto as crypto } from "node:crypto";
import { extname } from "node:path";

const RACINE = new URL("../", import.meta.url);
const ITERATIONS = 200_000;
const OBJETS = ["etoile", "platine", "enveloppe", "chocolat", "cadeau-rouge", "cadeau-rose", "cadeau-vert",
  "cadeau-dore", "carnet", "boule-neige", "ourson", "bougies", "chaussons", "polaroid"];
const TYPES = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".gif": "image/gif" };

const enc = new TextEncoder();
const b64 = (u8) => Buffer.from(u8).toString("base64");
const hex = (n) => Buffer.from(crypto.getRandomValues(new Uint8Array(n))).toString("hex");
const slugifier = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function deriver(code, sel) {
  const base = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: sel, iterations: ITERATIONS, hash: "SHA-256" },
    base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
}
async function chiffrer(cle, donnees) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv, c: new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, cle, donnees)) };
}

const fichierAmies = new URL("amies.json", RACINE);
const config = JSON.parse(await readFile(fichierAmies, "utf8"));
const urlSite = (process.argv[2] || "https://TON-SITE.vercel.app").replace(/\/+$/, "");

// ---- Vérifications ----
const objetsVus = new Set();
for (const a of config.amies) {
  if (!a.prenom || !a.message) throw new Error(`Il manque le prénom ou le message : ${JSON.stringify(a.prenom)}`);
  if (!OBJETS.includes(a.objet)) throw new Error(`Objet inconnu pour ${a.prenom} : "${a.objet}". Choix : ${OBJETS.join(", ")}`);
  if (objetsVus.has(a.objet)) throw new Error(`L'objet "${a.objet}" est attribué deux fois.`);
  objetsVus.add(a.objet);
  if (a.code != null && !/^\d{4}$/.test(String(a.code))) throw new Error(`Le code de ${a.prenom} doit faire 4 chiffres.`);
}
if (config.ouverture && isNaN(new Date(config.ouverture))) throw new Error(`Date d'ouverture invalide : ${config.ouverture}`);

// ---- Codes à 4 chiffres ----
const pris = new Set(config.amies.filter((a) => a.code).map((a) => String(a.code)));
let ajoutes = false;
for (const a of config.amies) {
  if (a.code) { a.code = String(a.code); continue; }
  let c;
  do c = String(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)); while (pris.has(c));
  a.code = c; pris.add(c); ajoutes = true;
}
if (ajoutes) await writeFile(fichierAmies, JSON.stringify(config, null, 2) + "\n");

// ---- Chiffrement ----
const dossierSouvenirs = new URL("souvenirs/", RACINE);
await rm(dossierSouvenirs, { recursive: true, force: true });
await mkdir(dossierSouvenirs, { recursive: true });

const lettres = [];
let poidsTotal = 0;
for (const a of config.amies) {
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const cle = await deriver(a.code, sel);

  const photos = [];
  for (const chemin of a.photos || []) {
    const type = TYPES[extname(chemin).toLowerCase()];
    if (!type) throw new Error(`Format de photo non géré (${chemin}) : utilise .jpg, .png, .webp ou .gif`);
    const octets = await readFile(new URL(chemin, RACINE));
    if (octets.length > 1.5e6) console.warn(`⚠️  ${chemin} pèse ${(octets.length / 1e6).toFixed(1)} Mo : pense à la compresser (max ~500 Ko conseillé).`);
    const { iv, c } = await chiffrer(cle, octets);
    const nom = `souvenirs/${hex(8)}.txt`;
    await writeFile(new URL(nom, RACINE), b64(c));
    poidsTotal += c.length;
    photos.push({ f: nom, i: b64(iv), t: type });
  }

  const contenu = {
    message: a.message,
    voeu: a.voeu || config.voeu_par_defaut || "",
    chanson: a.chanson && (a.chanson.titre || a.chanson.lien) ? a.chanson : null,
    photos,
  };
  const { iv, c } = await chiffrer(cle, enc.encode(JSON.stringify(contenu)));
  lettres.push({ prenom: a.prenom, slug: slugifier(a.prenom), objet: a.objet, s: b64(sel), i: b64(iv), c: b64(c) });
}

const sortie = {
  chambre: config.chambre || "",
  iterations: ITERATIONS,
  signature: config.signature || "",
  ouverture: config.ouverture || null,
  lettres,
};
await writeFile(new URL("lettres.json", RACINE), JSON.stringify(sortie, null, 2) + "\n");

// ---- À envoyer ----
console.log(`\n✅ ${lettres.length} lettres chiffrées${poidsTotal ? ` · photos : ${(poidsTotal / 1e6).toFixed(1)} Mo` : ""}\n`);
console.log("À envoyer à chacune (lien + code) :\n");
for (const a of config.amies)
  console.log(`  ${a.prenom.padEnd(13)} ${urlSite}/#${slugifier(a.prenom)}   code : ${a.code}`);
console.log("");
