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

## Ce que fait le site

- **Intro** : « Bienvenue dans la chambre d'Emma », chargement avec le chat qui tourne, puis les rideaux s'ouvrent.
- **Chambre vivante** : guirlandes qui scintillent, bougies, vapeur des tasses, neige à la fenêtre, chat qui dort, léger effet 3D à la souris.
- **7 surprises cachées** : le chat (qui a faim !), les deux lampes (mode tamisé), le calendrier, le miroir, la fenêtre et le sapin.
- **Son** (bouton 🔊 en haut à droite) : boîte à musique « Auld Lang Syne » (air traditionnel, domaine public) et bruitages, tout est synthétisé dans le navigateur.
- **Carnet** : code à 4 chiffres → **fiche de l'amie** façon jeu de simulation (traits, aspiration, humeur, jauges) → Oui/Non → BONNE ANNÉE → souvenirs, lettre qui s'écrit à la main, chanson, vocal → **vœu à gratter**.
- **Notifications** façon jeu (objectifs, surprises trouvées, relation débloquée).
- **Tableau des lettres ouvertes** : dès qu'une amie ouvre sa lettre, son polaroid s'épingle sur le panneau en liège de la chambre (cliquable pour voir qui a ouvert et quand). Il faut brancher la base de données (étape 5) ; sinon le tableau reste simplement caché.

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
  "photos": ["photos/marie/1.jpg", "photos/marie/2.jpg"],
  "vocal": "vocaux/marie.m4a",
  "traits": ["😂 Fou rire contagieux", "💛 Cœur en or", "⏰ Jamais à l'heure"],
  "aspiration": "✈️ Voyager au moins une fois",
  "humeur": "✨ D'humeur festive",
  "jauges": { "Fou rire": 96, "Besoin de câlins": 88, "Énergie pour l'année": 92 },
  "relation": "Amitié légendaire 💖"
}
```
- **message** : `\n\n` = nouveau paragraphe.
- **voeu** : laisse `""` pour utiliser `voeu_par_defaut`.
- **chanson** : lien YouTube ou Spotify (il s'affiche directement dans le lecteur). Laisse tout vide pour masquer la cassette.
- **photos** : mets-les dans `photos/<prénom>/`. Liste vide = l'appareil photo est masqué. Formats .jpg/.png/.webp ; **compresse-les** (~1200 px de large, < 500 Ko), sinon le chargement sera lent.
- **vocal** : un message audio (.m4a, .mp3…) rangé dans `vocaux/`. Laisse `""` pour masquer la cassette. 1-2 min suffisent.
- **traits / aspiration / humeur / jauges / relation** : la fiche de l'amie. Si tu les laisses vides, le script pioche des idées et les écrit dans `amies.json` : il ne reste qu'à les modifier. La jauge « Amitié avec Emmanuela » (le nom de `signature`) est toujours au MAX.
- **code** : 4 chiffres. Supprime la ligne pour en générer un nouveau.
- **objet** (un par amie) : `etoile`, `platine`, `enveloppe`, `chocolat`, `cadeau-rouge`, `cadeau-rose`, `cadeau-vert`, `cadeau-dore`, `carnet`, `boule-neige`, `ourson`, `bougies`, `chaussons`, `polaroid`

**Mot secret** : `"mot_secret"` (en haut du fichier) est le petit mot qui apparaît sur un post-it collé au miroir quand une amie a trouvé les 7 surprises de la chambre. Laisse `""` pour le désactiver.

**Optionnel, compte à rebours :** `"ouverture": "2027-01-01T00:00:00-05:00"` (`-05:00` = Ottawa, `+00:00` = Abidjan).

## 2. Chiffrer

```bash
node scripts/chiffrer.mjs https://TON-SITE.vercel.app
```
Avec l'adresse de ton site en argument, le script règle aussi l'aperçu WhatsApp (`og.jpg`).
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
`.vercelignore` exclut `amies.json`, `photos/`, `vocaux/` et `scripts/`.
Via GitHub : `.gitignore` exclut `amies.json`, `photos/` et `vocaux/`. Pense à commit `lettres.json` **et** `souvenirs/`.

## 5. Brancher le tableau des lettres ouvertes (gratuit, 2 minutes)

1. Sur vercel.com, ouvre ton projet → onglet **Storage** → **Create Database** (ou « Browse Marketplace »).
2. Choisis **Upstash** → **Redis**, offre **Free**, et connecte-la à ton projet.
3. Vercel ajoute tout seul les variables `KV_REST_API_URL` et `KV_REST_API_TOKEN` (ou `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`, les deux marchent).
4. Redéploie : `npx vercel --prod`.

Pour vérifier : ouvre `https://ton-site.vercel.app/api/vues`, tu dois voir `{"vues":{}}`.
Pour remettre le tableau à zéro après tes tests : dans la console Upstash, supprime la clé `lettres:vues`.

> ⚠️ Fais tes propres tests **avant** de brancher la base, ou remets-la à zéro ensuite, sinon ton test comptera comme une lettre ouverte.

