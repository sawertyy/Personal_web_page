'use strict';
function sectionName(id,english){
 return t({about:'关于',awards:'奖项',papers:'论文',demos:'个人作品',experience:'实习',music:'音乐',visitors:'访客'}[id],english);
}
function setupLanguages(){
 for(const el of all('#heroLanguage,#navLanguage,#language')){
  el.textContent=t('EN','中文');
  el.lang=en?'zh-CN':'en';
  el.setAttribute('aria-label',t('Switch to English','切换至中文'));
  el.onclick=()=>changeLanguage(el.id);
 }
 $('#theme span').textContent=root.dataset.theme==='dark'?t('浅色','Light'):t('深色','Dark');
 $('#theme').setAttribute('aria-label',$('#theme span').textContent);
}
function changeLanguage(id){
 const expanded=all('.honors details').map(d=>d.open);
 const selection=$('#atlas').selection;
 const at=$('#'+id).getBoundingClientRect().top;
 en=!en;save('lang',en?'en':'zh');
 render(true);
 all('.honors details').forEach((d,i)=>d.open=!!expanded[i]);
 if(route==='visitors'&&selection)$('#atlas').choose(selection.keys,false,selection.region);
 const target=$('#'+id);
 if(id==='language')scrollBy(0,target.getBoundingClientRect().top-at);
 target.focus({preventScroll:true});
}
function translateLabels(){
 const text=(selector,zh,english)=>{$(selector).textContent=t(zh,english)};
 text('.skip-link','跳至个人主页','Skip to index');
 text('.hero .eyebrow','个人索引','A personal index');
 text('.hero h1','你好，我是佳怡。','Hi, I’m Jiayi.');
 text('.now-head h2','近况','Now');
 $('.now-head span').firstChild.nodeValue=t('武汉 · ','Wuhan · ');
 text('.timeline-figure .fig-label','时间轴','Timeline');
 const facts=['在读','思考','研究','在玩','在听'];
 if(!en)all('.facts dt').forEach((dt,i)=>dt.textContent=facts[i]);
 $('.avatar-screen img').alt=t('胡佳怡','Jiayi Hu');
 document.title=(route?$('#chapter h1').textContent+' · ':'')+t('胡佳怡','Jiayi Hu');
 $('meta[name=description]').content=t('胡佳怡的个人索引，记录 AI 产品、空间研究、音乐和生活。','Jiayi Hu’s personal index of AI products, spatial research, music and life.');
 sculpture.language(en);
 const labels=[
  ['#dive','进入主页','Explore the index'],
  ['#timeline','实习、教育和论文','Internships, education and publications'],['.lens-close','关闭','Close'],
  ['#directory','目录','Index'],['.globe','访客地球','Visitor globe'],['#player','音乐播放器','Music player'],['#play','播放或暂停','Play or pause'],
  ['#prev','上一首','Previous'],['#next','下一首','Next'],['#seek','播放进度','Seek'],['#stop','停止并关闭','Stop and close'],
  ['#expand',$('#deck').hidden?'展开':'收起',$('#deck').hidden?'Expand':'Collapse'],
  ['.social a','邮箱','Email']
 ];
 for(const [selector,cn,english] of labels)$(selector)?.setAttribute('aria-label',t(cn,english));
}
