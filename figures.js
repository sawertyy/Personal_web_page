// Each sequence follows a reading order, independent of the published figure numbers.
const paperFigures={
 'work/flow':[
  ['flowlisa-1.jpg',1300,469,
   '居住人口与出行量','Population and travel flows',
   'A、B 两个居住区都有大量居民前往中心商务区。比较两条路线的出行量时，还需要考虑出发地的人口规模。',
   'Both residential areas send large flows to the central business district. The population at each origin matters when comparing these routes.'],
  ['flowlisa-5.jpg',1500,1838,
   '从 FlowLISA 到偏条件模型','FlowLISA vs. partial conditioning',
   '四幅地图分别控制起点人口、终点人口、两端人口和距离。橙色与绿色表示两种方向相反的聚类类型变化。',
   'The panels control for origin population, destination population, both populations or distance. Orange and green show opposite changes in cluster type.'],
  ['flowlisa-6.jpg',1525,1902,
   '从偏条件到全条件模型','Partial vs. full conditioning',
   '对比两组图的右下角，观察控制距离后，纽约都会区内哪些线路的聚类类型发生了变化。',
   'Compare the bottom-right panels in both sets of maps to see which routes in the New York area change cluster type when accounting for distance.']
 ],
 'work/urban':[
  ['land-2.png',3594,1390,
   '京津冀城市扩张的空间分布','Urban expansion across the region',
   '沿着北京、天津及周边城市的边界，比较三幅图中红色斑块的范围与密度。',
   'Compare the extent and density of the red patches around Beijing, Tianjin and neighbouring cities across the three maps.'],
  ['land-1.png',2143,2415,
   '研究区域与城市边界','Study area and city boundaries',
   '红星标出北京，圆点标出河北省会石家庄。图中细线划分各城市的行政边界。',
   'The red star marks Beijing and the dot marks Shijiazhuang, the capital of Hebei. Thin lines trace municipal boundaries.'],
  ['land-3.jpg',550,497,
   '四种情景下的新增建设用地','Projected growth in four scenarios',
   '浅蓝色表示预计新增的城镇用地。对照四种情景，可以看到扩张区域与原有城镇用地的位置关系。',
   'Light blue marks projected urban expansion. Compare its position relative to existing urban land across the four scenarios.']
 ],
 'work/gap':[
  ['eds-1.webp',1441,786,
   '研究框架与数据范围','Study design and data',
   '研究覆盖 285 个城市，时间跨度为 2009 至 2022 年。图中梳理了指标构建、空间分析与回归检验的关系。',
   'The study covers 285 cities from 2009 to 2022. The diagram connects the construction of the index with spatial analysis and regression.'],
  ['eds-2.webp',1441,1088,
   '新质生产力的时空变化','Change over time and across cities',
   '上图展示历年均值与方差，下方两幅地图对比 2009 年与 2022 年各城市的指标分布。',
   'The chart tracks the annual mean and variance. The maps compare the distribution of the index across cities in 2009 and 2022.'],
  ['eds-3.webp',1441,1001,
   '变量相关性与空间效应','Correlations and spatial effects',
   '右侧方格表示变量间的相关性。左侧连线区分直接、间接和总效应，颜色表示系数的正负。',
   'The matrix shows correlations between variables. The links distinguish direct, indirect and total effects, with colour indicating the sign of each coefficient.'],
  ['eds-4.webp',1441,803,
   '城乡收入差距与回归结果','Income inequality and regression results',
   '左图的红线向下倾斜，显示样本中新质生产力指标与城乡收入差距呈负相关。右图列出各变量的回归系数。',
   'The downward slope of the red line shows a negative association between the index and the income gap in this sample. The right panel lists regression coefficients.']
 ]
};

function figureSpread(route,summary){
 const rows=paperFigures[route];
 const panels=rows.map(([file,w,h,zh,eng,note,desc],i)=>{
  const title=t(zh,eng);
  return `<figure class="plate">
   <button type="button" class="open-figure" aria-haspopup="dialog" aria-label="${t('放大查看','Enlarge')} · ${title}">
    <span class="plate-head"><span class="plate-num">0${i+1}</span><span>${title}</span>
    <svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 6V1H6 M10 1H15V6 M15 10V15H10 M6 15H1V10"/></svg></span>
    <img class="paper-image" width="${w}" height="${h}" alt="${title}" src="images/paper-${file}" decoding="async">
   </button>
   <figcaption>${t(note,desc)}</figcaption>
  </figure>`
 });
 return `<div class="paper-spread">${summary}${panels.join('')}</div>`+figureDialog()
}

function figureDialog(){
 return `<dialog class="figure-view" aria-labelledby="figure-name">
  <div class="figure-top"><span class="fig-label" id="figure-count"></span><strong id="figure-name" aria-live="polite"></strong>
   <button type="button" class="dismiss" aria-label="${t('关闭','Close')}" autofocus>×</button>
  </div>
  <div class="figure-stage" tabindex="0" role="region" aria-label="${t('查看配图','Figure viewer')}"><img alt="" draggable="false"></div>
  <div class="figure-tools">
   <button type="button" data-step="-1" aria-label="${t('上一张','Previous figure')}">←</button>
   <button type="button" data-step="1" aria-label="${t('下一张','Next figure')}">→</button>
   <button type="button" data-zoom="-1" aria-label="${t('缩小','Zoom out')}">−</button>
   <button type="button" class="fit" aria-label="${t('恢复初始大小','Reset zoom')}"></button>
   <button type="button" data-zoom="1" aria-label="${t('放大','Zoom in')}">+</button>
   <a target="_blank" rel="noopener">${t('原图','Original')} ↗</a>
  </div>
 </dialog>`
}

function bindFigures(){
 const modal=$('.figure-view'),stage=modal.querySelector('.figure-stage'),img=stage.querySelector('img');
 let openers=[];
 const reset=modal.querySelector('.fit'),zoom=all('[data-zoom]');
 let index=0,level=1,drag=null;
 function fit(next=1){
  const cx=(stage.scrollLeft+stage.clientWidth/2)/Math.max(1,stage.scrollWidth);
  const cy=(stage.scrollTop+stage.clientHeight/2)/Math.max(1,stage.scrollHeight);
  level=Math.min(5,Math.max(1,next));
  const source=openers[index].querySelector('img');
  const w=Number(source.getAttribute('width')),h=Number(source.getAttribute('height'));
  const ratio=Math.min(stage.clientWidth/w,stage.clientHeight/h)*level;
  img.style.width=Math.floor(w*ratio)+'px';
  img.style.height='auto';
  stage.scrollLeft=cx*stage.scrollWidth-stage.clientWidth/2;
  stage.scrollTop=cy*stage.scrollHeight-stage.clientHeight/2;
  stage.classList.toggle('magnified',level>1);
  reset.textContent=level*100+'%';
  zoom[0].disabled=level===1;
  zoom[1].disabled=level===5;
 }
 function display(n){
  index=(n+openers.length)%openers.length;
  const source=openers[index].querySelector('img');
  $('#figure-name').textContent=source.dataset.title||source.alt;
  modal.querySelectorAll('[data-step]').forEach(button=>button.hidden=openers.length===1);
  $('#figure-count').textContent='0'+(index+1)+' / 0'+openers.length;
  img.alt=source.alt;
  img.src=modal.querySelector('a').href=source.src;
  img.style.aspectRatio=source.getAttribute('width')+' / '+source.getAttribute('height');
  if(!modal.open){modal.showModal();observer.observe(stage)}
  fit();
 }
 // Each contest has its own sequence, even when several are expanded.
 for(const group of all('.paper-spread,.award-gallery,.case-shots')){
  const details=group.closest('details');
  if(details)details.addEventListener('toggle',()=>{
   if(details.open)group.querySelectorAll('img').forEach(image=>image.loading='eager');
  });
  const buttons=Array.from(group.querySelectorAll('.open-figure'));
  buttons.forEach((btn,i)=>btn.onclick=()=>{openers=buttons;display(i)});
 }
 modal.querySelector('.dismiss').onclick=()=>modal.close();
 modal.onclick=e=>{if(e.target===modal)modal.close()};
 for(const btn of modal.querySelectorAll('[data-step]'))btn.onclick=()=>display(index+Number(btn.dataset.step));
 for(const btn of zoom)btn.onclick=()=>fit(level+Number(btn.dataset.zoom));
 reset.onclick=()=>fit();
 modal.onkeydown=e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   if(openers.length===1||(level>1&&e.target===stage))return;
   display(index+(e.key==='ArrowRight'?1:-1));
  }else if(e.key==='+'||e.key==='=')fit(level+1);
  else if(e.key==='-')fit(level-1);
  else if(e.key==='0')fit();
  else return;
  e.preventDefault();
 };
 stage.onpointerdown=e=>{
  if(e.pointerType!=='mouse'||level===1||e.button!==0)return;
  drag={x:e.clientX+stage.scrollLeft,y:e.clientY+stage.scrollTop};
  stage.setPointerCapture(e.pointerId);
 };
 stage.onpointermove=e=>{
  if(!drag)return;
  stage.scrollLeft=drag.x-e.clientX;stage.scrollTop=drag.y-e.clientY;
 };
 stage.onlostpointercapture=()=>{drag=null};
 stage.ondblclick=()=>fit(level===1?2:1);
 const observer=new ResizeObserver(()=>{if(modal.open)fit(level)});
 modal.addEventListener('close',()=>observer.disconnect());

}

const contestFigures={
 rock:[
  ['grad-modeling-route',1314,1096,'建模流程','Modelling workflow'],
  ['grad-modeling-recognition',1624,1438,'钻孔图像中的裂隙','Fracture detection'],
  ['grad-modeling-sine-fit',882,962,'正弦曲线拟合','Fitting fracture traces'],
  ['grad-modeling-3d-reconstruction',1422,1308,'三维裂隙网络','3D fracture network'],
  ['grad-modeling-connectivity',1376,1346,'裂隙连通概率','Connectivity probabilities']
 ],
 produce:[
  ['cumcm-sales-distribution',1032,1700,'蔬菜销量分布','Sales by category'],
  ['cumcm-pearson-heatmap',1080,692,'品类间的相关性','Category correlations'],
  ['cumcm-fitting-curve',1198,904,'加价率与销量','Markup and sales'],
  ['cumcm-autocorrelation',1692,784,'销量的自相关性','Sales autocorrelation']
 ],
 marine:[
  ['mcm-food-web',1454,862,'海七鳃鳗食物网','Sea lamprey food web'],
  ['mcm-workflow-diagram',1686,932,'研究流程','Research workflow'],
  ['mcm-modeling-framework',1418,1024,'生态系统模型','Ecosystem model'],
  ['mcm-simulation-results',1454,988,'种群数量变化','Population dynamics'],
  ['mcm-scenario-comparison',1584,488,'不同情景下的模拟结果','Comparing scenarios']
 ]
};

function awardGallery(key){
 const items=contestFigures[key].map(([src,w,h,zh,eng],i)=>{
  const label=t(zh,eng);
  return `<button type="button" class="open-figure" aria-haspopup="dialog" aria-label="${t('放大查看','Enlarge')} · ${label}">
   <img width="${w}" height="${h}" src="images/${src}.png" alt="${label}" decoding="async" loading="lazy">
   <span><small>0${i+1}</small>${label}<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" stroke="currentColor" fill="none" stroke-width="1.5"><path d="M1 6V1H6 M10 1H15V6 M15 10V15H10 M6 15H1V10"/></svg></span>
  </button>`;
 });
 return `<div class="award-gallery">${items.join('')}</div>`
}
