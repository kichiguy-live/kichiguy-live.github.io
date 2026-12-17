/* Decorative background only. No shared game state. */
(()=>{
  'use strict';
  const fog=document.getElementById('kichiguy-fog');
  if(!fog||fog.dataset.neonV16==='1')return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const rand=(a,b)=>a+Math.random()*(b-a);
  const layer=document.createElement('div');
  layer.className='kichi-meteor-layer';layer.setAttribute('aria-hidden','true');
  fog.appendChild(layer);
  fog.dataset.neonV16='1';fog.dataset.randomMeteors='1';
  const foreground=document.createElement('div');
  foreground.id='kichi-asteroid-foreground';foreground.setAttribute('aria-hidden','true');
  document.body.appendChild(foreground);
  const palettes=[['#bcfaff','#56cfff'],['#fff1fb','#ff70c9'],['#f4e8ff','#ae82ff'],['#fff4cf','#ffc35a'],['#d8fff0','#4dfdb1']];
  let ordinaryTimer=0,rareTimer=0,cleanupTimer=0,running=false,active=false,pending=null,objectUrl=null;
  function ordinary(){
    if(!running)return;
    if(layer.childElementCount<3){
      const w=fog.clientWidth,h=fog.clientHeight,short=Math.min(w,h);
      if(short){
        const roll=Math.random(),kind=roll<.55?'small':roll<.86?'medium':'large';
        const size={small:[.10,.24,1.5,3,.62,1.15],medium:[.24,.55,3,6,.85,1.45],large:[.55,.98,6,10,1.05,1.8]}[kind];
        const length=rand(size[0],size[1])*short,thickness=rand(size[2],size[3]);
        const left=Math.random()<.5;
        let sx=(left?rand(-.35,.18):rand(.82,1.35))*w,sy=rand(-.34,.38)*h;
        let ex=(left?rand(.85,1.42):rand(-.42,.15))*w,ey=rand(.62,1.42)*h;
        const dx=ex-sx,dy=ey-sy,dist=Math.hypot(dx,dy),ux=dx/dist,uy=dy/dist;
        const padding=thickness*1.8+20;
        let enter=-Infinity,exit=Infinity;
        for(const [p,d,bound] of [[sx,ux,w],[sy,uy,h]]){
          if(Math.abs(d)<1e-6){if(p < -padding||p>bound+padding){enter=Infinity;break;}continue;}
          const a=(-padding-p)/d,b=(bound+padding-p)/d;
          enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
        }
        if(enter<=exit&&Number.isFinite(enter)&&Number.isFinite(exit)){
          const from=enter-10,to=exit+length+padding+10,ox=sx,oy=sy;
          sx=ox+ux*from;sy=oy+uy*from;ex=ox+ux*to;ey=oy+uy*to;
          const duration=rand(size[4],size[5])*(to-from)/Math.max(dist,short);
          const [core,glow]=palettes[Math.floor(Math.random()*palettes.length)];
          const e=document.createElement('i');e.className='kichi-meteor kichi-meteor-'+kind;
          const vars={'--sx':sx+'px','--sy':sy+'px','--ex':ex+'px','--ey':ey+'px',
            '--angle':Math.atan2(uy,ux)*180/Math.PI+'deg','--length':length+'px','--thick':thickness+'px',
            '--head':thickness*1.28+'px','--duration':duration+'s','--core':core,'--glow':glow};
          for(const [k,v] of Object.entries(vars))e.style.setProperty(k,v);
          layer.appendChild(e);
          e.addEventListener('animationend',()=>e.remove(),{once:true});
          setTimeout(()=>e.remove(),duration*1000+750);
        }
      }
    }
    ordinaryTimer=setTimeout(ordinary,rand(1700,5700));
  }
  // Every eligible second, including the first visible visit, is an independent 1/2048 draw.
  // No guaranteed spawn, pity timer, or minimum wait. Suppress overlapping clips.
  const randomWord=new Uint32Array(1);
  const wins=()=>window.crypto&&typeof window.crypto.getRandomValues==='function'
    ? (window.crypto.getRandomValues(randomWord)[0]&2047)===0
    : Math.floor(Math.random()*2048)===0;
  function clearRare(){
    clearTimeout(cleanupTimer);foreground.replaceChildren();
    if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=null;}
    active=false;
  }
  async function playRare(){
    if(!running||active||document.hidden||reduced.matches)return;
    active=true;
    const controller=new AbortController();pending=controller;
    try{
      const path=window.matchMedia('(orientation: landscape)').matches
        ? 'images/ui/meteor-v16-landscape.webp':'images/ui/meteor-v16-portrait.webp';
      // Download only after a win, not during ordinary page load.
      const response=await fetch(path,{signal:controller.signal,cache:'force-cache'});
      if(!response.ok)throw new Error('meteor asset unavailable');
      const blob=await response.blob();
      if(!running||controller.signal.aborted||document.hidden||reduced.matches){if(pending===controller)clearRare();return;}
      objectUrl=URL.createObjectURL(blob);
      const image=document.createElement('img');
      image.className='kichi-rare-asteroid';image.alt='';image.setAttribute('aria-hidden','true');
      image.addEventListener('load',()=>{if(pending===controller){clearTimeout(cleanupTimer);cleanupTimer=setTimeout(()=>{if(pending===controller){pending=null;clearRare();}},4500);}},{once:true});
      image.addEventListener('error',()=>{if(pending===controller){pending=null;clearRare();}},{once:true});
      foreground.appendChild(image);
      image.src=objectUrl;
      // Guard against a missing load/error event without forcing a second animation.
      cleanupTimer=setTimeout(()=>{if(pending===controller){pending=null;clearRare();}},10000);
    }catch{
      if(pending===controller){pending=null;clearRare();}
    }
  }
  function draw(){if(running&&!active&&!document.hidden&&!reduced.matches&&wins())void playRare();}
  function stop(){
    running=false;clearTimeout(ordinaryTimer);clearInterval(rareTimer);
    if(pending){pending.abort();pending=null;}
    clearRare();layer.replaceChildren();
  }
  function start(){
    if(running||document.hidden||reduced.matches)return;
    running=true;ordinaryTimer=setTimeout(ordinary,rand(550,1700));
    draw();rareTimer=setInterval(draw,1000);
  }
  document.addEventListener('visibilitychange',()=>document.hidden?stop():start());
  if(reduced.addEventListener)reduced.addEventListener('change',()=>reduced.matches?stop():start());
  else if(reduced.addListener)reduced.addListener(()=>reduced.matches?stop():start());
  start();
})();
