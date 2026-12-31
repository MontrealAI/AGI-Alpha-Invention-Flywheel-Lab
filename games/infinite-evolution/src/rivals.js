// Infinite Evolution • clockwork rivals and pickups. Each color is a whole texel.
function rivalSprite(name,frame=0){
  const f=frame&3,cache=rivalSprite.frames||(rivalSprite.frames=new Map()),key=name+f;
  if(cache.has(key))return cache.get(key);
  const n=name==='titan'?40:32,C=n/2,canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'),A=Array.from({length:n},()=>[]),bob=[0,-1,0,1][f];
  const palette={
    X:'100b2d',K:'080620',k:'22113c',D:'382355',B:'61508b',s:'b0a1e6',
    W:'ffffff',i:'fff7d7',Y:'fff58a',y:'ffdb35',g:'ffa21b',a:'fb6310',t:'b83a1c',
    J:'680b41',R:'bc0c32',F:'ff1837',S:'ff6949',P:'ffb994',
    M:'8b0e75',m:'e0189c',p:'ff51d2',L:'ffbbff',
    h:'381067',r:'5924a4',v:'9441fb',l:'bc8cff',
    T:'153272',u:'1758c9',d:'069cee',e:'00eadf',q:'6dfff7',Q:'d6ffff'
  };
  function dot(x,y,k){if(k!=='.'&&x>=0&&y>=0&&x<n&&y<n)A[y][x]=k}
  function bar(x,y,w,k){for(let i=0;i<w;i++)dot(x+i,y,k)}
  function rows(y,widths,k){widths.forEach((w,j)=>bar(C-(w>>1),y+j,w,k))}
  function stamp(x,y,art,mirror=false){
    art.split('/').forEach((row,j)=>{for(let i=0;i<row.length;i++)dot(mirror?n-x-i-1:x+i,y+j,row[i])})
  }
  function pair(x,y,art){stamp(x,y,art);stamp(x,y,art,true)}
  function glint(x,y,k){bar(x-1,y,3,k);dot(x,y-1,k);dot(x,y+1,k);dot(x,y,'W')}
  if(name==='chaser'){
    // Two exhaust jets, a ruby cowling and a little overbite.
    const fire=['ayWWya/agYYga/.ayyg./.gga../..a...','gyWWyg/gyWWyg/ayYYyg/.ayy../..g.../..a...','gYWWYg/gyWWyg/ayYYya/.gyyg./..yg../..a.../..a...','gyWWyg/ayYYya/.ayy../..g...'];
    pair(2,12,'....SS.../...SPFF../..SWFFRR./.SPFSRJJ./.SFFFRJB./SFFSRJBB./FFFRJBBs./.RFRJBss./.JJRJBsB./..DJDDB../..gsBBs../..iygga..');
    pair(3,2+bob,'S......../PS......./SPF....../SPFF...../.SFFFS.../.SFRFFF../.SFRRFFF./..FFRRRRR/..RFFRRRJ/...RFFRRJ/....RFRRJ');
    rows(5,[8,12,16,18,20,22,24,24,26,26,26,26,26,26,24,24,22,20,18,16,10,6],'J');
    rows(5,[8,12,16,18,20,22,24,24,26,26,26,26,26,24,24,22,20,16,12,8],'R');
    rows(5,[8,12,16,18,20,22,24,24,24,24,24,24,22,22,20,18,14,10],'F');
    pair(6,6,'......SSPP/....SPPSS./...PWWPS../..PWWPS.../.SPPS...../.SS.......');
    rows(10,[6,14,18,20,20,20,20,20,18,16,14,10,6],'J');
    rows(11,[16,18,20,20,20,20,20,18,16,14,10],'K');
    pair(7,12,'Wi....../WWWY..../iWWWWY../.iWWWWY./..iWWWi./...YY...');
    pair(5,17,'FSJ/.FS/.RF');
    stamp(12,18,'i......i/WWiiiiWW/.W....W.');
    stamp(13,6,'.YggY./.gYYg./..gg..');
    pair(10,22,'SFFRRR/.SPSSS/..RSSR');
    pair(3,19,'R....../SF...../BFR..../sBBRR../YgsBBRJ/.aygssB/.JaaagB');
    stamp(3,24,fire[f]);stamp(3,24,fire[(f+2)%4],true);
    glint(9+f,9-f%2,'P')
  }else if(name==='slicer'){
    // Two forged crescent cutters turn together through half a revolution.
    const arc=[
      '...........qqqqqqqqqQ.......',
      '.......qqqQWWWWWWWWq........',
      '.....qqWWWWQqqqqqqe.........',
      '....qWWWqqqeeeeeed..........',
      '...qWWqeeeddddduu...........',
      '..qWqeeeduuuuuu.............',
      '.qWqedddulllll..............',
      '.Wqeddulllvv................',
      'qQeudulvvr..................',
      'qeddulvr....................',
      'qedulvr.....................',
      'eduulr......................',
      'dduvr.......................',
      'duvr........................',
      'uvr.........................',
      'vr..........................',
      'r...........................'
    ];
    const angle=f*Math.PI/4,c=Math.cos(angle),s=Math.sin(angle);
    for(let j=1;j<31;j++)for(let i=1;i<31;i++){
      const x=i-15.5,y=j-15.5;
      for(const d of [1,-1]){
        const col=arc[Math.round((y*c-x*s)*d+13.5)]?.[Math.round((x*c+y*s)*d+13.5)];
        if(col&&col!=='.')dot(i,j,col)
      }
    }
    rows(6,[6,10,14,16,18,18,20,20,20,20,20,20,20,20,18,18,16,14,10,6],'h');
    rows(6,[6,10,14,16,18,18,20,20,20,20,20,20,20,18,18,16,14,10,6],'l');
    rows(7,[6,10,14,16,16,18,18,18,18,18,18,18,18,16,16,14,10,6],'v');
    rows(9,[8,12,14,16,16,18,18,18,18,18,16,14,12,8],'r');
    rows(10,[8,12,14,16,16,16,16,16,16,14,12,8],'K');
    pair(9,12,'QQ...../WWWQ.../WWWWWQ./.WWWWW./..qWW../...e...');
    stamp(13,18,'.qqqq./q....q');
    pair(7,10,'..Wq./.Qe../.e...');
    pair(9,21,'l....../.lqeee./..lvvve');
    glint([13,20,17,10][f],[7,9,24,22][f],'q')
  }else if(name==='mimic'){
    // A mobile lens looks left and right under two sets of serrated shutters.
    pair(1,5+2*bob,'p........./Lp.......p/pLp....ppL/.pLppppLLp/.pLLLppppm/.mpLpppmmm/..mppmmMMv/..MmmMMrvv/...MmMrvvl/....MrvvlL/.....hrrr.');
    pair(2,17-bob,'...mlvvv./..pLvmvvv/.pLpmMrrr/pLmmMhrv./pmMMhrv../mM.hrv.../M..rv..../...r.....');
    stamp(13,1,'.pLLp./pLWWLp/.pLLp./..mm../..mm..');
    rows(5,[8,14,18,20,22,24,24,26,26,26,26,26,26,26,26,26,24,24,22,20,18,16,12,8,4],'M');
    rows(5,[8,14,18,20,22,24,24,26,26,26,26,26,26,26,24,24,22,20,18,16,12,8],'p');
    rows(6,[8,14,18,20,22,22,24,24,24,24,24,24,24,24,22,22,20,18,14,10],'m');
    rows(8,[8,14,18,20,22,24,24,24,24,24,24,24,22,20,18,14,8],'K');
    rows(10,[8,12,16,18,20,20,22,22,20,20,18,16,12,8],'L');
    rows(10,[8,12,16,18,20,20,22,22,20,18,16,12,8],'W');
    const x=10+[0,3,0,-3][f];
    stamp(x,10,'....mmmm..../..mppppppm../.mpmmmmmmpp./.pmMKKKKMmp./pmMKKKKKKMmp/pmKKKKKKKKmp/pmKKKKKKKKmp/pmMKKKKKKMmp/.pmMKKKKMmp./.mpmmMMmmpp./..mppppppm../....mmmm....');
    stamp(x+2,12,'.WW./WWW./WW..');
    stamp(x+7,17,'Lp/.p');
    pair(5,6,'......LWWLL/....LLLpppp/..LLppp....');
    pair(7,23,'mM....../.pM....../..pLvmmmp/....pLllp/......ppp');
    glint(9+f,8-f%2,'L')
  }else if(name==='titan'){
    // Horned heliostat. Its furnace shines through a gold crown and jaw.
    pair(1,3+bob,'..Y........../.YY........../.WY........../.WYg........./YWYg........./YWyg........./YWyga......../iYygga......./Yyyggaa....../Ygggyaaa...../.yggYyyyyg.../.gggYYYyyyyg./..ggaagggggga/...aagaaatttt/....tttJJJJJJ');
    pair(1,19-bob,'...gaaaa....../..yYYygaa...../.yYWWYyggg..../.yYgYYyyggga../.yggaaggggaa../gygaRRaattta../ygaaRSRRaaat../gaaRFSSFRtaa../aaRSSYYFSRat../aRFYyYaSFRRa../atyySa..RRR.../tyga.....RR.../ya........R.../g.............');
    rows(8,[10,16,20,24,26,28,28,30,30,30,32,32,32,32,32,32,32,32,30,30,28,28,26,24,22,20,16,12,8,4],'J');
    rows(8,[10,16,20,24,26,28,28,30,30,30,32,32,32,32,32,32,32,30,30,28,28,26,24,22,20,16,12,8],'a');
    rows(9,[10,18,22,24,26,26,28,28,28,30,30,30,30,30,30,28,28,26,26,24,22,20,18,14,10],'g');
    rows(10,[12,18,22,24,24,26,26,28,28,28,28,28,28,28,26,26,24,22,20,18,14,10],'t');
    rows(12,[12,18,22,24,26,26,28,28,28,28,28,28,26,26,24,22,20,18,14,8],'K');
    pair(8,15,'FSS......../SYYyS....../YWWWYyS..../YWWWWWWYS../.YWWWWWWWYS/..YWWWWWWY./...YWWWWY../....Yyyy...');
    pair(6,22,'ggatF......../ygaaatFF...../Yyygaaatt..../.Yyyggaat..../..gyaaaat..../...atttt.....');
    stamp(13,24,'..F........F../.YYYyyyyyyYYY./.WWWWWWWWWWWW./..WW..YY..WW../..WW......WW../...W......W...');
    if(f%2)stamp(17,28,'.FSSF./FSYYSF/.aaag.');
    pair(8,29,'aag........./.yYYg......./..gYYyga..../...agYyyyggg/....tagYyggg/......taaaaa/........tttt');
    pair(8,1,'...........Y/..........YY/.........YYW/Y.......YYWY/yY.....gYWWy/gyY...gYWWyg/gyyY.gYWWygg/.gyyYyYYygga/.gyyyyyyggat/..gyyygggaat/..YWWYYYYyyy/.YYyyygggggg/.Yygggggaaaa/Yygaaatttttt/ggat........');
    stamp(15,6,'....YY..../...YWWY.../..YWSFSY../.YWSFFFRY./YWSFFFRRRY/.YSFFRRRY./..YSRRRY../...YRRy.../....yy....');
    pair(6,13,'....Ygg....../..Yyga......./.YYgat......./YYgat......../yga..........');
    pair(15,35,'.gyyY/.aggy/..agt/...a.');
    glint(17+f,10+bob,'Y');glint(9+f,12,'i');
    if(f%2)pair(9,16,'.yYy./.YYY./..YW.')
  }else if(name==='spark'){
    // A doubled 16×16 grid keeps the small pickup crisp at its native play size.
    const widths=[
      [2,2,4,4,6,8,12,16,16,12,8,6,4,4,2,2],
      [2,2,2,4,6,8,10,16,16,10,8,6,4,2,2,2],
      [2,2,4,4,6,6,10,14,14,10,6,6,4,4,2,2],
      [2,2,2,4,4,8,12,16,16,12,8,4,4,2,2,2]
    ][f];
    widths.forEach((w,j)=>{
      for(let i=0;i<w;i++){
        const d=Math.min(i,w-i-1),v=Math.abs(7.5-j);
        const k=d===0?(w===2&&v<7?'g':'a'):d===1&&v>1?'y':d===1?'Y':v>1.5?'Y':'W';
        const x=16-w+i*2;
        bar(x,2*j,2,k);bar(x,2*j+1,2,k)
      }
    });
    rows(8,[2,2,4,4,6,10,10,14,14,10,10,6,4,4,2,2],'W')
  }else if(name==='battery'){
    // Sapphire battery in an aquamarine shield. A double keyline isolates the bolt.
    rows(2,[4,10,16,22,28,28,28,28,28,28,28,28,28,28,26,26,26,24,24,22,20,18,16,14,12,10,8,6,4],'u');
    rows(1,[4,10,16,22,28,28,28,28,28,28,28,28,28,28,26,26,26,24,24,22,20,18,16,14,12,10,8,6,4,2],'q');
    rows(3,[4,10,16,22,24,24,24,24,24,24,24,24,22,22,22,20,20,18,16,14,12,10,8,6,4,2],'e');
    rows(5,[4,10,16,20,20,20,20,20,20,20,20,18,18,18,16,16,14,12,10,8,6,4,2],'T');
    rows(6,[6,12,16,18,18,18,18,18,18,16,16,16,14,14,12,10,8,6,4,2],'u');
    for(let j=8;j<24;j++)for(let i=6;i<16;i++)if(A[j][i]==='u')dot(i,j,'d');
    const bolt='.........WWWWW./........WWWWW../.......WWWWW.../......WWWWW..../.....WWWWW...../....WWWWW....../...WWWWW......./..WWWWWWWWWWWWW/.WWWWWWWWWWWWW./WWWWWWWWWWWWW../.......WWWWW.../......WWWWW..../......WWWW...../.....WWWW....../.....WWW......./....WWW......../....WW........./...WW........../...W...........';
    stamp(8,8,bolt.replaceAll('W','T'));
    stamp(8,7,bolt);
    pair(3,6,'QQWWQ/QW.../Q..../q....');
    glint(6+f,5-bob,'Q');glint(24-f,23+bob,'q')
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let k=A[y][x];
    if(!k&&name!=='spark'&&(A[y-1]?.[x]||A[y+1]?.[x]||A[y][x-1]||A[y][x+1]))k='X';
    if(k){ctx.fillStyle='#'+palette[k];ctx.fillRect(x,y,1,1)}
  }
  cache.set(key,canvas);return canvas
}
