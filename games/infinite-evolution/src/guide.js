// The reader replays the logged choices into a fresh economy. It never updates the running game.
let receiptOffset=0;
function guideHTML(tab) {
  const row=(k,v)=>'<div class="row"><span>'+k+'</span><strong style="max-width:62%;overflow-wrap:anywhere;text-align:right">'+v+'</strong></div>';
  const para=x=>'<p>'+x+'</p>',title=x=>'<h3>'+x+'</h3>',label=x=>'<p class="eyebrow">'+x+'</p>';
  const fold=(name,body)=>'<details><summary>'+name+'</summary>'+body+'</details>';
  const notice=para(t('Fictional US dollars and game SOV only. No cash value, conversion or real payment.',
    'Les dollars américains et les SOV du jeu sont fictifs. Ils n’ont aucune valeur monétaire et ne permettent ni conversion ni paiement réel.'));
  const scales=para(t('In the AGI scenario, your share is the net value you’ve earned out of a cumulative $15 quadrillion. In ASI, each delivery spans one year. Your share is that year’s profit divided by $128 quintillion, a million times the rounded 2026 world GDP reference of $128 trillion.',
    'En phase d’IAG, ta part correspond à tes bénéfices cumulés sur un potentiel de 15 billiards de dollars. En phase de superintelligence, chaque livraison couvre une année. Ta part est le bénéfice de l’année divisé par 128 trillions de dollars, soit un million de fois le PIB mondial de référence de 2026, arrondi à 128 billions de dollars.'))+
    para(t('Both scenarios are hypothetical. B means billion, T trillion, Qa quadrillion and Qi quintillion.',
    'Ces deux scénarios distincts restent hypothétiques. G signifie milliard, T billion, P billiard et E trillion.'));
  if(tab!=='book'){
    const link=(path,text)=>'<a target="_blank" rel="noopener noreferrer" href="'+path+'">'+text+'</a>';
    return (arcade?weaveGuide()+stellarGuide():'')+label(t('First flight','Premier vol'))+
      para(t('<strong>Fly close to three golden seeds. Your field makes them bloom.</strong> Fly to the lab to invent, prove it at the sanctuary, then deliver at the gateway. Invest your earnings to help Luma grow.',
        '<strong>Approche-toi de trois graines dorées. Ton champ les fait éclore.</strong> Passe au labo pour inventer, fais vérifier ton invention au sanctuaire, puis livre-la au portail. Réinvestis tes gains pour aider Luma à évoluer.'))+
      para(t('Tap or click a destination, drag or swipe. You can also steer with the arrows or <kbd>WASD</kbd>. Press <kbd>Enter</kbd> to fly to the nearest free objective.',
        'Touche une cible ou clique dessus. Tu peux aussi faire glisser ton doigt ou balayer l’écran. Au clavier, pilote avec les flèches ou <kbd>WASD</kbd>. Appuie sur <kbd>Entrée</kbd> pour voler vers la cible libre la plus proche.'))+
      para(t('Dodge red storms or dash through them with <kbd>Space</kbd>. Burst through a storm to clear it and recharge instantly. Bloom three seeds in quick succession for a shield. A hit can lower the next payment.',
        'Évite les tempêtes rouges ou traverse-les à toute vitesse avec la barre <kbd>Espace</kbd>. L’élan dissipe la tempête et se recharge aussitôt. Fais éclore trois graines d’affilée, sans traîner, pour obtenir un bouclier. Un choc peut réduire le prochain paiement.'))+
      fold(t('Intelligence Field Ω','Champ d’intelligence Ω'),
        para(t('Choose three of five gardens after your first flight. Violet ideas improve the price, golden power runs more machines and cyan links reach more buyers. The star signals a market need. A mix can beat a narrow focus.',
          'Dès le deuxième vol, fais fleurir trois jardins sur cinq. Le violet bonifie le prix, le doré alimente les machines et le turquoise élargit le marché. L’étoile indique un besoin. Parfois, la diversité rapporte plus.'))+
        para(t('Gardens grow slowly on their own during flight. Sweep your field over a seed to finish it. A bloom sends a pulse to its neighbour. Return often to grow a city. Inside the triangle between three blooms, storms cannot harm you.',
          'Les jardins poussent lentement pendant le vol. Fais passer ton champ sur une graine pour la faire éclore. Elle stimule sa voisine. Reviens souvent pour y faire naître une ville. Le triangle formé par trois jardins te protège des tempêtes.'))+
        para(t('From flight three, press Split or F, then choose a seed. A second field tends it while you fly elsewhere. Compute can unlock another field early, relays spread each pulse and instruments speed up growth. Only verified deliveries pay.',
          'Dès le troisième vol, appuie sur Diviser ou F, puis choisis une graine. Un champ s’en occupe pendant que tu voles ailleurs. Le calcul débloque plus tôt un autre champ, les relais propagent les impulsions et les instruments accélèrent la croissance. Seules les livraisons vérifiées rapportent.')))+
      fold(t('Eight flights','Huit vols'),
        para(t('Your net score after eight deliveries is a short challenge inside the longer journey. For a rematch, choose Pause → Start over → Replay this sky. Your score and equipment reset. The starting gardens and market signals repeat. Your decisions can change how rivals respond.',
          'Ton bénéfice après huit livraisons te donne un premier défi à relever. Pour tenter de battre ton record, choisis Pause → Recommencer → Rejouer ce ciel. Tu repars de zéro avec les mêmes jardins et les mêmes indices du marché. Tes choix peuvent changer la réaction de tes concurrents.')))+
      fold(t('Choose a crystal','Choisir un cristal'),
        para(t('From flight two, the three blooms reveal optional crystals. Pick one before delivery. Read the market hint and weigh the detour.',
          'Dès le deuxième vol, trois éclosions révèlent les cristaux. Tu peux en choisir un avant la livraison. Consulte l’indice du marché et vois si le détour en vaut la peine.'))+
        '<ul><li>'+t('<strong>Research</strong> improves your invention and can raise its price.','La <strong>recherche</strong> améliore ton invention et peut faire monter son prix.')+'</li><li>'+
        t('<strong>Security</strong> cushions two hits and earns buyer trust.','La <strong>sécurité</strong> amortit deux chocs et renforce la confiance du client.')+'</li><li>'+
        t('<strong>Cooperation</strong> brings in partners who can fill extra orders for a fee.','Une <strong>alliance</strong> permet à des partenaires de livrer des lots supplémentaires contre rémunération.')+'</li></ul>')+
      fold(t('A missing reply or a helping hand','Un reçu perdu ou un coup de main'),
        para(t('From generation 5, a reply may go missing. Fly to the archive to recover the original receipt. The buyer pays just once.',
           'À partir de la 5ᵉ génération, une confirmation peut se perdre. Vole jusqu’aux archives pour retrouver le reçu d’origine. Le client paie une seule fois.'))+
        para(t('From generation 6, a helper can tend one seed. Recall it at any time in Pause. You alone can spend the earnings.',
           'Dès la 6ᵉ génération, tu peux confier une graine à un assistant. Rappelle-le à tout moment dans le menu Pause. C’est à toi de décider comment réinvestir tes gains.'))) +
      fold(t('How to earn more','Comment gagner plus'),
        para(t('Two rivals compete for each buyer’s limited budget. Proof wins trust, research improves bids and equipment lets you fill more orders. New experiments need enough power and delivery capacity.',
          'Deux entreprises rivales se disputent le budget limité de chaque client. La preuve inspire confiance, la recherche bonifie ton offre et l’équipement augmente ta production. Il faut aussi assez d’énergie et de moyens de livraison.'))+
        para(t('Score equals sales minus operating costs. Investing moves cash into productive assets at cost. It adds no extra points. Each upgrade uses your earlier cash plus 65–79% of the latest profit.',
          'Ton pointage correspond aux ventes moins les frais d’exploitation. Réinvestir transforme des liquidités en capital au prix payé, sans ajouter de points. Chaque amélioration mobilise tes liquidités antérieures et de 65 à 79 % du dernier bénéfice.'))+
        para(t('Each contract has its own SOV terms. A fixed pool of one billion game SOV circulates. A 2.5% hold funds continuity. Volume counts transfers, including expenses and purchases. No fixed exchange rate applies.',
          'Chaque contrat fixe son propre règlement en SOV. Un milliard de SOV circulent dans le jeu. Une retenue de 2,5 % finance la continuité du service. Le volume comprend les virements, les frais et les achats. Il n’y a aucun taux de change fixe.')))+
      fold(t('FAST TAKEOFF Ω · Two scales','FAST TAKEOFF Ω · Deux échelles'),scales)+
      fold(t('A star for everyone','Une étoile pour tous'),
        para(t('At the orbital city, your next purchase can build the first of twelve collector sectors. At eight, maintain them with the requested garden or the corresponding upgrade. Follow the sun symbol to compare choices. If upkeep falls short, one sector goes dark.',
          'Dès la cité orbitale, tes achats peuvent alimenter le premier des douze secteurs de capteurs. À partir de huit, assure leur entretien grâce au jardin ou à l’amélioration demandée. Compare les choix marqués d’un soleil. Si l’entretien manque, un secteur s’éteint.'))+
        para(t('Only the stellar gardens can complete the ring. All twelve sectors running together unlock Type II. Your field turns golden and disperses storms. Keep the ring alive. Star power never adds dollars to the score.',
          'Seuls les jardins stellaires peuvent compléter l’anneau. Quand les douze secteurs fonctionnent ensemble, ta civilisation atteint le type II. Ton champ doré dissipe les tempêtes. Entretiens l’anneau. Capter la lumière ne rapporte aucun dollar en soi.')))+
      fold(t('From the lab to the game','Du labo au jeu'),
        para(link('https://github.com/MontrealAI/AGI-Alpha-Invention-Flywheel-Lab','ALPHA GENESIS FLYWHEEL Ω')+t(' asks what a new discovery makes possible. One experimental repair tool restored 138 missing file pairs. Direct retrieval used fewer bytes in every comparison. Recovery becomes useful when the source is out of reach.',
          ' étudie les possibilités qu’ouvre une découverte. Un outil expérimental a rétabli 138 paires de fichiers manquants. Le téléchargement direct a exigé moins d’octets dans chaque cas. La réparation prend tout son sens quand la source est inaccessible.'))+
        para(link('https://github.com/MontrealAI/CRYPTOGENESIS','SOVEREIGN Ω')+t(' published verification records for 15 TEST-Y blocks under common administration. A separate 56-block test recorded two licences funding two more orders. These tests establish no commercial revenue.',
          ' a publié les données de vérification de 15 blocs TEST-Y sous administration commune. Dans un essai distinct de 56 blocs, deux licences ont financé deux autres commandes. Ces essais ne démontrent aucun revenu commercial.'))+
        para(t('Luma’s inventions, markets and proof are game rules. This offline game runs no blockchain or AI service.',
          'Les inventions de Luma, les marchés et les preuves relèvent des règles du jeu. Ce jeu hors ligne n’exécute aucune chaîne de blocs et ne fait appel à aucun service d’IA.')))+
      notice+'<button type="button" data-act="licenses">'+t('Credits & licences','Crédits et licences')+'</button>';
  }
  const s=Econ.stats(e,fr),fmt=new Intl.NumberFormat(fr?'fr-CA':'en-US');
  const integer=n=>fmt.format(BigInt(n)).replace(/([,\s])/g,'$1<wbr>');
  const usd=n=>fr?integer(n)+' $ US':'$'+integer(n);
  const sov=n=>integer(BigInt(n)/1000000n)+(fr?',':'.')+String(BigInt(n)%1000000n).padStart(6,'0')+' SOV';
  const money=n=>Econ.money(n,fr);
  const profit=t('Net earned','Bénéfice net'),sales=t('Sales','Ventes'),cost=t('Operating costs','Frais d’exploitation');
  const cash=t('Cash','Liquidités'),capital=t('Invested at cost','Capital au coût d’achat');
  const reserve=t('Continuity reserve','Réserve de continuité'),agi=t('AGI · cumulative','IAG · cumul'),asi=t('ASI · latest year','Superintelligence · dernière année');
  const names=fr?['Curiosité','Calcul','Moteur solaire','Flotte de relais','Bouclier','Instruments']:['Curiosity','Compute','Solar drive','Relay fleet','Proof shield','Instruments'];
  const abilities=['mind','compute','energy','relay','shield','tools'].map((k,i)=>row(names[i],s.levels[k])).join('');
  const replay=Econ.newGame(e.seed,e.ascend),history=[];
  for(const [flags,hits,key,field] of e.log){
    const m=Econ.market(replay,fr);
    const r=Econ.settle(replay,{id:m.id,proof:true,research:!!(flags&1),security:!!(flags&2),coop:!!(flags&4),hits,...(field?{field}:{})},fr);
    if(!r)break;
    const visible=r.round<=s.count-receiptOffset&&r.round>s.count-receiptOffset-12;
    if(!visible){if(key!==null&&!Econ.invest(replay,key))break;continue}
    let purchase='';
    if(key!==null){
      const o=Econ.options(replay,fr).find(a=>a.key===key),before=BigInt(replay.sov);
      if(!o||!Econ.invest(replay,key))break;
      purchase=label(t('Reinvested','Réinvestissement'))+row(o.name,usd(o.cost))+
        row(t('Purchase','Achat'),sov(before-BigInt(replay.sov)));
    }
    const bonus=flags===1?t('Research','Recherche'):flags===2?t('Security','Sécurité'):flags===4?t('Cooperation','Alliance'):t('None','Aucun');
    history.push(fold(r.round+' · '+r.name+' · +'+money(r.net),
      label(r.buyer+' · '+(r.scenario==='AGI'?agi:asi))+
      row(t('Receipt','Reçu'),r.id)+(field?'<p>'+recipeLine(field)+'</p>':'')+row(t('Crystal','Cristal'),bonus)+row(t('Hits','Chocs'),hits)+
      row(t('Lots delivered','Lots livrés'),integer(r.units))+row(t('By partners','Par des partenaires'),integer(r.hired))+
      row(t('Price per lot','Prix du lot'),usd(r.price))+row(t('Rival offer','Offre concurrente'),usd(r.alternative))+
      row(t('Buyer budget','Budget du client'),usd(r.budget))+
      row(sales,usd(r.revenue))+row(cost,usd(r.cost))+row(profit,usd(r.net))+
      label(t('Settlement','Règlement'))+row(t('Gross payment','Paiement brut'),sov(r.grossSov))+
      row(t('Expenses','Frais'),sov(BigInt(r.grossSov)-BigInt(r.sov)))+row(t('Including reserve','Dont la réserve'),sov(r.reserve))+
      row(t('Net payment','Paiement net'),sov(r.sov))+purchase));
  }
  const last=history.pop();
  return (arcade?act('atlas',t('Evolution atlas','Atlas de l’évolution'),'primary')+(model.insight?para(model.insight):''):'')+label(s.world)+row(t('Verified deliveries','Livraisons vérifiées'),s.count)+
    (e.orbit?row(t('Solar collectors','Capteurs solaires'),e.orbit.sectors+' / 12')+
      row(t('Continuous Type II flights','Vols successifs de type II'),e.orbit.streak)+
      row(t('Next service','Prochain entretien'),fieldName(e.orbit.need==='power'?1:2)):'')+
    row(t('Capacity in lots','Capacité en lots'),Econ.compact(s.units,fr))+
    row(cash,money(s.cash))+row(capital,money(s.capital))+
    row(agi,Econ.percent(s.agiShare,fr))+row(asi,s.annual==='0'?'—':Econ.percent(s.asiShare,fr))+
    (last?'<div id="receipts">'+title(receiptOffset?t('Delivery history','Historique'):t('Latest delivery','Dernière livraison'))+last+'</div>':
      para(t('Your first invention goes here. Bloom three seeds to begin.','Ta première invention apparaîtra ici. Fais éclore trois graines pour commencer.')))+
    fold(t('Exact balances','Soldes exacts'),
      (arcade?row(t('Frontier share','Part de la frontière'),Econ.exactShare(e,fr)):'')+
      label(t('Lifetime · simulated USD','Cumul · dollars américains fictifs'))+
      row(sales,usd(s.revenue))+row(cost,usd(s.cost))+row(profit,usd(s.score))+row(cash,usd(s.cash))+row(capital,usd(s.capital))+
      row(agi,usd(e.agi))+(s.annual==='0'?'':label(asi)+row(t('Annual output','Production annuelle'),usd(s.annual))+row(profit,usd(s.annualNet)))+
      label(t('Game SOV','SOV du jeu'))+row(t('Available','Solde disponible'),sov(s.sov))+row(reserve,sov(s.reserve))+
      row(t('Transfer volume','Volume des virements'),sov(s.volume))+
      para(t('Cash plus capital equals net earnings. The reserve belongs to the service. Transfers never add to your score.',
        'La somme des liquidités et du capital correspond au bénéfice net. La réserve finance le service. Les virements n’ajoutent aucun point.')))+
    fold(t('Upgrade levels','Niveaux des améliorations'),abilities)+
    (history.length?fold(t('Earlier receipts','Reçus précédents')+' · '+history.length,history.reverse().join('')):'')+
    (s.count>12?'<div class="inline">'+(receiptOffset?act('newer',t('Newer','Plus récents')):'')+(receiptOffset+12<s.count?act('older',t('Older','Plus anciens')):'')+'</div>':'')+
    fold(t('How shares work','Calcul des parts'),scales)+notice;
}
