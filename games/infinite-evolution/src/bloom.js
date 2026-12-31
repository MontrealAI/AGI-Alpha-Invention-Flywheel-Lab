// Intelligence Field • miniature ginkgo gardens on floating basalt.
function bloomSprite(kind,rank,frame=0){
  const f=frame&3,cache=bloomSprite.frames||(bloomSprite.frames=new Map()),key=kind*24+rank*4+f;
  if(cache.has(key))return cache.get(key);
  const n=36,canvas=document.createElement('canvas');
  canvas.width=canvas.height=n;
  const ctx=canvas.getContext('2d'),A=Array.from({length:n},()=>[]),sway=[0,-1,0,1][f];
  const colors={
    X:'130e34',D:'302055',B:'554080',b:'9288cc',s:'b7bcf0',c:'d0e5ff',i:'fff2da',W:'ffffff',
    o:'803252',t:'bf5542',a:'fb8a26',g:'ffbf29',y:'ffe75a',Y:'fff7b6',
    u:'145167',d:'128978',e:'22cb87',q:'89f578',Q:'e7ff9e',
    h:['432074','91274a','193b85'][kind],r:['7333ce','e3511b','1469cc'][kind],
    v:['ad59ff','ff9722','04c0ee'][kind],l:['e092ff','ffdc28','24fff3'][kind],
    p:['ffcdff','ffff9e','a6ffff'][kind]
  };
  function dot(x,y,k){if(k!=='.'&&y>=0&&x>=0&&x<n&&y<n)A[y][x]=k}
  function bar(x,y,w,k){for(let i=0;i<w;i++)dot(x+i,y,k)}
  function strip(x,y,h,k){for(let i=0;i<h;i++)dot(x,y+i,k)}
  function shape(x,y,ww,k){ww.forEach((w,j)=>bar(x-(w>>1),y+j,w,k))}
  function stamp(x,y,art,flip=false){
    art.split('/').forEach((line,j)=>{for(let i=0;i<line.length;i++)dot(x+(flip?line.length-1-i:i),y+j,line[i])});
  }
  function pair(x,y,art){stamp(x,y,art);stamp(n-x-art.split('/')[0].length,y,art,true)}
  function shine(x,y,m=1,k='p'){
    if(m){bar(x-1,y,3,k);strip(x,y-1,3,k)}
    dot(x,y,'W')
  }
  // Each new terrace grows a little more grass, earth and hanging roots.
  const w=[7,10,13,14,16,17][rank],y=rank===0?26:25;
  shape(18,y-2,[w*2-8,w*2-4,w*2,w*2,w*2-4,w*2-6,w*2-10],'D');
  for(let j=0;j<6;j++){
    const width=w-j*2-2;
    for(let x=18-width;x<18+width;x++){
      dot(x,y+2+j,(x<18?'bBDBBB':'BBDDBD')[(x+Math.floor(j/3))%6])
    }
  }
  for(let x=18-w+2;x<18+w-2;x+=4){
    const r=Math.min(5,Math.floor((w-Math.abs(x-18))*.65));
    strip(x,y+2,r,'u');strip(x+1,y+2,Math.max(1,r-1),'d');dot(x,y+1+r,'e')
  }
  if(rank>=2)stamp(14,28,'.BsaagB./.DbglgD./..BvlB../...pr.../...r....');
  for(let i=-w;i<w;i++){
    const j=Math.abs(i+.5),x=18+i,top=y-2+(j>w-2?2:j>w-4?1:0);
    strip(x,top,y+2-top,'e');dot(x,top,i%3?'q':'Q');dot(x,y+1,i%4?'d':'u');
    if((x+1)%5===0)dot(x,y+2,'q');
  }
  if(rank>0){
    pair(18-w+1,21,'..q./q.eQ/eqd./.de.');
    pair(18-w+4,24,'Qq../.edq/..d.');
    if(rank>1){pair(19-w,23,'pW/lv');pair(21-w,25,'QQ/ed/..')}
  }
  function water(x,y,w,h){
    for(let i=0;i<w;i++){
      const k=i===0?'p':i===w-1?'r':i===1?'l':'v';
      for(let j=0;j<h-(i+f)%3;j++)dot(x+i,y+j,(j+4*i-f*2+8)%9===0?'W':k)
    }
  }
  function jewel(x,y){
    stamp(x-5,y,'....pp..../...pWlp.../..pWWllp../.pWpllvvp./pWplllvvvl/plllpvvvvr/.lvvlvvrr./..vvlvrr../...vlvr.../....lr....');
    shine(x-3+f,y+4-f,f%2)
  }
  const fan='..plp.lp../.pWlplllp./pWllvvvllp/plvlvvvvlv/lvvlvrvvrv/vrrvlvrrv./..hrvvrr../....hrvr../......hr..';
  if(rank===0){
    stamp(12,22,'..aaaaggg.../.tgaaaattto./oataaotootot/..ooooooo...');
    pair(10,21,'q...Q/eq.Qe/.eed./.de..');
    jewel(18,12+sway);
    shine(11,14-sway,f===1);shine(25,18+sway,f===3)
  }else if(rank===1){
    stamp(14,13,'.....qQ../....qQd../...qQd.../..qQd..../..Qqd..../..qed..../...qed.../...Qqd.../..Qqed.../..qeed.../.eqeedq../qeeduddeq');
    stamp(6,10+sway,fan);stamp(18,6-sway,fan,true);
    stamp(14,16+sway,'vr../.vr./..g.');
    stamp(18,13-sway,'..lv/.lv./.g..');
    shine(9,11+sway,f===1);shine(25,9-sway,f===3);
    shine(13,6+sway,f===0);shine(25,17+sway,f===2)
  }else if(rank===2){
    // A split ginkgo crown branches into hanging glass, solar petals or falling water.
    stamp(9,11,'.....ygag...Yg..../..y...ygag.yga..../..gy...ygayga...y./...yg..yggga...ya./....yggYgga..yga../.....ayYgggygaa.../......aYgygta...../......Yggat......./.....Yggat......../.....Ygagt......../.....Yggat......../....Yygggat......./...Yygaagggat...../.YYgaaooaaagYga...');
    if(kind===2){water(6,14,4,8);water(25,12,4,10)}
    if(kind===0)for(const [x,h] of [[6,5],[10,3],[24,4],[28,6]]){
      strip(x,13,h,'v');dot(x,13+h,'l');dot(x,14+h,'p')
    }
    if(kind===1){
      for(let i=0;i<8;i++){
        const a=(i+.5)*Math.PI/4,xx=18+Math.round(7*Math.cos(a)),yy=10+Math.round(6*Math.sin(a));
        stamp(xx-3,yy-3,'..pp../.pWll./pWlllv/pllvvr/.vvrr./..rr..');
      }
      stamp(11,4,'.....pppp...../...ppWWWWpp.../..pWlllllllp../.pWllvvvvvvlp./.pllvrrrrrvlp./pllvrrpphhrvlp/pllvrpWWlhhvlp/pllvrlWlvhrvlp/.plvrrvvrrvlp./.pllvrrr.vvlp./..pllvvvvvlp../...ppllllpp.../.....pppp.....');
    }else{
      stamp(4,7+sway,fan);stamp(22,7-sway,fan,true);
      stamp(9,5,fan);stamp(17,4,fan,true);
      stamp(13+sway,1,fan);
      stamp(9,10,'..plpp......lpp.../.plllvp...pllllp../pllvvvlp.plllvlvp./lrvvlvvrlvlrvvvrv./.rrvvrrhrvvrhrrr../...rrh..hrr.......')
    }
    shine(8+f,10-sway,f!==3);shine(23-f,7+sway,f===3);
    shine(29,5+sway,f===1);shine(11,20-sway,f===2)
  }else{
    function tower(x,top,bottom,spire=false){
      const h=bottom-top;
      for(let i=0;i<h;i++){
        const j=i+top;
        const row=i===0?'..Y..':i===1?'.Yga.':i===2?'plllv':i===3?'gyyga':i===h-1?'yaaat':spire?'Wplvr':'icDsb';
        stamp(x-2,j,row);
        if(i>4&&i<h-1&&i%3===0)dot(x,j,(i+x+f)%5?'l':'W')
      }
    }
    function steps(w,y){
      const a=18-w;
      bar(a+1,y,2*w-2,'Y');bar(a,y+1,2*w,'g');bar(a,y+2,2*w,'t');bar(a+3,y+2,2*w-6,'o');
      bar(a+3,y+1,2*w-6,'a');bar(15,y+1,6,'y');bar(16,y+2,4,'Y')
    }
    if(rank>=4){
      for(const x of [6,11,25,30])tower(x,(x===6||x===30?12:7)+(kind===2?-2:0)+(x<18?0:2),24,kind===2);
      if(rank===4){tower(18,2,21,true);pair(7,18,'.Y../Yga./gYYg/ivlb/ivlb/ggaa')}
    }
    if(kind===0){
      // Brass observatory with stained glass ribs and an orbiting amethyst moon.
      const t=rank===3?8:rank===4?9:14;
      if(rank===3){
        tower(10,12,24);tower(26,12,24);
        stamp(15,3,'..Yg../.pWWp./.plvr./..vr../..gy..')
      }
      shape(18,t,[4,8,12,14,16,16,18,18,18],'r');
      stamp(9,t,'.......Yggg......./.....YgYppyga...../...YgppYpllyyga.../..YgppYlllvvyyga../.YgpWlYlllvvygvga./.YpWllYllvvvygvra./YpllviYlvvvvygvrra/YllvviYvvvvrygrrra/YlvvriYvrvvragrrha');
      bar(8,t+8,20,'Y');bar(9,t+9,18,'a');
      for(let j=t+10;j<24;j++)stamp(10,j,'WcvrYpvrhrvlYvrc');
      if(t<12){
        stamp(14,18,'..Yggy../.Ygaagy./Ygopproa/Yopllvro/Yovllvro/Yovllvro');
        pair(8,18,'Yygg/.icb/.Wcs/.ics/.ics')
      }
      steps(11,23);shine(12+f,t+6-f,f%2===0)
    }else if(kind===1){
      // A solar concentrator opens a pair of segmented, feathered mirrors.
      pair(rank===3?6:3,rank===3?11:14,'Y........./gYy......./aYpyg...../tgYlvya.../.aYlvrga../.tyypllyg./..ayglvlyg/...tayaagt/....tayga.');
      stamp(13,11,'..Ygyyyg../..cplllb../..gYYYga../...Ylva.../...Wlva.../...Ylva.../..Yplvra../..Wplvra../..Wplvra../.Ygplvrgt./.Ygplvrgt./YgYplvrgat/Yayyyyygat');
      steps(rank===3?8:11,23);
      pair(10,19,'..Yg/.Yga/.glt/ygla');
      if(rank<5){
        const t=rank===3?3:6;
        stamp(11,t,'......pp....../..p..pWWp..p../..lppWllWppl../...pllggllp.../..pllgvvalgp../.pllvWYYvvlp../pllgYWWYYalllp/pllgYWWYYavllp/.pllvYYvvalp../..pllgvvglp.../...pvlllvp..../....Yyyyg.....');
        shine(16+f,t+5-sway,!(f%2),'Y')
      }
    }else{
      // Water cascades spill through the aqueduct between two crystal relays.
      if(rank===3){tower(11,8,24,true);tower(25,8,24,true)}
      else{tower(11,6,24,true);tower(25,6,24,true)}
      pair(8,16,'YgpWylg.../.yyYgypYg./.WlvrggYyy/.Wlvr.rlvv/.Ylvr.rrll/.Ylvr..rrv/.Wlvr..rrr/Ygggyg....');
      steps(12,23);water(14,19,8,14);
      stamp(13,18,'.pWppppWp./Wplllllllp/..llvplv..');
      if(rank<5){
        jewel(18,(rank===3?4:7)+sway);
        shine(10,10+sway,!(f%2));shine(26,13-sway,f%2)
      }else{water(5,24,3,7);water(28,24,3,7)}
    }
    if(rank===5){
      if(kind===0){
        shape(18,3,[6,10,12,14,16,16,16,16,16,16,14,12,10,6],'p');
        shape(18,4,[6,10,12,14,14,14,14,14,14,12,10,6],'v');
        shape(18,5,[6,10,10,12,12,12,12,10,10,6],'r');
        stamp(12,5,'....pWp...../..pllllp..../.pllvvlp..../pllvvlvv..../llvvrrvvv.../lvvrrhhhrvv./vvrhhhhhhrrv/.vhrhhhhhhh./..rrhhhhh.../....rrrh....');
        for(let i=0;i<30;i++){
          const x=3+i,d=(i-14.5)/14.5,offset=3*Math.sqrt(1-d*d);
          const front=Math.round(10-d*5+offset),back=Math.round(10-d*5-offset);
          if(i<7||i>=23){
            dot(x,back,'g');dot(x,back+1,'t')
          }
          dot(x,front,i<7||i>=23?'g':'Y');dot(x,front+1,'a')
        }
        shine([6,12,22,28][f],[15,15,11,9][f],0);
        shine(14+f,6+sway,1,'W')
      }else if(kind===1){
        for(let i=0;i<16;i++){
          const a=i*Math.PI/8;
          for(let r=7;r<=(i%2?9:11);r++){
            const x=Math.round(17.5+r*Math.cos(a)),j=Math.round(10+.84*r*Math.sin(a));
            dot(x,j,r>9?'Y':'g');dot(x-1,j+1,r>9?'g':'a')
          }
        }
        shape(18,3,[6,10,12,14,16,16,16,16,16,16,14,12,10,6],'p');
        shape(18,4,[6,10,12,14,14,14,14,14,14,12,10,6],'v');
        shape(18,5,[6,10,10,12,12,12,12,10,10,6],'l');
        shape(18,6,[4,6,8,8,8,8,6,4],'p');
        stamp(15,7,'..WW../..WW../.WWWW./WWWWWW/..WW../..WW..');
        shine(11+4*f,[8,5,5,8][f],1,'W')
      }else{
        pair(5,3,'...p./..Wl./..pl./.Wllv/.pllv/Wplvr/Wplvr/plvrr/plrrh/lrrhh/rrhh./rh...');
        stamp(11,1,'......pp....../.....pWWp...../....pWlllp..../...pWpllvrp.../..pWplllvvrp../.pWplllllvvrp./pWpllpWWplvvvr/.pvlpWWWWpvrh./..pvlpWWpvrh../...pvlplvrh.../....pvlvrh..../.....pvrh...../......vr......');
        shine(13+f,7-f,1,'W')
      }
      shine(4,6+sway,!(f%2),'Y');shine(30,3-sway,f%2,'Y')
    }else{shine(7,9-sway,!(f%2));shine(28,11+sway,f%2)}
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let k=A[y][x];
    if(!k&&(A[y-1]?.[x]||A[y+1]?.[x]||A[y][x-1]||A[y][x+1]))k='X';
    if(k){ctx.fillStyle='#'+colors[k];ctx.fillRect(x,y,1,1)}
  }
  cache.set(key,canvas);return canvas
}
