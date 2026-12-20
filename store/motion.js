const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const stage = $('#stage'), mini = $('.mini'), card = $('.card');
let pointerX=0, pointerY=0, frame=0;
function render(){
  frame=0;
  if(reduced.matches)return;
  const progress = element => {
    const rect=element.getBoundingClientRect();
    return Math.max(-1,Math.min(1,(innerHeight/2-rect.top-rect.height/2)/(innerHeight/2)));
  };
  const p=progress(stage);
  const angle=(key,value)=>stage.style.setProperty(key,value+'deg');
  angle('--rx',-6-pointerY*9+p*16);
  angle('--ry',-14+pointerX*19+p*36);
  angle('--rz',6-pointerX*3-p*12);
  angle('--roll',p*44);
  stage.style.setProperty('--shine',(65+pointerX*40-p*35)+'%');
  mini.style.setProperty('--yaw',(-5+progress(mini)*25+pointerX*11)+'deg');
  card.style.setProperty('--card',(progress(card)*8+pointerX*5)+'deg');
}
function schedule(){if(!frame)frame=requestAnimationFrame(render)}
addEventListener('pointermove',e=>{
  if(e.pointerType==='touch')return;
  pointerX=e.clientX/innerWidth*2-1;
  pointerY=e.clientY/innerHeight*2-1;
  schedule();
});
for(const event of ['scroll','resize','load'])addEventListener(event,schedule,{passive:true});
reduced.addEventListener('change',schedule);
schedule();

let remaining=23000;
const format=n=>'KES '+n.toLocaleString('en-US');
function refresh(text){
  $('#amount').textContent=format(remaining);
  $('#daily').textContent='KES '+(Math.floor(remaining*100/12)/100).toLocaleString('en-US',{minimumFractionDigits:2})+' a day';
  $('.track div').style.width=(100*remaining/23000)+'%';
  $('#log').textContent=text;
  all('[data-price]').forEach(b=>b.disabled=Number(b.dataset.price)>remaining);
  if(!reduced.matches)$('#amount').animate([{transform:'translateY(6px)',opacity:.55},{transform:'none',opacity:1}],{duration:360});
}
all('[data-price]').forEach(button=>button.onclick=()=>{
  const cost=Number(button.dataset.price);
  if(cost>remaining)return;
  remaining-=cost;
  refresh(button.firstChild.textContent+' · '+format(cost)+' spent. '+format(23000-remaining)+' total.');
});
$('#reset').onclick=()=>{remaining=23000;refresh('Demo reset. No expenses yet.')};
all('[data-screen]').forEach(button=>button.onclick=()=>{
  all('[data-screen]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  const img=$('#screen');
  img.src='/store/'+button.dataset.screen+'.png';
  img.alt='Penny · '+button.firstChild.textContent;
  if(!reduced.matches)img.animate([{opacity:.35,transform:'rotateY(-24deg) scale(.95)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'});
  if(innerWidth<=820)mini.scrollIntoView({block:'center'});
});
const video=$('video');
all('[data-time]').forEach(button=>button.onclick=()=>{
  video.currentTime=Number(button.dataset.time);
  video.play().catch(()=>video.focus());
  video.scrollIntoView({block:'center'});
});
video.ontimeupdate=()=>all('[data-time]').forEach(button=>{
  const time=Number(button.dataset.time);
  button.classList.toggle('current',video.currentTime>=time&&video.currentTime<time+10);
});
