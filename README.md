# Star Code Studio

Star Code Studio permet à une personne sans compétence en code de créer, personnaliser et mettre en ligne un site professionnel en moins de 10 minutes : choisir un modèle, remplir ses informations, voir le résultat en direct, publier. Développé par **Astarté** — pensé pour le Togo et l'Afrique francophone (mobile d'abord, connexions parfois lentes).

## Parcours

```
Accueil → Connexion → Mes projets → Choix du modèle → Éditeur → Publication
```

## Fonctionnalités

- **Galerie de modèles** avec filtre par catégorie et écran « Mes projets » (ouvrir, dupliquer, renommer, supprimer).
- **Éditeur à 6 onglets** : Identité, Apparence, Pages & sections, Contenus, Contact, Référencement.
- **Sauvegarde automatique** (localStorage) : recharger la page ne fait rien perdre. Annuler / rétablir (Ctrl+Z / Ctrl+Y).
- **Liste des champs manquants** avant publication (bloquants signalés).
- **Un seul moteur de rendu** (Handlebars) : l'aperçu, le ZIP et la publication utilisent exactement la même fonction.
- **Modèle Protégé réellement chiffré** : AES-GCM 256 + PBKDF2 (150 000 itérations), déchiffrement local dans le navigateur du visiteur ; le code source publié ne contient ni contenu ni mot de passe.
- **Formulaires sans clé d'API** : les sites générés envoient à `POST /api/forms/:siteId` (validation, piège à robots, limite de débit, enregistrement `data/submissions.jsonl`, e-mail SMTP optionnel).
- **Publication GitHub côté serveur** (`POST /api/publish`) : création ou mise à jour du dépôt + GitHub Pages ; le token n'est ni stocké ni intégré au site.
- **Assistant IA** : `/api/assistant`, modèle réglable par `GEMINI_MODEL`.
- **Qualité visuelle** : contraste vérifié automatiquement (WCAG), navigation clavier, respect de `prefers-reduced-motion`, affichage correct dès 320 px, pages générées < 300 Ko hors images.

## Modèles disponibles

| Identifiant | Nom | Pages |
|---|---|---|
| `ressources` | Standard | Accueil |
| `ressources-protege` | Protégé (contenu chiffré) | Accueil |
| `universal-three` | Universel 3 pages | Accueil, Contact, Inscription |

Chaque site inclut automatiquement des pages légales (`conditions.html`, `confidentialite.html`) avec consentement et suppression des données sur demande.

## Arborescence

```
starcodestudio/
├── server.ts                  # Express : preview, assistant, forms, publish
├── src/
│   ├── pages/                 # Landing, Signup, Customization (éditeur)
│   ├── editor/                # un onglet par panneau, PreviewModal, projets locaux
│   ├── engine/                # render, markdown, media, theme, encrypt, export, validators
│   ├── templates/
│   │   ├── layouts/           # base.hbs
│   │   ├── partials/          # header.hbs, footer.hbs
│   │   ├── sections/          # un fichier .hbs par section
│   │   ├── assets/            # style.css, site.js (une seule fois pour tous les sites)
│   │   └── manifest.ts        # déclaration des modèles
│   ├── components/            # GalaxyBackground, PolarisAssistant
│   └── types.ts
├── tests/                     # vitest : rendu des 3 modèles, XSS, ZIP, chiffrement
├── .env.example
└── README.md
```

## Démarrage

```bash
npm install
cp .env.example .env      # renseigner GEMINI_API_KEY si l'assistant est utilisé
npm run dev               # http://localhost:3000
```

### Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur Express + Vite en développement |
| `npm run build` | Build client (vite) + serveur (esbuild) |
| `npm start` | Serveur de production |
| `npm run lint` | `tsc --noEmit` — aucune erreur attendue |
| `npm test` | Tests du moteur (vitest) |

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `GEMINI_API_KEY` | Assistant IA |
| `GEMINI_MODEL` | Nom du modèle (défaut `gemini-2.5-flash`) |
| `PORT` | Port du serveur (défaut 3000) |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` / `NOTIFY_EMAIL` | Notification e-mail des formulaires (optionnel : sans SMTP, les messages restent enregistrés) |

## API

| Route | Rôle |
|---|---|
| `GET /api/health` | État du serveur |
| `POST /api/preview` + `GET /api/preview/:id/*` | Aperçu temporaire (pages + assets), TTL 30 min |
| `POST /api/assistant` | Assistant IA |
| `POST /api/forms/:siteId` | Réception des formulaires des sites générés |
| `POST /api/publish` | Publication GitHub Pages (création **et mise à jour** du site) |

## Règles du moteur (sécurité)

- `{{ }}` échappe automatiquement le texte ; `{{{ }}}` est réservé au HTML produit par notre Markdown nettoyé, au HTML de média construit par le moteur et au script de portail protégé.
- Les liens n'acceptent que `https:`, `mailto:`, `tel:` et les ancres internes.
- Aucune clé d'API ne figure dans les sites générés ; les secrets restent côté serveur.

## Feuille de route

Phases livrées : 1 (correctifs), 2 (moteur + 3 modèles), 3 (éditeur). Restantes : base de données (Supabase) pour les comptes multi-appareils, OAuth GitHub (à la place du token collé), les 7 nouveaux modèles du catalogue, nom de domaine personnalisé.

> Remarque : la sauvegarde automatique est locale (navigateur). La synchronisation inter-appareils passe par la phase 4 (comptes + base de données).
