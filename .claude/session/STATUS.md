# Reprise — Bic Gouv SN

**Mis à jour** : 23/12/2026 vers 14 h · **Mode** : standard · **main** : OPS-02 (#461, 21/11). **PR #467 ouverte, non fusionnée** (bloquée par l'audit des dépendances, voir « En cours »). Historique : `HISTORIQUE.md` (à ne lire que pour un besoin précis). Méthode : skill `session-rotation`.

## État
- Services locaux (`bash /c/Users/HP/bgs-ops/services.sh` relance ce qui est tombé, et la tâche Windows « BGS watchdog » le fait toutes les 10 minutes) : API 3100, console 3001, surveillance des sites, filtre public 3200 + tunnel ngrok, boucle des voix. L'ordinateur se met en veille (rien ne tourne alors).
- **23/12 : deuxième panne de collecte, du 23/11 au 23/12** (ERREURS.md, 23/12) : après un redémarrage, le numéro de processus inscrit dans `.data/news.json.watch.lock` (4084) appartenait à vMix ; chaque relance refusait de démarrer. Verrou retiré à la main, surveillance relancée à 13 h 04 ; passage complet à 13 h 55, 0 échec ; articles des 22 et 23/12 dans l'app ; `watchdog.log` : « collection back ».
- **Correctif OPS-04 (PR #467, branche `fix/watch-lock-after-reboot`, copie `-w2`)** : battement de cœur du verrou (`services/ingestion/src/lib/single-instance.ts`, rafraîchi chaque minute, repris après 15 minutes) ; `verify.sh` vert ; CI verte sauf « Secrets and dependencies ». **Pas encore en service** : la surveillance tourne avec l'ancien code jusqu'au `deploy.sh` après la fusion.
- **Chien de garde (hors dépôt, `C:\Users\HP\bgs-ops`)** : alerte répétée toutes les 24 heures tant que la collecte est arrêtée, par avertissement Windows **et e-mail** (`alert-mail.ps1`, OPS-03, canal choisi par l'utilisateur le 23/12), e-mail « la collecte a repris » ; résultat de chaque envoi noté dans `logs/watchdog.log`. Essayé sur une copie isolée avec un faux état (4 cas conformes). Réglages : `bgs-ops/alert-mail.env`, **rempli par l'utilisateur seul, jamais lu** (mode d'emploi dans `bgs-ops/README.md`). Tant qu'il manque : « mail not configured » au journal.
- **Serveur des voix (`95.216.167.95`) : abonnement expiré** (l'utilisateur, 23/12, non renouvelé). Son adresse répond avec une autre identité SSH (« REMOTE HOST IDENTIFICATION HAS CHANGED ») : **ne jamais accepter la nouvelle clé ni modifier `known_hosts`** ; la connexion échoue avant toute authentification. La boucle des voix est relancée toutes les 10 minutes par le chien de garde et échoue aussitôt (bruit attendu, VOX-12).
- Notifications : un abonné (l'iPhone de l'utilisateur), dernière inscription le 21/12 ; aucun retrait anormal depuis PUSH-07.
- iPhone : version TestFlight (canal `preview`), à recompiler avant son expiration vers le **13/01/2027**.
- Modèle universel `C:\Users\HP\Desktop\CLAUDE-MODELE-PROJET.md` en 3.29 (23/12) ; `~/.claude/ERREURS-GLOBALES.md` à jour.

## En cours
- **PR #467 bloquée** : l'audit `pnpm audit --audit-level high` de la CI trouve 3 failles critiques et 9 hautes publiées depuis le 21/11 : `cross-spawn` (≥ 7.1.1, via eslint), `vite` (≥ 8.3.7, via vitest), `pnpm` (≥ 12.10.0, `packageManager`), `ws` (≥ 8.23.0 via jsdom, ≥ 7.5.14 via react-devtools-core), `plist` (≥ 5.0.1), `parse5` (≥ 8.1.1), `domutils` (≥ 4.1.0). Toute PR est bloquée tant que main ne les corrige pas (tâche SEC-01 du backlog).

## Prochaines étapes (dans l'ordre)
1. **SEC-01** : dans la copie `-w4`, branche `chore/audit-1223` depuis `origin/main` : monter les dépendances directes ou forcer les versions corrigées (`pnpm.overrides`, comme fast-uri et ip-address le 03/11), `pnpm audit --audit-level high` à 0, `verify.sh`, livrer (skill `livraison`), decisions.md pour toute faille acceptée. Puis `gh pr update-branch 467` et relancer la fusion de #467 (`bash /c/Users/HP/bgs-ops/merge-queue.sh 467` ou `ship.sh`).
2. Après la fusion de #467 : `deploy.sh`, puis vérifier que la surveillance écrit son verrou et le rafraîchit (date de `.data/news.json.watch.lock` de moins de 2 minutes).
3. Dès que l'utilisateur dit avoir rempli `alert-mail.env` : `powershell -NoProfile -ExecutionPolicy Bypass -File C:/Users/HP/bgs-ops/alert-mail.ps1 -Subject "Bic Gouv SN : essai" -Body "Essai de l'alerte."` → « mail sent », réception confirmée par l'utilisateur ; puis OPS-03 ✅.
4. **BRAND-01** : nouvelle icône de l'app (téléphone, App Store, Google Play) à partir du logo que l'utilisateur va fournir (qualité moyenne) : le redessiner en vectoriel, net à toutes les tailles, avec sa police d'origine (l'identifier et montrer une comparaison avant de redessiner) ; puis toutes les déclinaisons (iOS, Android adaptative, magasins).
5. Suite de l'audit (plan à proposer d'abord) : finitions UI/UX ; erreurs avalées de l'app, visibles quand Sentry aura sa clé.

## Attend l'utilisateur (`.claude/session/A-FAIRE-UTILISATEUR.md`)
- Créer un mot de passe d'application Google, puis remplir `C:\Users\HP\bgs-ops\alert-mail.env` (`SMTP_USER`, `SMTP_PASSWORD`, `ALERT_TO`) ; prévenir pour l'e-mail d'essai.
- Envoyer le logo (meilleure résolution, nom de la police s'il le connaît).
- Renouveler le serveur des voix (ensuite : empreinte SSH comparée avec la console de l'hébergeur, état des modèles vérifié, VOX-12).
- Point 70 en pause : hébergement des médias.

## Points d'attention
- Tout texte visible par l'utilisateur en français ; commits et PR sans aucune mention de Claude (CLAUDE.md §15).
- Ne jamais lire `.env*` (sauf `.env.example`), `alert-mail.env`, `.data/admin/**`, clés, `*.p8`. Tester une clé par la route qui l'utilise + journal. Le dossier Téléchargements n'est jamais touché.
- Jamais d'écriture dans la copie servie `C:\bic-gouv-sn` ; scripts jetables dans le dossier temporaire de la session. Relire `git diff --cached --name-only` avant chaque commit.
- Une seule suite complète à la fois sur la machine. Supprimer `apps/admin/.next` d'une copie avant `verify.sh`.
- Deux livraisons qui ajoutent une ligne en fin de `backlog.md` entrent en conflit : écrire au backlog après la fusion de l'autre (SEC-01 puis #467 : `git merge origin/main` dans `-w2` si conflit).
- `deploy.sh` arrête la boucle des voix ; jamais `services.sh` ni `deploy.sh` dans un tube. Un 307 vers `/fr/…` sur 3100 = autre projet de l'utilisateur : ne pas l'arrêter.
- Surveiller un journal : relire le nombre de lignes en boucle (`grep -ac "" fichier`), pas `tail -F`. Le journal de `ship.sh` est dans le fichier de sortie donné, celui de la fusion dans `bgs-ops/logs/merge-<n>.log`.
- Journal d'un job GitHub : `gh api repos/Seydina-s/bic-gouv-sn/actions/jobs/<id>/logs` contient des séquences d'échappement : rejouer plutôt le contrôle en local (`pnpm audit --audit-level high`).

## Repères
- Démarrer : `bash /c/Users/HP/bgs-ops/services.sh` · scripts : `C:\Users\HP\bgs-ops\README.md` · livrer : skill `livraison` · tâches ouvertes : `pnpm backlog:open`.
- Carte du code : `node ~/.claude/skills/session-rotation/scripts/map.mjs . --focus <dossier>`.
- État de la collecte : `curl -s localhost:3100/v1/status/ingestion` (`report.checkedAt`) ; derniers articles : `/v1/news?limit=3`.

## Dernière vérification
23/12 : `verify.sh` complet vert sur `-w2` (installation, lint, types, format, tests avec couverture) ; tests du verrou 6/6 (dont la reproduction de la panne) ; CI de #467 verte sauf l'audit des dépendances (12 failles hautes/critiques, rejouées en local) ; collecte : passage à 13 h 55 sans échec ; chien de garde essayé sur copie isolée.

<!-- fin de la reprise -->
