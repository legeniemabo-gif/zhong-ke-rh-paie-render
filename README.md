# ZHONG KE CAOUTCHOU — Plateforme RH, Paie & QHSE

Application complète adaptée à une usine de transformation de caoutchouc en Côte d’Ivoire.

## Architecture

- **Frontend** : Vite, JavaScript, CSS responsive
- **Backend** : Node.js + Express
- **Base de données** : PostgreSQL Neon
- **Hébergement** : Render
- **Code source** : GitHub

Flux recommandé : **GitHub → Render → Neon PostgreSQL**.

## Modules

Page d’accueil, connexion, tableau de bord, personnel, contrats, pointage, congés, paie, prêts et avances, recrutement, formation, discipline, QHSE, visites médicales, EPI, documents RH, rapports, organisation et paramètres.

## Départements

Administration, Usine, Achat et commercial, Maintenance, Garage, Sécurité, Entretien.

## Services

Direction générale, Ressources humaines, Comptabilité, QHSE, Production, Laboratoire, Mécanique industrielle, Électricité, Mécanique générale, Commercial, Achat, Conducteurs, Chauffeurs, Entretien.

## Installation locale

```bash
npm install
cp .env.example .env
```

Renseignez `DATABASE_URL` dans `.env`, puis :

```bash
npm run db:setup
npm run build
npm start
```

Ouvrez `http://localhost:10000`.

Pour travailler avec rechargement automatique :

```bash
npm run dev
```

Le frontend Vite s’ouvre généralement sur `http://localhost:5173` et l’API Express sur `http://localhost:10000`.

## Initialiser Neon

Deux possibilités :

### SQL Editor Neon

1. Exécuter `database/schema.sql`.
2. Exécuter `database/seed.sql`.

### Depuis le terminal

Après avoir configuré `DATABASE_URL` :

```bash
npm run db:setup
```

## Déployer sur Render

### Méthode Blueprint

1. Publiez ce dossier dans un dépôt GitHub privé.
2. Dans Render, choisissez **New → Blueprint**.
3. Sélectionnez le dépôt GitHub.
4. Render détectera `render.yaml`.
5. Renseignez la variable secrète `DATABASE_URL` avec la connexion poolée Neon.
6. Lancez le déploiement.

### Méthode Web Service

- Runtime : Node
- Build Command : `npm ci && npm run build`
- Start Command : `npm start`
- Health Check : `/api/health`

Variables :

```text
DATABASE_URL=postgresql://...-pooler.../neondb?sslmode=require
NODE_ENV=production
JWT_SECRET=une-cle-secrete-longue
PG_POOL_MAX=10
```

## Routes API principales

```text
GET    /api/health
GET    /api/dashboard
GET    /api/organization
GET    /api/employees
GET    /api/employees/:id
POST   /api/employees
PUT    /api/employees/:id
DELETE /api/employees/:id
GET    /api/data/:resource
```

Ressources génériques autorisées : contrats, pointages, congés, périodes de paie, bulletins, prêts, recrutements, candidats, formations, discipline, QHSE, visites médicales, EPI, documents RH et paramètres de paie.

## Sécurité

Ne publiez jamais `.env` ou la valeur réelle de `DATABASE_URL` sur GitHub. Le fichier `.gitignore` les exclut déjà.
