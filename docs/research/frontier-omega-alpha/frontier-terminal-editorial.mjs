// Curated primary-source edition. Publication dates describe the cited events;
// checkedAt describes this editorial review, not an automated watch refresh.
// reported records source evidence; possibility and the action fields are our
// hypotheses and proposed work. Publisher results have not been replayed here.
export const terminalEdition = {
  schema: 'frontier/terminal-editorial/v1',
  editionDate: '2026-11-29',
  checkedAt: '2026-11-29T20:02:28Z',
  signals: [
    {
      id: 'connection-construction',
      sourceDate: '2026-11-29',
      kind: 'research-receipt',
      domain: 'engineering',
      capabilities: ['engineering', 'science', 'verification', 'coordination'],
      decision: 'inspect',
      evidence: 'independently-replayed',
      opportunityId: 'capacity-genesis',
      source: {
        publisher: 'FRONTIER Ω',
        title: 'CONNECTION DISCOVERY Ω — reproducible construction and independent review',
        url: 'https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/blob/e7f463094d4a4fdc87e350bc9b30572dcc31e3c1/campaign/connection-discovery-20261129/README.md'
      },
      additionalSources: [
        {
          publisher: 'FRONTIER Ω independent reviewer',
          title: 'Independent offer, facet and adversarial replay',
          url: 'https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab/blob/e7f463094d4a4fdc87e350bc9b30572dcc31e3c1/campaign/connection-discovery-20261129/independent/REVIEW.json',
          sourceDate: '2026-11-29'
        },
        {
          publisher: 'Microsoft',
          title: 'Pinned GridSFM research model — 15 July 2024, 16:00 snapshot',
          url: 'https://huggingface.co/datasets/microsoft/GridSFM_US_power_grid/blob/2d770f48cb79cd8e5eae662a780edcb3ecec6c14/16h/maryland_model.json'
        }
      ],
      toolHref: {
        en: './economic-lab/connection-discovery.html',
        fr: './economic-lab/connection-discovery-fr.html'
      },
      headline: {
        en: 'Construct a better fixed-site power request',
        fr: 'Construire une meilleure demande de raccordement sur site'
      },
      reported: {
        en: 'In the retained DC research model, a 1,000 MW request needs 156.092 MW of companion load under the original topology and none when the offered switching mode is allowed. A 6,169-byte offer reproduces the full-information optimizer’s decision; an independent reviewer checked all 22 vertices and 22 facets.',
        fr: 'Dans le modèle de recherche DC conservé, une demande de 1 000 MW exige une charge partenaire de 156,092 MW avec la topologie initiale, puis aucune avec le mode de commutation proposé. Une offre de 6 169 octets retrouve la décision de l’optimiseur complet; une revue indépendante vérifie les 22 sommets et 22 facettes.'
      },
      possibility: {
        en: 'An operator could release bounded offers that let applicants construct conditional capacity proposals, while retaining the dispatch evidence needed to check each proposal.',
        fr: 'Un exploitant pourrait publier des offres délimitées permettant aux demandeurs de construire des propositions conditionnelles, tout en conservant les preuves de répartition nécessaires à leur vérification.'
      },
      beneficiary: {
        en: 'Power-constrained industrial and computing projects, network operators and useful companion loads.',
        fr: 'Projets industriels et informatiques limités par leur raccordement, exploitants de réseau et charges partenaires utiles.'
      },
      missingMeans: {
        en: 'Operator-backed envelopes across relevant operating conditions, with permitted switching, controls and explicit connection obligations.',
        fr: 'Des enveloppes validées par l’exploitant pour les conditions pertinentes, avec commutations autorisées, contrôles et obligations de raccordement explicites.'
      },
      exceptionalBecause: {
        en: 'The retained instrument answers new requests and exposes when a stronger permitted arrangement makes an additional companion unnecessary.',
        fr: 'L’instrument conservé répond à de nouvelles demandes et révèle quand une meilleure configuration autorisée rend une charge partenaire superflue.'
      },
      captureRoute: {
        en: 'Retain the constructor and issue traceable offers with the operator. Structure participation around verified operating obligations and voluntarily agreed capacity access.',
        fr: 'Conserver le constructeur et émettre des offres traçables avec l’exploitant. Organiser la participation autour d’obligations vérifiées et d’un accès à la capacité librement convenu.'
      },
      retainedAsset: {
        en: 'A source-bound offer generator, request constructor, dispatch witnesses and independent verifier.',
        fr: 'Un générateur d’offres lié aux données sources, un constructeur de demandes, des répartitions témoins et un vérificateur indépendant.'
      },
      strongestAlternative: {
        en: 'The full-information optimizer with the same permissions matches the answer. Allow relocation only when the applicant actually permits it.',
        fr: 'L’optimiseur disposant du modèle complet et des mêmes permissions trouve la même réponse. N’autoriser le déplacement que si le demandeur l’accepte.'
      },
      nextAction: {
        en: 'Reissue one offer on an operator-owned case, then validate the selected construction with AC physics and the operator’s required contingencies.',
        fr: 'Réémettre une offre sur un cas fourni par un exploitant, puis valider la construction retenue en AC et selon ses contingences requises.'
      },
      limits: {
        en: 'The discovery is dated 29 November 2026; its approximate grid snapshot is from 15 July 2024. DC feasibility is not an AC or contingency guarantee, an operating permission or available commercial capacity.',
        fr: 'La découverte date du 29 novembre 2026; le réseau approximatif représente le 15 juillet 2024. La faisabilité DC ne garantit ni l’AC, ni les contingences, ni une autorisation d’exploitation, ni une capacité commerciale disponible.'
      }
    },
    {
      id: 'spectrum-recovery',
      sourceDate: '2026-11-25',
      kind: 'software-release',
      domain: 'science',
      capabilities: ['science', 'agents', 'verification'],
      decision: 'test',
      evidence: 'source-reported',
      opportunityId: 'terminal-spectrum-recovery',
      source: {
        publisher: 'Google DeepMind',
        title: 'From spectrum to structure: Identifying molecules with Mass Spec Skills for Google Antigravity',
        url: 'https://deepmind.google/blog/interpreting-mass-spectra-with-google-antigravity/'
      },
      additionalSources: [],
      headline: {
        en: 'Recover useful identities from archived spectra',
        fr: 'Extraire des identités utiles de spectres archivés'
      },
      reported: {
        en: 'Google released skills that coordinate established mass-spectrometry tools and databases. It reports about 97% exact identification on 100 compounds whose reference spectra were available, with a lightweight model matching its frontier models on that benchmark.',
        fr: 'Google a publié des compétences orchestrant des outils établis de spectrométrie de masse et des bases de données. L’équipe rapporte environ 97 % d’identifications exactes sur 100 composés disposant de spectres de référence, avec un petit modèle au niveau de ses modèles de pointe sur ce test.'
      },
      possibility: {
        en: 'Reprocess neglected environmental or materials archives into a growing index of supported molecular candidates and the next measurement needed to resolve them.',
        fr: 'Retraiter des archives environnementales ou de matériaux négligées pour constituer un index évolutif de candidats moléculaires étayés et des mesures nécessaires pour les départager.'
      },
      beneficiary: {
        en: 'Analytical laboratories, environmental monitoring teams and materials researchers with existing measurements.',
        fr: 'Laboratoires d’analyse, équipes de surveillance environnementale et chercheurs en matériaux disposant déjà de mesures.'
      },
      missingMeans: {
        en: 'An instrument-specific pipeline that preserves uncertainty and separates library retrieval from unsupported structural identification.',
        fr: 'Une chaîne adaptée à l’instrument, préservant l’incertitude et distinguant la recherche en bibliothèque d’une identification structurale non étayée.'
      },
      exceptionalBecause: {
        en: 'Existing measurements could become a reusable discovery resource; each resolved ambiguity can improve the archive’s future value.',
        fr: 'Des mesures existantes pourraient devenir une ressource réutilisable de découverte; chaque ambiguïté résolue peut enrichir les usages futurs de l’archive.'
      },
      captureRoute: {
        en: 'Work with archives whose reuse is permitted. Retain provenance, validated assignments and an uncertainty index; offer reproducible annotation or license the resulting curated collection under agreed terms.',
        fr: 'Utiliser des archives dont la réutilisation est autorisée. Conserver provenance, annotations validées et index d’incertitude; proposer une annotation reproductible ou concéder la collection enrichie selon des modalités convenues.'
      },
      retainedAsset: {
        en: 'A rights-cleared spectral corpus, verified workflow and evidence-linked candidate index.',
        fr: 'Un corpus spectral aux droits clarifiés, une méthode vérifiée et un index de candidats reliés aux preuves.'
      },
      strongestAlternative: {
        en: 'Expert use of established library search and tools such as SIRIUS on the same spectra; include direct use of the released skills.',
        fr: 'L’analyse experte des mêmes spectres avec les bibliothèques et des outils comme SIRIUS; inclure l’usage direct des compétences publiées.'
      },
      nextAction: {
        en: 'Blindly replay 30 archived samples, including absent references and ambiguous isomers. Compare exact identity, abstention and expert review effort; retain only supported gains.',
        fr: 'Rejouer à l’aveugle 30 échantillons archivés, dont des références absentes et des isomères ambigus. Comparer identité exacte, abstention et travail de revue; ne retenir que les gains étayés.'
      },
      limits: {
        en: 'The reported benchmark concerns known library compounds. Some isomers require additional measurements; genuinely new structures cannot be confirmed by retrieval alone.',
        fr: 'Le test publié porte sur des composés connus en bibliothèque. Certains isomères nécessitent d’autres mesures; la recherche documentaire seule ne confirme pas une structure nouvelle.'
      }
    },
    {
      id: 'weather-decision-inputs',
      sourceDate: '2026-11-13',
      kind: 'dataset-release',
      domain: 'science',
      capabilities: ['science', 'reasoning', 'verification'],
      decision: 'test',
      evidence: 'source-reported',
      opportunityId: 'terminal-weather-decision-inputs',
      source: {
        publisher: 'Google DeepMind · WeatherNext',
        title: 'Opening the datasets behind our AI weather models',
        url: 'https://deepmind.google/blog/opening-the-datasets-behind-our-ai-weather-models/'
      },
      additionalSources: [
        {
          publisher: 'Google for Developers',
          title: 'WeatherNext — data access and documentation',
          url: 'https://developers.google.com/weathernext'
        }
      ],
      headline: {
        en: 'Build local water decisions from newly open observations',
        fr: 'Construire des décisions locales sur l’eau avec des observations ouvertes'
      },
      reported: {
        en: 'Google released historical archives and live feeds for SatWeave satellite mosaics and PARDIG precipitation. SatWeave updates hourly; PARDIG offers roughly 10 km, 15-minute estimates with about five hours’ average latency.',
        fr: 'Google a ouvert les archives et flux de SatWeave, mosaïques satellitaires, et de PARDIG, estimations de précipitations. SatWeave est actualisé chaque heure; PARDIG fournit des estimations d’environ 10 km toutes les 15 minutes, avec près de cinq heures de latence moyenne.'
      },
      possibility: {
        en: 'Combine those observations with local measurements and operating constraints to construct better irrigation or water-storage decisions where ground coverage is sparse.',
        fr: 'Combiner ces observations aux mesures locales et aux contraintes d’exploitation pour construire de meilleures décisions d’irrigation ou de stockage de l’eau dans les zones peu instrumentées.'
      },
      beneficiary: {
        en: 'Growers, irrigation cooperatives and water-storage operators with a specific recurring decision.',
        fr: 'Producteurs agricoles, coopératives d’irrigation et exploitants de stockage d’eau confrontés à une décision récurrente précise.'
      },
      missingMeans: {
        en: 'Local calibration, a model of the actual decision and validation that respects the data available at each historical time.',
        fr: 'Un étalonnage local, un modèle de la décision réelle et une validation respectant les données disponibles à chaque instant historique.'
      },
      exceptionalBecause: {
        en: 'A newly reusable observation layer could support many local instruments; the advantage would reside in calibrated decisions and retained outcomes.',
        fr: 'Une couche d’observations désormais réutilisable pourrait servir de nombreux instruments locaux; l’avantage résiderait dans les décisions étalonnées et leurs résultats conservés.'
      },
      captureRoute: {
        en: 'Build a location-specific operating instrument with consenting data partners. Retain calibration and decision feedback; distribute the resulting service or method under the data’s actual terms.',
        fr: 'Construire un instrument local avec des partenaires de données consentants. Conserver l’étalonnage et les retours de décision; distribuer le service ou la méthode selon les conditions réelles des données.'
      },
      retainedAsset: {
        en: 'A time-aligned local dataset, calibrated decision model and auditable record of outcomes.',
        fr: 'Un jeu local de données alignées dans le temps, un modèle décisionnel étalonné et un historique auditable des résultats.'
      },
      strongestAlternative: {
        en: 'The best available local gauges, radar and operational forecast, plus the operator’s existing policy, evaluated on the same decision and information timing.',
        fr: 'Les meilleures mesures locales, données radar et prévisions opérationnelles, avec la politique actuelle de l’exploitant, évaluées sur la même décision et la même disponibilité temporelle.'
      },
      nextAction: {
        en: 'Choose one basin and one irrigation decision. Replay a held-out season with historical feed latency; compare decision regret and water use against the strongest local baseline.',
        fr: 'Choisir un bassin et une décision d’irrigation. Rejouer une saison réservée au test avec la latence historique; comparer erreur décisionnelle et consommation d’eau au meilleur témoin local.'
      },
      limits: {
        en: 'Global observation quality does not establish local decision value. PARDIG is not an instantaneous parcel-level measurement or a substitute for an operational emergency warning.',
        fr: 'La qualité mondiale des observations ne démontre pas leur valeur décisionnelle locale. PARDIG n’est ni une mesure instantanée à la parcelle ni un substitut à une alerte opérationnelle d’urgence.'
      }
    },
    {
      id: 'proof-preserving-software',
      sourceDate: '2026-11-10',
      kind: 'research-report',
      domain: 'software',
      capabilities: ['agents', 'reasoning', 'verification'],
      decision: 'test',
      evidence: 'source-reported',
      opportunityId: 'regenerating-software',
      source: {
        publisher: 'Google DeepMind',
        title: 'Introducing AlphaProof Code: a breakthrough in verifying complex software at depth',
        url: 'https://deepmind.google/blog/introducing-alphaproof-code/'
      },
      additionalSources: [
        {
          publisher: 'Google DeepMind · Google',
          title: 'AlphaProof Code: Verifying Signal’s Security at the Machine-Code Level',
          url: 'https://google-deepmind.github.io/code-verification/',
          sourceDate: '2026-11-10'
        }
      ],
      headline: {
        en: 'Carry checked guarantees through software change',
        fr: 'Conserver des garanties vérifiées quand le logiciel évolue'
      },
      reported: {
        en: 'DeepMind reports machine-checked proofs of specified security properties of Signal’s compiled protocol code. Human-reviewed specifications guide multi-agent proof generation; the formal verification artifacts are public.',
        fr: 'DeepMind rapporte des preuves vérifiées par machine de propriétés de sécurité spécifiées du code compilé du protocole Signal. Des spécifications revues par des humains guident les agents de preuve; les artefacts de vérification formelle sont publics.'
      },
      possibility: {
        en: 'Preserve a software component’s intended behavior as an executable specification, then regenerate both implementation and evidence when its dependencies or requirements change.',
        fr: 'Conserver le comportement attendu d’un composant sous forme de spécification exécutable, puis régénérer son implémentation et ses preuves quand les dépendances ou exigences évoluent.'
      },
      beneficiary: {
        en: 'Maintainers of long-lived infrastructure, stateful services and libraries whose changes are difficult to review.',
        fr: 'Responsables d’infrastructures durables, de services avec état et de bibliothèques dont les modifications sont difficiles à examiner.'
      },
      missingMeans: {
        en: 'A trusted specification, a tractable proof boundary and a repeatable update process that binds proofs to the delivered executable.',
        fr: 'Une spécification fiable, un périmètre de preuve maîtrisable et une procédure de mise à jour liant les preuves à l’exécutable livré.'
      },
      exceptionalBecause: {
        en: 'The durable asset could become the ability to recreate a trustworthy component, with independently checkable evidence surviving model changes.',
        fr: 'L’actif durable pourrait être la capacité de recréer un composant fiable, avec des preuves vérifiables indépendamment des changements de modèle.'
      },
      captureRoute: {
        en: 'Retain the specification, proof library and regeneration workflow. Deliver maintained, verifiable components or license that reusable capability with explicit scope.',
        fr: 'Conserver spécification, bibliothèque de preuves et méthode de régénération. Fournir des composants maintenus et vérifiables, ou concéder cette capacité réutilisable avec un périmètre explicite.'
      },
      retainedAsset: {
        en: 'Versioned specifications, proofs, executable bindings and a reproducible maintenance procedure.',
        fr: 'Spécifications versionnées, preuves, liens vers les exécutables et procédure de maintenance reproductible.'
      },
      strongestAlternative: {
        en: 'Existing formally verified libraries and expert-led verification, alongside a direct frontier agent using the same specification and proof tools.',
        fr: 'Les bibliothèques déjà vérifiées et la vérification menée par des experts, ainsi qu’un agent de pointe utilisant les mêmes spécifications et outils de preuve.'
      },
      nextAction: {
        en: 'Choose one bounded stateful component. Make a realistic dependency change, replay its proofs, and measure specification effort, successful repair and unresolved assumptions.',
        fr: 'Choisir un composant avec état au périmètre limité. Modifier une dépendance de façon réaliste, rejouer les preuves et mesurer le travail de spécification, la réparation et les hypothèses restantes.'
      },
      limits: {
        en: 'The report proves specified properties under a trusted formal model; it does not prove every behavior or vulnerability of Signal or arbitrary software.',
        fr: 'Le rapport prouve des propriétés spécifiées dans un modèle formel de confiance; il ne couvre pas tous les comportements ou toutes les vulnérabilités de Signal ou d’un logiciel quelconque.'
      }
    },
    {
      id: 'retained-agent-experience',
      sourceDate: '2026-11-16',
      kind: 'research-report',
      domain: 'agents',
      capabilities: ['agents', 'reasoning', 'verification'],
      decision: 'test',
      evidence: 'source-reported',
      opportunityId: 'terminal-retained-agent-experience',
      source: {
        publisher: 'Microsoft Research',
        title: 'TokenEconomizer: Learning from Experience to Make AI Coding Agents More Efficient',
        url: 'https://www.microsoft.com/en-us/research/blog/tokeneconomizer-learning-from-experience-to-make-ai-coding-agents-more-efficient/'
      },
      additionalSources: [
        {
          publisher: 'Microsoft',
          title: 'TokenEconomizer v0.1.0 — open-source plugin release',
          url: 'https://github.com/microsoft/TokenEconomizer/releases/tag/v0.1.0',
          sourceDate: '2026-10-26'
        }
      ],
      headline: {
        en: 'Make each completed agent task improve the next',
        fr: 'Faire de chaque tâche achevée un avantage pour la suivante'
      },
      reported: {
        en: 'Microsoft’s November report describes an open-source controller released in October. Across 277 bug-fixing tasks, it reports 18.4–30.9% lower mean cost with broadly stable success, including the controller’s own model calls.',
        fr: 'Le rapport de novembre de Microsoft décrit un contrôleur libre publié en octobre. Sur 277 tâches de correction, il rapporte une baisse du coût moyen de 18,4 à 30,9 %, à réussite globalement stable, en incluant ses propres appels aux modèles.'
      },
      possibility: {
        en: 'Turn repeated work into a maintained operating memory: validated procedures, useful tool choices and failure lessons that travel with the project as its models change.',
        fr: 'Transformer le travail répété en mémoire opérationnelle entretenue : procédures validées, choix d’outils utiles et enseignements des échecs conservés avec le projet malgré les changements de modèle.'
      },
      beneficiary: {
        en: 'Teams repeatedly building or maintaining the same software and scientific repositories.',
        fr: 'Équipes développant ou maintenant régulièrement les mêmes dépôts logiciels et scientifiques.'
      },
      missingMeans: {
        en: 'Evidence-based retention and retirement of lessons, plus held-out task evaluation that detects stale or misleading experience.',
        fr: 'La conservation et le retrait des enseignements selon les preuves, avec des tâches réservées au test pour détecter une expérience devenue trompeuse.'
      },
      exceptionalBecause: {
        en: 'A useful procedure can compound across future tasks. The important question is whether retained experience remains valuable beyond its original agent and task sequence.',
        fr: 'Une procédure utile peut servir un nombre croissant de tâches. La question décisive est sa valeur au-delà de l’agent et de la séquence qui l’ont produite.'
      },
      captureRoute: {
        en: 'Operate and retain the project’s verified procedure library. Package domain-specific methods only where they add measured value beyond direct use of the open plugin.',
        fr: 'Exploiter et conserver la bibliothèque de procédures vérifiées du projet. Proposer des méthodes spécialisées seulement lorsqu’elles apportent une valeur mesurée au-delà du plugin libre utilisé directement.'
      },
      retainedAsset: {
        en: 'A versioned procedure library with provenance, expiry conditions and a replayable sequence of tasks.',
        fr: 'Une bibliothèque de procédures versionnée, avec provenance, conditions de péremption et séquence de tâches reproductible.'
      },
      strongestAlternative: {
        en: 'Direct TokenEconomizer, native agent memory and a curated repository guide, each given the same history, tools and task budget.',
        fr: 'TokenEconomizer utilisé directement, la mémoire native de l’agent et un guide de dépôt soigné, avec le même historique, les mêmes outils et le même budget de tâches.'
      },
      nextAction: {
        en: 'Replay a chronological task sequence, freeze the retained lessons, then switch models for unseen tasks. Compare completion quality and total resource use, including memory maintenance.',
        fr: 'Rejouer des tâches chronologiques, figer les enseignements, puis changer de modèle sur des tâches inédites. Comparer qualité et ressources totales, entretien de la mémoire compris.'
      },
      limits: {
        en: 'These are publisher results on selected benchmarks, not measured savings for this project. Repeated work can also accumulate stale instructions; portability remains to be tested.',
        fr: 'Ces résultats publiés concernent des tests choisis, pas des économies mesurées ici. Le travail répété peut aussi accumuler des consignes périmées; la portabilité reste à tester.'
      }
    },
    {
      id: 'stronger-engineering-builders',
      sourceDate: '2026-11-17',
      kind: 'model-release',
      domain: 'engineering',
      capabilities: ['engineering', 'agents', 'reasoning', 'verification'],
      decision: 'test',
      evidence: 'source-reported',
      opportunityId: 'adaptive-engineering',
      source: {
        publisher: 'OpenAI',
        title: 'Introducing GPT-6.2 Astra and Sol',
        url: 'https://openai.com/index/introducing-gpt-6-2-astra-sol/'
      },
      additionalSources: [
        {
          publisher: 'OpenAI',
          title: 'Model Release Notes — 17 November 2026 API release',
          url: 'https://help.openai.com/en/articles/9624314-model-release-notes',
          sourceDate: '2026-11-17'
        },
        {
          publisher: 'Anthropic',
          title: 'Claude Fable 5.2 and Mythos 5.2',
          url: 'https://www.anthropic.com/claude-fable-and-mythos-5-2',
          sourceDate: '2026-11-09'
        }
      ],
      headline: {
        en: 'Reopen difficult engineering work with stronger builders',
        fr: 'Reprendre des travaux d’ingénierie difficiles avec de meilleurs constructeurs'
      },
      reported: {
        en: 'OpenAI’s 17 November release reports stronger multistep work and coding with fewer output tokens. Anthropic’s 9 November report describes Fable 5.2 completing difficult migrations and producing working electronic devices in prerelease testing.',
        fr: 'La sortie d’OpenAI du 17 novembre rapporte de meilleurs résultats en travail à étapes et en programmation avec moins de jetons produits. Le rapport d’Anthropic du 9 novembre décrit Fable 5.2 réalisant des migrations difficiles et des dispositifs électroniques fonctionnels avant sa sortie.'
      },
      possibility: {
        en: 'Revisit a valuable design family previously blocked by adaptation effort. Retain its executable requirements and construction recipe so future variants can be generated and checked.',
        fr: 'Reprendre une famille de conceptions utile, jusqu’ici bloquée par l’effort d’adaptation. Conserver ses exigences exécutables et sa recette de construction pour générer et vérifier de futures variantes.'
      },
      beneficiary: {
        en: 'Small engineering teams maintaining specialized instruments, product variants or difficult legacy systems.',
        fr: 'Petites équipes d’ingénierie maintenant des instruments spécialisés, des variantes de produits ou des systèmes anciens complexes.'
      },
      missingMeans: {
        en: 'A concrete specification, trustworthy simulation or test fixture, and a regeneration method that survives changes of builder.',
        fr: 'Une spécification concrète, une simulation ou un banc d’essai fiable et une méthode de régénération indépendante d’un constructeur particulier.'
      },
      exceptionalBecause: {
        en: 'The opportunity is a reusable ability to create an entire family of useful variants, if the stronger builder removes a previously decisive obstacle.',
        fr: 'L’occasion est une capacité réutilisable à créer toute une famille de variantes utiles, si le meilleur constructeur supprime un obstacle jusque-là décisif.'
      },
      captureRoute: {
        en: 'Retain the design specification, verified generator and accepted variants. Deliver products or adaptation rights only within the ownership and licenses actually held.',
        fr: 'Conserver spécification, générateur vérifié et variantes acceptées. Fournir des produits ou des droits d’adaptation dans les limites des droits et licences réellement détenus.'
      },
      retainedAsset: {
        en: 'An executable design family: requirements, generator, checks, production recipe and tested adaptations.',
        fr: 'Une famille de conceptions exécutable : exigences, générateur, vérifications, recette de production et adaptations testées.'
      },
      strongestAlternative: {
        en: 'Direct use of the strongest current model with conventional CAD, simulation or migration tools and the same acceptance criteria. An old model is not the only control.',
        fr: 'L’usage direct du meilleur modèle actuel avec les outils classiques de CAO, simulation ou migration et les mêmes critères d’acceptation. Un ancien modèle ne suffit pas comme témoin.'
      },
      nextAction: {
        en: 'Select one previously blocked project and three unseen requirement changes. Compare direct expert-and-model work with a retained generator on correctness, adaptation effort and reusable output.',
        fr: 'Choisir un projet auparavant bloqué et trois changements d’exigences inédits. Comparer le travail direct expert-modèle au générateur conservé : justesse, effort d’adaptation et résultats réutilisables.'
      },
      limits: {
        en: 'Publisher evaluations are not proof that a chosen product can be built or sold. Model access, physical verification and the project’s actual constraints still determine feasibility.',
        fr: 'Les évaluations publiées ne prouvent pas qu’un produit donné peut être fabriqué ou vendu. L’accès aux modèles, la vérification physique et les contraintes réelles du projet déterminent sa faisabilité.'
      }
    },
    {
      id: 'adaptable-workcells',
      sourceDate: '2026-11-10',
      kind: 'model-release',
      domain: 'engineering',
      capabilities: ['engineering', 'agents', 'verification'],
      decision: 'watch',
      evidence: 'source-reported',
      opportunityId: 'terminal-adaptable-workcells',
      source: {
        publisher: 'Google DeepMind',
        title: 'Gemini Robotics 2.5 accelerates real-world general dexterity',
        url: 'https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/'
      },
      additionalSources: [],
      headline: {
        en: 'Adapt a workcell when parts and packaging change',
        fr: 'Adapter une cellule de travail quand les pièces et emballages changent'
      },
      reported: {
        en: 'Google reports evaluation across more than 200 robotic tasks and 96% success in an automotive kitting proof of concept with Apptronik and Mercedes-Benz. Gemini Robotics 2.5 is rolling out to robotics partners.',
        fr: 'Google rapporte une évaluation sur plus de 200 tâches robotiques et 96 % de réussite dans une preuve de concept de préparation de pièces avec Apptronik et Mercedes-Benz. Gemini Robotics 2.5 est déployé auprès de partenaires robotiques.'
      },
      possibility: {
        en: 'Create a reconfigurable production cell whose skill library and recovery behavior can be adapted to new part families without rebuilding the entire process.',
        fr: 'Créer une cellule de production reconfigurable dont les compétences et les reprises après échec s’adaptent à de nouvelles familles de pièces sans reconstruire tout le procédé.'
      },
      beneficiary: {
        en: 'Manufacturers and logistics operators with frequent product changes and difficult manual handling tasks.',
        fr: 'Fabricants et exploitants logistiques confrontés à des changements fréquents de produits et à des manipulations manuelles difficiles.'
      },
      missingMeans: {
        en: 'Permitted model and hardware access, representative task data, intervention handling and a validated cell design.',
        fr: 'Un accès autorisé aux modèles et au matériel, des données représentatives, une gestion des interventions et une cellule validée.'
      },
      exceptionalBecause: {
        en: 'Reusable manipulation and recovery skills could make a wider range of production variants attainable with the same physical equipment.',
        fr: 'Des compétences réutilisables de manipulation et de reprise pourraient rendre davantage de variantes de production accessibles avec le même équipement.'
      },
      captureRoute: {
        en: 'Retain validated task data, cell recipes and recovery procedures with the plant’s agreement. Deliver repeatable cell adaptations or operate a defined production capability.',
        fr: 'Conserver données de tâches validées, recettes de cellule et procédures de reprise avec l’accord de l’usine. Fournir des adaptations reproductibles ou exploiter une capacité de production définie.'
      },
      retainedAsset: {
        en: 'A task-and-failure dataset, validated manipulation recipes and a reproducible cell integration method.',
        fr: 'Un jeu de données de tâches et d’échecs, des recettes de manipulation validées et une méthode reproductible d’intégration de cellule.'
      },
      strongestAlternative: {
        en: 'A conventional robot cell with suitable fixtures and a human-assisted process, compared on the same product mix, throughput, changeover and intervention requirements.',
        fr: 'Une cellule robotique classique avec des supports adaptés et un procédé assisté par des humains, comparés sur les mêmes produits, cadence, changements de série et interventions.'
      },
      nextAction: {
        en: 'Document one variable kitting task and its failure cases now. With authorized hardware access, test unseen parts and packaging; record complete cycles, interventions and changeover effort.',
        fr: 'Documenter dès maintenant une tâche variable de préparation et ses échecs. Avec un accès matériel autorisé, tester pièces et emballages inédits; mesurer cycles complets, interventions et changements de série.'
      },
      limits: {
        en: 'A 96% pilot success rate does not establish unattended production reliability. Access is partner-based; transfer to another cell, recovery and operating economics remain unverified.',
        fr: 'Une réussite de 96 % dans un pilote ne démontre pas une production autonome fiable. L’accès passe par des partenaires; transfert, reprise après échec et économie d’exploitation restent à vérifier.'
      }
    }
  ]
};
