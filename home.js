'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const root=document.documentElement, audio=$('#audio'), sculpture=createSculpture($('#opening'));
const musicMotion=createMusicMotion(audio,sculpture,createCharacterTide($('#music-tide'),$('#home')));
function save(k,v){try{localStorage.setItem('jiayi.'+k,v)}catch{}}
let en=true, track=3, playing=false, route='', globe, tl;
try{en=localStorage.getItem('jiayi.lang')!=='zh'}catch{}
const t=(zh,eng)=>en?eng:zh;
const links=[
 ['about','About','关于我、教育与简历','my background and résumé'],
 ['awards','Awards','国家奖学金与数学建模竞赛','scholarship and modelling competitions'],
 ['papers','Papers','空间流','spatial flows'],
 ['demos','Portfolio','五个项目与实拍图','five projects with screenshots'],
 ['experience','Chapters','五段实习与产品实践','five product internships'],
 ['music','Music','音乐与生活','songs on repeat'],
 ['visitors','Visitors','访客来自哪里','where people drop by from']
];
const kitty=[
 '..#.....#....','..##...##....','..#######....','..#ooooo#....','..#o#oo##....','..#ooooo##...','...######....','....####.....','.#.#####.....','.#.#####.....','..######.....'
];
window.SITE.walker={eye:[7,4],frames:[[...kitty,'...#..#......','..##..##.....'],[...kitty,'....##.......','....###......'],[...kitty,'...#...#.....','...##..##....']]};
function stamp(){
 $('#clock').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
}
function bioParagraphs(){
 return [
  t('INTP。本科读的是 GIS，现在在<span class="keep">武汉大学读研</span>，主要研究<span class="keep">时空大数据</span>与<span class="keep">空间统计</span>。',
    'I’m an INTP. I studied GIS in college. I’m now a master’s student at Wuhan University, where I work on spatiotemporal data and spatial statistics.'),
  t('之前在小红书、百度和京东<span class="keep">做过产品实习</span>。<span class="keep">目前在看</span><span class="keep">秋招/春招</span>的 <span class="keep">AI 产品经理岗位</span>，<span class="keep">欢迎交流！</span>',
    'I’ve interned on product teams at Xiaohongshu, Baidu and JD.com. I’m looking for AI product manager roles in the fall and spring recruiting cycles. Happy to chat!')
 ];
}
function profile(){
 const [background,career]=bioParagraphs();
 $('.intro').innerHTML=`${background}<span class="job-note">${career}</span>`;
 const now=[
 ['Study',t('武汉大学 · 时空大数据','Spatiotemporal data at Wuhan University')],
 ['Thinking',t('未来规划','About what’s next')],
 ['Research',`<a href="#/work/flow">FlowLISA</a> · ${t('城市间的流动','What shapes trips between cities?')}`],
 ['Playing',t('杀戮尖塔 2','Slay the Spire 2')],
 ['Listening','<button class="inline" id="listen"></button>']];
 $('.facts').innerHTML=now.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
 $('#listen').onclick=toggle;
 $('#directory').innerHTML=links.map(([id,name,cn,eng])=>`<a href="#/${id}"><span class="cur">&gt;</span><span class="name">${sectionName(id,name)}</span><span class="what">${t(cn,eng)}</span></a>`).join('');
 $('.tl-legend').innerHTML=`<li><span class="key key-bar pat-1"></span>${t('实习','Internship')}</li><li><span class="key key-dash"></span>${t('主题','Topic')}</li><li><span class="key key-mark"></span>${t('节点','Milestone')}</li><li class="tl-hint">${t('点选查看详情','Tap for details')}</li>`;
}
function buildTimeline(){
 if(!tl)tl=createTimeline($('#timeline'),$('#lens'));
 const iso=i=>new Date(Date.UTC(2024,i,1)).toISOString().slice(0,10);
 const limbs=jobs.map((j,i)=>({key:['esri','br','red','baidu','jd'][i],name:t(j.name,j.en),title:t(j.name+' · '+j.role,j.en+' · '+j.enRole),span:j.date,start:iso(j.start),end:iso(j.end+1),blurb:t(j.zh,j.eng),more:'#/experience'}));
 const vines=[{label:t('教育','Study'),title:t('从地理信息科学到时空大数据','From GIS to spatiotemporal data'),text:t('中国地质大学本科，武汉大学硕士在读。','I studied GIS at China University of Geosciences before joining Wuhan University.'),more:'#/about'},
 {label:t('论文','Papers'),title:t('城市扩张与空间流','Urban growth and spatial flows'),text:t('用时空数据分析城市之间的联系，探索新的空间流分析方法。','I study connections between cities and develop new methods for spatial flow analysis.'),more:'#/papers'}];
 const marks=[
 {vine:t('教育','Study'),date:'2025-09-01',label:t('教育 · 2025','Study · 2025'),title:t('武汉大学','Wuhan University'),text:t('时空大数据硕士在读。','Graduate study in spatiotemporal data.'),more:'#/about'},
 {vine:t('论文','Papers'),date:'2024-11-01',label:'Land · 2024',title:t('京津冀城市扩张模拟','Urban expansion'),text:t('把多层次城市流纳入不同情景的模拟。','Modelling urban growth with multilevel urban flows.'),more:'#/work/urban'},
 {vine:t('论文','Papers'),date:'2026-09-01',label:'IJGIS · 2026',title:'FlowLISA',text:t('控制混杂因素，重新观察空间流的聚集。','Accounting for confounding in spatial flow clusters.'),more:'#/work/flow'}];
 tl.build({start:'2024-01-01',end:'2026-12-31',limbs,vines,marks,prompt:t('更多经历　','Explore  '),link:t('阅读详情 →','Read more →')});
 tl.show();
}
function coverLink(footer=false){
 const label=t('返回封面','Back to cover');
 const butterfly=$('.first .morpho-logo').cloneNode(true);
 butterfly.setAttribute('class','cover-wings');
 butterfly.setAttribute('aria-hidden','true');
 const end=footer
  ? '<svg class="cover-arrow" width="14" height="16" viewBox="0 0 14 16" fill="currentColor" aria-hidden="true"><path d="M6 0h2v2h2v2h2v2h2v2h-2v2h-2V8H8v8H6V8H4v2H2V8H0V6h2V4h2V2h2z"/></svg>'
  : '<kbd aria-hidden="true">Esc</kbd>';
 return `<a class="cover-link ${footer?'footer-stamp':'cover-shortcut'}" href="#opening" aria-label="${label}" aria-keyshortcuts="Escape" title="${label} (Esc)">${butterfly.outerHTML}<span>${footer?label:t('封面','Cover')}</span>${end}</a>`;
}
function chromeUI(){
 root.lang=en?'en':'zh-CN';
 const current=collection(route);
 $('.masthead').innerHTML=`<div class="mast-row"><a class="wordmark" href="#home">Jiayi Hu</a>${coverLink()}<button type="button" id="navLanguage" class="locale"></button></div><nav class="site-nav">${links.map(([id,name])=>`<a href="#/${id}" ${current===id?'aria-current="page"':''}>${sectionName(id,name)}</a>`).join('')}</nav>`;
 const night=root.dataset.theme==='dark';
 $('.footer').innerHTML=`<nav class="social"><a href="mailto:jiayi_1016@163.com" aria-label="Email">${icons.email}</a><a href="https://github.com/sawertyy" aria-label="GitHub">${icons.github}</a><a href="https://www.researchgate.net/profile/Jiayi-Hu-32" aria-label="ResearchGate">Rᴳ</a></nav>${coverLink(true)}<button class="theme-toggle" id="language">${en?'中文':'EN'}</button><button id="theme" class="theme-toggle" aria-label="${night?'Light':'Dark'}">${night?icons.sun:icons.moon}<span>${night?'Light':'Dark'}</span></button>`;
 setupLanguages();
 $('#theme').onclick=()=>{root.dataset.theme=night?'light':'dark';save('theme',root.dataset.theme);chromeUI();$('#theme').focus({preventScroll:true})};
}
function paintMusic(){
 const x=tracks[track],icon=playing?'Ⅱ':'▶';
 const song=$('#song'),label=x.name+' — '+x.artist;
 $('#play').textContent=icon;
 song.textContent=label.length<=18?label:x.name;
 song.title=label;
 song.setAttribute('aria-label',label);
 song.style.setProperty('--cover-art','url("'+x.cover+'")');
 if($('#listen'))$('#listen').textContent=icon+' '+x.artist+' — '+x.name;
 all('[data-track]').forEach((e,i)=>{const on=i===track&&playing;e.setAttribute('aria-pressed',String(on));e.querySelector('b').textContent=on?'Ⅱ':'▶'});
 musicMotion.refresh(x.src,en,playing);
}
async function play(i,fromList=false){
 if(track!==i||!audio.getAttribute('src')){
  track=i;playing=false;audio.src=tracks[i].src;paintMusic();
 }
 try{
  await audio.play();
  if(fromList&&track===i)requestAnimationFrame(musicMotion.keepInView);
 }catch(e){if(e.name!=='AbortError')$('#song').textContent=t('无法播放，点此重试','Playback failed. Retry.')}
}
function toggle(){if(audio.paused)play(track);else audio.pause()}
audio.onplaying=()=>{if(audio.paused)return;playing=true;$('#player').hidden=false;paintMusic()};audio.onpause=()=>{playing=false;paintMusic()};
$('#prev').onclick=()=>play((track+tracks.length-1)%tracks.length);
audio.onended=$('#next').onclick=()=>play((track+1)%tracks.length);
$('#play').onclick=toggle;
$('#seek').oninput=e=>{if(Number.isFinite(audio.duration))audio.currentTime=audio.duration*e.target.value/1000};
audio.ontimeupdate=()=>{$('#seek').value=audio.duration?audio.currentTime/audio.duration*1000:0};
$('#song').onclick=()=>{if(audio.error){audio.load();play(track)}else $('#expand').click()};
$('#expand').onclick=()=>{
 const open=$('#deck').hidden;$('#deck').hidden=!open;$('#expand').textContent=open?'−':'+';
 $('#expand').setAttribute('aria-expanded',String(open));$('#expand').setAttribute('aria-label',open?t('收起','Collapse'):t('展开','Expand'));
 if(open)musicMotion.keepInView();
};
$('#stop').onclick=()=>{audio.pause();audio.currentTime=0;playing=false;$('#player').hidden=true;paintMusic();if(!$('#deck').hidden)$('#expand').click()};
function render(language=false){
 const home=!route;
 const title=projects().find(([link])=>link===route)?.[2]||sectionName(route,links.find(([id])=>id===route)?.[1]);
 document.title=(title?title+' · ':'')+'Jiayi Hu';
 $('#home').className='view '+(home?'home':'page wide');
 $('.hero').hidden=$('.timeline-figure').hidden=$('#directory').hidden=!home;
 $('#chapter').hidden=home;$('#atlas').hidden=route!=='visitors';
 if(globe)globe.setActive(false);
 chromeUI();profile();
 if(home){$('#chapter').replaceChildren();if(!$('#home').hidden)buildTimeline()}
 else{renderChapter(route);if(route==='visitors')renderGlobe()}
 paintMusic();
 if(!language)tl?.reset();
 translateLabels();
}
history.scrollRestoration='manual';
const cover=$('#opening'),main=$('#home'),lessMotion=matchMedia('(prefers-reduced-motion: reduce)');
let slide=null,returning=null,activeHash=null;
// Keep a study link shareable without pushing a history entry for every pose.
sculpture.onSelection=index=>{
 if(activeHash!=='#morpho'&&!printLinks.includes(activeHash))return;
 const next=index===MORPHO?'#morpho':printLinks[index];
 if(activeHash===next)return;
 try{
  history.replaceState(history.state,'',next);
  activeHash=next;
 }catch(error){if(error.name!=='SecurityError')throw error}
};
function finishDive(){
 if(!slide)return;
 const transition=slide;
 slide=null;
 cover.hidden=true;
 transition.cancel();
 main.inert=false;
 main.focus({preventScroll:true});
}
function finishReturn(){
 if(!returning)return;
 loadRoute();
 if(!cover.hidden)cover.focus({preventScroll:true});
}
function returnToCover(source){
 activeHash='#opening';
 distance=lastWheel=0;
 touchStart=null;
 if(lessMotion.matches||document.hidden||!cover.animate){
  loadRoute();
  cover.focus({preventScroll:true});
  return;
 }
 const origin=(source||$('.cover-shortcut')).querySelector('.cover-wings').getBoundingClientRect();
 // Keep the current spread exactly where it was, including the scrollbar gutter.
 const gutter=innerWidth-root.clientWidth;
 if(gutter>0)document.body.style.paddingRight=gutter+'px';
 main.inert=true;
 cover.inert=true;
 cover.classList.add('arriving');
 cover.hidden=false;
 if(sculpture.index!==MORPHO||sculpture.transition)sculpture.openPrint(MORPHO);
 sculpture.setVisible(true);
 returning=gatherToCover(sculpture,main,origin,finishReturn);
}
function loadRoute(enter=false){
 finishDive();
 if(returning){
  returning.cancel();
  returning=null;
  document.body.style.removeProperty('padding-right');
  cover.classList.remove('arriving');
 }
 if(location.hash==='#/work')history.replaceState(history.state,'','#directory');
 // Old bookmarks for the two-view portfolio now land on the same list.
 if(/^#\/(?:demos\/decisions|work\/(?:chrome|ocean|morpho)|experience\/baidu)\/?$/.test(location.hash)||
    (location.hash.startsWith('#chrome/')&&!printLinks.includes(location.hash))){
   history.replaceState(history.state,'','#/demos');
 }
 // Preserve links saved from the previous single-page site, including the contact section.
 activeHash=location.hash;
 const legacy={'#about':'#/about','#journey':'#directory','#contact':'#/about'};
 const hash=legacy[activeHash]||activeHash,slug=hash.slice(2);
 const print=printLinks.indexOf(hash);
 if(print!==-1)sculpture.openPrint(print);
 else if(hash==='#morpho'){
   sculpture.openPrint(MORPHO);
   sculpture.flutter();
 }else if((hash==='#opening'||hash==='')&&sculpture.index!==MORPHO)sculpture.openPrint(MORPHO);
 route=hash.startsWith('#/')&&(links.some(([id])=>id===slug)||projects().some(([id])=>id===slug))?slug:'';
 const onCover=!route&&hash!=='#home'&&hash!=='#directory';
 const animate=enter&&hash==='#home'&&!lessMotion.matches;
 main.hidden=onCover;
 main.inert=animate;
 cover.hidden=!onCover&&!animate;
 cover.inert=animate;
 sculpture.setVisible(onCover);
 render();
 if(activeHash==='#contact')$('#chapter a[href^="mailto:"]')?.scrollIntoView({block:'center'});
 else if(hash==='#directory')$('#directory').scrollIntoView();
 else scrollTo(0,0);
 if(animate){
  slide=transferType(sculpture,main,finishDive);
 }
}
function navigate(hash,source){
 if(slide||returning)return;
 const enter=hash==='#home'&&!cover.hidden;
 if(hash!==location.hash){
  try{
   history.replaceState({...history.state,y:scrollY},'',location.href);
   history.pushState({},'',hash);
  }catch(error){
   // Some local viewers restrict the History API even for same-page links.
   if(error.name!=='SecurityError')throw error;
   location.hash=hash;
  }
 }
 if(hash==='#opening'&&!main.hidden){
  returnToCover(source);
  return;
 }
 loadRoute(enter);
 if(hash==='#home'&&!slide)main.focus({preventScroll:true});
 else if(route){$('#chapter').tabIndex=-1;$('#chapter').focus({preventScroll:true})}
}
// WebKit can report a different Shift state on the mouse click it synthesises
// after a tap. Retain the actual touch modifiers for that same link only.
const modified=e=>e.metaKey||e.ctrlKey||e.shiftKey||e.altKey;
let releasedLink=null;
document.addEventListener('pointerup',e=>{
 const link=e.isPrimary&&e.pointerType==='touch'&&e.target.closest?.('a[href^="#"]');
 releasedLink=link?{link,at:performance.now(),modified:modified(e)}:null;
},true);
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]'),tap=releasedLink;
 releasedLink=null;
 if(!a)return;
 const fromTap=e.isTrusted&&e.detail>0&&tap?.link===a&&performance.now()-tap.at<600;
 if(fromTap?tap.modified:modified(e))return;
 e.preventDefault();
 navigate(a.getAttribute('href'),a);
});
// Only the cover interprets gestures. The rest of the site uses native scrolling.
let lastWheel=0,distance=0,touchStart=null;
cover.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
 if(e.deltaY<=0){distance=0;return}
 if(e.timeStamp-lastWheel>160)distance=0;
 lastWheel=e.timeStamp;
 distance+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
 if(distance>=12){distance=0;e.preventDefault();navigate('#home')}
},{passive:false});
cover.addEventListener('touchstart',e=>{
 touchStart=!e.target.closest('button,a')&&e.touches.length===1&&(!window.visualViewport||visualViewport.scale<=1)?e.touches[0]:null;
},{passive:true});
cover.addEventListener('touchmove',e=>{
 if(!touchStart||e.touches.length!==1||cover.classList.contains('moving')&&sculpture.seamMoved)return;
 const dx=Math.abs(e.touches[0].clientX-touchStart.clientX),dy=touchStart.clientY-e.touches[0].clientY;
 if(dx>10&&dx>=Math.abs(dy)*.89){touchStart=null;return}
 if(dy>32&&dy>dx*1.25){touchStart=null;navigate('#home')}
},{passive:true});
for(const event of ['touchend','touchcancel'])cover.addEventListener(event,()=>{touchStart=null},{passive:true});
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing||returning||slide)return;
 if(cover.hidden){
  if(e.key!=='Escape'||e.repeat||e.target.isContentEditable||$('dialog[open]'))return;
  // Keep Escape local to editing, the photo viewer and interactive illustrations.
  if(e.target.closest('input,textarea,select,#player:not([hidden]),#pixelCard,#atlas canvas,#timeline,.tl-habits'))return;
  if($('#lens.on')){tl?.reset();return}
  e.preventDefault();
  navigate('#opening');
  return;
 }
 if(e.target.closest('#player, input, textarea, select')||(e.key===' '&&e.target.closest('button')))return;
 if(['ArrowDown','PageDown',' '].includes(e.key)){e.preventDefault();navigate('#home')}
});
function settleNavigation(){finishDive();finishReturn()}
lessMotion.addEventListener('change',settleNavigation);
window.addEventListener('resize',settleNavigation);
document.addEventListener('visibilitychange',()=>{if(document.hidden)settleNavigation()});
window.onpopstate=e=>{loadRoute();if(Number.isFinite(e.state?.y))scrollTo(0,e.state.y)};
window.onhashchange=()=>{if(location.hash!==activeHash)loadRoute()};
stamp();setInterval(stamp,15000);loadRoute();
