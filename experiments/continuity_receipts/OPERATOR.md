# Verify a TEST payment offline · Vérifier un paiement TEST hors connexion

## English

Use a clean, disconnected machine. Record setup time before opening any file.
Check the reader hash through the independent coordinator. Obtain the expected
TEST1 line separately from the reviewer. Stop if either item is missing.
Never use a reference or executable supplied inside a receipt.

1. Use your assigned reader. With verify.html paste the TEST1 line. With an
   existing Wallet viewer check the binding against the same trust hash and
   profile. Use an already working verifier when available.
2. Open each numbered folder separately. Select trust.json, later.jsonl, then
   earlier.jsonl as the earlier copy. Choose Verify. Allow up to 120 seconds.
3. Check the exact TX against the fourth TEST1 field and the final block against
   the fifth field, the minimum. Require both copies to agree and the second
   height to advance. A genuine receipt for a different TX fails this mission.
   Compare amount, recipient, fee, inclusion height and validator changes.
4. Record verify, refuse or unable for each folder. A crash or missing dependency
   is unable. Record the point of failure. Save the matched receipt unchanged
   using the save button or copy the exact later.jsonl. Keep the original.
5. Complete report.json privately. Enter the coordinator’s seal, the matching
   receipt facts and the SHA-256 of the saved file. Use numbers for amounts
   and heights. Copy the sender → recipient line into parties and every # line
   into the changes array, in order. Use [] if none. Use the displayed receipt
   hash for receipt. Keep the chain identifier without the TEST prefix or separator.
   Return the file, report and time log privately before discussing results.

Record setup, verification, delays, retries, resource usage, help and recovery.
If you need help, stop and record it. No account, keys, network or payment.

## Français

Sur un ordinateur vierge hors connexion, chronométrez la préparation dès le
début. Authentifiez l’empreinte du lecteur auprès du coordonnateur. Obtenez la
ligne TEST1 séparément auprès de l’évaluateur. Si un élément manque, arrêtez.
N’utilisez jamais de référence ou de programme fourni dans un reçu.

1. Avec verify.html, collez la ligne TEST1. Avec le lecteur Wallet déjà lié,
   vérifiez les empreintes du point de départ et du profil. Réutilisez un
   vérificateur existant si vous en disposez.
2. Pour chaque dossier numéroté, choisissez trust.json, later.jsonl puis
   earlier.jsonl comme copie antérieure. Vérifiez. Limite de 120 secondes.
3. Comparez le TX au quatrième champ de TEST1 et la hauteur finale au minimum
   du cinquième champ. Exigez deux copies concordantes et une progression.
   Refusez un autre TX même valide. Contrôlez le montant, le destinataire,
   les frais, le bloc d’inclusion et les changements de validateurs.
4. Inscrivez verify, refuse ou unable pour chaque dossier. Une panne ou une
   dépendance manquante signifie unable. Notez l’étape. Enregistrez le reçu
   vérifié ou copiez le fichier later.jsonl à l’identique.
5. Remplissez report.json en privé. Inscrivez l’empreinte du dossier scellé,
   les faits et le SHA-256 du fichier enregistré. Utilisez des nombres pour
   les montants et les hauteurs. Recopiez la ligne expéditeur → destinataire
   dans parties. Placez les lignes # dans changes, dans l’ordre, ou [] si
   aucune. Inscrivez dans receipt le condensat du reçu affiché et dans chain
   l’identifiant de chaîne sans le préfixe TEST ni le séparateur. Remettez en privé le reçu,
   la fiche et le relevé d’effort avant de discuter des résultats.

Notez les délais, reprises, ressources, aides et récupérations. Si de l’aide
est nécessaire, arrêtez et consignez-la. Aucun compte, clé, réseau ou paiement.
