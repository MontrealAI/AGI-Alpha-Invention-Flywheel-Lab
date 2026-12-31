// Infinite Evolution • hand-drawn arcade tiles. Every opaque texel is a palette entry.
function pixelSprite(key,frame=0){
  const cache=pixelSprite.frames||(pixelSprite.frames=new Map()), f=frame&3, id=key+f;
  if(cache.has(id))return cache.get(id);
  const n=key==='leaf'?20:key==='storm'?24:40, canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'), A=Array.from({length:n},()=>[]), move=[0,-1,0,1][f];
  const colors={
    X:'130e34',D:'302055',B:'554080',b:'7868ad',s:'aaacdf',c:'d0e5ff',i:'fff2da',W:'ffffff',
    K:'070922',k:'211744',h:'3d2a6b',r:'713cc0',v:'9f55ff',l:'c78cff',p:'f7beff',m:'fd8de7',P:'ffa6c1',
    o:'803252',t:'bf5542',a:'fb8a26',g:'ffbf29',y:'ffe75a',Y:'fff7b6',
    T:'18417c',u:'2065ad',d:'1599c1',e:'13e2dc',q:'89ffed',Q:'d7fffe',
    J:'600e46',R:'b82046',F:'ff3448',S:'ff7858'
  };
  function dot(x,y,col){if(y>=0&&y<n&&x>=0&&x<n&&col!=='.')A[y][x]=col}
  function rect(x,y,w,h,col){for(let j=0;j<h;j++)for(let i=0;i<w;i++)dot(x+i,y+j,col)}
  function tile(x,y,art,flip=false){
    art.split('/').forEach((row,j)=>{for(let i=0;i<row.length;i++)dot(x+(flip?row.length-1-i:i),y+j,row[i])})
  }
  function rows(x,y,widths,col){
    widths.forEach((w,j)=>rect(x-(w>>1),y+j,w,1,col))
  }
  function spark(x,y,col='Y',size=1){
    rect(x-size,y,size*2+1,1,col);rect(x,y-size,1,2*size+1,col);dot(x,y,'W')
  }
  const flipPair=(x,y,art)=>{tile(x,y,art);tile(n-x-art.split('/')[0].length,y,art,true)};
  const wing='..pppl..../.pWlvvl.../plvvvrp.../plrvvmpl../lvrrlvpll./vrlpllrvvl/rlvvrrrrvp/vrrrllpppl/rpllrvvvrl/lrvvrrrlpr/..rrrvpll./....llpr../.....rv...';
  const fan='...YYyy.gg./..YWyygyYyY/.WYyggygYya/WYygagyyya./Ygagagyga../ggaaayga.../..ttgaa..../....yga..../.....ya..../.....tya...';
  if(['luma','happy','ouch','comet','wink','echo','ally','guide'].includes(key)){
    const dash=key==='comet',guiding=key==='guide',echo=key==='echo',ally=key==='ally';
    // The pilot's left wing, the shape of the antennae, and the lenses
    // stay legible when each little companion is only twenty pixels tall.
    if(echo)Object.assign(colors,{o:'163b83',g:'00ebec',a:'1588e1',t:'155cac',y:'9affff',Y:'f1ffff',b:'3b75d5',c:'91f9ff',s:'4cd4f2',r:'0670d5',v:'22b5ff',l:'43f5ff',p:'90fff4',m:'63c7ff'});
    if(ally)Object.assign(colors,{o:'8d185f',g:'ff62b6',a:'e8228c',t:'a42084',y:'ffbcd0',Y:'ffedef',b:'983774',c:'ffcfe0',s:'ffa1d7',r:'ac1764',v:'ff307e',l:'ff77be',p:'ffd1da',m:'ff826a'});
    if(dash)Object.assign(colors,{b:'963964',c:'fff6bc',s:'ffbf52',r:'c24320',v:'ff9800',l:'fff285',p:'fffcdb',m:'ff7644'});
    const cheer=key==='happy', hurt=key==='ouch', lift=cheer?-2:hurt?1:move;
    // Twin winglets pivot at the shoulder. The near one silhouettes against open sky.
    tile(26,16+move,wing,true);tile(1,14+move*2,wing);
    tile(2,23+move,'..pplvvlr/.plWllppl/pvlrrvrrl/lrrvlpp../rvlpp..../plv......');
    tile(7,23,'.oyg./oYmag/gyvpa/.taa.');
    for(const [x,y] of [[11,31+move],[21,32-move]]){
      tile(x-2,y+4,f%2?'..dee./.eqqe./qQe.../e.....':f===2?'..eqq/.qWQe/qWe../e....':'..de./.eQe./qee..');
      tile(x,y,'.Bssc./BicccB/WWicas/iWsysb/cgyta./.ato..')
    }
    tile(12,24,'...DBBBBBB.../..BgyYYYygt../.sWtaaaatso../cWiWWccccscb./WWWWYyggaccsb/WicsyarpggcBb/iccyapWvlgcBb/cssagvrvgtbb./.cssagggtsb../..bssssbbB.../....BBB......');
    if(dash){
      tile(25,27,'..BBssacyYYg../BccccagYWWYga./iWWWiaaYiiYga./cccsbtoaaaaa../bbBB....tt....');
    }else if(guiding||key==='wink'){
      // A little passing wave, one ivory finger raised.
      tile(28,21+move,'........Y../....c..YWY./...cWccWWa./.BBiWiWiiag/sscyiiWggt./cWcoyYgat../csagggt..../bgYgto...../Bato.......');
    }else tile(26,25+lift,'.....BBB../....gWict./.sssyWica./Wiicctga../cicsast.../sbbB......');
    tile(7,26+lift,'..BcccB./.oYgsiWc/oiWygiWc/tWWatosb/aicaoBB./.gtB....');
    // Enamel shell and amber gasket.
    rows(21,5,[10,16,20,22,24,26,27,29,29,30,30,30,30,30,29,28,27,25,23,20,17,13,8],'b');
    rows(21,5,[10,16,20,22,24,26,27,28,29,29,29,29,29,28,27,26,25,23,20,17,12],'s');
    rows(21,6,[15,19,21,23,25,26,27,27,27,27,26,26,25,24,22,20,18,15],'c');
    rows(20,6,[12,17,20,22,23,24,24,24,24,23,23,22,20,18],'W');
    tile(7,12,'...cc.../..cWc.../.cWcc.../.WWcs.../iWcs..../iWss..../icsbc.../.sscyg../.bgyWya./..gytto./...tooa.');
    tile(14,6,'..Wiiicccc.../.WWWWiiicclp./WWWWiiiWccclp/.WWiipWsccll.');
    tile(12,10,'.Wi./iWWi/.Wi.');
    if(f===2)spark(19,6,'W');
    rows(24,8,[8,14,18,20,22,24,24,25,26,26,26,26,26,25,24,22,20,16,11],'o');
    rows(24,8,[8,14,18,20,22,24,24,25,26,26,26,26,25,24,22,20,18,14],'g');
    rows(24,9,[11,17,19,21,22,23,24,24,24,24,24,23,22,20,18,15],'h');
    rows(24,10,[14,18,20,21,22,23,23,23,23,23,22,21,19,15],'k');
    rows(24,12,[17,19,21,22,22,22,22,21,19,16],'K');
    rect(19,8,9,1,'Y');rect(17,9,5,1,'W');rect(15,10,3,1,'Y');
    tile(13,11,'...bbh../..shh.../.bb...../.h......');
    tile(11,19,'Y./i./.Y/.i');rect(18,25,9,1,'Y');rect(23,25,4,1,'W');
    tile(30,22,'..ro./.h.../.....');
    if(cheer)tile(33,20,'.Y.g./.Ygyg/iWiya/iWyg./ass../ob...');
    // Floating amethyst lenses have a two-tone gleam even at 1× scale.
    if(cheer){
      for(const x of [15,27])tile(x,15,'..ppp../.pWWWp./pWl.lWp/Wl...lW/l.....l');
      tile(22,20,'ipppi/.Pmm./..P..')
    }else if(hurt){
      tile(15,14,'pi..../.ip.../..ip../...ii./..ip../.ip.../pi....');
      tile(28,14,'pi..../.ip.../..ip../...ii./..ip../.ip.../pi....',true);
      tile(22,21,'.ppp./p...p');
      tile(32,18,'.q./qQe/.e.');
    }else if(dash){
      for(const x of [15,27])tile(x,14,'...y.../..yYy../..YWY../yYWWWYy/..YWY../..yYy../...y...');
      tile(22,20,'Y...Y/.YyY./..a..');
    }else if(guiding){
      tile(15,15,'..ppp../.pWWWp./pWl.lWp/Wl...lW/l.....l');
      tile(28,13,'.vlv./vrrlv/hrWWp/rpWWW/krWWl/hrrvl/lvvlp/pWWp./.mp..');
      tile(22,20,'ipppi/.Pmm./..P..')
    }else if(f===3){
      for(const x of [15,27])tile(x,17,'v.....v/ppppppp/.lllll.');
      tile(22,20,'p...p/.ppp.');
    }else{
      tile(15,13,'..vlv../.vrrlv./lhrWWpl/vrpWWWp/vkrWWvl/lhrrrvl/plvvplp/.pWWpp./..lmv..');
      tile(28,13,'.vlv./vrrlv/hrWWp/rpWWW/krWWl/hrrvl/lvvlp/pWWp./.mp..');
      tile(22,20,'p...p/.ppp.');
    }
    tile(14,21,'mPmm/.Pm.');tile(31,21,'mPm/.Pm');
    if(key==='wink'){
      for(let y=13;y<21;y++)rect(15,y,7,1,'K');
      tile(15,16,'.....lp/..lpWWl/pWWpp../ll.....')
    }
    if(!hurt&&!cheer&&!guiding&&!dash&&f===1)spark(31,15,'p');
    tile(7,14,'..Wi./.Wicc/iiyag/iyYya/cagto/.to..');
    // Tender brass ginkgo antennae.
    tile(4+move,1,fan);tile(25-move,1,fan,true);
    tile(11+move,8,'.gYg./gyYat/.taa.');tile(26-move,7,'.gYg./gyYat/.taa.');
    if(echo||ally){
      tile(16,4,ally?'..yYy..Yy../.iWWyiWYy../.gWWYYWga../..agWYa..../...tga.....':'....Yy..../...YWWy.../..YWYggt../...agygo../....ta....')
    }
    if(guiding||key==='wink'){
      tile(33,18+move,'....W../...iWc./.c.icc./cicWicW/siWWiic/bccicc./byyyga./.taa...');
      spark(38,15+move,'Y')
    }
    if(cheer||guiding){spark(35,5+move);spark(3,12-move,'p')}
    if(dash){
      tile(0,23,'...yyYWY....../yyYWWYYYYyggy./.yYYyygt....../...ggyYy...../');
      spark(36,11,'Y',2)
    }
  }else if(key==='leaf'){
    tile(1,1,'.....yYy..gyY...../...yYYWyg.gyYWyg../..yWYyyyg.gyYYWyy./.yWYyygyg.gyYyyYYg/yWYyyggygagyYyggyY/YYyggagygggyygggyY/yyggaggyggyyggaagy/yggaggaygyyggaaggg/ygaggaaagygggaagga/ggt.tagagyggaa.tag/.....atagygga...../.......agyga....../........gyg......./........gy......../.......gy........./......gy........../.....gy...........');
    spark([4,8,12,15][f],[4,5,5,4][f],'Y',1);
    if(f===1||f===3)spark(14,13,'y')
  }else if(key==='storm'){
    // A little thunder burr with a jagged corona and hot coal cheeks.
    tile(1,1,'.........RF.........../...FR....FSF.....FR.../...FFR..RFySF...RFF.../...RSFJRFSyyFF.RFSF.../....RFFFyyyyFFFFyF..../F...RFSSSFFFSyySFF..RF/SFRRFSFFFFRRRFFSFFFFSF/.FSFFFRRRJJJJRRRFFSSF./..FSFRJJJJJJJJJJRFSS../..RFRJJJJJJJJJJJJRF.../...FRJJJJJJJJJJJJRF.../..FFRJJJJJJJJJJJJRF.../.FSFRJJJJJJJJJJJJRRFF./SFFFRRJJJJJJJJJJJRFSSF/FF..FFRRJJJJJJJJRFFFSS/....FRFFRRRJJJRFFF..FF/...RFFSSFFFFFFFSSF..../...FFSFFSSFSSSSFFFR.../..RFF...FFSFFF...FF.../..RF.....FSFF.....FR../..........FF........../..........R...........');
    flipPair(5,9+move,'Wyi.../.WYyi./.YYyiY/..gyy.');
    tile(9,14+move,'.p..p./.p..p.');
    spark([4,20,18,5][f],[5,4,16,17][f],'S',f%2);
  }else{
    const lab=key==='lab',proof=key==='proof';
    const dark=lab?'T':proof?'r':'t',tint=lab?'d':proof?'v':'a',neon=lab?'e':proof?'l':'g',light=lab?'q':proof?'p':'y';
    // Each station sits on a miniature floating clockwork island.
    function stand(){
      rows(20,27,[26,32,36,38,38,36,32,28,22,16,10,6,2],'D');
      rows(20,28,[28,34,36,36,34,30,26,20,14,8,4],'o');
      rows(20,28,[28,34,36,34,32,28,22,14],'g');
      rows(20,28,[26,32,34,34,30,22],'Y');
      rows(20,29,[26,30,32,26],'B');
      rows(20,29,[24,28,30],'b');
      rows(20,29,[22,26],'c');
      rows(20,30,[22,16],light);
      rows(20,31,[12],'W');
      flipPair(5,32,'oagYyag.../.oyaotYga./..otaooya./.....ta...');
      flipPair(2,29,'gYygg/igaay/golyt/.plv./.lv../..r..');
      tile(15,33,'.YggggggY./.gyggggyg./..agyWya../...gppa.../....vl..../....rr....');
      rect(18,35,4,1,neon);rect(19,35,2,1,light);dot(19,35,'W');
      flipPair(8,30,'WWYY./..ggg');
    }
    function towers(y){
      for(let i=0;i<2;i++){
        const x=i?31:3;
        rect(x,y+6,6,23-y,'D');
        rect(x+1,y+6,4,23-y,dark);rect(x+2,y+6,2,23-y,neon);
        rect(x+2,y+7,1,19-y,light);
        tile(x-1,y,'...Yg.../..Yyga../.Yivvga./.gplvra./aglvvrgt/gYygggat/.gYYYga./.atbsta.');
        tile(x-1,26,'.gscctg./.ayyyga./agYgggat/gYiaaagy/.aaaaaa.');
      }
    }
    stand();
    if(lab){
      // The induction coils feed a flask that rolls from turquoise to ice.
      flipPair(3,12,'.....gYYg/....Ygggt/...Ygaatt/..Ygtt.../.Ygt...../igta...../ga.......');
      towers(15);
      rows(20,7,[12,14,14,10,10,10,10,10,12,14,16,18,20,22,22,24,24,24,24,22,20,18,14],'X');
      rows(20,9,[10,8,8,8,8,8,10,12,14,16,18,20,20,22,22,22,22,20,18,16],'Q');
      rows(20,10,[6,6,6,6,8,10,12,14,16,18,18,20,20,20,20,18,16,14],'T');
      tile(17,11,'d..ce./d..ce./d..qe./d..ed.');
      tile(13,7,'.aYyyyyyyyyga./gWWYgggggyyyga/.agcaaggggyta./...tttttttt...');
      rows(20,18,[12,16,18,18,20,20,20,18,16,14],'d');
      rows(20,19,[16,18,18,18,18,16,14,12],'e');
      rows(20,20,[12,16,16,16,14,12],'q');
      for(let x=13;x<27;x++){
        let y=18+[0,0,1,1,1,0,0,-1,-1,-1,0,0,1,1][(x+2*f)%14];
        dot(x,y,'q');dot(x,y+1,'W')
      }
      tile(11,20,'Wq.../WW.../WW.q./.QW../.qq..');
      tile(22,20,'...ee/.WW.q/.eQe./..de.');
      tile(15,16,'.q./qWq/.e.');
      tile(19,11+move,'Qq/qe');
      tile(16,4-move,'Qe/qd');tile(22,2+move,'.Q./Qeq/.e.');
      spark(12,8-move,'q');spark(27,23+move,'Q');spark(20,23-move,'W',1);
      tile(12,27,'gYya........ayYg/.agyYyyyyyyYyga./..aagcWWWWcgaa../...tttttttttt...');
    }else if(proof){
      // Facets meet below a gold seal. Two arches support the suspended stone.
      flipPair(2,6,'..y........../..gy...agyyYy/..gy..gygtta./.gygaigat..../.Yyggya....../.gagya......./gagYg......../ggYg........./giga........./giya........./gyya........./agyat......../.ayaga......./..ayaga....../..tayaga...../...tayaga..../....tayaga.../.....tayaga..');
      towers(18);
      const top=4+move;
      const widths=[2,4,6,8,10,12,14,16,18,20,22,24,24,22,20,18,16,14,12,10,8,6,4,2];
      widths.forEach((w,j)=>{
        for(let x=20-w/2;x<20+w/2;x++){
          const dx=Math.abs(x<20?19-x:x-20),dy=Math.abs(j<12?11-j:j-12);
          const facet=dy>dx*2?0:dx>dy*2?2:1;
          let ink=(j<12?x<20?'plv':'vlr':x<20?'vrr':'rlv')[facet];
          if(dx+dy===11)ink='p';else if(dx+dy===10)ink= j<12?'W':'l';else if(dx+dy<8)ink=dx+dy<6?'h':'r';
          dot(x,j+top,ink);
        }
      });
      for(let pass=0;pass<2;pass++){
        const pen=pass?'Y':'D',s=pass?3:5;
        for(let i=0;i<5;i++)rect(13+i+pass,10+i+pass+top,s,s,pen);
        for(let i=0;i<8;i++)rect(17+i+pass,14-i+pass+top,s,s,pen);
      }
      for(let i=0;i<8;i++)dot(18+i,top+15-i,'W');
      tile(13,27,'...ayyyyyya.../.agyYYYYYYyga./gyyyyyyyyyyyyg/.atttttttttta.');
      spark(20,3+move,'p',2);spark(11+f,14-f+move,'W');spark(27,19+move,'p');
    }else{
      // Amber iris, rising sun and twin cobalt cupolas.
      const arc=[10,16,20,24,26,28,30,30,32,32,34,34,34,34,34,34,34,34,34,34,34,34,34,34,34,34];
      for(const [offset,col] of [[0,'D'],[1,'g'],[2,'Y'],[3,'a'],[4,'t'],[5,'Y'],[6,'g'],[7,'a'],[8,'t']]){
        rows(20,4+offset,arc.slice(0,26-offset).map(w=>Math.max(2,w-2*offset)),col)
      }
      towers(13);
      flipPair(3,7,'....iWg/...WYy./..WYyt./.iYyt../.ggt...');
      rows(20,9,[6,12,14,16,18,20,20,22,22,22,22,22,22,20,20,18,16,14,12,6],'o');
      rows(20,10,[6,12,14,16,18,18,20,20,20,20,20,20,18,18,16,14,12,6],'Y');
      rows(20,11,[8,12,14,16,16,18,18,18,18,18,18,16,16,14,12,8],'g');
      rows(20,12,[8,12,14,14,16,16,16,16,16,16,14,14,12,8],'a');
      rows(20,12,[8,12,14,14,16,16,16,16,16,16,14,14,12,8],'o');
      tile(13,13,'....YYYYYY..../...YWWWWWWY.../..YWW....WWY../.YWW......WWY./.YW........WY./.YW........WY./.YW........WY./.YWW......WWY./..YWW....WWY../...YW....WY.../WWWWW....WWWWW/YYWYY....YYWYY');
      tile(12,27,'..gggyyyyyyggg../.YyyyYYYYYYyyyY./.aaattttttttaaa./YyyyyYYYYYYyyyyY/taaaaaaggaaaaaat');
      tile(14,1,'....gggg..../..ygYWWYgy../.yrpyWWypry./YYarpWWpraYY/.agglyylgga./...agllga.../....agga....');
      spark([10,12,16,19][f],[15,12,10,10][f],'W');spark(28,22+move,'Y');
    }
  }
  // One dark pixel of keyline maintains contrast against both sun and night.
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let c=A[y][x];
    if(!c&&(A[y-1]?.[x]||A[y+1]?.[x]||A[y][x-1]||A[y][x+1]))c='X';
    if(c){ctx.fillStyle='#'+colors[c];ctx.fillRect(x,y,1,1)}
  }
  cache.set(id,canvas);return canvas
}
