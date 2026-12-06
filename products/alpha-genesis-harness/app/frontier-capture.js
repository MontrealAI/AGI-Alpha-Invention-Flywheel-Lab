(() => {
  "use strict";
  const copy = {
    back: ["Back to HARNESS", "Retour au HARNESS"],
    title: ["What frontier will you capture today?", "Quelle frontière franchirez-vous aujourd’hui?"],
    intro: ["Prepare a private evidence packet from a verified Construction Workshop result and a native agreement.",
      "Préparez un dossier de preuve privé à partir d’un résultat vérifié de l’atelier et d’un accord natif."],
    work: ["Review the work", "Examiner le travail"],
    run: ["Workshop run ID", "Identifiant de l’atelier"],
    load: ["Load evidence", "Charger les preuves"],
    agreement: ["Bind the native agreement", "Lier l’accord natif"],
    file: ["Choose original agreement JSON", "Choisir le fichier JSON original de l’accord"],
    artifact: ["Artifact covered by the checks", "Artefact couvert par les essais"],
    support: ["Supporting materials", "Pièces justificatives"],
    hashes: ["Add SHA-256 digests of records kept in private storage. Successor claims require a comparative result.",
      "Ajoutez les empreintes SHA-256 des dossiers conservés en privé. Une demande de succession exige un résultat comparatif."],
    comparison: ["Comparative result", "Résultat comparatif"],
    costs: ["Cost record", "Relevé des coûts"],
    attribution: ["Attribution record", "Relevé d’attribution"],
    availability: ["Disclosure agreement", "Accord de divulgation"],
    prepare: ["Prepare private packet", "Préparer le dossier privé"],
    packet: ["Review the handoff", "Vérifier le dossier à transmettre"],
    technical: ["Technical identifiers", "Identifiants techniques"],
    privacy: ["The packet contains a private disclosure salt. Use the native wallet and an independently retained checkpoint to verify funding, authorization and settlement. Commercial acceptance requires separate evidence.",
      "Le dossier contient un sel de divulgation privé. Le portefeuille natif et un point de contrôle conservé indépendamment permettent de vérifier le financement, l’autorisation et le règlement. L’acceptation commerciale exige ses propres preuves."],
    download: ["Download private packet", "Télécharger le dossier privé"],
    companion: ["Open this page from the local HARNESS companion to load workshop evidence.",
      "Ouvrez cette page depuis le compagnon HARNESS local pour consulter les preuves de l’atelier."],
    loading: ["Checking the local record…", "Vérification du dossier local…"],
    loaded: ["Local checks confirmed. Choose the original native agreement and an artifact.",
      "Essais locaux confirmés. Choisissez l’accord natif original et un artefact."],
    preparing: ["Preparing the evidence commitments…", "Préparation des engagements de preuve…"],
    prepared: ["Private packet ready for review.", "Dossier privé prêt à être examiné."],
    checks: ["Recorded local checks passed", "Essais locaux réussis"],
    graph: ["Evidence Graph", "Graphe des preuves"],
    nodes: ["nodes", "nœuds"],
    edges: ["links", "liens"],
    requests: ["Local requests with uncertain cost", "Requêtes locales au coût incertain"],
    predecessor: ["Retained predecessor", "Prédécesseur conservé"],
    reward: ["Agreed reward class", "Classe de récompense convenue"],
    units: ["Native units specified in the agreement", "Unités natives indiquées dans l’accord"],
    sponsor: ["Sponsor in the agreement", "Commanditaire indiqué dans l’accord"],
    worker: ["Worker in the agreement", "Contributeur indiqué dans l’accord"],
    expiry: ["Expiration at native height", "Expiration à la hauteur native"],
    network: ["Native network", "Réseau natif"],
    job: ["Native obligation ID", "Identifiant de l’obligation native"],
    commitment: ["Evidence commitment", "Engagement de preuve"],
    nativeStatus: ["Sovereign acceptance and settlement", "Acceptation et règlement souverains"],
    commercialStatus: ["External acceptance and commerce", "Acceptation externe et résultat commercial"],
    unverified: ["Awaiting independent verification", "En attente d’une vérification indépendante"],
    unknown: ["Could not load current evidence. Reopen the local companion and review the run.",
      "Impossible de charger les preuves. Rouvrez le compagnon local et examinez la mission."],
    CAPTURE_UNQUALIFIED: ["Open a current workshop run whose final checks passed.", "Ouvrez une mission à jour dont les essais finaux ont réussi."],
    CAPTURE_AGREEMENT: ["Choose an original agreement for the native Jobs Frontier Capture v1 route.",
      "Choisissez l’accord original de la voie Frontier Capture v1 des tâches natives."],
    CAPTURE_STALE: ["The mission changed. Load its current revision.", "La mission a changé. Chargez sa révision actuelle."],
    CAPTURE_SUCCESSOR: ["A successor packet needs a current predecessor, a native dependency and a comparative result.",
      "Un dossier de succession exige un prédécesseur à jour, une dépendance native et un résultat comparatif."],
    CAPTURE_INPUT: ["Check the evidence references and the selected agreement.", "Vérifiez les références de preuve et l’accord sélectionné."],
    CAPTURE_ARTIFACT: ["Choose an artifact covered by the current checks.", "Choisissez un artefact couvert par les essais actuels."],
    WORKSHOP_MISSION: ["Choose a saved Construction Workshop run.", "Choisissez une mission enregistrée dans l’atelier."],
    fileLimit: ["Choose one original agreement JSON file up to 32 KiB.", "Choisissez le fichier JSON original d’un seul accord, d’au plus 32 Kio."],
  };
  const el = key => document.getElementById("capture-" + key);
  const query = new URLSearchParams(location.search);
  let french = query.get("lang") === "fr";
  let session, summary, packet, status, pending = false;
  let selection = 0;
  const t = key => (copy[key] || copy.unknown)[french ? 1 : 0];

  function show(key) {
    status = key;
    el("status").textContent = status ? t(status) : "";
  }

  function details(element, pairs) {
    element.replaceChildren();
    for (const [label, value] of pairs) {
      const term = document.createElement("dt");
      const detail = document.createElement("dd");
      term.textContent = t(label);
      detail.textContent = value;
      element.append(term, detail);
    }
  }

  function render() {
    document.documentElement.lang = french ? "fr" : "en";
    for (const node of document.querySelectorAll("[data-copy]")) {
      node.textContent = t(node.dataset.copy);
    }
    el("language").textContent = french ? "English" : "Français";
    el("language").lang = french ? "en" : "fr";
    el("result").hidden = !summary;
    el("prepare-button").disabled = !summary || pending;
    el("artifact").disabled = !summary || pending;
    el("packet").hidden = !packet;
    if (summary) {
      el("objective").textContent = summary.objective;
      const pairs = [
        ["checks", summary.acceptance.passed + "/" + summary.acceptance.checked],
        ["graph", `${summary.graph.nodes} ${t("nodes")} · ${summary.graph.edges} ${t("edges")}`],
        ["requests", summary.unknown_request_costs + "/" + summary.requests],
      ];
      if (summary.predecessor) pairs.push(["predecessor", summary.predecessor]);
      details(el("observations"), pairs);
    }
    if (packet) {
      const format = new Intl.NumberFormat(french ? "fr-CA" : "en-CA");
      details(el("packet-summary"), [
        ["reward", packet.agreement.reward_class],
        ["units", format.format(packet.agreement.amount)],
        ["sponsor", packet.agreement.sponsor],
        ["worker", packet.agreement.worker],
        ["expiry", format.format(packet.agreement.expires)],
        ["nativeStatus", t("unverified")],
        ["commercialStatus", t("unverified")],
      ]);
      details(el("technical"), [
        ["network", packet.agreement.chain_id], ["job", packet.native_job_id], ["commitment", packet.evidence_commitment],
      ]);
    }
    show(status);
  }

  async function call(action, data) {
    if (location.protocol !== "http:" || !["127.0.0.1", "localhost", "[::1]"].includes(location.hostname)) {
      throw new Error("companion");
    }
    if (!session) {
      const response = await fetch("/api/session", {headers: {"X-Harness-Client": "browser"}});
      if (!response.ok) throw new Error("companion");
      session = (await response.json()).token;
    }
    const response = await fetch("/api/frontier-capture/" + action, {
      method: "POST", headers: {"Content-Type": "application/json", "X-Harness-Token": session},
      body: JSON.stringify(data),
    });
    const outcome = await response.json();
    if (!response.ok) {
      if (outcome.error?.code === "TOKEN") session = null;
      throw new Error(outcome.error?.code || "unknown");
    }
    return outcome;
  }

  async function inspect() {
    const request = ++selection;
    const id = el("run").value;
    summary = packet = null;
    pending = true;
    show("loading");
    render();
    try {
      const result = await call("inspect", {run_id: id});
      if (request !== selection) return;
      summary = result;
      el("artifact").replaceChildren(...Object.keys(summary.artifacts).map(name => new Option(name, name)));
      show("loaded");
    } catch (error) {
      if (request === selection) show(error.message);
    } finally {
      if (request === selection) { pending = false; render(); }
    }
  }

  async function prepare() {
    if (!summary || pending) return;
    const file = el("agreement").files[0];
    if (!file || file.size > 32 * 1024) { show("fileLimit"); return; }
    const request = ++selection;
    const run = summary;
    const artifact = el("artifact").value;
    const references = {};
    for (const key of ["comparison", "costs", "attribution", "availability"]) {
      const value = el(key).value.trim();
      if (value) references[key] = value;
    }
    pending = true;
    packet = null;
    show("preparing");
    render();
    try {
      const result = await call("prepare", {
        run_id: run.run_id, revision: run.revision, artifact, references, agreement_json: await file.text(),
      });
      if (request !== selection) return;
      packet = result;
      show("prepared");
    } catch (error) {
      if (request === selection) show(error.message);
    } finally {
      if (request === selection) {
        pending = false;
        render();
        if (packet) el("packet-title").focus();
      }
    }
  }

  el("language").addEventListener("click", () => { french = !french; render(); });
  el("inspect").addEventListener("submit", event => { event.preventDefault(); inspect(); });
  el("prepare").addEventListener("submit", event => { event.preventDefault(); prepare(); });
  el("run").addEventListener("input", () => {
    ++selection;
    summary = packet = null;
    pending = false;
    show(null);
    render();
  });
  el("prepare").addEventListener("input", () => {
    if (pending && summary) { ++selection; pending = false; }
    packet = null;
    el("filename").textContent = el("agreement").files[0]?.name || "";
    if (summary) show("loaded");
    render();
  });
  el("download").addEventListener("click", () => {
    if (!packet) return;
    const blob = new Blob([JSON.stringify(packet, null, 2) + "\n"], {type: "application/json"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "FRONTIER-CAPTURE-" + packet.native_job_id.slice(0, 12) + "-PRIVATE.json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  render();
  if (/^wf_[a-f0-9]{24}$/.test(query.get("run") || "")) {
    el("run").value = query.get("run");
    inspect();
  }
})();
