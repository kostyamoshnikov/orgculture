'use strict';
const $=id=>document.getElementById(id);
function surface(w=512,h=512){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
function ctx(c){return c.getContext('2d',{willReadFrequently:true})}
function copy(c){if(!c)return null;const t=surface(c.width,c.height);ctx(t).drawImage(c,0,0);return t}
function base(n=0){return {n,photo:null,original:null,zoom:100,x:256,y:232,flip:1,angle:0,txt:'',tx:256,ty:417,tilt:-6,size:51,font:0,ink:'cream',width:0,border:'cream',shadow:14,effect:'none',emoji:'😎'}}
let state=base(),tab='photo',mode='move',tolerance=46,radius=26,historyBack=[],future=[],textBox=null;
const colors={cream:'#fff9ee',red:'#e78259',black:'#121211',bare:'#fff9ee'};
const rad=a=>a*Math.PI/180,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
function snapshot(){return {...state}}
function remember(s=snapshot()){historyBack.push(s);if(historyBack.length>18)historyBack.shift();future=[];buttons()}
function buttons(){$('undo').disabled=!historyBack.length;$('redo').disabled=!future.length}
function timeTravel(from,to){if(!from.length)return;to.push(snapshot());state=from.pop();update()}
function actor(n){const c=surface(),x=ctx(c),y=n<3?0:500,h=n<3?500:524;x.drawImage($('sheet'),(n%3)*512,y,512,h,0,0,512,512);return c}
function picked(n){state=base(n);state.original=state.photo=actor(n);state.txt=lines[n][lang];state.emoji=['😎','🎧','🐦','👀','👏','🌹'][n];if(n===0)state.size=46;if(n===4||n===2)state.ink='red';if(n===1||n===3)state.ink='black';update()}
function photoPlacement(){let p=state.photo;return (state.n>=0?429:448)*state.zoom/100/Math.max(p?.width||512,p?.height||512)}
function inverse(pt,x,y,angle){let a=rad(angle),dx=pt.x-x,dy=pt.y-y;return {x:Math.cos(a)*dx+Math.sin(a)*dy,y:Math.cos(a)*dy-Math.sin(a)*dx}}
function onImage(pt){const s=state,p=s.photo,b=inverse(pt,s.x,s.y,s.angle),z=photoPlacement();return {x:p.width/2+s.flip*b.x/z,y:p.height/2+b.y/z}}
function onTitle(pt){if(!textBox)return false;const b=inverse(pt,textBox.tx,textBox.ty,state.tilt);return Math.abs(b.x)<=textBox.w/2+6&&Math.abs(b.y)<=textBox.h/2+6}
let cache={};
function filtered(){
 const {photo:p,effect:e}=state;if(e==='none')return p;
 if(cache.src===p&&cache.e===e)return cache.canvas;
 let c=copy(p),g=ctx(c),pixels=g.getImageData(0,0,c.width,c.height),d=pixels.data;
 for(let i=0;i<d.length;i+=4){if(!d[i+3])continue;let v=.299*d[i]+.587*d[i+1]+.114*d[i+2];
 if(e==='poster'){let rgb=v<96?[22,20,19]:v<163?[220,119,82]:[255,246,225];d[i]=rgb[0];d[i+1]=rgb[1];d[i+2]=rgb[2]}
 if(e==='mono')d[i]=d[i+1]=d[i+2]=(v-125)*1.13+125;
 if(e==='sepia'){d[i]=v*1.07+12;d[i+1]=v*.98+6;d[i+2]=v*.8+5}}
 g.putImageData(pixels,0,0);cache={src:p,e,canvas:c};return c
}
function pill(g,w,h,r){g.beginPath();g.moveTo(-w/2+r,-h/2);for(let [x,y,a,b] of [[w/2,-h/2,w/2,h/2],[w/2,h/2,-w/2,h/2],[-w/2,h/2,-w/2,-h/2],[-w/2,-h/2,w/2,-h/2]])g.arcTo(x,y,a,b,r);g.closePath()}
function title(g){
 const s=state;textBox=null;if(!s.txt.trim())return;
 let font=['500 @px Unbounded,Arial','bold italic @px Georgia,serif','bold @px Manrope,Arial'][s.font],sz=s.size,rows,maxW;
 do{
   g.font=font.replace('@',sz);rows=[];
   for(let paragraph of s.txt.trim().split(/\n/)){
     let row='';for(let word of paragraph.split(/\s+/)){let test=row?row+' '+word:word;if(row&&g.measureText(test).width>426){rows.push(row);row=word}else row=test}rows.push(row)
   }
   maxW=Math.max(...rows.map(r=>g.measureText(r).width));
   if(maxW<=426&&rows.length*sz*1.23<=388)break;sz--;
 }while(sz>=6);
 let lh=sz*1.24,w=Math.min(maxW+40,472),h=lh*rows.length+21;
 const a=rad(s.tilt),co=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a)),bw=(w*co+h*si)/2,bh=(w*si+h*co)/2,scale=Math.min(1,244/Math.max(bw,bh));
 const tx=clamp(s.tx,9+bw*scale,503-bw*scale),ty=clamp(s.ty,9+bh*scale,503-bh*scale);
 g.save();g.translate(tx,ty);g.rotate(a);g.scale(scale,scale);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 if(s.ink!=='bare'){
   pill(g,w,h,Math.min(21,h/2));g.fillStyle=colors[s.ink];g.fill();
   if(s.ink!=='cream'){g.lineWidth=7;g.strokeStyle=colors.cream;g.stroke()}
 }
 g.fillStyle=s.ink==='black'||s.ink==='bare'?colors.cream:colors.black;
 rows.forEach((v,i)=>{let y=(i-(rows.length-1)/2)*lh+sz*.035;if(s.ink==='bare'){g.strokeStyle=colors.black;g.lineWidth=sz*.16;g.strokeText(v,0,y,430)}g.fillText(v,0,y,430)});
 g.restore();textBox={w:w*scale,h:h*scale,tx,ty}
}
const layer=surface(),piece=surface();
function paint(){
 const s=state,p=s.photo,g=ctx(layer),out=ctx($('art'));g.clearRect(0,0,512,512);
 if(p){
   let a=ctx(piece);a.clearRect(0,0,512,512);a.save();a.translate(s.x,s.y);a.rotate(rad(s.angle));let z=photoPlacement();a.scale(z*s.flip,z);a.imageSmoothingQuality='high';a.drawImage(filtered(),-p.width/2,-p.height/2);a.restore();
   if(s.width>0){
     g.save();let steps=12+Math.ceil(s.width*1.8);
     for(let i=0;i<steps;i++){let b=i*2*Math.PI/steps;g.drawImage(piece,s.width*Math.cos(b),s.width*Math.sin(b))}
     g.globalCompositeOperation='source-in';g.fillStyle=colors[s.border];g.fillRect(0,0,512,512);g.restore()
   }
   g.drawImage(piece,0,0)
 }
 title(g);out.clearRect(0,0,512,512);out.save();
 if(s.shadow){out.shadowColor='rgba(0,0,0,.4)';out.shadowBlur=s.shadow*.6;out.shadowOffsetY=s.shadow*.3}
 out.beginPath();out.rect(2,2,508,508);out.clip();out.drawImage(layer,0,0);out.restore()
}
function visible(){let a=ctx($('art')).getImageData(0,0,512,512).data;for(let i=3;i<a.length;i+=4)if(a[i]>30)return true;return false}
function maskEdit(){remember();state.photo=copy(state.photo);cache={}}
function roundCrop(){
 if(!state.photo)return toast(t('need'));maskEdit();let c=state.photo,g=ctx(c);g.save();g.globalCompositeOperation='destination-in';g.beginPath();g.arc(c.width/2,c.height/2,Math.min(c.width,c.height)/2,0,Math.PI*2);g.fill();g.restore();paint()
}
function flood(point){
 let c=state.photo;if(!c)return toast(t('need'));let w=c.width,h=c.height,g=ctx(c),pix=g.getImageData(0,0,w,h),d=pix.data;
 const queue=new Int32Array(w*h),limit=tolerance*tolerance*2.15;
 let total=0,removed=0;
 for(let i=3;i<d.length;i+=4)if(d[i])total++;
 function fill(x,y){
   if(x<0||x>=w||y<0||y>=h)return;
   let start=y*w+x,m=start*4;if(!d[m+3])return;
   let r=d[m],v=d[m+1],b=d[m+2],tail=0,head=0;
   function add(j){
     let i=j*4;if(!d[i+3])return;
     if((d[i]-r)**2+(d[i+1]-v)**2+(d[i+2]-b)**2>limit)return;
     d[i+3]=0;queue[tail++]=j;removed++
   }
   add(start);
   while(head<tail){
     let j=queue[head++];if(j%w)add(j-1);if(j%w!==w-1)add(j+1);if(j>=w)add(j-w);if(j<w*(h-1))add(j+w)
   }
 }
 if(point){let b=onImage(point);fill(Math.floor(b.x),Math.floor(b.y))}
 else for(let [x,y] of [[0,0],[w-1,0],[0,h-1],[w-1,h-1]])fill(x,y);
 if(removed<1||removed>=.985*total||(!point&&removed<.015*total))return toast(t('hard'));
 maskEdit();ctx(state.photo).putImageData(pix,0,0);if(!state.width)state.width=6;update()
}
function brush(from,to){
 let c=state.photo,g=ctx(c),a=onImage(from),b=onImage(to);
 g.save();g.lineWidth=2*radius/photoPlacement();g.lineCap='round';
 if(mode==='restore'){g.strokeStyle=g.createPattern(state.original,'no-repeat')}
 else g.globalCompositeOperation='destination-out';
 g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x+.001,b.y);g.stroke();g.restore();cache={};paint()
}
