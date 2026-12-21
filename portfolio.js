'use strict';
// Stable routes, bilingual labels and the original pixel illustrations.
const portfolio=(()=>{
 const folder='images/portfolio/';
 const cards={
  'work/gis-calendar':[
   ["信息工具 · AI Agent","AI agent · Education"],
   ["GIS 保研日历","GIS Admissions Calendar"],
  ],
  'work/seasonal-color':[
   ["抖音兴趣卡 · 交互设计","Douyin · Interaction design"],
   ["四季型人色卡","Seasonal Color Card"],
  ],
  'work/music-vibe-pet':[
   ["桌面应用 · 音乐推荐","Desktop app · Music discovery"],
   ["Music Vibe Pet","Music Vibe Pet"],
  ],
  'work/outside-the-frame':[
   ["抖音造世界 · 关卡策划","Douyin · Level design"],
   ["取景框之外","Outside the Frame"],
  ]
 };

 const has=id=>Object.hasOwn(cards,id);
 const entries=()=>Object.entries(cards).map(([id,copy])=>[id,...copy.map(pair=>t(...pair)),caseStudies.summary(id)]);
 const art=id=>`<img class="project-art" width="140" height="87" src="${folder}${id.slice(5)}.svg" alt="">`;
 return {has,entries,art};
})();
