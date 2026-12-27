# SafeMama.AI - Frontend Web (`safemama-web`)

Interface web responsive **Angular 22** de la plateforme **SafeMama.AI** (suivi organisationnel de la grossesse, rappels SMS/vocaux, conseils éducatifs validés et orientation CSPS au Burkina Faso).

> **Important :** la plateforme a une vocation strictement organisationnelle et éducative (aucun diagnostic ni prescription médicale).

---

## 1. Démarrage rapide en local

### Prérequis
- Node.js 22+ (ou 24 LTS) et npm
- Backend `safemama-api` démarré sur `http://localhost:8080` (profil `dev`, PostgreSQL via Docker)

### Commandes
```bash
npm install
npm start
```

L'application est disponible sur **http://localhost:4200**.

### Compte administrateur de test (`dev` backend)
- **Identifiant :** `+22670000001` (ou `70000001`)
- **Mot de passe :** `Admin@2026!`

### Build de production & Tests
```bash
npm run build
npm test -- --watch=false
```

---

## 2. Architecture modulaire (zéro conflit Git)

```text
src/
├── environments/                 # apiBaseUrl (dev: http://localhost:8080, prod: '')
├── styles/
│   ├── _tokens.scss              # Design tokens SafeMama (couleurs AA, typo, rayons, bande 3 couleurs)
│   └── _components.scss          # Boutons, champs, tableaux, alertes, accessibilité WCAG AA
└── app/
    ├── core/                     # AuthService (Signals), ToastService, jwtInterceptor, guards (auth/role/guest)
    ├── shared/
    │   ├── layout/               # DesktopLayout (Admin/Agent), WebLayout (Patiente/ASC), Footer (112)
    │   └── components/           # StatusBadge, KpiStatCard, ToastContainer
    └── features/
        ├── auth/                 # 02-00 Accueil, 02-01/02-02 Connexion, 02-03 Changement MDP
        ├── admin/                # ZONGO Abdrafith : 06-01 à 06-06
        ├── communications/       # ZONGO Abdrafith : 05-07 (partagé Admin + Agent)
        ├── asc/                  # ZONGO Abdrafith : 04-01 à 04-03 (lecture seule conseils)
        ├── patiente/             # ZONGO Noufou    : 03-01 à 03-09
        └── agent/                # ZONGO Noufou    : 05-01 à 05-06
```

---

## 3. Rappel des routes API Backend (`safemama-api`)

| Module | Préfixe API | Rôles autorisés |
|---|---|---|
| Module 1 - Auth & Admin | `/api/v1/auth/*`, `/api/v1/admin/*` | Public (login), Authentifié, `ADMIN` |
| Module 2 - Patientes & Suivi | `/api/patientes/*`, `/api/suivi/*` *(sans `/v1`)* | `AGENT_SANTE` |
| Module 3 - Rendez-vous, Vaccins, ASC | `/api/v1/module3/*` | `ADMIN`, `AGENT_SANTE`, `ASC` |
| Module 4 - Communications & Rappels | `/api/v1/communications/*`, `/api/v1/admin/communications/*` | `ADMIN`, `AGENT_SANTE` |
| Module 5 - Chatbot RAG & Conseils | `/api/v1/chatbot/*`, `/api/v1/conseils-educatifs/*` | Authentifié / selon action |

---

## 4. Workflow Git

- Ne jamais travailler directement sur `main`.
- Créer sa branche depuis `main` à jour :
  - `feature/front-admin-asc-comms` (ZONGO Abdrafith)
  - `feature/front-patiente-agent` (ZONGO Noufou)
- Vérifier `npm run build` avant d'ouvrir une Pull Request vers `main`.
