// Small, checked extension points keep the archived X source and its build immutable.
// Every hook must match exactly once in the referenced source.
function extendSky(text,replace){
 text=replace(text,'Math.floor(b.body.length*2.7)','Math.floor(b.body.length*(s.grip??2.7))');
 text=replace(text,'won:s.wake===6','won:cleared(s)');
 text=replace(text,"kind:s.wake===6?'win':'rest'","kind:cleared(s)?'win':'rest'");
 text=replace(text,' function outcome(s){',` function pilotsOnly(s){
  return s.level===2&&s.wake>=4&&s.stars.filter(a=>a.lit&&a.who.includes(0)).length>=4
 }
 function cleared(s){
  return s.wake===6&&(s.level!==2||s.stars.filter(a=>a.lit&&!a.who.includes(0)).length>=2)
 }
 function outcome(s){`);
 text=replace(text,'return {T,HZ,STEP,END,','return {pilotsOnly,T,HZ,STEP,END,');
 text=replace(text,'const list=s.pilots.map(pieces);','const list=s.pilots.map(pieces);if(pilotsOnly(s))list[0]=[];');
 text=replace(text,'if(h&&h.star===a.id','if((b.id||!pilotsOnly(s))&&h&&h.star===a.id');
 text=replace(text,'const ids=a.cover.map(v=>v.id);','const ids=a.cover.map(v=>v.id);if(pilotsOnly(s)&&ids.includes(0))continue;');
 return replace(text,'    return result\n   })',`    return result
   })
   // A pulse is an existing pilot's temporary contact. Physical contacts
   // take precedence. Pilots and the scoring pass see the same assignment.
   if(s.pulses)for(const p of s.pulses){
    if((p.owner||!pilotsOnly(s))&&p.to===a.id&&s.tick>=p.arrive&&s.tick<=p.until&&!a.cover[p.j])
     a.cover[p.j]={id:p.owner,link:-2,gap:0}
   }`)
}
function extendPaint(text,replace){
 text=replace(text,'function Studio(ctx,G,make)','function Studio(ctx,G,make,chart)');
 text=replace(text,'c.drawImage(paper,0,0,720,1220);','c.drawImage(paper,0,0,720,1220);chart.draw(c,s,quiet);');
 text=replace(text,'644*seconds/21','644*seconds*24/s.end');
 text=replace(text,'cap(605,n.solo,', "cap(605,s.level===2?n.solo+' / 2':n.solo,");
 text=replace(text,'let last=s.events.filter',`if(!t&&s.map)small=optsHint(s,fr);
  if(!t&&s.level===2)small=tr('Six suns. Let pilots light at least two.','Six soleils, dont deux sans vous.');
  let last=s.events.filter`);
 text=replace(text,'function hud(s,fr,time,film)',`function optsHint(s,fr){
  return [
   ['Join both lights','Reliez les deux phares'],
   ['One pulse holds a light. Cross to its partner.','Une impulsion retient un phare. Visez l’autre.'],
   ['Aim ahead of the moving rings.','Anticipez le déplacement des anneaux.'],
   ['Watch for a pulse on the opposite side.','Guettez l’impulsion de l’autre côté.'],
   ['Split at the fork or keep growing.','Divisez la chaîne à la bifurcation ou continuez.'],
   ['Send a pilot to the other row.','Envoyez un pilote vers l’autre rangée.'],
   ['Meet the moving rings at the waist.','Au centre, rejoignez les anneaux mobiles.'],
   ['Intercept a ring as it swings past.','Interceptez un anneau au passage.']
  ][s.map][fr?1:0]
 }
 function hud(s,fr,time,film)`);
 text=replace(text,'sleep(a,t,quiet);continue',`sleep(a,t,quiet);
    if(G.pilotsOnly(s)){
     ring(a.x,a.y,a.r+14,mint,2.6);
     print(fr?'PILOTES':'PILOTS',a.x,a.y,18,mint,750,a.r*1.4)
    }
    continue`);
 text=replace(text,'if(a){big=tr(',`if(G.pilotsOnly(s)&&!s.done){
    big=tr('Pilots only · '+n.solo+' / 2','Aux pilotes de jouer · '+n.solo+' / 2');
    small=tr('Gather gold and lift near a ring.','Captez l’or et relâchez près d’un anneau.')
   }else if(s.stars.some(z=>!z.lit&&z.cover?.some(v=>v?.link===-2))){
    big=tr('One light is held!','Un phare est retenu !');
    small=tr('Catch the other before the pulse fades.','Visez l’autre avant la fin de l’impulsion.')
   }else if(a){big=tr(`);
 return replace(text,'path(q[1].x+34,q[1].y-9);c.lineTo(q[1].x+24,q[1].y);c.lineTo(q[1].x+34,q[1].y+9);line(milk,3)',`c.save();c.translate(q[1].x,q[1].y);c.rotate(dir(q[1],q[0]));
   path(34,-9);c.lineTo(24,0);c.lineTo(34,9);line(milk,3);c.restore()`)
}
