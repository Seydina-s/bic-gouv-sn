# Reprise — Bic Gouv SN

**Mis à jour** : 23/12/2026 vers 15 h 20 · **Mode** : standard · **main** : OPS-04 (#467, déployé le 23/12 à 15 h 13), après SEC-01 (#468). Historique : `HISTORIQUE.md` (à ne lire que pour un besoin précis). Méthode : skill `session-rotation`.

## État
- Services locaux (`bash /c/Users/HP/bgs-ops/services.sh` relance ce qui est tombé, et la tâche Windows « BGS watchdog » le fait toutes les 10 minutes) : API 3100, console 3001, surveillance des sites, filtre public 3200 + tunnel ngrok, boucle des voix. L'ordinateur se met en veille (rien ne tourne alors).
- **23/12 : deuxième panne de collecte, du 23/11 au 23/12** (ERREURS.md, 23/12) : après un redémarrage, le numéro de processus inscrit dans `.data/news.json.watch.lock` (4084) appartenait à vMix ; chaque relance refusait de démarrer. Verrou retiré à la main, surveillance relancée à 13 h 04 ; passage complet à 13 h 55, 0 échec ; articles des 22 et 23/12 dans l'app ; `watchdog.log` : « collection back ».
- **OPS-04 en service (#467, déployé le 23/12 à 15 h 13)** : battement de cœur du verrou (`services/ingestion/src/lib/single-instance.ts`) ; vérifié en vrai : `.data/news.json.watch.lock` réécrit à 15 h 13 min 27 s puis 15 h 15 min 27 s ; passage de collecte sans échec.
- **SEC-01 fusionné (#468)** : audit des dépendances à zéro faille haute ou critique, sans exception nouvelle (pnpm 12.30.1, versions forcées, css-select 7 sous react-native-svg ; decisions.md 23/12).
- **Clé Anthropic refusée depuis le 23/12 à 13 h 42 (OPS-05, point 75)** : « 401 invalid x-api-key » dans `api.log` (assistant `unavailable`, vérifié par `POST /v1/assistant/answers`) et `watch.log` (traductions en et wo des nouveaux articles). Elle marchait encore le 23/11. L'utilisateur seul la remplace ; ensuite redémarrer l'API et la surveillance, vraie question de contrôle.
- **Chien de garde (hors dépôt, `C:\Users\HP\bgs-ops`)** : alerte répétée toutes les 24 heures tant que la collecte est arrêtée, par avertissement Windows **et e-mail** (`alert-mail.ps1`, OPS-03, canal choisi par l'utilisateur le 23/12), e-mail « la collecte a repris » ; résultat de chaque envoi noté dans `logs/watchdog.log`. Essayé sur une copie isolée avec un faux état (4 cas conformes). Réglages : `bgs-ops/alert-mail.env`, **rempli par l'utilisateur seul, jamais lu** (mode d'emploi dans `bgs-ops/README.md`). Tant qu'il manque : « mail not configured » au journal.
- **Serveur des voix (`95.216.167.95`) : abonnement expiré** (l'utilisateur, 23/12, non renouvelé). Son adresse répond avec une autre identité SSH (« REMOTE HOST IDENTIFICATION HAS CHANGED ») : **ne jamais accepter la nouvelle clé ni modifier `known_hosts`** ; la connexion échoue avant toute authentification. La boucle des voix est relancée toutes les 10 minutes par le chien de garde et échoue aussitôt (bruit attendu, VOX-12).
- Notifications : un abonné (l'iPhone de l'utilisateur), dernière inscription le 21/12 ; aucun retrait anormal depuis PUSH-07.
- iPhone : version TestFlight (canal `preview`), à recompiler avant son expiration vers le **13/01/2027**.
- Modèle universel `C:\Users\HP\Desktop\CLAUDE-MODELE-PROJET.md` en 3.29 (23/12) ; `~/.claude/ERREURS-GLOBALES.md` à jour.

## En cours
- Rien d'entamé.

## Prochaines étapes (dans l'ordre)
1. Dès que l'utilisateur a remplacé la clé Anthropic (point 75) : taskkill du processus qui écoute sur 3100 et de la surveillance, `services.sh`, question « dernier Conseil des ministres » → `answered`, plus de 401 dans `watch.log` au passage de traduction suivant ; OPS-05 ✅.
2. Dès que l'utilisateur dit avoir rempli `alert-mail.env` : `powershell -NoProfile -ExecutionPolicy Bypass -File C:/Users/HP/bgs-ops/alert-mail.ps1 -Subject "Bic Gouv SN : essai" -Body "Essai de l'alerte."` → « mail sent », réception confirmée ; puis OPS-03 ✅.
3. **BRAND-01** : nouvelle icône de l'app à partir du logo que l'utilisateur fournira : le redessiner en vectoriel avec sa police d'origine (l'identifier, montrer une comparaison avant), puis toutes les déclinaisons (iOS, Android adaptative, magasins).
4. Suite de l'audit (plan à proposer d'abord) : finitions UI/UX ; erreurs avalées de l'app, visibles quand Sentry aura sa clé.
5. Avant pnpm 13 : déplacer `auditConfig.ignoreGhsas` vers `audit.ignore` dans `pnpm-workspace.yaml` (avertissement de pnpm 12.30).

## Attend l'utilisateur (`.claude/session/A-FAIRE-UTILISATEUR.md`)
- **Remplacer la clé Anthropic** dans `apps/api/.env.local` de la copie servie (point 75), puis prévenir.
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
23/12 après-midi : SEC-01 `verify.sh` vert puis CI verte (#468) ; #467 CI verte après fusion de main, déployée ; API 200, console 307, verrou rafraîchi toutes les 2 minutes au plus, collecte sans échec ; assistant `unavailable` (401 Anthropic). Matin : panne de collecte réparée, tests du verrou 6/6, chien de garde essayé sur copie isolée.

<!-- fin de la reprise -->
