function head(label,title,lede){
 return `<p class="eyebrow">${label}</p><h1>${title}</h1><p class="lede">${lede}</p>`
}
function projects(){
 return [
 ...portfolio.entries(),
 ['work/xhs-comments',t('Chrome 扩展 · 独立开发','Chrome extension · Solo project'),t('小红书评论抓取助手','Xiaohongshu Comment Assistant'),caseStudies.summary('work/xhs-comments')],
 ['work/flow','IJGIS · 2026',citations['work/flow'][3],null],
 ['work/urban','Land · 2024',citations['work/urban'][3],null],
 ['work/gap','EDS · 2025',citations['work/gap'][3],null]
 ]
}
function collection(id){
 if(id.startsWith('work/'))return citations[id]?'papers':'demos';
 return id
}
const citations={
 'work/flow':['2026','IJGIS','Hu, J. & Tao, R.','Controlling for Confounding Effects in Spatial Flow Analysis with Partial and Full Conditional FlowLISA Methods','International Journal of Geographical Information Science','10.1080/13658816.2026.2718487',1],
 'work/gap':['2025','Environ. Dev. Sustain.','Zhang, C., Hu, J., Song, C. & Lu, Y.','How New Quality Productive Forces Influenced the Urban-Rural Income Gap: Evidence from Prefectural Cities in China','Environment, Development and Sustainability','10.1007/s10668-025-06929-3',2],
 'work/urban':['2024','Land','Hu, J., Liu, D. & Zheng, X.','Research on Multi-Scenario Simulation of Urban Expansion for Beijing–Tianjin–Hebei Region Considering Multilevel Urban Flows','Land','10.3390/land13111830',1]
};
// These journal metrics share a reference year, independent of publication dates.
// Sources and subject categories are recorded in PROVENANCE.md.
const metricYear=2025;
const journalStats={
 'work/flow':{cas:1,jcr:'Q1',jif:'5.9'},
 'work/gap':{cas:3,jcr:'Q2',jif:'4.9',subjects:['环境科学 Q2 · 绿色与可持续科学技术 Q3','Environmental Sciences Q2 · Green & Sustainable Science & Technology Q3']},
 'work/urban':{cas:3,jcr:'Q2',jif:'3.5'}
};
function journalMetrics(route){
 const {cas,jcr,jif}=journalStats[route];
 return `<span class="journal-metrics"><span class="journal-cas">${t('中科院 '+cas+' 区','CAS Tier '+cas)}</span><span class="journal-jcr">JCR ${jcr}</span><span class="journal-if">IF ${jif}</span></span>`;
}
function journalDetail(route){
 const {subjects}=journalStats[route];
 return `<div class="journal-detail"><span>${t(metricYear+' 年期刊指标',metricYear+' journal metrics')}</span>${journalMetrics(route)}${subjects?`<span class="journal-subjects">${t(...subjects)}</span>`:''}</div>`;
}
function journalNote(){
 return `<p class="mono journal-note">${t(metricYear+' 年期刊指标 · 中科院按大类分区，JCR 取最高学科分区，IF 为期刊影响因子。',metricYear+' journal metrics · CAS tier by broad field, best JCR quartile and journal impact factor (IF).')}</p>`;
}
function paperMeta(route,pub){
 const journal=route==='work/gap'?`<span class="journal-short">${pub[1]}</span><abbr class="journal-initials" title="${pub[4]}">EDS</abbr>`:pub[1];
 return `<small class="mono paper-meta"><span class="paper-ref"><span>${pub[0]} · ${journal}</span> · <span class="paper-byline">${byline(pub[6])}</span></span>${journalMetrics(route)}</small>`;
}
function byline(order){
 return order===1?t('第一作者','First author'):t('第二作者','Second author')
}
function paperTitle(title){
 // Keep compound names together if they fit, without changing the citation text.
 return title.replace(/[a-z]+(?:[-–][a-z]+)+/gi,term=>'<span class="paper-term">'+term+'</span>')
}
function projectList(id){
 const papers=id==='papers';
 const intro=papers?
  head(t('空间分析','Spatial analysis'),t('发表论文','Papers'),t('我主要研究城市之间的联系，<span class="paper-data">基于时空数据开展空间统计分析。</span><span class="paper-focus">近期的研究聚焦于空间流分析方法的创新。</span>','I use spatial statistics and spatiotemporal data to study how cities are connected. <span class="paper-focus">My recent work focuses on developing new methods for spatial flow analysis.</span>')):
  `<header class="pf-intro"><p class="eyebrow">${t('产品与交互','Product & interaction')}</p><h1>${t('个人作品','Portfolio')}</h1></header>`;
 const items=projects().filter(([link])=>collection(link)===id);
 if(papers)items.sort(([a],[b])=>citations[b][0]-citations[a][0]);
 return intro+(papers?'<div class="worklist paper-list">':'<div class="worklist portfolio-list" id="case-list">')+items.map(item=>{
  const [link,,title]=item;
  const pub=citations[link];
  const content=pub?
   `${paperMeta(link,pub)}<h2 class="paper-title" lang="en">${paperTitle(title)}</h2>`:
   caseStudies.listText(item);
  return `<a class="project" href="#/${link}">${plate(link)}<div>${content}</div><span aria-hidden="true">→</span></a>`
 }).join('')+'</div>'+(papers?journalNote():'')
}
function awardsPage(){
 const entries=[
  ['scholar',t('国家奖学金','National Scholarship'),t('中国地质大学 · 地理信息科学本科','China University of Geosciences · BSc in GIS')],
  ['rock',t('国家二等奖','National Second Prize'),t('中国研究生数学建模竞赛','China Graduate Mathematical Contest in Modeling'),
   t('如何从钻孔照片推断岩层内部的裂隙分布？我们先识别图像里的微小裂隙，再重建三维裂隙网络，评估在哪里补钻最有价值。','Where would another borehole tell us the most? We identified tiny fractures in borehole images and reconstructed a 3D fracture network to compare possible drilling sites.')],
  ['produce',t('北京市一等奖','First Prize, Beijing'),t('全国大学生数学建模竞赛','China Undergraduate Mathematical Contest in Modeling'),
   t('生鲜超市的蔬菜每天该进多少、卖多少钱？我们用销售记录预测需求，再结合价格变化对销量的影响，比较不同补货和定价方案。','How much produce should a supermarket order, and at what price should it sell? We forecast demand from past sales and used price sensitivity to compare daily ordering and pricing decisions.')],
  ['marine','Honorable Mention',t('美国大学生数学建模竞赛（MCM）','Mathematical Contest in Modeling · COMAP'),
   t('海七鳃鳗的雌雄比例发生变化，会影响哪些物种？我们把它放进食物网中，模拟不同情景下种群数量的变化，观察生态系统能否保持稳定。','What happens to other species when the sex ratio of sea lampreys changes? We modelled the food web and tracked how populations responded under different scenarios.')]
 ];
 return head(t('学业与竞赛','Academic honours'),t('荣誉与奖项','Awards'),t('点开竞赛条目，看看我们如何用模型研究岩层裂隙、蔬菜定价和海洋食物网。','Open a competition to see how we modelled rock fractures, produce pricing and a marine food web.'))+
 '<div class="honors">'+entries.map(([key,prize,name,desc],i)=>{
  const row=`<span class="honor-line"><span class="mono" aria-hidden="true">0${i+1}</span>${awardArt(key)}<span class="award-copy"><strong>${prize}</strong><span class="award-name">${name}</span></span></span>`;
  return desc?`<details><summary>${row}</summary><div class="award-detail"><p>${desc}</p>${awardGallery(key)}</div></details>`:row
 }).join('')+'</div>'+figureDialog()
}
function parentLink(id){
 return collection(id)==='papers'?['#/papers',t('全部论文','All papers')]:['#/demos',t('个人作品','Portfolio')]
}
function projectPage(route){
 const [,key,title]=projects().find(x=>x[0]===route);
 const [parent,label]=parentLink(route);
 let html=`<p class="breadcrumb"><a href="${parent}">← ${label}</a><span class="mono">${key}</span></p>`;
 if(!citations[route]){
  return html+caseStudies.story(route,title)+figureDialog();
 }
 html+=`<h1 class="paper-title" lang="en">${paperTitle(title)}</h1>`;
 const [year,,authors,,journal,doi,order]=citations[route];
 const copy={
 'work/flow':t('有些出行线路很繁忙，可能只是因为出发地人口多。这篇研究用偏条件和全条件 FlowLISA 控制混杂因素，再看哪些空间流依然表现出聚集。','Busy routes may simply start in more populous places. This paper uses partial and full conditional FlowLISA to examine clustering while controlling for confounding.'),
 'work/urban':t('研究区域覆盖北京、天津与河北。除了看城市自身的条件，也把不同层次的城市间联系放进模拟，比较多种情景下建设用地可能向哪里扩展。','The study brings multilevel urban flows into a simulation of the Beijing–Tianjin–Hebei region to compare possible directions of urban expansion.'),
 'work/gap':t('为什么同一座城市里，城镇和农村居民的收入变化会有差异？这项合作研究以中国地级市为观察单位，讨论新质生产力和城乡收入差距的关系。','This joint study examines the relationship between new quality productive forces and the urban–rural income gap across prefecture-level cities in China.')
 }[route];
 const summary=`<div class="prose"><p>${copy}</p><div class="citation"><span>${authors} · ${year}</span><em lang="en">${journal}</em>${journalDetail(route)}<a href="https://doi.org/${doi}" target="_blank" rel="noopener">${byline(order)} · DOI ↗</a></div></div>`;
 return html+figureSpread(route,summary)
}
function musicPage(){
 const title=t("最近在听什么",
  "What I'm Listening To");
 const intro=t("我的听歌口味很杂，但最常回到 <strong>melodic bass</strong>、<strong>chill house</strong>、<strong>synthpop</strong>、<strong>indie pop</strong> 和 <strong>R&amp;B</strong>。",
  "My taste in music is quite broad, but I mainly listen to <strong>melodic bass</strong>, <strong>chill house</strong>, <strong>synthpop</strong>, <strong>indie pop</strong>, and <strong>R&amp;B</strong>. I don’t have a particular favorite artist — I only recognize a song.");
 const feeling=t("",
  "Whenever I find a great song, I’m so tempted to shove my headphones into someone’s ears, and I just want them to cry their eyes out after listening to it.");
 const playlist=t("最近听的歌单",
  "Playlist");
 return head(t('音乐','Music'),title,intro)+
  `<div class="playlist-heading"><h2 class="playlist-title">${playlist}</h2></div><div class="songs">`+
  tracks.map((x,i)=>`<button data-track="${i}"><img src="${x.cover}" alt=""><span><strong>${x.name}</strong><small>${x.artist} · <span>${x.genre}</span></small></span><b>▶</b></button>`).join('')+'</div>'+
  (feeling?`<div class="prose"><p><strong>${feeling}</strong></p></div>`:'')
}
function renderChapter(id){
 let html='';
 if(id==='about'){
 html=`<div class="about-intro">
  <div class="about-name"><p class="eyebrow">${t('关于我','About')}</p><h1>${t('你好，<span class="keep">我是佳怡</span>','Hi, I’m Jiayi')}</h1></div>
  <button id="pixelCard" type="button" aria-label="${t('小猫的留言','A message from the cat')}" aria-expanded="false" aria-controls="catMessage">
   <img src="images/cat.png" alt="${t('戴着黑色帽子的小猫','Kitten in a black hat')}" width="320" height="320">
   <span id="catMessage" aria-live="polite" hidden><strong>Meow!</strong><span>${t('欢迎来聊聊','Feel free to reach out')}</span></span>
   <span id="pixelGrid" aria-hidden="true"></span>
  </button>
  <div class="prose">${bioParagraphs().map(paragraph=>`<p>${paragraph}</p>`).join('')}<p><a href="resume.pdf" target="_blank" rel="noopener">${t('查看简历','View résumé')} ↗</a></p></div></div>
 <section class="work-sec"><h2>${t('教育经历','Education')}</h2><ul class="entries timeline"><li><span>2025 —</span><span>${t('武汉大学 · 时空大数据硕士','Wuhan University · Spatiotemporal data')}</span></li><li><span>2021 — 2025</span><span>${t('中国地质大学 · 地理信息科学本科','China University of Geosciences · Geographic information science')}</span></li></ul></section>
 <a class="other" href="#/awards">${t('查看荣誉与奖项','View awards')} →</a><section class="work-sec"><h2>${t('联系我','Contact')}</h2><a href="mailto:jiayi_1016@163.com">jiayi_1016@163.com ↗</a></section>`;
 }else if(id==='awards')html=awardsPage();
 else if(id==='papers'||id==='demos')html=projectList(id);
 else if(id.includes('/'))html=projectPage(id);
 else if(id==='experience')html=head(t('产品实践','Product experience'),t('实习经历','Chapters'),t('五段实习，从地图上的气象信息到 AI 助手的第一句话。','Five internships, from weather on maps to starting a conversation with AI.'))+jobs.map((j,i)=>`<section class="work-sec"><h2><span class="sec-letter">0${i+1}</span>${t(j.name,j.en)} · ${t(j.role,j.enRole)}</h2><p class="when">${j.date}</p><p>${t(j.zh,j.eng)}</p></section>`).reverse().join('');
 else if(id==='music')html=musicPage();
 else if(id==='visitors')html=head(t('访客','Visitors'),t('访客来自哪里','Who’s dropped by'),visitorsLede());
 const back=id.includes('/')?parentLink(id):['#directory',t('返回目录','Index')];
 $('#chapter').innerHTML=html+(id==='visitors'||caseStudies.has(id)?'':`<a href="${back[0]}" class="back">← ${back[1]}</a>`);
 if(caseStudies.has(id))caseStudies.mount();
 if(paperFigures[id]||id==='awards'||caseStudies.has(id))bindFigures();
 if(id==='about'){
  bindCat();
 }
 all('[data-track]').forEach((b,i)=>b.onclick=()=>i===track&&!audio.paused?audio.pause():play(i,true));
}
const VISITORS_API=(typeof window!=='undefined'&&window.VISITORS_API)||'https://personal-web-page-visitors.vercel.app/api/visitors';
const VISITORS_SESSION_KEY='visitors_recorded_v1';
const visitorsState={status:'idle',data:null,promise:null,pinged:false,aimed:false,freshShown:false};

function escHtml(s){
 return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
}
function formatRelativeTime(iso,isEn=en,nowMs=Date.now()){
 if(!iso)return '';
 const ts=typeof iso==='number'?iso:Date.parse(iso);
 if(!Number.isFinite(ts))return '';
 const diff=Math.max(0,nowMs-ts),min=60000,hr=3600000,day=86400000;
 if(diff<min)return isEn?'Just now':'刚刚';
 if(diff<hr){const m=Math.floor(diff/min);return isEn?`${m}m ago`:`${m} 分钟前`;}
 if(diff<day){const h=Math.floor(diff/hr);return isEn?`${h}h ago`:`${h} 小时前`;}
 if(diff<2*day)return isEn?'Yesterday':'昨天';
 const d=Math.floor(diff/day);
 return isEn?`${d}d ago`:`${d} 天前`;
}
function visitorsLede(){
 if(visitorsState.status==='fallback'){
  return t('大方块标记城市，小点勾勒陆地。仅展示示例，不记录访问。','Large squares mark cities. Small dots map the land. This sample records no visits.');
 }
 return t('大方块标记城市，小点勾勒陆地。实时记录匿名城市级访问，不保存 IP。','Large squares mark cities. Small dots map the land. Live anonymous city-level stats — no IPs stored.');
}
function visCity(item){
 if(!item)return '';
 if(item.cityZh!==undefined)return en?(item.city||item.cityZh):(item.cityZh||item.city);
 return String(item.city||'').split(' / ')[en?1:0]||String(item.city||'');
}
function visCountry(item){
 if(!item)return '';
 if(item.countryZh!==undefined)return en?(item.country||item.countryZh):(item.countryZh||item.country);
 return String(item.country||'').split(' / ')[en?1:0]||String(item.country||'');
}
function hasValidCoords(spot){
 return !!(spot&&Number.isFinite(+spot.lat)&&Number.isFinite(+spot.lon)&&Math.abs(+spot.lat)<=90&&Math.abs(+spot.lon)<=180);
}
function isValidVisitorsPayload(d){
 return !!(d&&d.live===true&&Number.isFinite(d.total)&&Number.isFinite(d.today)&&Array.isArray(d.places)&&Array.isArray(d.countries)&&Array.isArray(d.recent));
}
function sampleVisitorsPayload(){
 const places=visitorSamples.map(p=>{
  const [cityZh,cityEn]=p.city.split(' / ');
  const [countryZh,countryEn]=p.country.split(' / ');
  const code=countryEn||p.country;
  return {
   key:p.key,city:cityEn||p.city,cityZh:cityZh||p.city,
   countryCode:code,country:countryEn||p.country,countryZh:countryZh||p.country,
   lat:p.lat,lon:p.lon,count:p.count,today:p.today,agoZh:p.agoZh,agoEn:p.agoEn
  };
 });
 const countryMap=new Map();
 for(const p of places){
  const entry=countryMap.get(p.countryCode)||{code:p.countryCode,country:p.country,countryZh:p.countryZh,count:0,today:0,cities:0};
  entry.count+=p.count;entry.today+=p.today;entry.cities+=1;
  countryMap.set(p.countryCode,entry);
 }
 const countries=[...countryMap.values()].sort((a,b)=>b.count-a.count);
 return {
  live:false,recorded:false,
  total:places.reduce((s,p)=>s+p.count,0),
  today:places.reduce((s,p)=>s+p.today,0),
  countries,places,
  recent:places.map(p=>({key:p.key,city:p.city,cityZh:p.cityZh,countryCode:p.countryCode,country:p.country,countryZh:p.countryZh,agoZh:p.agoZh,agoEn:p.agoEn})),
  you:null
 };
}
function loadLiveVisitors(){
 if(visitorsState.status==='live'||visitorsState.status==='fallback')return Promise.resolve();
 if(visitorsState.promise)return visitorsState.promise;
 visitorsState.status='loading';
 let recordedInSession=false;
 try{recordedInSession=!!sessionStorage.getItem(VISITORS_SESSION_KEY)}catch{}
 const method=recordedInSession?'GET':'POST';
 const request=reqMethod=>{
  const ctrl=typeof AbortController!=='undefined'?new AbortController():null;
  const timer=ctrl?setTimeout(()=>ctrl.abort(),6000):0;
  return fetch(VISITORS_API,{
   method:reqMethod,
   mode:'cors',
   cache:'no-store',
   ...(ctrl?{signal:ctrl.signal}:{})
  })
  .then(res=>{if(!res.ok)throw new Error('HTTP '+res.status);return res.json()})
  .then(payload=>{
   if(!isValidVisitorsPayload(payload))throw new Error('Invalid payload');
   return payload;
  })
  .finally(()=>clearTimeout(timer));
 };
 const attempt=method==='POST'
  ?request('POST')
   .then(payload=>{
    try{sessionStorage.setItem(VISITORS_SESSION_KEY,'1')}catch{}
    return payload;
   })
   .catch(()=>request('GET'))
  :request('GET');
 visitorsState.promise=attempt
 .then(payload=>{
  visitorsState.status='live';
  visitorsState.data=payload;
 })
 .catch(()=>{
  visitorsState.status='fallback';
  visitorsState.data=null;
 })
 .finally(()=>{
  visitorsState.promise=null;
  if(route==='visitors'){
   const lede=$('#chapter .lede');
   if(lede)lede.textContent=visitorsLede();
   renderGlobe();
  }
 });
 return visitorsState.promise;
}
function renderGlobe(){
 if(visitorsState.status==='idle')loadLiveVisitors();
 const host=$('#atlas');
 if(!globe){
  host.innerHTML=`<figure class="vis-figure"><div class="figure-head"><span class="fig-label">Globe</span><span class="figure-rule"></span><span class="fig-status sample">Loading…</span></div><div class="vis-body"><div class="vis-stage"><canvas class="globe" tabindex="0" aria-label="Visitor globe"></canvas><ul class="tl-legend vis-legend"></ul></div><div class="vis-side"></div></div></figure><div class="vis-lists"></div><a href="#directory" class="back"></a>`;
  globe=createGlobe($('.globe'),{onPick:p=>host.choose(p?[p.key]:[])});
  globe.look(30,110);
 }
 $('#atlas .fig-label').textContent=t('地球','Globe');
 $('#atlas .back').textContent=t('← 返回目录','← Index');
 const statusEl=$('#atlas .fig-status');
 const isLive=visitorsState.status==='live'&&!!visitorsState.data;
 const isLoading=visitorsState.status==='loading';

 if(isLoading){
  statusEl.classList.add('sample');
  statusEl.textContent=t('连接中…','Connecting…');
  $('.vis-legend').innerHTML=`<li><span class="key key-city"></span>${t('方块越大，访问越多','Larger squares mean more visits')}</li><li class="vis-hint">${t('拖动旋转','Drag to spin')}</li>`;
  const loadingFacts=[[t('今日','Today'),'—'],[t('国家 / 地区','Countries'),'—'],[t('城市','Cities'),'—']];
  $('.vis-side').innerHTML=`<div class="vis-total"><p class="vis-k">${t('累计访问','Total visits')}</p><p class="vis-num">—</p></div><dl class="vis-facts">${loadingFacts.map(([title,n])=>`<div><dt>${title}</dt><dd>${n}</dd></div>`).join('')}</dl><div class="vis-lens" aria-live="polite"><p class="lens-kicker">${t('连接中','Connecting')}</p><p class="lens-title">${t('正在同步实时数据…','Syncing live visits…')}</p><p class="lens-meta">${t('匿名城市级统计，不保存 IP。','Anonymous city-level stats, no IPs stored.')}</p></div>`;
  $('.vis-lists').innerHTML=`<section class="vis-panel"><h2>${t('最近访问','Recent visits')}</h2><p class="vis-empty mono">${t('正在加载…','Loading…')}</p></section><section class="vis-panel"><h2>${t('访问量排名','Top countries')}</h2><p class="vis-empty mono">${t('正在加载…','Loading…')}</p></section>`;
  host.choose=()=>{};
  globe.setPlaces([]);globe.setYou(null);globe.setActive(true);
  return;
 }

 const payload=isLive?visitorsState.data:sampleVisitorsPayload();
 statusEl.classList.toggle('sample',!isLive);
 statusEl.textContent=isLive?t('实时','Live'):t('示例数据','Sample data');

 const places=payload.places.map(p=>({...p,n:Number.isFinite(+p.count)?+p.count:0}));
 const countries=payload.countries.map(c=>({...c,n:Number.isFinite(+c.count)?+c.count:0})).sort((a,b)=>b.n-a.n);
 const topCountries=countries.slice(0,8);
 const restCount=countries.slice(8).reduce((s,c)=>s+c.n,0);
 const recentList=payload.recent.slice(0,10);
 const you=hasValidCoords(payload.you)?payload.you:null;
 const latestPlace=(recentList[0]&&places.find(p=>p.key===recentList[0].key))||places[0]||null;

 globe.setPlaces(places);
 globe.setYou(you);
 if(isLive&&!visitorsState.aimed){
  visitorsState.aimed=true;
  if(you&&payload.recorded&&!visitorsState.pinged){
   visitorsState.pinged=true;
   globe.ping(you.key);
  }else if(you){
   globe.look(you.lat,you.lon);
  }else if(latestPlace){
   globe.look(latestPlace.lat,latestPlace.lon);
  }
 }

 $('.vis-legend').innerHTML=
  `<li><span class="key key-city"></span>${t('方块越大，访问越多','Larger squares mean more visits')}</li>`+
  (you?`<li><span class="key key-you"></span>${t('你的位置','You')}</li>`:'')+
  `<li class="vis-hint">${t('拖动旋转','Drag to spin')}</li>`;

 const facts=[[t('今日','Today'),payload.today],[t('国家 / 地区','Countries'),countries.length],[t('城市','Cities'),places.length]];
 $('.vis-side').innerHTML=`<div class="vis-total"><p class="vis-k">${t('累计访问','Total visits')}</p><p class="vis-num">${payload.total}</p></div><dl class="vis-facts">${facts.map(([title,n])=>`<div><dt>${title}</dt><dd>${n}</dd></div>`).join('')}</dl><div class="vis-lens" aria-live="polite"></div>`;

 const showFresh=isLive&&payload.recorded&&!visitorsState.freshShown;
 if(showFresh)visitorsState.freshShown=true;
 const recentHtml=recentList.length
  ?`<ol class="vis-log">${recentList.map((x,i)=>{
   const fresh=showFresh&&i===0?' class="fresh"':'';
   const when=x.at?formatRelativeTime(x.at,en):(x[en?'agoEn':'agoZh']||'');
   return `<li${fresh}><time>${escHtml(when)}</time><button class="inline place">${escHtml(visCity(x))} · ${escHtml(visCountry(x))}</button></li>`;
  }).join('')}</ol>`
  :`<p class="vis-empty mono">${t('暂无访问记录','No visits recorded yet')}</p>`;

 const maxCountry=Math.max(1,topCountries[0]?.n||1);
 const countriesHtml=topCountries.length
  ?`<ol class="vis-top">${topCountries.map((x,i)=>`<li><button class="vis-country"><span class="cur">&gt;</span><span class="name">${escHtml(visCountry(x))}</span><span class="bar"><span class="fill pat-${(i%5)+1}" style="width:${100*x.n/maxCountry}%"></span></span><span class="n">${x.n}</span></button></li>`).join('')}${restCount?`<li class="vis-rest"><span class="name">${t('其他地区','Other')}</span><span class="n">${restCount}</span></li>`:''}</ol>`
  :`<p class="vis-empty mono">${t('暂无地区统计','No regions yet')}</p>`;

 $('.vis-lists').innerHTML=`<section class="vis-panel"><h2>${t('最近访问','Recent visits')}</h2>${recentHtml}</section><section class="vis-panel"><h2>${t('访问量排名','Top countries')}</h2>${countriesHtml}</section>`;

 host.choose=(keys,focus=false,region=false)=>{
  const k=Array.isArray(keys)?keys:[];
  host.selection={keys:k,region};
  const lens=$('.vis-lens');
  if(!places.length){
   lens.classList.remove('on');
   lens.innerHTML=`<p class="lens-kicker">${t('尚无记录','No visits yet')}</p><p class="lens-title">${t('等待第一位访客','Waiting for the first visit')}</p><p class="lens-meta">${t('匿名城市级统计已开启。','Anonymous city-level tracking is active.')}</p>`;
   all('.vis-country').forEach(b=>b.setAttribute('aria-pressed','false'));
   globe.mark([]);
   return;
  }
  const matched=k.length?places.filter(p=>k.includes(p.key)):[];
  const activeSel=matched.length>0;
  const list=activeSel?matched:[latestPlace];
  const p=list[0];
  const visits=list.reduce((a,v)=>a+v.n,0);
  const unit=en?(visits===1?'visit':'visits'):'次访问';
  const when=p.lastSeen?formatRelativeTime(p.lastSeen,en):(p[en?'agoEn':'agoZh']||'');
  const detail=region?list.map(x=>visCity(x)).join(' / '):when;
  lens.classList.toggle('on',activeSel);
  lens.innerHTML=`<p class="lens-kicker">${activeSel?t('已选择','Selected'):t('最近访问','Latest visit')}</p><p class="lens-title">${escHtml(region?visCountry(p):visCity(p)+' · '+visCountry(p))}</p><p class="lens-meta">${visits} ${unit}${detail?' · '+escHtml(detail):''}</p>`;
  all('.vis-country').forEach((b,i)=>b.setAttribute('aria-pressed',String(activeSel&&region&&topCountries[i].code===p.countryCode)));
  globe.mark(matched.map(x=>x.key));
  if(focus)globe.focus(p.lat,p.lon);
 };

 host.choose([]);globe.setActive(true);
 all('.vis-country').forEach((b,i)=>b.onclick=()=>host.choose(places.filter(p=>p.countryCode===topCountries[i].code).map(p=>p.key),true,true));
 all('.vis-log button').forEach((b,i)=>b.onclick=()=>host.choose([recentList[i].key],true));
}


// Original PixelTransition: random white tiles cover the photo in 400 ms,
// switch at the midpoint, then reveal the new face over another 400 ms.
function bindCat(){
 const card=$('#pixelCard'),message=$('#catMessage'),grid=$('#pixelGrid');
 const tiles=Array.from({length:64},()=>grid.appendChild(document.createElement('i')));
 const reduced=matchMedia('(prefers-reduced-motion:reduce)');
 let frame=0,active=false;
 function shuffled(){
  const order=tiles.slice();
  for(let i=order.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1));
   [order[i],order[j]]=[order[j],order[i]];
  }
  return order;
 }
 function reveal(next){
  if(active===next)return;
  active=next;
  cancelAnimationFrame(frame);
  card.setAttribute('aria-expanded',String(active));
  for(const tile of tiles)tile.style.visibility='hidden';
  if(reduced.matches||message.hidden===!active){
   message.hidden=!active;
   return;
  }
  const cover=shuffled(),clear=shuffled(),start=performance.now();
  let filled=0,cleared=0;
  function paint(now){
   if(!card.isConnected)return;
   const step=reduced.matches?128:Math.min(128,Math.floor((now-start)*64/400));
   while(filled<Math.min(64,step))cover[filled++].style.visibility='visible';
   if(step>=64)message.hidden=!active;
   while(cleared<step-64)clear[cleared++].style.visibility='hidden';
   if(step<128)frame=requestAnimationFrame(paint);
  }
  frame=requestAnimationFrame(paint);
 }
 card.onpointerenter=e=>{if(e.pointerType==='mouse')reveal(true)};
 card.onpointerleave=e=>{if(e.pointerType==='mouse')reveal(false)};
 card.onfocus=()=>{if(card.matches(':focus-visible'))reveal(true)};
 card.onblur=()=>reveal(false);
 card.onclick=e=>{
  if(e.detail===0||e.pointerType==='touch'||e.pointerType==='pen'||matchMedia('(hover:none)').matches)reveal(!active);
  else reveal(true);
 };
 card.onkeydown=e=>{if(e.key==='Escape')reveal(false)};
}
