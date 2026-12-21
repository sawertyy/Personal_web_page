// Small original one-colour illustrations, drawn in the same 80 x 46 unit grid.
function plate(id){
 if(portfolio.has(id))return portfolio.art(id);
 const ink='#113e99',tiles=[];
 function rect(x,y,w,h,color=ink){tiles.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`)}
 function dot(x,y){rect(x-1,y-1,3,3);rect(x,y,1,1,'white')}
 function tower(x,y,w,h){rect(x,y-h,w,h);for(let i=2;i<w-1;i+=3)for(let j=2;j<h-2;j+=4)rect(x+i,y-h+j,1,2,'white')}
 function house(x,y){rect(x,y-7,11,7);for(let i=0;i<6;i++)rect(x+i-1,y-7-i,13-i*2,1);rect(x+4,y-4,3,4,'white');rect(x+1,y-6,2,2,'white')}
 function sparkle(x,y){rect(x-2,y,5,1);rect(x,y-2,1,5);rect(x-1,y-1,3,3)}
 if(id==='work/flow'){
  for(let i=0;i<3;i++)for(let x=0;x<55;x++){
   const u=x/54, y=Math.round(30-6*u-(14-i*12)*Math.sin(Math.PI*u));if(i!==1||x%4<2)rect(12+x,y,1,1);
  }
  for(const [x,y] of [[12,30],[66,24]]){rect(x-4,y-4,9,9);rect(x-3,y-3,7,7,'white');dot(x,y)}
  for(const [x,y] of [[26,18],[43,26],[56,32]])dot(x,y);
  sparkle(55,9);sparkle(10,13)
 }else if(id==='work/urban'){
  for(let y=8;y<41;y++){const l=8+Math.round(9*Math.cos(y/7)),r=69+Math.round(4*Math.sin(y/6));for(let x=l;x<r;x++){
   const k=Math.hypot((x-34)*.64,y-21)+2*Math.cos(x/4)+Math.sin(y/2);
   if((k<6||k<12&&(x+y)%2===0||k<17&&y%2===0&&x%2===0)&&Math.abs(x-44-4*Math.sin(y/5))>2)rect(x,y,1,1)
  }rect(44+Math.round(4*Math.sin(y/5)),y,2,1)}
  for(const [x,y] of [[27,23],[53,30],[58,14]]){rect(x-2,y-2,5,5,'white');dot(x,y)}
  sparkle(15,11);sparkle(62,22)
 }else if(id==='work/gap'){
  tower(44,36,9,20);tower(55,36,10,28);tower(66,36,7,12);house(7,36);house(21,36);rect(5,36,70,1);
  for(let x=12;x<45;x+=4)rect(x,Math.round(18-(x-12)*.29),2,1);sparkle(17,9)
 }else if(id==='work/xhs-comments'){
  // A comment thread and a magnifier, on the same 80 × 46 grid as the papers.
  rect(8,5,48,34);rect(10,12,44,25,'white');
  for(let x=11;x<=19;x+=4)rect(x,8,2,2,'white');
  rect(35,8,18,2,'white');
  for(const [x,y] of [[13,15],[20,27]]){
   rect(x+1,y,4,4);rect(x,y+5,6,2);
   rect(x+9,y+1,17,2);rect(x+9,y+5,11,1);
  }
  rect(15,24,1,7);rect(15,30,4,1);
  for(let y=-12;y<=12;y++){
   const half=Math.round(Math.sqrt(12*12-y*y));
   rect(52-half,23+y,2*half+1,1,'white');
   if(Math.abs(y)<=10){
    const r=Math.round(Math.sqrt(10*10-y*y));
    rect(52-r,23+y,2*r+1,1);
   }
   if(Math.abs(y)<=8){
    const r=Math.round(Math.sqrt(8*8-y*y));
    rect(52-r,23+y,2*r+1,1,'white');
   }
  }
  for(let i=0;i<9;i++)rect(58+i,30+i,5,4);
  for(let i=0;i<4;i++)rect(47+i,22+i,2,2);
  for(let i=0;i<7;i++)rect(50+i,25-i,2,2);
  sparkle(65,9);dot(72,18);
 }else return '';
 return `<svg class="project-art" aria-hidden="true" viewBox="0 0 80 46" shape-rendering="crispEdges">${tiles.join('')}</svg>`
}

// Tiny two-tone chapter illustrations. Emit horizontal runs so the paper stays transparent.
function awardArt(key){
 const grid=Array.from({length:40},()=>new Uint8Array(64));
 function box(x,y,w=1,h=1,v=1){
  for(let j=y;j<y+h;j++)grid[j].fill(v,x,x+w);
 }
 function star(x,y){box(x-2,y,5);box(x-1,y-1,3,3);box(x,y-2,1,5)}
 function stamp(x,y,rows){
  rows.forEach((row,j)=>[...row].forEach((c,i)=>{if(c!=='.')box(x+i,y+j,1,1,Number(c))}));
 }
 if(key==='scholar'){
  // Mortarboard and tassel.
  for(let i=0;i<30;i++){
   const d=Math.floor(i/3);
   box(17+i,19,1,10+Math.min(4,d,9-d));
   box(17+i,19,1,Math.min(6,d,9-d)+2,0);
   if(i%2===0&&i>19)box(17+i,25,1,4,0);
  }
  for(let j=-9;j<=9;j++)box(9+Math.abs(j)*2,14+j,46-Math.abs(j)*4);
  box(29,13,6,2,0);
  for(let i=0;i<6;i++)box(33+i*3,14+i,3,1,0);
  box(49,18,2,9);box(48,26,4,2);box(48,29,4,4);box(47,32,6,2);
  star(11,26);star(50,6);box(15,6,2,2);
 }else if(key==='rock'){
  // Isometric core sample, fractured strata and three boreholes.
  for(let i=0;i<42;i++){
   const x=11+i,d=Math.floor(Math.min(i,41-i)/2),y=15-d;
   box(x,y,1,1);
   box(x,y+1,1,2*d,0);
   for(let j=1;j<2*d;j++)if((x+j)%5===0&&j%2===0)box(x,y+j);
   const edge=15+d;
   box(x,edge,1,18-3);
   for(const l of [4,10])box(x,edge+l-(i%11<4?1:0),1,1,0);
   if(i>20)for(let j=2;j<14;j++)if((i+j)%2===0)box(x,edge+j,1,1,0);
  }
  for(const [x,y] of [[23,15],[37,13],[31,19]]){
   box(x-2,y-1,5,3,0);box(x-2,y,5);box(x-1,y-1,3,3);
  }
  for(let j=0;j<14;j++)box(21+[0,1,1,2,3,2,1,0,0,-1,-2,-2,-3,-4][j],20+j,2,1,0);
  star(11,7);star(57,27);box(49,8,2,2);
 }else if(key==='produce'){
  // Leafy greens, tomatoes and carrots in a slatted market crate.
  stamp(11,6,['..1111.......','1111111...11.','11111111.1111','.110111111111','.11101111101.','..1110111011.','...11011011..','....1101011..','.....11011...','......101....']);
  for(const [x,y] of [[26,13],[34,16],[18,17]]){
   for(let j=-4;j<=4;j++){const d=Math.max(0,Math.abs(j)-2);box(x-6+d,y+j,13-2*d,1,0);box(x-5+d,y+j,11-2*d)}
   box(x,y-6,1,3);box(x-3,y-2,2,1,0);box(x-4,y-1,1,2,0)
  }
  for(const [x,y] of [[41,9],[48,12]]){
   for(let j=0;j<10;j++)box(x-Math.floor(j/3),y+j,7-Math.floor(j/2));
   box(x+3,y-4,2,4);box(x+5,y-3,3,2);box(x+7,y-5,3,3);box(x,y+2,3,1,0);box(x+3,y+5,2,1,0);
  }
  box(8,18,48,4);box(10,22,44,13);box(14,22,36,1,0);box(14,28,36,1,0);
  for(let i=0;i<4;i++)box(23+i*5,25,3,1,0);
  for(const x of [11,51]){box(x,20,2,1,0);box(x,31,2,2,0)}
  star(7,14);star(31,6);
 }else if(key==='marine'){
  for(let i=0;i<28;i++){
   const half=Math.round(8*Math.sqrt(1-((i-13.5)/14)**2));
   box(14+i,19-half,1,2*half+1);
   if(i>11&&i<24)for(let j=0;j<half;j++)if((i+j)%2===0)box(14+i,19+j,1,1,0);
  }
  for(let i=0;i<10;i++)box(40+i,17-Math.floor(i*.6),1,5+2*Math.floor(i*.6));
  for(let i=0;i<9;i++)box(24+i,11-Math.floor(i/2),1,1+Math.floor(i/2));
  box(19,16,3,3,0);box(14,21,5,1,0);
  stamp(23,14,['0..','0..','.0.','.0.','.0.','.0.','.0.','.0.','.0.','0..','0..']);
  for(const [x,y] of [[10,11],[15,5],[54,22]]){box(x-1,y-1,3,3);box(x,y,1,1,0)}
  for(let i=0;i<3;i++)stamp(15+i*11,31+(i%2)*2,['.111..1','1111111','.111..1']);
  star(39,6);star(8,26);
 }
 let d='';
 grid.forEach((row,y)=>{for(let x=0;x<64;){if(!row[x]){x++;continue}
  const a=x;while(row[x])x++;d+=`M${a} ${y}h${x-a}v1H${a}z`;
 }});
 return `<svg class="award-art" aria-hidden="true" viewBox="0 0 64 40" shape-rendering="crispEdges"><path fill="currentColor" d="${d}"/></svg>`;
}
