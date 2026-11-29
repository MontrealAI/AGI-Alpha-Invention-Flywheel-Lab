/* SPDX-License-Identifier: Apache-2.0
 * Authored research examples. These records do not assert a winning investment,
 * acquired rights, independently reproduced paper results or autonomous discovery.
 */
import {createPortfolio} from './opportunity-portfolio-core.mjs';

const repo = 'https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab';
export function seedPortfolio(lang = 'en') {
  const t = (en, fr) => lang === 'fr' ? fr : en;
  return createPortfolio({
    opportunities: [
      {
        id:'capacity-rights', title:'CAPACITY RIGHTS Ω', status:'investigate',
        outcome:t('Make successive inference-efficiency advances release useful capacity across a portfolio of compatible workloads.', 'Faire des avancées successives d’efficacité de l’inférence une source de capacité utile pour un portefeuille de charges compatibles.'),
        constraint:t('An isolated workload may not release a whole deployment unit. Aggregation, service requirements and avoidable capacity determine whether the gain becomes useful.', 'Une charge isolée peut ne libérer aucune unité complète de déploiement. Le regroupement, les exigences de service et la capacité évitable déterminent l’utilité du gain.'),
        productiveMeans:t('Retain workload transformation recipes, a matched replay and verification instrument, and voluntarily negotiated access or participation rights.', 'Conserver des recettes de transformation des charges, un instrument de rejeu et de vérification à conditions égales, ainsi que des droits d’accès ou de participation négociés librement.'),
        capturePath:t('Operate the repeatable transformation and, where agreed, participate in incremental realized savings. Access and sharing terms remain proposals.', 'Exploiter une transformation reproductible et, lorsque convenu, participer aux économies supplémentaires réalisées. Les modalités d’accès et de partage restent proposées.'),
        frontierDependency:t('Better routing, cache retention or inference methods could reopen the same workloads. Native adoption by customers could erase our advantage.', 'De meilleurs mécanismes de routage, de cache ou d’inférence pourraient rouvrir les mêmes charges. Leur adoption directe par les clients pourrait éliminer notre avantage.'),
        strongestAlternative:t('Direct adoption of the strongest current inference stack, with the same pooling, scheduling and service latitude.', 'Adoption directe de la meilleure pile d’inférence actuelle, avec les mêmes possibilités de regroupement, d’ordonnancement et de service.'),
        decisiveExperiment:t('Replay an authorized workload against that alternative; inspect quality, tail latency, isolation and releasable capacity together.', 'Rejouer une charge autorisée face à cette solution; examiner ensemble la qualité, la latence extrême, l’isolation et la capacité libérable.'),
        nextPossibility:t('Reapply retained workload knowledge and verification to a materially different frontier advance; test whether reuse changes the attainable result.', 'Réappliquer les connaissances et la vérification conservées à une avancée sensiblement différente; tester si la réutilisation change le résultat accessible.'),
        capabilities:['inference','verification','coordination'], assetIds:['capacity-instrument','workload-access'],
        sources:[repo+'/tree/7fe3fb9eee7a8e100b25f5219b1ac037bc88293e/campaign/frontier-economic-capture-20261129/capacity-rights/','https://arxiv.org/abs/2611.34584v1'],
        evidenceKind:'hypothesis',
        evidenceNote:t('Assistant-led opportunity hypothesis with a conditional capacity calculator. PARK is the external authors’ work. No GPU reproduction, acquired workload rights or realized savings is recorded here.', 'Hypothèse élaborée avec un assistant et un calculateur conditionnel de capacité. PARK appartient aux travaux de ses auteurs externes. Aucun rejeu sur GPU, droit acquis sur des charges ou gain réalisé n’est consigné ici.'),
      },
      {
        id:'adaptive-engineering', title:t('Engineering that can be regenerated','Une ingénierie qui se régénère'),
        outcome:t('Reconstruct useful engineered products as requirements, manufacturing possibilities and intelligence improve.', 'Reconstruire des produits d’ingénierie utiles à mesure que progressent les exigences, les moyens de fabrication et l’intelligence.'),
        constraint:t('A one-off design rarely preserves the complete requirements, construction procedure and acceptance knowledge needed to generate its successor.', 'Une conception ponctuelle conserve rarement toutes les exigences, la procédure de construction et les connaissances de validation nécessaires à sa suite.'),
        productiveMeans:t('Retain executable requirements, parametric constructors, manufacturing recipes and applicability-aware verification.', 'Conserver des exigences exécutables, des constructeurs paramétriques, des recettes de fabrication et une vérification attentive aux conditions d’application.'),
        capturePath:t('Operate an improving design-and-production capability for a chosen family of valuable outcomes.', 'Exploiter une capacité croissante de conception et de production pour une famille de résultats utiles.'),
        frontierDependency:t('Improved engineering reasoning may expand the feasible design family; ordinary CAD automation may already achieve the same result.', 'De meilleurs raisonnements d’ingénierie peuvent élargir la famille de conceptions réalisables; l’automatisation CAO classique peut déjà obtenir le même résultat.'),
        strongestAlternative:t('A capable engineer or frontier coding agent using ordinary parametric CAD, established simulation and manufacturing tools.', 'Un ingénieur compétent ou un agent de programmation de pointe utilisant la CAO paramétrique, des simulations et des outils de fabrication établis.'),
        decisiveExperiment:t('Use retained requirements and a constructor on a fresh, consequential design change. Compare the resulting useful artifact with the strongest ordinary workflow.', 'Appliquer les exigences et un constructeur conservés à une modification de conception nouvelle et importante. Comparer l’artefact utile au meilleur processus courant.'),
        nextPossibility:t('A different product that inherits the construction and verification method, rather than merely a resized copy.', 'Un autre produit qui hérite de la méthode de construction et de vérification, au-delà d’une simple copie redimensionnée.'),
        capabilities:['engineering','reasoning','verification'], assetIds:['asset-factory'],
        sources:[repo+'/tree/a4801aaf90a671085b9d194cb300fb7780af2099'], evidenceKind:'hypothesis',
        evidenceNote:t('Exploratory candidate. The Asset Factory demonstrates an enclosure recipe flowing into a production planner. It does not establish exceptional engineering advantage or a production-ready design.', 'Piste exploratoire. La Fabrique d’actifs démontre le passage d’une recette de boîtier à un planificateur de production. Elle n’établit ni avantage exceptionnel d’ingénierie ni conception prête à produire.'),
      },
      {
        id:'regenerating-software', title:t('Software that inherits its purpose','Un logiciel qui hérite de sa finalité'),
        outcome:t('Keep valuable software outcomes available as models, dependencies and user needs change.', 'Maintenir des résultats logiciels utiles malgré l’évolution des modèles, des dépendances et des besoins.'),
        constraint:t('A codebase can become obsolete while the useful outcome, domain knowledge and distribution remain valuable.', 'Un code peut devenir obsolète tandis que le résultat utile, les connaissances du domaine et la distribution gardent leur valeur.'),
        productiveMeans:t('Retain executable acceptance specifications, domain examples, migration procedures and a route to the people who benefit.', 'Conserver des spécifications de validation exécutables, des exemples métier, des procédures de migration et un accès aux bénéficiaires.'),
        capturePath:t('Operate and renew a domain product with retained verification and distribution knowledge.', 'Exploiter et renouveler un produit métier grâce aux connaissances de vérification et de distribution conservées.'),
        frontierDependency:t('Stronger coding agents may lower regeneration effort while also making competitors more capable.', 'Des agents de programmation plus performants peuvent réduire l’effort de régénération tout en renforçant la concurrence.'),
        strongestAlternative:t('A well-configured frontier coding assistant with the same requirements, tests and ordinary continuous integration.', 'Un assistant de programmation de pointe bien configuré, avec les mêmes exigences, tests et outils d’intégration continue.'),
        decisiveExperiment:t('Carry a useful product across a genuine dependency or requirement change. Compare retained methods with equal-content ordinary reuse.', 'Faire évoluer un produit utile lors d’un véritable changement de dépendance ou d’exigence. Comparer les méthodes conservées à une réutilisation courante dotée des mêmes informations.'),
        nextPossibility:t('A new domain product enabled by the retained acceptance and regeneration machinery.', 'Un nouveau produit métier rendu possible par les moyens de validation et de régénération conservés.'),
        capabilities:['agents','reasoning','verification'], assetIds:['regeneration-method'],
        sources:[], evidenceKind:'hypothesis',
        evidenceNote:t('Authored research direction. No incremental regeneration advantage or commercial result is established.', 'Orientation de recherche proposée. Aucun avantage supplémentaire de régénération ni résultat commercial n’est établi.'),
      },
    ],
    assets: [
      {id:'capacity-instrument',title:t('Capacity threshold instrument','Instrument de seuil de capacité'),kind:'software',maturity:'available',access:'public-reusable',
        description:t('Exact whole-deployment arithmetic that exposes conditional aggregation thresholds.', 'Calcul exact par déploiements entiers révélant les seuils conditionnels de regroupement.'),
        reuseLimits:t('A scenario calculator. Published throughput inputs and assumed pooling do not prove workload equivalence, latency, avoided spending or rights.', 'Calculateur de scénarios. Les débits publiés et le regroupement supposé ne prouvent ni équivalence des charges, ni latence, ni dépenses évitées, ni droits.'),
        opportunityIds:['capacity-rights'],sourceUrl:repo+'/blob/7fe3fb9eee7a8e100b25f5219b1ac037bc88293e/campaign/frontier-economic-capture-20261129/capacity-rights/model.py'},
      {id:'workload-access',title:t('Workload access and participation terms','Accès aux charges et modalités de participation'),kind:'rights',maturity:'proposed',access:'proposed',
        description:t('Proposed permission to transform authorized workloads and participate in agreed incremental savings.', 'Autorisation proposée de transformer des charges et de participer aux économies supplémentaires convenues.'),
        reuseLimits:t('No agreement is held or granted by this record. Each workload and use requires its own permission.', 'Cette fiche ne détient ni n’accorde aucun contrat. Chaque charge et utilisation exige sa propre autorisation.'),opportunityIds:['capacity-rights']},
      {id:'asset-factory',title:t('Enclosure constructor and production recipe','Constructeur de boîtiers et recette de production'),kind:'software',maturity:'available',access:'public-reusable',
        description:t('An enclosure product exports a recipe consumed by a second production-planning product.', 'Un produit de conception de boîtiers exporte une recette utilisée par un second produit de planification.'),
        reuseLimits:t('Geometric and scheduling demonstration. Materials, fabrication, safety and economics need context-specific judgment.', 'Démonstration géométrique et d’ordonnancement. Matériaux, fabrication, sécurité et économie demandent un examen adapté au contexte.'),
        opportunityIds:['adaptive-engineering'],sourceUrl:repo+'/tree/a4801aaf90a671085b9d194cb300fb7780af2099'},
      {id:'regeneration-method',title:t('Executable purpose and regeneration method','Finalité exécutable et méthode de régénération'),kind:'method',maturity:'proposed',access:'proposed',
        description:t('Preserve intent, examples and acceptance checks independently of one implementation.', 'Conserver l’intention, les exemples et les vérifications indépendamment d’une seule implémentation.'),
        reuseLimits:t('A method to investigate, not a demonstrated discovery or maintenance advantage.', 'Méthode à étudier; aucun avantage de découverte ou de maintenance n’est démontré.'),opportunityIds:['regenerating-software']},
    ],
    signals: [],
  });
}
