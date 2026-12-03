"""Render the two public Atlas case pages from their editable native portfolios."""
import argparse
from html import escape
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CASE = ROOT / 'docs/research/frontier-omega-alpha/research-cases/stellar-horizons'


def render(lang):
    def t(en, fr):
        return fr if lang == 'fr' else en

    def number(n):
        return f'{n:,}'.replace(',', '\u202f') if lang == 'fr' else f'{n:,}'

    p = json.loads((CASE / f'portfolio.{lang}.json').read_bytes())
    r = json.loads((CASE / 'transfer-result.json').read_bytes())
    other = t('fr', 'en')
    atlas = '../../' + t('index', 'fr') + '.html'
    title = t('Seven horizons for verifiable infrastructure', 'Sept horizons pour des infrastructures vérifiables')
    states = {'retain': t('Retain the measured method', 'Conserver la méthode mesurée'),
              'investigate': t('Investigate', 'Approfondir'), 'park': t('Wait', 'Attendre')}
    article = []
    dependency_rows = []
    for o in p['opportunities']:
        disc = o['discovery']
        definitions = ((t('Who benefits', 'Bénéficiaire'),disc['beneficiary']),
                       (t('Missing capability', 'Capacité manquante'),o['constraint']),
                       (t('What to construct', 'Construction à étudier'),o['productiveMeans']),
                       (t('Strongest alternatives', 'Solutions de référence'),o['strongestAlternative']),
                       (t('Test and proposed budget', 'Essai et budget proposé'),o['decisiveExperiment']),
                       (t('Acceptance', 'Critères d’acceptation'),disc['acceptance']),
                       (t('Rights and financing', 'Droits et financement'),o['capturePath']),
                       (t('Evidence and limits', 'Preuves et limites'),disc['limits']),
                       (t('Next decision', 'Décision suivante'),o['nextPossibility']))
        detail = ''.join(f'<dt>{label}</dt><dd>{escape(value)}</dd>' for label,value in definitions)
        edges = ', '.join(f'<a href="#{i}">{i}</a>' for i in o['parentIds']) or t('Starting corpus', 'Corpus initial')
        dependency_rows.append(f'<tr><th scope="row"><a href="#{o["id"]}">{o["id"]}</a></th><td>{edges}</td>'
                               f'<td>{states[o["status"]]}</td></tr>')
        article.append(f'<article id="{o["id"]}"><p class="kicker">{o["id"]} · {states[o["status"]]}</p>'
                       f'<h3>{escape(o["title"])}</h3><p>{escape(o["outcome"])}</p><p>{escape(o["evidenceNote"])}</p>'
                       f'<p>{t("Predecessors", "Prédécesseurs")} · {edges}</p><details><summary>{t("Inspect the test, rights and decision", "Examiner l’essai, les droits et la décision")}</summary><dl>{detail}</dl></details></article>')
    banner = t('An offline analyst can verify a chosen set of Job records against a trusted checkpoint. One measured transfer anchors this map. Each arrow names an input a successor would still have to qualify.', 'Un analyste hors ligne peut vérifier les missions choisies à partir d’un point de contrôle de confiance. Une mesure réelle de transfert ancre cette carte. Chaque prédécesseur fournit une entrée que son successeur devra encore qualifier.')
    downloads = t('Download native portfolio JSON', 'Télécharger le portefeuille JSON natif')
    instructions = t('To edit the graph, enter Portfolio Ω with your existing access, select Import, inspect the seven opportunities, then choose Use this portfolio. Import replaces the open portfolio. Export your current work first. The public case below opens without membership.', 'Pour modifier le graphe, ouvrez Portfolio Ω avec votre accès existant, choisissez Importer, examinez les sept pistes, puis Utiliser ce portefeuille. L’importation remplace le portefeuille ouvert. Exportez d’abord vos travaux. La fiche publique ci-dessous se lit sans adhésion.')
    rows = ''
    for n in ('1','16','64','257'):
        counts = r['selective_transfer_bytes'][n]
        cells = ''.join(f'<td>{number(counts[key])}</td>' for key in ('separate-gzip-6','batch-gzip-6','separate-xz-6','batch-xz-6'))
        rows += f'<tr><th scope="row">{n}</th>{cells}</tr>'
    scope = t('The complete, searchable SQLite image took 81,668 bytes with XZ or 6,892,646 with gzip. Its warm lookup with native verification was faster than fresh proof generation. Use the whole index when future queries are unknown. At one root, correlated records compress unusually well. New roots, independent data, setup cost, codec CPU, energy and wire overhead require a fresh comparison.', 'L’image SQLite complète et interrogeable demande 81 668 octets avec XZ ou 6 892 646 avec gzip. Sa consultation à chaud avec contrôle natif est plus rapide que la génération d’une preuve. Préférer l’index entier lorsque les requêtes futures sont inconnues. Les données corrélées à une même racine se compressent particulièrement bien. Nouvelles racines, données indépendantes, préparation, calcul des codecs, énergie et surcoût réseau demandent un nouvel essai.')
    proof_line=t('All 1,352 requested native proof checks and 257 recovered index checks passed. Four controls refused a wrong root, wrong Job, missing record or swapped order. No purchase or physical link was exercised.', 'Les 1 352 vérifications natives des envois ciblés et les 257 vérifications de l’index récupéré ont réussi. Quatre contrôles ont refusé racine erronée, mauvaise mission, ligne absente ou permutation. Aucun achat ni lien physique engagé.')
    headings = [t('Proofs', 'Preuves'),t('gzip separate', 'gzip séparé'),t('gzip batch', 'gzip groupé'),t('XZ separate','XZ séparé'),t('XZ batch','XZ groupé')]
    packet_src = p['assets'][0]['sourceUrl']
    return f'''<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light dark"><title>{title} · FRONTIER Ω</title><link rel="stylesheet" href="atlas.css"></head>
<body><a class="skip" href="#main">{t('Skip to content','Aller au contenu')}</a><nav aria-label="{t('Navigation','Navigation')}"><a href="{atlas}#possibility-shifts">FRONTIER Ω · {t('Public Atlas','Atlas public')}</a><a href="index.{other}.html" lang="{other}" hreflang="{other}">{t('Français','English')}</a></nav>
<main id="main"><h1>{title}</h1><p>{banner}</p><p class="actions"><a href="portfolio.{lang}.json" download>{downloads}</a><a href="{atlas}#access">{t('Open Portfolio Ω','Ouvrir Portfolio Ω')}</a></p><p>{instructions}</p>
<h2>{t('What fits in a disconnected delivery?', 'Que peut-on remettre à un site déconnecté ?')}</h2><p>{t('Lossless payload bytes for the same authenticated Job identities at a single fixed root. The six arms had equal access to the complete, verified corpus.', 'Octets transmis sans perte pour les mêmes missions authentifiées à une seule racine fixe. Les six méthodes avaient le même accès au corpus complet et vérifié.')}</p><div class="scroll" role="region" tabindex="0" aria-label="{t('Measured transfer sizes','Volumes de transfert mesurés')}"><table><thead><tr>{''.join(f'<th scope="col">{h}</th>' for h in headings)}</tr></thead><tbody>{rows}</tbody></table></div>
<p>{scope}</p><p>{proof_line}</p><p class="actions"><a href="transfer-protocol.json">{t('Registered protocol','Protocole enregistré')}</a><a href="transfer-result.json">{t('Measured bytes','Mesures brutes')}</a><a href="proof_delivery.py" download>{t('Replay script','Script de rejeu')}</a><a href="{packet_src}">{t('Pinned source and corpus digest','Source figée et empreinte du corpus')}</a></p>
<details><summary>{t('Replay with the native verifier', 'Rejouer avec le vérificateur natif')}</summary><p>{t('Save the script and three inputs in the same directory. Use Python 3.12+ and a CRYPTOGENESIS Git checkout containing commit', 'Conservez le script et les trois entrées dans le même répertoire. Utilisez Python 3.12+ et un dépôt Git CRYPTOGENESIS contenant la révision')} <code>3cd4377bb0c65587df09ceed83e7c65a2759f845</code>. {t('The script reads the original Git objects. With the offline kit, select its digest-checked wheel instead.', 'Le script lit les objets Git d’origine. Le kit hors ligne contient aussi le paquet Python dont l’empreinte est vérifiée.')}</p><ul><li><a href="proofs.sqlite.xz" download>{t('Complete compressed proof index (81,668 bytes)', 'Index complet des preuves compressé (81 668 octets)')}</a></li><li><a href="source-measurement.json" download>{t('Source receipt with both roots and file digests','Reçu source avec les deux racines et les empreintes')}</a></li><li><a href="transfer-protocol.json" download>{t('Registered selection and acceptance','Sélection et critères enregistrés')}</a></li></ul><pre><code>python3 -I proof_delivery.py --source-checkout /path/to/CRYPTOGENESIS
python3 -I proof_delivery.py --wheel verifier/cryptogenesis_omega-0.1.0-py3-none-any.whl</code></pre></details>
<h2>{t('Follow the dependencies','Suivre les dépendances')}</h2><p>{t('Four longer horizons are parked. An edge records a proposed dependency. A transition requires its own acceptance and the consent of the people who control the resources.', 'Quatre horizons lointains sont en attente. Chaque lien décrit une dépendance proposée. Toute transition exige ses propres critères d’acceptation et le consentement des détenteurs des ressources.')}</p><div class="scroll" role="region" tabindex="0" aria-label="{t('Dependency graph', 'Graphe de dépendances')}"><table class="dependencies"><thead><tr><th scope="col">Horizon</th><th scope="col">{t('Requires','Prédécesseurs requis')}</th><th scope="col">{t('Decision','Décision')}</th></tr></thead><tbody>{''.join(dependency_rows)}</tbody></table></div>{''.join(article)}</main><footer>FRONTIER Ω · {t('Public research case','Fiche de recherche publique')}</footer></body></html>
'''


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    args = cli.parse_args()
    for language in ('en','fr'):
        path = CASE / f'index.{language}.html'
        content = render(language).encode('utf-8')
        if args.check:
            if path.read_bytes() != content:
                raise SystemExit(f'stale Atlas case: {path.name}')
        else:
            path.write_bytes(content)
