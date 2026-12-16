# ✉️ Lettres de fin d'année

Une chambre cosy du réveillon où chaque objet cache la lettre d'une amie.
Elle clique sur son objet, tape son **code à 4 chiffres**, puis entre dans un petit carnet façon scrapbook :
question taquine (Oui / Non), « BONNE ANNÉE » en lettres découpées, puis trois objets à ouvrir
(📷 souvenirs, 💌 lettre, 📼 chanson) et un vœu final.

Tout le contenu perso (lettre, vœu, chanson, **photos**) est **chiffré** avec le code de chaque amie :
même en fouillant le site, personne ne peut lire le contenu d'une autre.

## Fichiers

| Fichier | Rôle | Publié ? |
|---|---|---|
| `amies.json` | Prénoms, objets, codes, **messages en clair** | ❌ Jamais |
| `photos/` | Tes photos originales | ❌ Jamais |
| `scripts/chiffrer.mjs` | Chiffre tout → `lettres.json` + `souvenirs/` | ❌ |
| `lettres.json`, `souvenirs/*.txt` | Contenu chiffré | ✅ |
| `index.html`, `style.css`, `app.js`, `chambre.jpg` | Le site | ✅ |

## 1. Remplir `amies.json`

Pour chaque amie :
```json
{
  "prenom": "Marie",
  "objet": "etoile",
  "code": "8423",
  "message": "Coucou Marie,\n\nPremier paragraphe…\n\nDeuxième paragraphe…",
  "voeu": "Que 2027 t'apporte autant de joie que tu en donnes 🌻",
  "chanson": { "titre": "Titre", "artiste": "Artiste", "lien": "https://www.youtube.com/watch?v=…" },
  "photos": ["photos/marie/1.jpg", "photos/marie/2.jpg"]
}
```
- **message** : `\n\n` = nouveau paragraphe.
- **voeu** : laisse `""` pour utiliser `voeu_par_defaut`.
- **chanson** : lien YouTube ou Spotify (il s'affiche directement dans le lecteur). Laisse tout vide pour masquer la cassette.
- **photos** : mets-les dans `photos/<prénom>/`. Liste vide = l'appareil photo est masqué. Formats .jpg/.png/.webp ; **compresse-les** (~1200 px de large, < 500 Ko), sinon le chargement sera lent.
- **code** : 4 chiffres. Supprime la ligne pour en générer un nouveau.
- **objet** (un par amie) : `etoile`, `platine`, `enveloppe`, `chocolat`, `cadeau-rouge`, `cadeau-rose`, `cadeau-vert`, `cadeau-dore`, `carnet`, `boule-neige`, `ourson`, `bougies`, `chaussons`, `polaroid`

**Optionnel, compte à rebours :** `"ouverture": "2027-01-01T00:00:00-05:00"` (`-05:00` = Ottawa, `+00:00` = Abidjan).

## 2. Chiffrer

```bash
node scripts/chiffrer.mjs https://TON-SITE.vercel.app
```
Le script affiche, pour chaque amie, **son lien** (`…/#marie`, qui illumine son objet) et **son code**.
Envoie les deux, ou le code à part pour le suspense. Relance le script après chaque modification.

> Un code à 4 chiffres reste devinable par quelqu'un de très motivé (≈10 000 essais). Pour des lettres entre amies, c'est largement suffisant.

## 3. Tester en local

```bash
npx serve .        # ou : python3 -m http.server 8000
```
Le site retient les codes déjà tapés sur l'appareil : pour repartir de zéro, vide le localStorage.

## 4. Déployer sur Vercel

```bash
npx vercel --prod
```
`.vercelignore` exclut `amies.json`, `photos/` et `scripts/`.
Via GitHub : `.gitignore` exclut `amies.json` et `photos/`. Pense à commit `lettres.json` **et** `souvenirs/`.
