# Frontier Mining Ω in HARNESS

 [Français](#français)

The local workbench prepares a private Frontier Capture handoff from an admitted HARNESS Construction Workshop mission and an original native Jobs agreement. The agreement binds the sponsor, contributor, reviewer, arbiter, reward class, maximum funded amount, expiry, rights and verification policy. Sovereign funding, settlement and external acceptance have their own evidence.

## Prepare a handoff

1. Launch HARNESS from this product or its qualified archive. The connector prints its exact loopback address.

   ```sh
   python3 -B launch.py --workspace /absolute/private/workspace
   ```

2. Open the Construction Workshop. Complete a mission under your authorized local route, or reopen a current mission that passed its final checks. Select **Prepare Frontier Capture** in its action row. Changing the loaded code or revoking reuse makes the old evidence ineligible for this route.
3. Review the recorded checks, evidence Graph, visible cost uncertainty and predecessor. Choose the original agreement JSON and one checked artifact. Optional SHA-256 digests refer to privately kept cost, attribution and disclosure records. A Successor reward also requires a native dependency, a current HARNESS predecessor with fresh cases and a comparative result digest.
4. Choose **Prepare private packet**. Review the agreement's parties, amount, expiry and evidence identifiers. Save the private packet for authorized review and native operation preparation. Keep its disclosure salt and the underlying materials in controlled storage.
5. From the HARNESS product directory, use the Python environment with the verified SOVEREIGN Ω RC.12 release installed. Prepare the submission against an independently retained checkpoint. Give the resulting unsigned native intent to the worker's wallet for review.

   ```sh
   python -m bridge.frontier_capture_native \
     /absolute/valueless/native-history /absolute/private/FRONTIER-CAPTURE-PRIVATE.json \
     --head /absolute/independent/native-head.json > unsigned-submission.json
   ```

HARNESS accepts the original `native-jobs-v1` and `native-jobs-sponsor-bound-v1` agreements. For sponsor-bound agreements the packet and wallet proposal name the same `@fc.` Job. SOVEREIGN verifies the chain, the funded terms and the private evidence commitments before preparing the unsigned intent. The browser accepts positive exact integers within its safe range. The independently retained checkpoint supplies the chain identity and current funded obligation.

Keep parties, ownership, possible rewards and actual settled balances tied to their records. The technical qualification covers the recorded local cases. A reviewer needs access to the authorized underlying records and enough evidence to assess complete costs and external acceptance.

## Reproduce and retain

The Construction Workshop can export its actual instrument and proof for authorized review. A handoff from a checked instrument includes an existing Flywheel retention record tied to its checked artifact, current source identity, local Graph, costs and predecessor. The record can be stored and retrieved with `flywheel.retention.store` and `flywheel.retention.retrieve` from the FRONTIER repository. The `source_root` for retrieval is the matching private HARNESS workspace. Keep typed applicability and check fresh inputs when creating a successor through the Workshop's existing **Successor Engine**. The comparative result and the rights for reuse remain separately reviewable.

To recheck from an exact source checkout, run from this product directory with Python 3.10 or later.

```sh
python -B -m unittest discover -s tests -p 'test_frontier_capture.py' -v
python -B scripts/qualify_frontier_capture_browser.py \
  --browser /path/to/chromium --output /absolute/new/qualification-directory \
  --sovereign-source /absolute/qualified/CRYPTOGENESIS
```

The browser replay uses Playwright with the supplied Chromium executable. It exercises the original route in desktop English and the sponsor-bound route in mobile French, downloads both packets and checks the native commitments against the supplied SOVEREIGN implementation.

### Qualify the five applications on TEST

Use the [verified RC.12 release](https://github.com/MontrealAI/CRYPTOGENESIS/releases/tag/sovereign-testnet-v0.1.0-rc.12) from its Python environment, Node.js 24, and the candidate sources from [AGI-Alpha-Agent-v0 #5033](https://github.com/MontrealAI/AGI-Alpha-Agent-v0/pull/5033), [AGIJobsv0 #4037](https://github.com/MontrealAI/AGIJobsv0/pull/4037), [AGI-Fleet-Linux #68](https://github.com/MontrealAI/AGI-Fleet-Linux/pull/68) and [AGIJobManager #1628](https://github.com/MontrealAI/AGIJobManager/pull/1628). Run from this product directory.

```sh
python -B scripts/qualify_sovereign_ecosystem.py \
  --alpha /absolute/AGI-Alpha-Agent-v0 --jobs /absolute/AGIJobsv0 \
  --fleet /absolute/AGI-Fleet-Linux --manager /absolute/AGIJobManager \
  --output /absolute/new-test-evidence
```

The trial commissions and settles a HARNESS instrument on a fresh local TEST history. Two buyers buy and exercise operating rights. Each sale funds the escrow for a fresh catalog Job compiled by AGIJobsv0 and bound to the work order by AGIJobManager. Alpha carries out the catalog work and Fleet recomputes the evidence before the native reviewer and sponsor accept it. Keyless replay checks the asset owner, operating rights and settled balances. The output contains certified TEST history and a reconciliation report. The author-supplied instrument and the direct control produce identical inputs for catalog reconciliation. The fixture uses one administrator and tests no external demand, complete costs or compounding advantage.

For a new RC.13 agreement, install the [official RC.13 wheel](https://github.com/MontrealAI/CRYPTOGENESIS/releases/tag/sovereign-testnet-v0.1.0-rc.13) with SHA-256 `546d503338fc85fbc708fac860fb5c3200ec84e320d9cd40a20f8e56439eb5de`. On Debian 13, install OpenSSL 3.5 or later, `libsodium23` for Ed25519 key validation, `libseccomp2` and Python `wasmtime==51.0.0`. Use a Manager with RC.13 foundation verification and a qualified Jobs work-order package. Give the operator both `--foundation-release rc13` and `--trusted-source 8aa36391db8cadd0fc80e74527261f6de66e31f9` in addition to the paths above. The RC.13 commands authenticate the installed wallet files before importing native modules and disable CPython cache reads and writes for those imports. The commissioned instrument and both licence-funded successors bind to the selected source. The private output directory retains `harness-certificate.json`. Keep its synthetic evidence and disclosure salt with the authorized verifier. `--foundation-release rc12` and the original command preserve the historical agreement source and receipt format.

Use a separately retained final checkpoint to verify the three settlements and conserved supply from the signed history. The fixture uses one administrator and valueless TEST units.

```sh
python -B scripts/verify_sovereign_ecosystem.py /absolute/new/test-evidence \
  --manager /absolute/AGIJobManager --head /absolute/retained/final-head.json \
  --trusted-source 8aa36391db8cadd0fc80e74527261f6de66e31f9
```

## Français

L’atelier local prépare un dossier Frontier Capture à partir d’une mission admise dans l’atelier de construction HARNESS et d’un accord original des tâches natives. L’accord engage le commanditaire, le contributeur, le réviseur, l’arbitre, la catégorie de récompense, le montant maximal, l’échéance, les droits et la politique de vérification. Le financement et le règlement souverains ainsi que l’acceptation externe s’appuient sur leurs preuves propres.

### Préparer le dossier

1. Lancez HARNESS depuis le produit ou son archive qualifiée. Le compagnon affiche son adresse locale exacte.

   ```sh
   python3 -B launch.py --workspace /chemin/absolu/espace-prive
   ```

2. Ouvrez l’atelier de construction. Terminez une mission sur la voie locale autorisée ou rouvrez une mission actuelle dont les essais finaux ont réussi. Sélectionnez **Préparer une capture** dans la barre d’actions. Le changement du code chargé ou la révocation de la réutilisation rend les anciennes preuves inadmissibles sur cette voie.
3. Examinez les essais consignés, le graphe des preuves, l’incertitude des coûts et le prédécesseur. Choisissez le fichier JSON original de l’accord et un artefact testé. Les empreintes SHA-256 facultatives engagent les dossiers de coûts, d’attribution et de divulgation conservés en privé. Une récompense de succession exige aussi une dépendance native, un prédécesseur HARNESS actuel avec de nouveaux cas et l’empreinte d’un résultat comparatif.
4. Sélectionnez **Préparer le dossier privé**. Vérifiez les parties, le montant, l’échéance et les identifiants de preuve. Enregistrez le dossier pour l’examen autorisé et la préparation de l’opération native. Conservez le sel de divulgation et les pièces sous accès contrôlé.
5. Depuis le répertoire du produit HARNESS, utilisez l’environnement Python dans lequel la version vérifiée SOVEREIGN Ω RC.12 est installée. Préparez la soumission avec un point de contrôle conservé indépendamment. Transmettez l’intention native non signée au portefeuille du contributeur pour examen.

   ```sh
   python -m bridge.frontier_capture_native \
     /chemin/absolu/historique-sans-valeur /chemin/prive/FRONTIER-CAPTURE-PRIVATE.json \
     --head /chemin/independant/tete-native.json > soumission-non-signee.json
   ```

HARNESS accepte les accords d’origine `native-jobs-v1` et `native-jobs-sponsor-bound-v1`. Pour les accords liés au commanditaire, le dossier et la proposition du portefeuille désignent la même tâche `@fc.`. SOVEREIGN vérifie le réseau, les modalités financées et les engagements de preuve privés avant de préparer l’intention non signée. Le navigateur accepte les entiers positifs exacts dans sa plage sûre. Le point de contrôle indépendant fournit l’identité du réseau et l’obligation financée en vigueur.

Conservez les liens entre les parties, la propriété, les récompenses possibles et les soldes réglés. La qualification technique porte sur les essais locaux consignés. Le réviseur doit disposer d’un accès autorisé aux pièces sous-jacentes et de preuves suffisantes pour évaluer les coûts complets et l’acceptation externe.

### Reproduire et conserver

L’atelier de construction peut exporter son instrument et sa preuve pour un examen autorisé. Le dossier d’un instrument testé comprend un enregistrement Flywheel existant, lié à l’artefact testé, au code actuel, au graphe local, aux coûts et au prédécesseur. Utilisez `flywheel.retention.store` et `flywheel.retention.retrieve` depuis le dépôt FRONTIER pour le conserver et le retrouver. Le `source_root` de la récupération est l’espace HARNESS privé correspondant. Respectez les conditions typées d’applicabilité et vérifiez de nouveaux cas lorsque vous créez un successeur avec le **Moteur de succession** de l’atelier. Le résultat comparatif et les droits de réutilisation restent vérifiables séparément.

Pour reproduire les résultats depuis la révision exacte, exécutez ces commandes depuis le répertoire du produit avec Python 3.10 ou ultérieur.

```sh
python -B -m unittest discover -s tests -p 'test_frontier_capture.py' -v
python -B scripts/qualify_frontier_capture_browser.py \
  --browser /chemin/vers/chromium --output /chemin/absolu/nouvelle-qualification \
  --sovereign-source /chemin/absolu/CRYPTOGENESIS-qualifie
```

Le rejeu utilise Playwright avec l’exécutable Chromium fourni. Il vérifie la voie d’origine en anglais sur ordinateur et la voie liée au commanditaire en français sur mobile. Il télécharge les deux dossiers et recalcule les engagements avec l’implémentation SOVEREIGN fournie.

### Qualifier les cinq applications sur TEST

Utilisez la [version vérifiée RC.12](https://github.com/MontrealAI/CRYPTOGENESIS/releases/tag/sovereign-testnet-v0.1.0-rc.12) dans son environnement Python, Node.js 24 et le code candidat de [AGI-Alpha-Agent-v0 #5033](https://github.com/MontrealAI/AGI-Alpha-Agent-v0/pull/5033), [AGIJobsv0 #4037](https://github.com/MontrealAI/AGIJobsv0/pull/4037), [AGI-Fleet-Linux #68](https://github.com/MontrealAI/AGI-Fleet-Linux/pull/68) et [AGIJobManager #1628](https://github.com/MontrealAI/AGIJobManager/pull/1628). Exécutez la commande depuis ce répertoire.

```sh
python -B scripts/qualify_sovereign_ecosystem.py \
  --alpha /chemin/absolu/AGI-Alpha-Agent-v0 --jobs /chemin/absolu/AGIJobsv0 \
  --fleet /chemin/absolu/AGI-Fleet-Linux --manager /chemin/absolu/AGIJobManager \
  --output /chemin/absolu/nouvelles-preuves-test
```

L’essai commande et règle un instrument HARNESS sur un nouvel historique TEST local. Deux acheteurs acquièrent et exercent des droits d’exploitation. Chaque vente finance une nouvelle tâche de rapprochement de catalogues, compilée par AGIJobsv0 et liée au bon de travail par AGIJobManager. Alpha exécute la tâche et Fleet recalcule la preuve avant l’acceptation par le réviseur natif et le commanditaire. Le rejeu sans clés vérifie le titulaire de l’actif, les droits d’exploitation et les soldes réglés. Le résultat contient l’historique certifié TEST et un rapport de rapprochement. L’instrument rédigé pour l’essai et le calcul direct produisent les mêmes données d’entrée. L’essai relève d’un seul administrateur et ne mesure ni la demande externe, ni les coûts complets, ni un avantage cumulatif.

Pour un nouvel accord RC.13, installez la [distribution officielle RC.13](https://github.com/MontrealAI/CRYPTOGENESIS/releases/tag/sovereign-testnet-v0.1.0-rc.13) dont le SHA-256 est `546d503338fc85fbc708fac860fb5c3200ec84e320d9cd40a20f8e56439eb5de`. Sous Debian 13, installez OpenSSL 3.5 ou ultérieur, `libsodium23` pour la validation des clés Ed25519, `libseccomp2` et le paquet Python `wasmtime==51.0.0`. Utilisez une version de Manager qui vérifie la fondation RC.13 et un paquet qualifié de bons de travail Jobs. Ajoutez `--foundation-release rc13` et `--trusted-source 8aa36391db8cadd0fc80e74527261f6de66e31f9` à la commande ci-dessus. Les commandes RC.13 authentifient les fichiers du portefeuille avant de charger ses modules natifs et désactivent la lecture et l’écriture du cache de bytecode pour ces imports. L’instrument commandé et ses deux successeurs financés par les licences sont liés à la source choisie. Le répertoire privé conserve `harness-certificate.json`. Confiez les preuves synthétiques et leur sel de divulgation au vérificateur autorisé. La commande d’origine et l’option `--foundation-release rc12` conservent la source historique et le format du reçu.

Un point de contrôle final conservé séparément permet de vérifier les trois règlements et la conservation des avoirs dans l’historique signé. Un seul administrateur contrôle l’essai en unités TEST sans valeur.

```sh
python -B scripts/verify_sovereign_ecosystem.py /chemin/absolu/nouvelles-preuves-test \
  --manager /chemin/absolu/AGIJobManager --head /chemin/absolu/point-de-controle.json \
  --trusted-source 8aa36391db8cadd0fc80e74527261f6de66e31f9
```
