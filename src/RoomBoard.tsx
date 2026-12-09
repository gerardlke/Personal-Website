import { useRef } from 'react';
import { Image } from 'lucide-react';
import { milestones } from './Experiences';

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
 <svg viewBox="0 0 950 410" aria-hidden="true"><path d="M15 40 Q475 105 935 40 M15 218 Q475 280 935 218" fill="none" stroke="#efe1bd" strokeWidth="3"/></svg>
 {Array.from({length:12},(_,i)=>{const m=milestones[i%4];return <button className="room-polaroid" key={i} style={{left:25+i%6*154,top:45+Math.floor(i/6)*178,rotate:`${(i%3-1)*4}deg`}} aria-label={`Zoom polaroid ${i+1}: ${m.title}`} onClick={()=>{if(suppressClick.current){suppressClick.current=false;return}onFocus({x:90+i%6*154,y:120+Math.floor(i/6)*178,selected:i})}}><i className="photo-pin"/><span className="polaroid-photo">{m.image?<img src={m.image} alt={m.alt}/>:<><Image size={22}/><small>Photo to come</small></>}</span><strong>{m.title}</strong><small>{m.place}</small></button>})}
 </div>
 </div>
}
