// ------------------------------------------------------------
//  Tableau des lettres ouvertes (fonction Vercel)
//  GET  /api/vues            → { vues: { "marie": 1767225600000, … } }
//  POST /api/vues {"slug"}   → épingle le polaroid de cette amie
//
//  Base de données : Upstash Redis (gratuit), branchée depuis le
//  Marketplace Vercel. Les variables d'environnement sont ajoutées
//  automatiquement par l'intégration.
// ------------------------------------------------------------
const PRENOMS = require("./_prenoms.json"); // généré par scripts/chiffrer.mjs

const URL_REDIS = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const JETON = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CLE = "lettres:vues";

async function redis(commande) {
  const r = await fetch(URL_REDIS, {
    method: "POST",
    headers: { Authorization: `Bearer ${JETON}`, "Content-Type": "application/json" },
    body: JSON.stringify(commande),
  });
  if (!r.ok) throw new Error(`Redis ${r.status}`);
  return (await r.json()).result;
}

async function lireVues() {
  const liste = (await redis(["HGETALL", CLE])) || [];
  const vues = {};
  for (let i = 0; i < liste.length; i += 2) vues[liste[i]] = Number(liste[i + 1]);
  return vues;
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!URL_REDIS || !JETON) return res.status(503).json({ erreur: "Base de données non branchée" });
  try {
    if (req.method === "POST") {
      const corps = typeof req.body === "string" ? JSON.parse(req.body || "{}") : req.body || {};
      const slug = String(corps.slug || "");
      if (!PRENOMS.includes(slug)) return res.status(400).json({ erreur: "Prénom inconnu" });
      await redis(["HSETNX", CLE, slug, String(Date.now())]); // garde la date de la première ouverture
    } else if (req.method !== "GET") {
      return res.status(405).json({ erreur: "Méthode non autorisée" });
    }
    return res.status(200).json({ vues: await lireVues() });
  } catch (e) {
    return res.status(500).json({ erreur: "Le tableau n'a pas pu être lu" });
  }
};
