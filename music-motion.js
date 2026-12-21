'use strict';
// The playlist ships its own small spectrum, sampled from the four local MP3s.
// Read it at the native audio clock. No media rerouting, network or microphone.
function createMusicMotion(audio,art,tide){
 const player=document.querySelector('#player'),control=document.querySelector('#music-motion');
 const phones=document.querySelector('#headphones'),note=phones.querySelector('.note'),light=phones.querySelector('.ear-level');
 const meter=[...control.querySelectorAll('i')];
 const reduce=art.reduce,wide=matchMedia('(min-width: 850px)');
 const svg=tag=>document.createElementNS('http://www.w3.org/2000/svg',tag);
 const score=svg('svg'),line=svg('path'),wings=document.querySelector('.first .morpho-logo path').cloneNode(true);
 score.classList.add('score');
 score.setAttribute('aria-hidden','true');score.setAttribute('focusable','false');
 score.setAttribute('fill','currentColor');score.setAttribute('shape-rendering','crispEdges');
 score.append(line,wings);
 const storage='jiayi.musicMotion';
 let wanted=true,wasReduced=reduce.matches;
 try{wanted=localStorage.getItem(storage)!=='off'}catch{}
 let src='',bytes='',frames=0,row=null,playing=false,en=true,waiting=false;
 let frame=0,last=0,previous=-1,plotWidth=0,plotHeight=0;
 const motion=()=>wanted&&!reduce.matches;
 const running=()=>playing&&motion()&&!audio.paused&&!audio.ended&&!waiting&&!audio.seeking&&!document.hidden&&frames>0;
 function level(i,b){
  if(i<0||i>=frames)return 0;
  const v=bytes.charCodeAt(4*i+(b>>1));
  return ((b&1)?(v&15):(v>>4))/15;
 }
 function read(pos,b){
  const i=Math.floor(pos);
  return level(i,b)*(1-pos+i)+level(i+1,b)*(pos-i);
 }
 function progress(){
  const ratio=audio.duration>0?Math.min(1,audio.currentTime/audio.duration):0;
  player.style.setProperty('--elapsed',ratio);
  row?.style.setProperty('--elapsed',ratio);
 }
 function place(){
  const anchor=wide.matches?row:document.querySelector('.playlist-heading');
  if(playing&&motion()&&row&&anchor){
   if(score.parentElement!==anchor)anchor.appendChild(score);
  }else score.remove();
 }
 // A short strip of upcoming notes on the right, recent notes on the left.
 // The playhead shares its wing silhouette with the cover navigation.
 function print(pos,pulse){
  const width=Math.round(score.clientWidth);
  if(!width)return;
  const half=Math.floor(width/2),height=score.clientHeight,mid=height/2;
  const side=width<124?14:width<210?18:22;
  const pitch=width<155?4:5,block=pitch-2,cap=height<40?4:6;
  const n=Math.floor((half-side*.5-4)/pitch);
  if(width!==plotWidth||height!==plotHeight){
   plotWidth=width;plotHeight=height;
   score.setAttribute('viewBox','0 0 '+width+' '+height);
  }
  const opening=1-.52*pulse;
  const sx=side/28*opening,sy=side/28;
  wings.setAttribute('transform','translate('+half+' '+(mid-Math.round(pulse*3))+') scale('+sx+' '+sy+') translate(-14 -14)');
  let d='';
  for(let sign=-1;sign<=1;sign+=2){
   for(let j=0;j<n;j++){
    const i=pos+sign*(j+1)*1.25;
    const amp=read(i,0)*.28+read(i,1)*.38+read(i,3)*.19+read(i,5)*.15;
    const height=Math.round(cap*(.87*amp+.38*read(i,7))*(1-Math.pow(j/n,3)));
    const x=half+sign*(side/2+5+pitch*j)-1;
    for(let k=-height;k<=height;k++)d+='M'+x+' '+(mid-1+3*k)+'h'+block+'v2h-'+block+'z';
   }
  }
  line.setAttribute('d',d);
 }
 function sample(now){
  frame=0;
  if(!running())return;
  frame=requestAnimationFrame(sample);
  if(now-last<30)return;
  last=now;
  const pos=audio.currentTime*musicLevels.fps;
  if(pos===previous)return;
  previous=pos;
  const low=read(pos,0)*.55+read(pos,1)*.45;
  const attack=Math.max(read(pos,7),.8*read(pos-1,7),.45*read(pos-2,7));
  const pulse=Math.min(1,attack+.30*low);
  const high=.6*read(pos,5)+.4*read(pos,6);
  if(!art.visible)tide?.draw(audio.currentTime,low,.55*read(pos,2)+.45*read(pos,3),high,attack);
  art.sound={lift:.19*pulse+.073*low,light:.21*high+.17*pulse};
  if(score.isConnected)print(pos,pulse);
  if(phones.classList.contains('listening')){
   note.setAttribute('transform','translate(0 '+(-Math.round(pulse*3))+')');
   light.setAttribute('d','M5 27h1v-'+Math.round(1+low*4)+'H5z');
  }
  const spectrum=[low,read(pos,2),read(pos,3),read(pos,4),high];
  for(let i=0;i<meter.length;i++)meter[i].style.setProperty('--bar',(2+2*Math.round(spectrum[i]*8))+'px');
 }
 function sync(){
  wasReduced=reduce.matches;
  const enabled=motion();
  control.setAttribute('aria-pressed',String(enabled));
  control.setAttribute('aria-disabled',String(reduce.matches));
  control.setAttribute('aria-label',en?'Music motion':'音乐动效');
  control.title=reduce.matches?(en?'Reduced motion is on':'系统已开启减少动态效果'):
    (en?(enabled?'Turn off music motion':'Turn on music motion'):(enabled?'关闭音乐动效':'开启音乐动效'));
  phones.classList.toggle('listening',playing&&enabled&&!document.querySelector('.hero').hidden&&!art.visible);
  place();progress();
  tide?.sync(running()&&!art.visible,!enabled||art.visible||document.hidden);
  cancelAnimationFrame(frame);frame=last=0;previous=-1;
  if(running())frame=requestAnimationFrame(sample);
  else{
   art.sound=null;
   for(const el of meter)el.style.removeProperty('--bar');
  }
 }
 control.addEventListener('click',()=>{
  if(reduce.matches)return;
  wanted=!wanted;
  try{localStorage.setItem(storage,wanted?'on':'off')}catch{}
  sync();
 });
 for(const query of [reduce,wide])query.addEventListener('change',sync);
 document.addEventListener('visibilitychange',sync);
 // Some embedded Chromium views update matches without dispatching change.
 audio.addEventListener('timeupdate',()=>wasReduced!==reduce.matches?sync():progress());
 audio.addEventListener('waiting',()=>{waiting=true;sync()});
 audio.addEventListener('playing',()=>{waiting=false;sync()});
 audio.addEventListener('seeking',sync);
 audio.addEventListener('seeked',()=>{waiting=false;sync()});
 audio.addEventListener('error',()=>{playing=false;sync()});
 function refresh(file,english,on){
  if(src!==file){
   src=file;waiting=false;
   bytes=atob(musicLevels.profiles[file]||'');
   frames=bytes.length/4;
  }
  en=english;playing=on;
  row=document.querySelector('.songs [aria-pressed=true]');
  sync();
 }
 // Only after a manual selection or expansion. Never move the page on seek,
 // autoplay, or while reading another section with music in the background.
 function keepInView(){
  if(!row?.isConnected||player.hidden)return;
  const active=row.getBoundingClientRect(),bar=player.getBoundingClientRect();
  if(active.top>=innerHeight||active.bottom<=0||active.right<=bar.left)return;
  const list=row.parentElement.getBoundingClientRect();
  const top=Math.max(...['.mast-row','.masthead'].map(s=>document.querySelector(s).getBoundingClientRect().bottom))+12;
  const floor=bar.top-12;
  const fits=list.height<=floor-top&&list.bottom<=innerHeight+12;
  const block=fits?list:active;
  const delta=Math.min(block.bottom-floor,block.top-top);
  if(delta>0)window.scrollBy({top:Math.ceil(delta),behavior:reduce.matches?'instant':'smooth'});
 }
 return {refresh,keepInView};
}
