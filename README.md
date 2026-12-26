# Pagewise

[English](#english) · [Français](#français)

## English

Pagewise is a study planner for TCF, DELF, IELTS and SAT. Set an exam date, plan daily practice, record scores by section and track completed sessions. Each exam has its own plan and history. You can export a JSON backup and import it later.

The React interface uses Vite. A Node.js API stores progress in SQLite and checks revision numbers to avoid overwriting edits made in another tab.

### Run locally

Use Node.js 24. Run `npm ci` to install dependencies, then `npm run dev` to start the interface and API together. Run `npm test` for the tests. For production, run `npm run build` followed by `npm start`.

The server defaults to port 3000 and stores its database at `data/progress.sqlite`. Set `PORT` and `DATABASE_PATH` to override these values. Use persistent storage for the database. The included Render Blueprint provisions a paid service with a 1 GB persistent disk.

### Reading scores

TCF sections use a 699-point or 20-point scale. DELF totals four sections out of 100, IELTS rounds the average of four bands, and SAT combines two sections out of 1600. Raw practice results are displayed as percentages. Overall estimates use the latest scaled score for each section.

## Français

Pagewise est un carnet de préparation au TCF, au DELF, à l’IELTS et au SAT. Choisissez une date d’examen, planifiez vos séances, notez vos résultats par épreuve et cochez les séances terminées. Chaque examen conserve son propre planning et son historique. Vous pouvez exporter une sauvegarde au format JSON, puis la réimporter.

L’interface React utilise Vite. Une API Node.js enregistre les données dans SQLite et vérifie les numéros de révision pour éviter qu’une modification écrase celle d’un autre onglet.

### Lancer le projet

Utilisez Node.js 24. Installez les dépendances avec `npm ci`, puis lancez l’interface et l’API avec `npm run dev`. Exécutez les tests avec `npm test`. En production, lancez `npm run build`, puis `npm start`.

Par défaut, le serveur écoute sur le port 3000 et utilise la base `data/progress.sqlite`. Les variables `PORT` et `DATABASE_PATH` permettent de modifier ces valeurs. Prévoyez un stockage persistant pour la base. La configuration Render fournie crée un service payant avec un disque persistant de 1 Go.

### Lire les résultats

Les épreuves du TCF sont notées sur 699 ou sur 20. Le DELF totalise quatre épreuves sur 100, l’IELTS arrondit la moyenne de quatre notes et le SAT combine deux sections sur 1600. Les exercices comptabilisés en bonnes réponses sont affichés en pourcentage. L’estimation globale utilise la dernière note de chaque épreuve sur son barème.

[TCF](https://www.france-education-international.fr/document/manuel-candidat-tcf-en) · [DELF](https://www.france-education-international.fr/en/diplome/delf-tout-public/niveau-b2) · [IELTS](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) · [SAT](https://satsuite.collegeboard.org/scores/what-scores-mean)
