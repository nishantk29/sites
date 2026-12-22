const {webkit}=require('playwright');
const S=__dirname;
const g=(f)=>`https://fonts.googleapis.com/css2?${f.map(x=>'family='+x).join('&')}&display=block`;
const sites=[
 ['sites-hub','https://sites.hatethespurs.com/','Young Serif','Familjen Grotesk',['Young+Serif','Familjen+Grotesk:wght@400..700'],400],
 ['nyc-trains','https://nyctrains.hatethespurs.com/','Barlow Semi Condensed','Barlow',['Barlow+Semi+Condensed:wght@600;700','Barlow:wght@400;600;700'],700],
 ['policy-receipts','https://receipts.hatethespurs.com/','Source Serif 4','Source Serif 4',['Source+Serif+4:opsz,wght@8..60,400..700'],700],
 ['reelmap','https://reelmap.hatethespurs.com/','Big Shoulders','Instrument Sans',['Big+Shoulders:opsz,wght@10..72,600..900','Instrument+Sans:wght@400..700'],800],
 ['manuals','https://manuals.hatethespurs.com/','Atkinson Hyperlegible Next','Atkinson Hyperlegible Next',['Atkinson+Hyperlegible+Next:wght@400..700'],700],
];
(async()=>{const b=await webkit.launch();
 for(const [n,url,disp,body,fam,w] of sites) for(const [size,vp] of [['phone',{width:390,height:760}],['laptop',{width:1280,height:800}]]){
  const shots=[];
  for(const after of [false,true]){
   const c=await b.newContext({viewport:vp,deviceScaleFactor:2,bypassCSP:true,colorScheme:'light',serviceWorkers:'block'});
   const p=await c.newPage();
   try{await p.goto(url,{waitUntil:'load',timeout:45000});}catch(e){console.log(n,'goto',e.message.split('\n')[0]);}
   if(after){await p.addStyleTag({url:g(fam)});
     await p.addStyleTag({content:`:root,:root[data-theme]{--font:"${body}",system-ui,sans-serif!important;--font-display:"${disp}",serif!important}body,.nk-top,.nk-foot{font-family:var(--font)!important}h1,h2,h3,.display,.hero__title,.page-h{font-family:var(--font-display)!important;letter-spacing:-.01em!important}h1,.display,.hero__title,.page-h,h2{font-weight:${w}!important}`});}
   await p.waitForTimeout(2500);
   const info=await p.evaluate(()=>{const h=[...document.querySelectorAll('h1,h2')].find(e=>e.offsetWidth>1&&e.offsetHeight>1);return {h:h&&h.textContent.trim(),hf:h&&getComputedStyle(h).fontFamily.split(',')[0],bf:getComputedStyle(document.body).fontFamily.split(',')[0],over:document.documentElement.scrollWidth>innerWidth,loaded:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).filter((v,i,a)=>a.indexOf(v)===i)}});
   console.log(n,size,after?'after':'before',JSON.stringify(info));
   shots.push((await p.screenshot({type:'jpeg',quality:85})).toString('base64'));await c.close();
  }
  const c=await b.newContext({viewport:{width:vp.width*2+48,height:vp.height+70},deviceScaleFactor:size==='phone'?2:1});const p=await c.newPage();
  await p.setContent(`<body style="margin:0;padding:16px;background:#555;font:600 18px system-ui;color:#fff;display:flex;gap:16px">${shots.map((s,i)=>`<div><div style="height:38px">${i?'Proposed: '+(disp===body?disp:disp+' + '+body):'Now'}</div><img src="data:image/jpeg;base64,${s}" width="${vp.width}" height="${vp.height}"></div>`).join('')}</body>`);
  await p.screenshot({path:`${S}/${n}-${size}.jpg`,type:'jpeg',quality:85});await c.close();
 }
 await b.close();})();
