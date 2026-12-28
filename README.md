# DigiClasse v2 — Phases 1 à 4 (fondation, classes, cours, séances live)

Plateforme pour élèves du primaire, enseignants et parents (Tunisie).
NestJS + React + PostgreSQL, tout dans Docker. Arabe par défaut, bouton FR.

## Démarrage

```bash
cp .env.example .env      # Windows : copy .env.example .env
# éditez .env et changez JWT_SECRET
docker compose up --build -V
```

- Application : http://localhost:5173
- API : http://localhost:3000/api (santé : /api/health)

## Règles des comptes

- Inscription publique par email : **enseignant** ou **parent** uniquement (connexion directe après inscription).
- Le **parent** crée les comptes de ses enfants (nom d'utilisateur + mot de passe, sans email) depuis son espace.
- Connexion : email **ou** nom d'utilisateur.
- Redirection selon le rôle : `/teacher`, `/parent`, `/student`. Une page d'un autre rôle renvoie vers son propre espace.

## Scénario de test

1. Créer un compte Parent → arrivée sur `/parent`.
2. Ajouter un enfant (ex. `sami`, mot de passe `123456`).
3. Déconnexion (le bouton marche) → connexion avec `sami` → arrivée sur `/student`.
4. Créer un compte Enseignant → `/teacher`.
5. Basculer AR/FR : texte et sens d'écriture changent.
6. Redémarrer les conteneurs : les comptes sont toujours là (PostgreSQL).

## Phase 2 : niveaux et classes

- Chaque élève a un **niveau** (1re à 6e année primaire), choisi à sa création et modifiable par le parent (en changeant de niveau, l'élève quitte les classes d'un autre niveau).
- L'enseignant crée des **classes privées** (nom + niveau) ; chaque classe a un **code d'invitation** (régénérable).
- L'élève (ou son parent) rejoint avec le code : le niveau de la classe doit correspondre à celui de l'élève.
- L'enseignant peut aussi **créer directement le compte d'un élève** dans sa classe, et retirer un élève.
- Le parent voit les classes de chacun de ses enfants.

Scénario : enseignant crée « Maths 5e » (niveau 5) → parent crée un enfant de niveau 5 → l'enfant (ou le parent) saisit le code → l'enseignant voit l'élève dans la classe.

## Phase 4 : séances live (Jitsi)

- L'enseignant planifie une séance (titre, niveau, gratuite ou premium, date facultative), puis la **démarre** et la **termine**.
- Les élèves du bon niveau la voient dans leur page ; le bouton « Rejoindre » apparaît quand elle est en direct. Gratuite : tout le niveau. Premium : élèves inscrits chez cet enseignant.
- Le nom de la salle est imprévisible et n'est jamais affiché : il n'est donné qu'avec un jeton d'accès, après vérification des droits.

Deux modes (variable `JITSI_MODE` dans `.env`) :
- `link` (par défaut) : ouvre un lien meet.jit.si dans un nouvel onglet. Pratique pour tester sans compte, mais peu contrôlé (n'importe qui ayant le lien peut entrer, et meet.jit.si peut demander à l'enseignant de se connecter).
- `jaas` (recommandé) : salle **intégrée** dans la page via Jitsi as a Service (8x8, offre gratuite). Le serveur signe un JWT : seul l'enseignant est modérateur, le jeton ne vaut que pour la salle de la séance. Étapes : créer un compte sur https://jaas.8x8.vc, créer une clé API (télécharger la clé privée `.pk`), puis dans `.env` :
  - `JITSI_MODE=jaas`
  - `JAAS_APP_ID=` (identifiant `vpaas-magic-cookie-...`)
  - `JAAS_KEY_ID=` (identifiant de la clé)
  - `JAAS_PRIVATE_KEY_B64=` : la clé privée encodée en base64 sur une ligne. Windows PowerShell : `[Convert]::ToBase64String([IO.File]::ReadAllBytes("cle.pk"))` ; Linux/Mac : `base64 -w0 cle.pk`.

Les enregistrements ne sont pas gérés ici : l'enseignant peut mettre en ligne une vidéo comme un **cours** (Phase 3).

## Structure

- `backend/src/auth` : inscription, connexion, JWT, guards (global : tout est protégé sauf `@Public()`).
- `backend/src/classrooms` : classes, inscriptions, comptes élèves créés par l'enseignant.
- `backend/src/courses` : cours, fichiers, stockage (`backend/src/storage`).
- `backend/src/live` : séances live, jeton Jitsi.
- `backend/src/users` : utilisateurs, liens parent-enfant.
- `backend/src/migrations` : schéma SQL versionné (`synchronize` désactivé).
- `frontend/src/i18n` : traductions ar/fr. Le backend renvoie des **codes** d'erreur, traduits côté front.

## Suite prévue

Gamification (points, score, avatar, boutique, jeux).
