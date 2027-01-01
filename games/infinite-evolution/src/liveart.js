// The Living Game • small enamel worlds. Cache the opaque pixel work separately
// from the light, so moving a highlight never needs a sprite reconstruction.
const LivingArt=(()=>{
  const {sin,cos,round,min,max,abs,PI,hypot}=Math, tau=2*PI;
  const sat=t=>min(1,max(0,t)),ease=t=>(t=sat(t),t*t*(3-2*t));
  const P={
    x:'#100d32',k:'#211749',s:'#4a347a',v:'#7c43de',l:'#b97fff',p:'#f4c2ff',
    h:'#631e52',r:'#c54389',m:'#ff83bf',b:'#846aab',d:'#a7a8e2',c:'#d4e9ff',
    W:'#ffffff',Y:'#fffbd1',y:'#ffeb76',g:'#ffbb35',a:'#ee722b',o:'#a24238',
    T:'#255699',D:'#2b8ee0',E:'#0acacb',e:'#64ffdb',q:'#cafff7'
  };
  const atlas=new Map(), lights=new Map();
  function plane(n){
    const a=document.createElement('canvas');
    a.width=a.height=n;return a
  }
  function glow(c,x,y,r,color,alpha){
    let a=lights.get(color);
    if(!a){
      if(lights.size>=40)lights.clear();
      a=plane(48);const g=a.getContext('2d'),f=g.createRadialGradient(24,24,0,24,24,24);
      f.addColorStop(0,color);f.addColorStop(.45,color+'61');f.addColorStop(1,color+'00');
      g.fillStyle=f;g.fillRect(0,0,48,48);lights.set(color,a)
    }
    const old=c.globalAlpha;c.globalAlpha=old*sat(alpha);
    c.drawImage(a,x-r,y-r,2*r,2*r);c.globalAlpha=old
  }
  function tile(key,n,paint){
    if(atlas.has(key))return atlas.get(key);
    const a=plane(n),g=a.getContext('2d');
    function box(x,y,w,h,col){g.fillStyle=P[col];g.fillRect(round(x),round(y),w,h)}
    function dot(x,y,col){box(x,y,1,1,col)}
    function rows(x,y,widths,col){
      widths.forEach((w,i)=>box(x-(w>>1),y+i,w,1,col))
    }
    function stamp(x,y,art,flip=false){
      art.split('/').forEach((line,j)=>{
        for(let i=0;i<line.length;i++)if(line[i]!=='.')dot(x+(flip?line.length-i-1:i),y+j,line[i])
      })
    }
    paint(box,dot,rows,stamp);
    atlas.set(key,a);return a
  }
  function print(c,a,x,y,r){
    const d=max(1,round(r*2));c.drawImage(a,round(x-r),round(y-r),d,d)
  }
  function spark(c,x,y,s,color){
    const n=max(1,round(s*.38)),d=max(n,round(s));
    x=round(x-n*.5);y=round(y-n*.5);
    c.fillStyle=color;c.fillRect(x-d,y,n+2*d,n);c.fillRect(x,y-d,n,n+2*d);
    c.fillStyle=P.W;c.fillRect(x,y,n,n)
  }
  const bud='..Yy..yY./.YWygYyyg/Yyyagyaga/gyagygao./.aagygo../...ag..../....g....';
  const fan='....yYYy...yyYy..../..yYWWyyg.gyYWYYy../.YWWyygyg.gyygyYYy./YYyyygyggaagyygyyYy/Yyygyagggaggaggyggy/yyggyaggayggaggyagg/gagyagaagygaagagyag/aogagagygygyagagago/...oaagaygygaago.../.....ogagygao....../.......agya......../........gy........./........ag........./.........g.........';
  function world(k){
    return tile('isle'+k,41,(box,dot,rows,stamp)=>{
      if(k<3){
        // The underside breaks into tall, irregular geodes beneath a jade shelf.
        rows(20,20,[17,25,31,35,37,35,31,29,25,21,17,15,11,9,7,5,3,1],'x');
        for(let i=-14;i<=14;i++){
          const dx=abs(i),d=round(10-.55*dx+1.3*sin(i*1.3)),key='svvlvsks'[i+16&7];
          box(20+i,25,1,d,key);dot(20+i,24+d,dx%3?'v':'p')
        }
        stamp(14,26,'lpppppWpppllv/.lpccWqcpplv./..pcWqecplv../...lqeDplv.../...leEDlvv.../....eDTlv..../....eDvl...../.....Dvl...../.....pl....../......p......');
        rows(20,20,[17,25,31,35,35,31,27,19],'T');
        rows(20,20,[17,25,31,35,33,29,23],'E');
        rows(20,20,[17,25,29,31,29,23,13],'e');
        box(7,24,25,1,'q');box(12,25,17,1,'Y');
        const shard='...p../..pWl./.pWclv/.Wcllv/.cplvs/cllvs./.vvs..';
        stamp(3,17,shard);stamp(31,16,shard,true);
        if(!k){
          stamp(9,14,bud);stamp(25,13,bud,true);
          stamp(13,13,'.....aga....../.....aya.....g/.....aya....ga/..a..aga..aga./...agaga.ag.../....aggaag..../.....aya....../.....aya....../.....aga....../....aggaa...../..aggaoogaag..');
          stamp(11,3,fan);
          stamp(7,20,'qee..ee../.Dee.eqe./..DEeE.../....T....');
          stamp(26,20,'qee..ee../.Dee.eqe./..DEeE.../....T....',true)
        }else if(k===1){
          // Telescope and skylight.
          box(19,5,2,8,'g');stamp(18,3,'..Y../.yWy./YWWWY/.gyg./..a..');
          rows(20,9,[7,11,15,17,19,19,21,21,21,19,19,19,19,19,21,23],'s');
          rows(20,9,[7,11,15,17,17,19,19,19],'v');
          rows(19,9,[5,9,13,15,17,17,17],'D');
          stamp(11,9,'......eqqe..../....qWWeeeD.../...qWqeE..eE../..qWqeE....eE./.qWeeE......e./.eeEE.......e./.EED........E.');
          box(10,16,21,2,'g');box(11,16,12,1,'Y');
          box(12,18,17,5,'c');box(12,18,4,5,'W');box(26,18,3,5,'d');
          stamp(16,17,'..gyyyga./.yvvvsvga/gyveqevsa/gyveWqvsa/gyvEEEvsa/gyvvvvvsa/gysssssso');
          box(10,23,21,1,'a');box(9,24,23,1,'y');
          stamp(22,5,'.......yga../......gyYga./.....WcgyYga/....WcDvgggo/...WcDTv.ao./..gcDTv...../.yggTv....../gWygv......./.ggv........')
        }else{
          function spire(x,y,w,tint){
            const h=24-y;
            box(x,y-3,1,4,'g');dot(x,y-3,'W');
            for(let i=0;i<h;i++){
              const j=min(w,i);
              box(x-j,y+i,2*j+1,1,'s');
              box(x-j,y+i,j+1,1,tint);
              dot(x-j,y+i,i<4?'W':'c');
              if(i>w&&i%3===0)box(x-j+1,y+i,j*2-1,1,i%2?'y':'q')
            }
            box(x-w,23,2*w+1,1,'g')
          }
          spire(11,13,3,'r');spire(28,10,3,'v');spire(17,10,3,'D');
          spire(21,6,4,'v');spire(14,17,3,'v');spire(26,16,4,'D');
          stamp(17,16,'.g..Y..g./.yyYWYyy./..gyyyg../...aga.../...gyg.../..gYqyg../.gyqeqyg./gyqEEEqyg')
        }
      }else{
        // A ring passes behind the dark limb and in front of the lit one.
        function ring(side,tilt,col){
          for(let i=0;i<=100;i++){
            const t=PI*i/100,x=19*cos(t),y=side*5*sin(t)+tilt*x;
            box(20+x,20+y,1,2,col);dot(20+x,20+y,i%17<4?'W':'y')
          }
        }
        if(k===5){
          for(let j=0;j<16;j++){
            const a=j*PI/8;
            for(let i=10;i<=(j%2?15:j%4?18:20);i++){
              const w=i<14?3:1;
              box(20+i*cos(a)-(w>>1),20+i*sin(a)-(w>>1),w,w,i<13?'r':i<16?'g':'Y')
            }
          }
        }else ring(-1,-.32,'a');
        const radius=k===3?14:k===4?11:12;
        for(let y=-radius;y<=radius;y++)for(let x=-radius;x<=radius;x++){
          const d=hypot(x,y);if(d>radius)continue;
          const z=Math.sqrt(radius*radius-d*d),f=(x*.55+y*.79-z*.6)/radius;
          const edge=d>radius-1;
          let col;
          if(k===5)col=edge?'Y':d<7?'Y':d<9?'y':sin(x+y*2)>.7?'a':'g';
          else{
            const j=min(5,max(0,round(2+f*3))),land=sin(.5*x+.76*sin(y))+.9*cos(.58*y-.3*x)+.3*sin(1.4*x+y);
            col=(land>.43?'qeEETv':'qeDDTv')[j];
            if(land<-.92&&y%5!==0)col='WWqcpl'[j];
            if(edge)col=f>0?'l':'W'
          }
          dot(20+x,20+y,col)
        }
        if(k===5){
          stamp(12,17,'.aaaaa.....aaaaa./ayyyyyg...gyyyyya/ayy..yyg.gyy..yya/ay....yyygy....ya/ayy..yyg.gyy..yya/ayyyyyg...gyyyyya/.aaaaa.....aaaaa.'.replaceAll('a','s').replaceAll('y','v'))
        }else{
          ring(1,-.32,'a');
          if(k===4){
            ring(-1,.52,'v');ring(1,.52,'v');
            stamp(23,4,'..gc../.gWcg./gWqcdg/.gcdg./..ga..');
            stamp(3,25,'.......Y..../..vd..ggg.../vddv.yWcy.vd/ddv..gcagvdd/....v.aa..v./......a.....')
          }
        }
      }
    })
  }
  function nursery(c,x,y,r,progress,time,kind){
    const k=min(5,max(0,kind|0)),p=sat(progress),t=low?0:time;
    const color=[P.e,P.l,P.m,P.E,P.l,P.g][k],seed=1-ease((p-.08)*2.6);
    c.save();const alpha=c.globalAlpha;
    glow(c,x,y,r*(1.12+p*.72),color,.44+p*.24);
    c.imageSmoothingEnabled=false;
    if(p>0){
      const h=ease(p),a=world(k),s=r*(.32+.68*h);
      c.globalAlpha=alpha*ease(p*3);
      print(c,a,x,y+s*(1-h)*.49,s);
      for(let j=0;j<6;j++){
        const f=(j*.618+t*.26)%1;
        const X=x+cos(j*2.4+.1*sin(t+j))*s,Y=y+s*(.73-1.67*f);
        c.globalAlpha=alpha*ease(p*2)*sin(f*PI);
        if(j%2)spark(c,X,Y,s*.103,j===3?P.e:P.y);
        else{c.fillStyle=P.Y;c.fillRect(round(X),round(Y),2,2)}
      }
      if(k===4){
        c.globalAlpha=alpha*ease(p*2);
        spark(c,x+s*.91*cos(t),y+s*(.24*sin(t)-.3*cos(t)),s*.14,P.e)
      }
    }
    if(seed>0){
      c.globalAlpha=alpha*seed;
      const f=1+.09*sin(t*2.8),s=r*f*(.32+p*.35);
      glow(c,x,y,2*s,P.y,.79);
      const star=tile('seed',15,(b,d,rows,stamp)=>{
        rows(7,0,[1,1,3,3,5,7,9,15,9,7,5,3,3,1,1],'g');
        rows(7,1,[1,1,1,3,5,7,11,7,5,3,1,1,1],'y');
        rows(7,3,[1,1,3,5,9,5,3,1,1],'W');
        stamp(2,2,'y.........y/.Y.......Y.');stamp(2,11,'.y.......y./g.........g')
      });
      print(c,star,x,y,s);
      for(let j=0;j<4;j++){
        const a=j*PI/2+.64+t*.42;
        spark(c,x+1.47*s*cos(a),y+1.47*s*sin(a),s*.16,j%2?P.y:color)
      }
    }
    c.restore()
  }
  function familiar(frame,look,tier,blink){
    return tile('pet'+[frame,look,tier,blink].join(','),27,(box,dot,rows,stamp)=>{
      const flap=[0,-1,0,1][frame];
      for(const right of [false,true]){
        stamp(right?18:0,1+flap,bud,right);
        stamp(right?17:6,6,'.y./.ga/..a',right);
        stamp(right?20:0,12+flap*2,'.pp..../pWpl.../plllv../.lvvlv./..plvvv/.pvvlv./.lvv.../..v....',right);
        stamp(right?15:7,21+(right?flap:-flap),'.cWc./.ygg./.eqe./.qE../.E...',right)
      }
      rows(13,17,[7,11,13,13,11,9,7],'s');
      rows(13,18,[9,11,11,9,7],'c');
      stamp(10,19,'gyyyyyg/.agpga./.glWlg./..gvg../...a...');
      rows(13,5,[9,13,15,17,19,21,21,21,21,21,19,17,15,13,9],'s');
      rows(13,5,[7,11,15,17,19,19,19,19,19,19,19,17,15,11,7],'d');
      rows(13,5,[7,11,13,15,17,19,19,19,19,19,17,15,13,9],'c');
      rows(13,5,[7,11,13,15,17,17,17,17,17,17,15,13,9],'W');
      const m=13+look;
      rows(m,7,[7,11,13,15,15,17,17,15,15,13,9,5],'g');
      rows(m,8,[9,13,13,15,15,15,13,13,9],'k');
      rows(m,9,[9,11,13,13,13,13,11,7],'x');
      for(const eye of [m-5,m+2]){
        stamp(eye,blink?12:10,blink?'p..p/.pp.':'.lv./vvlp/vlWW/lvpp/.pl.');
        box(eye+(eye<m?-1:3),15,2,1,'m')
      }
      stamp(m-1,14,'p.p/.p.');
      if(tier>0)stamp(11,tier>1?1:3,tier>1?'..Y../gyWyg/yygyy/.gag./..a..':'.yYy./..g..');
      stamp(3,12,'yc/ga/.o');stamp(22,12,'yc/ga/.o',true)
    })
  }
  function pilot(c,x,y,r,color,angle,time,level){
    c.save();const t=low?0:time,dx=cos(angle),dy=sin(angle);
    const frame=Math.floor(t*8)&3,look=round(dx),tier=level>=6?2:level>=2?1:0;
    const Y=y+round(.07*r*sin(t*4));
    glow(c,x,Y,r*2.12,color,.72);
    c.imageSmoothingEnabled=false;
    for(let i=0;i<3;i++){
      const f=(t*1.42+i/3)%1,d=(.63+f*.94)*r;
      c.fillStyle=i%2?color:P.Y;
      const a=max(1,round(r*.21*(1-f)));
      c.fillRect(round(x-d*dx+dy*3*sin(7*f)),round(Y-d*dy-dx*3*sin(7*f)),a,a)
    }
    print(c,familiar(frame,look,tier,t%4.27>4.13),x,Y,r*1.13);
    if(level>=4)spark(c,x-r*.83,Y-r*.67,r*.17,P.Y);
    if(level>=8)spark(c,x+r*.82,Y-r*.74,r*.2,color);
    c.restore()
  }
  function ink(c,color,width,opacity){
    c.strokeStyle=color;c.lineWidth=width;
    const a=c.globalAlpha;c.globalAlpha=a*sat(opacity);c.stroke();c.globalAlpha=a
  }
  function wire(c,points,color,time,charge){
    if(points.length<2)return;
    const p=sat(charge),t=low?0:time,s=max(.72,u),a=points[0];
    c.save();c.lineJoin='round';c.lineCap='round';c.setLineDash([]);
    c.beginPath();c.moveTo(a.x,a.y);
    let length=0;
    for(let i=1;i<points.length;i++){
      const b=points[i],prev=points[i-1];
      c.lineTo(b.x,b.y);length+=hypot(b.x-prev.x,b.y-prev.y)
    }
    ink(c,P.x,6*s,.46);
    ink(c,color,(9+5*p)*s,.1+.08*p);
    ink(c,color,(4+2*p)*s,.32+.32*p);
    ink(c,color,(1.6+1.2*p)*s,.9);
    c.setLineDash([s*(5+p*12),s*10]);c.lineDashOffset=-t*55*s;
    ink(c,P.W,max(1,s*(.8+.7*p)),.5+.48*p);
    // Walk by arc length so the motes travel at the same speed on dense bends.
    const gap=max((68-22*p)*s,length/22);
    let target=gap*((t*1.3+.21)%1),total=0;
    for(let i=1;i<points.length;i++){
      const b=points[i],a=points[i-1],dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy);
      if(!d)continue;
      while(target<total+d){
        const f=(target-total)/d,x=a.x+dx*f,y=a.y+dy*f;
        glow(c,x,y,s*(8+p*6),color,.8);
        spark(c,x,y,s*(2+p*2.2),P.Y);
        if(!low){
          const drift=sin(target*.14+t*2)*s*7;
          c.fillStyle=color;c.fillRect(round(x-dy*drift/d),round(y+dx*drift/d),2,2)
        }
        target+=gap
      }
      total+=d
    }
    c.restore()
  }
  function leaf(){
    return tile('fan',21,(b,d,rows,stamp)=>{
      stamp(1,3,fan);stamp(10,16,'g./a./a./.a')
    })
  }
  function gate(c,a,b,color,time,openness){
    const p=sat(openness),s=max(.7,u),angle=Math.atan2(b.y-a.y,b.x-a.x);
    const d=hypot(b.x-a.x,b.y-a.y)/s,t=low?0:time;
    if(!d)return;
    c.save();c.imageSmoothingEnabled=false;c.lineCap='square';c.lineJoin='bevel';c.setLineDash([]);
    for(let side=0;side<2;side++){
      const root=side?b:a,length=min(d*.5,7)+(max(0,d*.5-7))*(1-p);
      c.save();c.translate(root.x,root.y);c.rotate(angle+PI*side);c.scale(s,s);
      const vine=x=>round(3*sin(x*.16+t)*(1-p)*min(1,(length-x)/9,x/6));
      c.beginPath();c.moveTo(0,0);
      for(let i=3;i<length;i+=3)c.lineTo(i,vine(i));
      c.lineTo(length,0);
      ink(c,color,14,.18);ink(c,P.k,9,.9);ink(c,P.v,6,.94);ink(c,color,3,.96);ink(c,P.Y,1,.9);
      for(let i=10,j=0;i<length-3;i+=14,j++){
        const sign=j%2?-1:1,l=min(1,(length-i)/9);
        c.save();c.translate(i,vine(i));c.scale(l,l*sign);
        // Split facets and a fine gold vein on the shadow side.
        for(let row=0;row<6;row++){
          c.fillStyle=P.s;c.fillRect(row*2-5,-row*2-2,12-row*2,3);
          c.fillStyle=color;c.fillRect(row*2-4,-row*2-2,6-row,2);
          c.fillStyle=row===5?P.W:P.p;c.fillRect(row*2-4,-row*2-2,2,2)
        }
        if(j%3===0){
          c.rotate(.53+.08*sin(t*2+i));print(c,leaf(),-4,-11,7)
        }
        c.restore()
      }
      if(length>10){
        glow(c,length,0,19,color,.75);spark(c,length,0,3,P.y)
      }
      glow(c,0,0,18,color,.75);
      const cap=tile('cap',15,(b,d,rows,stamp)=>{
        rows(7,0,[1,3,5,7,9,11,13,15,13,11,9,7,5,3,1],'g');
        rows(7,1,[1,3,5,7,9,11,13,11,9,7,5,3,1],'k');
        stamp(3,3,'....p..../...pWl.../..pWplv../.pWppvvv./pWppplvvs/.pllrvvs./..llvvs../...vvs.../....s....')
      });
      print(c,cap,0,0,9-2*p);spark(c,0,0,2,p>.7?P.e:P.Y);
      c.restore()
    }
    c.restore()
  }
  function fanfare(c,x,y,r,color,age,level){
    if(age<0||age>=1.5)return;
    const strength=min(3,max(1,level|0)),s=max(.74,u),t=low?.47:age;
    const grow=1-Math.pow(1-sat(t/.72),3),fade=ease(age/.12)*ease((1.5-age)/.68);
    const loops=low?1:strength;
    c.save();c.imageSmoothingEnabled=false;c.setLineDash([]);
    const alpha=c.globalAlpha*fade;
    for(let j=0;j<loops;j++){
      const R=r*grow*(1-.22*j),col=[P.y,color,P.p][j],count=36-j*6;
      c.save();c.translate(x,y);c.rotate((j-(loops-1)/2)*.53-.15);
      c.globalAlpha=alpha;c.beginPath();
      for(let i=0;i<=count;i++){
        const a=i*tau/count,X=R*cos(a),Y=R*.46*sin(2*a);
        if(!i)c.moveTo(X,Y);else c.lineTo(X,Y)
      }
      ink(c,col,s*5,.17);ink(c,col,s*1.36,.72);
      for(let i=0;i<count;i++){
        const a=i*tau/count+t*.74,X=R*cos(a),Y=R*.46*sin(2*a);
        c.globalAlpha=alpha*(.64+.36*cos(i*2.4+t*6));
        if(i%6===0){
          glow(c,X,Y,13*s,col,.91);spark(c,X,Y,4*s,P.Y)
        }else{
          c.fillStyle=col;c.fillRect(round(X),round(Y),2*s,2*s)
        }
      }
      c.restore()
    }
    const n=low?4:6+strength*3;
    for(let i=0;i<n;i++){
      const a=tau*i/n+.37,f=(.68+(i*.388)% .61),D=r*f*grow;
      const X=x+D*cos(a),Y=y+D*sin(a)*.77+r*(.42*t*t-.33*t);
      c.save();c.globalAlpha=alpha;c.translate(round(X),round(Y));
      c.rotate(a+t*(i%2?1:-1)*2.3);c.scale(.56+.42*sin(i+3*t),1);
      const size=s*(7+i%4);
      glow(c,0,0,size*2,color,.47);print(c,leaf(),0,0,size);
      c.restore()
    }
    c.restore()
  }
  return {nursery,pilot,wire,gate,fanfare}
})();
