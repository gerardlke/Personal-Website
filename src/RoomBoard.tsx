import { useRef } from 'react';
import { asset } from './assets';
import { leadershipPhotos } from './leadershipGlobeContent';
import { PhotoLettering } from './PhotoLettering';

const poses = [
  { x: 179, y: 170, width: 279, angle: -7 },
  { x: 474, y: 231, width: 328, angle: 2 },
  { x: 775, y: 159, width: 270, angle: 7 },
];
export const prints = leadershipPhotos.filter(photo => photo.image).slice(0, poses.length);

export type BoardFocus = { x:number; y:number; selected:number; instant?:boolean };
export function RoomBoard({focus,onFocus}:{focus:BoardFocus|null;onFocus:(focus:BoardFocus|null)=>void}){
 const drag=useRef<{x:number;y:number;px:number;py:number;ratio:number;moved:boolean}|null>(null);
 const suppressClick=useRef(false);
 const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
 const move=(x:number,y:number,instant=true)=>{if(focus)onFocus({...focus,x:clamp(x,80,870),y:clamp(y,80,330),instant})};
 return <div className="room-pinboard" tabIndex={0} data-zoomed={!!focus} aria-label="Corkboard. Select a polaroid to zoom; drag or scroll to explore."
 onKeyDown={e=>{if(e.key==='Escape'&&focus){e.stopPropagation();onFocus(null)}else if(e.key.startsWith('Arrow')&&focus){e.preventDefault();move(focus.x+(e.key==='ArrowLeft'?-65:e.key==='ArrowRight'?65:0),focus.y+(e.key==='ArrowUp'?-65:e.key==='ArrowDown'?65:0))}}}
 onWheel={e=>{if(!focus)return;e.stopPropagation();move(focus.x+e.deltaX*.4,focus.y+e.deltaY*.4)}}
 onPointerDown={e=>{if(!focus)return;const r=e.currentTarget.getBoundingClientRect();drag.current={x:e.clientX,y:e.clientY,px:focus.x,py:focus.y,ratio:950/r.width,moved:false};suppressClick.current=false;e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{const d=drag.current;if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(Math.hypot(dx,dy)>4)d.moved=true;if(d.moved)move(d.px-dx*d.ratio,d.py-dy*d.ratio)}}
 onPointerUp={()=>{suppressClick.current=!!drag.current?.moved;drag.current=null}}
 onPointerCancel={()=>{drag.current=null;suppressClick.current=false}}>
 <div className="polaroid-wall">
 {prints.map((photo,i)=>{
   const {x,y,width,angle}=poses[i];
   return <button className="room-polaroid" key={photo.id}
     style={{left:x-width/2,top:y-((width-22)/photo.aspectRatio+58)/2,width,transform:'rotate('+angle+'deg)',zIndex:i===1?2:1}}
     aria-label={'Zoom polaroid '+(i+1)+': '+photo.title}
     onClick={()=>{if(suppressClick.current){suppressClick.current=false;return}onFocus({x,y,selected:i})}}>
     <i className="photo-pin"/>
     <span className="polaroid-photo" style={{aspectRatio:photo.aspectRatio}}><img src={asset(photo.image!)} alt={photo.alt} draggable={false}/></span>
     <PhotoLettering title={photo.title} closing={false} still/>
   </button>
 })}
 </div>
 </div>
}
