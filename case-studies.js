'use strict';
// Product briefs and game design notes share the same screenshot viewer.
const caseStudies=(()=>{
 const keys={
  'work/gis-calendar':'gis',
  'work/seasonal-color':'color',
  'work/music-vibe-pet':'pet',
  'work/outside-the-frame':'frame',
  'work/xhs-comments':'xhs'
 };
 const ids=Object.keys(keys);
 const has=id=>Object.hasOwn(keys,id);
 const line=(id,key)=>t(...caseCopy[keys[id]][key]);
 const summary=id=>line(id,'summary');
 const count=i=>String(i).padStart(2,'0');

 function listText([,label,title,summary]){
  return `<small class="mono">${label}</small><h2>${title}</h2><p>${summary}</p>`;
 }

 // Keep each project's contribution and outcome together.
 const fields=[
  ['context','背景','Context'],
  ['problem','痛点','Problem'],
  ['work','我做了什么','What I did'],
  ['result','结果','Outcome']
 ];
 function brief(id){
  if(keys[id]==='frame'){
   return `<div class="frame-notes">
    <span class="frame-format">${line(id,'format')}</span>
    ${['origin','story','design','choice'].map(part=>`<p data-part="${part}">${line(id,part)}</p>`).join('')}
   </div>`;
  }
  return `<dl class="case-brief">${fields.map(([key,zh,en])=>
   `<dt>${t(zh,en)}</dt><dd data-fact="${key}">${line(id,key)}</dd>`
  ).join('')}</dl>`;
 }

 function sources(){
  return `<figure class="case-sources" aria-label="${t('102 所院校及院系的通知来源','Sources for 102 universities and departments')}">
   <div class="case-dots" aria-hidden="true">${'<i></i>'.repeat(76)}${'<i class="via-search"></i>'.repeat(26)}</div>
   <ul><li><i></i>76 ${t('官网直采','Direct sources')}</li><li><i class="via-search"></i>26 ${t('搜索补充','Via search')}</li></ul>
   <a class="case-source-link" href="https://web-mu-lilac-q6xbqazglj.vercel.app/" target="_blank" rel="noopener noreferrer">${t('保研看板','Dashboard')} ↗</a>
  </figure>`;
 }
 function reach(){
  const data=[[t('看到色卡','Viewers'),'19,162'],[t('参与互动','Interacted'),'920'],[t('进入测试页','Opened quiz'),'414']];
  return `<figure class="case-reach">
   <figcaption>${t('抖音 · 2026 年 12 月 1 日至 17 日','Douyin · Dec 1–17, 2026')}</figcaption>
   <dl class="pf-metrics">${data.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
  </figure>`;
 }
 // Only project stills that were checked for personal data belong here.
 const imagePath=file=>'images/portfolio/'+file;
 const stills={
  gis:[
   ['gis-overview.png',2680,1868,'院校列表','Programs','各校的夏令营和推免通知，按报名状态筛选。','GIS program notices filtered by application status.'],
   ['gis-deadlines.png',1842,1994,'截止日历','Deadlines','按月排列的报名通知和申请截止日。','Program deadlines grouped by month.']
  ],
  color:[
   ['pinks.png',375,812,'指尖试色','Fingertip test','抖音卡片上并排的四种粉色，右下方已勾选。','Four pink swatches on Douyin with the bottom right one selected.'],
   ['seasonal-question.png',375,812,'金银饰品对比','Gold or silver','测试里用金色和银色项链对比肤色。','Compare gold and silver necklaces in the color quiz.']
  ],
  pet:[
   ['pet-pick.png',450,689,'今日推荐','Today’s pick','桌宠下方展开推荐曲目，可试听或加入队列。','The desktop pet presents a recommendation with a preview and queue controls.'],
   ['pet-queue.png',470,792,'播放队列','Queue','桌宠的播放队列里列出了待播歌曲。','Upcoming tracks in the desktop pet’s queue.']
  ],
  frame:[
   ['l3-courtyard.jpg',800,400,'L3 · 回字筒子楼','L3 · Courtyard','回字筒子楼的院子里，石台沿回廊向上延伸，右侧是亮着灯的 202 室厨房。','Platforms climb through the courtyard. The kitchen window of apartment 202 glows on the right.']
  ],
  xhs:[
   ['xhs-complete.png',850,886,'插件截图 · 另一篇笔记','Plugin · Another post','另一篇笔记的抓取完成提示，下方可导出表格或复制。','The completion message for a different post, with export and copy options.']
  ]
 };
 function gallery(key){
  const images=stills[key],switchable=key==='gis',expand=t('查看大图','Enlarge');
  const prints=images.map(([file,w,h,zh,en,altZh,altEn],i)=>
   `<button class="open-figure" type="button" aria-haspopup="dialog" aria-label="${expand} · ${t(zh,en)}"${switchable&&i?' hidden':''}>
    <span class="case-screen"><img src="${imagePath(file)}" width="${w}" height="${h}" data-title="${t(zh,en)}" alt="${t(altZh,altEn)}"></span>
   </button>`).join('');
  const caption=switchable?
   `<span class="case-views">${images.map((item,i)=>`<button type="button" data-view="${i}" aria-pressed="${i===0}">${t(item[3],item[4])}</button>`).join('')}</span>`:
   `<span>${images.map(item=>t(item[3],item[4])).join(' · ')}</span>`;
  return `<figure class="case-shots${key==='frame'?' case-courtyard':''}">
   <div class="case-prints">${prints}</div>
   <figcaption>${caption}<button class="case-enlarge" type="button" aria-haspopup="dialog">${expand} <span aria-hidden="true">↗</span></button></figcaption>
  </figure>`;
 }
 function campaign(){
  return `<figure class="case-campaign">
   <figcaption>${t('一次提问征集 · 整理用时','One campaign · Review time')}</figcaption>
   <dl><div><dt>${t('人工整理','By hand')}</dt><dd>${t('约 1 天','~1 day')}</dd></div>
       <div><dt>${t('插件辅助','With extension')}</dt><dd>${t('约 20 分钟','~20 min')}</dd></div></dl>
  </figure>`;
 }
 function release(){
  return `<p class="case-world">${t('抖音造世界 · 世界 ID','Douyin · World ID')} <code>12538229777154</code></p>`;
 }
 const exhibits={gis:sources,color:reach,frame:release,xhs:campaign};
 function story(id,title){
  const key=keys[id];
  const pos=ids.indexOf(id),next=ids[(pos+1)%ids.length];
  return `<div class="case-story" data-story="${key}">
   <div class="case-title"><h1>${title}</h1><span class="mono" aria-hidden="true">${count(pos+1)} / ${count(ids.length)}</span></div>
   <div class="case-spread">
    <div class="case-lead">
     ${brief(id)}
     ${exhibits[key]?`<div class="case-proof">${exhibits[key]()}</div>`:''}
    </div>
    <aside class="case-figure">${gallery(key)}</aside>
   </div>
   <nav class="case-pager" aria-label="${t('作品导航','Project navigation')}">
    <a class="back" href="#/demos">← ${t('个人作品','Portfolio')}</a>
    <a class="case-next" href="#/${next}"><small class="mono">${pos===ids.length-1?t('回看第一项','First project'):t('下一项','Next project')}</small><span>${projects().find(([link])=>link===next)[2]}&nbsp;→</span></a>
   </nav>
  </div>`;
 }
 function mount(){
  const shots=document.querySelector('.case-shots'),views=shots.querySelectorAll('[data-view]');
  const prints=shots.querySelectorAll('.open-figure');
  views.forEach((btn,i)=>btn.onclick=()=>{
   views.forEach((item,j)=>item.setAttribute('aria-pressed',i===j));
   prints.forEach((item,j)=>item.hidden=i!==j);
  });
  shots.querySelector('.case-enlarge').onclick=()=>shots.querySelector('.open-figure:not([hidden])').click();
 }
 return {has,summary,listText,story,mount};
})();
