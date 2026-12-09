import { createContext, useContext, useEffect, useMemo } from 'react';
import { RoundedBox, Line } from '@react-three/drei';
import { CanvasTexture, SRGBColorSpace, RepeatWrapping, CatmullRomCurve3, Vector3 } from 'three';
const Fabric = createContext<CanvasTexture | null>(null);
function Cushion({p,s,color}:{p:[number,number,number];s:[number,number,number];color:string}) {const fabric=useContext(Fabric);return <mesh position={p} scale={s} castShadow receiveShadow><sphereGeometry args={[1,64,40]}/><meshPhysicalMaterial color={color} roughness={1} bumpMap={fabric} bumpScale={.012} sheen={.8} sheenRoughness={.85} sheenColor={color}/></mesh>}
export function PlushBed(){
 const fabric=useMemo(()=>{const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const c=canvas.getContext('2d')!;c.fillStyle='#888';c.fillRect(0,0,256,256);let seed=137;for(let i=0;i<12000;i++){seed=(seed*16807)%2147483647;const x=seed%256;seed=(seed*16807)%2147483647;const y=seed%256;c.strokeStyle=i%2?'#aaa':'#666';c.beginPath();c.moveTo(x,y);c.lineTo(x+.5,y+2);c.stroke()}const t=new CanvasTexture(canvas);t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(3,3);t.anisotropy=8;return t},[]);
 useEffect(()=>()=>fabric.dispose(),[fabric]);
 const trim=useMemo(()=>new CatmullRomCurve3(Array.from({length:49},(_,i)=>{const a=i/48*Math.PI;return new Vector3(Math.cos(a)*.3915,.58+Math.sin(a)*.3645,.247)})),[]);
 return <Fabric.Provider value={fabric}><group>
  <RoundedBox position={[-3.76,.68,1.95]} args={[3.135,1.12,5.55]} radius={.09} smoothness={5} castShadow receiveShadow><meshStandardMaterial color="#9e8d72"/></RoundedBox>
  <RoundedBox position={[-3.76,1.3,1.95]} args={[3.135,.52,5.55]} radius={.17} smoothness={6} castShadow receiveShadow><meshStandardMaterial color="#e9e3d4" roughness={.95}/></RoundedBox>
  {[1.09,1.49].map(y=><Line key={y} points={[[-5.3,y,-.65],[-5.3,y,4.65],[-2.22,y,4.65],[-2.22,y,-.65]]} color="#d1c8b5" lineWidth={1.5}/>)}
  <RoundedBox position={[-3.76,1.55,-.77]} args={[3.22,2.45,.2]} radius={.11} smoothness={5} castShadow><meshStandardMaterial color="#b9ac92"/></RoundedBox>
  <RoundedBox position={[-4.35,1.69,-.05]} args={[1.45,.3,.86]} radius={.14} smoothness={6} castShadow><meshStandardMaterial color="#f2ebdc" roughness={1}/></RoundedBox>
  <RoundedBox position={[-3.76,1.6,2.7]} args={[3.17,.16,3.65]} radius={.07} smoothness={5} castShadow><meshStandardMaterial color="#a9afa1" roughness={1}/></RoundedBox>
  <RoundedBox position={[-3.76,1.71,1.03]} args={[3.17,.09,.38]} radius={.04} smoothness={4}><meshStandardMaterial color="#bcc1b4"/></RoundedBox>
  <group position={[-2.85,1.82,.13]} rotation={[0,-.1,0]}>
    <Cushion p={[0,.1,0]} s={[.32,.37,.25]} color="#8eaa8a"/>
    <Cushion p={[0,.59,0]} s={[.48,.47,.35]} color="#8eaa8a"/>
    <Cushion p={[0,.58,.115]} s={[.435,.405,.3]} color="#edc5c5"/>
    <Cushion p={[0,.55,.382]} s={[.259,.194,.066]} color="#f2d9d5"/>
    <Cushion p={[0,.55,.395]} s={[.245,.18,.075]} color="#d8909b"/>
    {[-1,1].map(n=><group key={n}>
      <Cushion p={[n*.09,.55,.466]} s={[.028,.052,.014]} color="#44312c"/>
      <Cushion p={[n*.26,.7,.347]} s={[.027,.044,.014]} color="#44312c"/>
      <Cushion p={[n*.24,-.1,.16]} s={[.17,.22,.2]} color="#edc5c5"/>
      <Cushion p={[n*.3,.18,.12]} s={[.13,.2,.15]} color="#92ae8c"/>
      <Cushion p={[n*.31,.03,.19]} s={[.1,.1,.1]} color="#edc5c5"/>
    </group>)}
    <mesh><tubeGeometry args={[trim,64,.009,8,false]}/><meshStandardMaterial color="#e5e1d6" roughness={1} bumpMap={fabric} bumpScale={.003}/></mesh>
    {[0,1,2].map(i=><mesh key={i} position={[0,1.05-i*.08,-.06-i*.1]}><coneGeometry args={[.075,.17,3]}/><meshStandardMaterial color="#c2ce87"/></mesh>)}
  </group>
</group></Fabric.Provider>}
const books=[{name:'Awards',color:'#654533',x:-1.75,w:.42},{name:'Greece',color:'#719bb2',x:.8,w:.22},{name:'Taiwan',color:'#bc795a',x:1.1,w:.19},{name:'Bali',color:'#839974',x:1.39,w:.22},{name:'Japan',color:'#c6a2a1',x:1.7,w:.2}];
function Spine({name,color}:{name:string;color:string}){
 const texture=useMemo(()=>{const c=document.createElement('canvas');c.width=160;c.height=800;const g=c.getContext('2d')!;g.fillStyle=color;g.fillRect(0,0,160,800);for(let y=0;y<800;y+=3){g.fillStyle=y%2?'#ffffff0b':'#0000000b';g.fillRect(0,y,160,1)}for(let x=0;x<160;x+=3){g.fillStyle='#ffffff09';g.fillRect(x,0,1,800)}g.strokeStyle='#e3d4ae';g.lineWidth=3;g.strokeRect(15,24,130,752);g.translate(80,400);g.rotate(Math.PI/2);g.fillStyle='#fff8e8';g.font='44px Georgia';g.textAlign='center';g.fillText(name,0,15);const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;return t},[name,color]);useEffect(()=>()=>texture.dispose(),[texture]);return <mesh position={[0,0,.392]}><planeGeometry args={[.98,1]}/><meshStandardMaterial map={texture} roughness={.8}/></mesh>
}
export function RoomShelf({onAlbum}:{onAlbum:(name:string)=>void}){return <group position={[0,6.165,0]}>
 <RoundedBox args={[4.7,.14,1.1]} position={[.1,0,-.38]} radius={.025}><meshStandardMaterial color="#eee9df"/></RoundedBox>
 <RoundedBox args={[4.7,.15,1.1]} position={[.1,1.36,-.38]} radius={.025}><meshStandardMaterial color="#eee9df"/></RoundedBox>
 {[-2.18,2.38].map(x=><RoundedBox key={x} args={[.13,1.5,1.1]} position={[x,.68,-.38]} radius={.025}><meshStandardMaterial color="#eee9df"/></RoundedBox>)}
 {books.map(b=><group key={b.name} position={[b.x,.66,-.3]} onClick={e=>{if(b.name!=='Awards' && e.delta<6){e.stopPropagation();onAlbum(b.name)}}}><RoundedBox args={[b.w-.034,1.10,.72]} position={[0,0,-.012]} radius={.008} smoothness={3} castShadow receiveShadow><meshStandardMaterial color="#e9e0ca" roughness={.95}/></RoundedBox>
 {[ -1,1 ].map(n=><RoundedBox key={n} args={[.018,1.16,.78]} position={[n*(b.w/2-.009),0,0]} radius={.006} smoothness={3} castShadow><meshStandardMaterial color={b.color} roughness={.82}/></RoundedBox>)}
 <RoundedBox args={[b.w,1.16,.045]} position={[0,0,.369]} radius={.012} smoothness={4} castShadow><meshStandardMaterial color={b.color} roughness={.85}/></RoundedBox>
 {Array.from({length:12},(_,i)=><mesh key={i} position={[-b.w*.36+i*b.w*.065,.553,-.012]}><boxGeometry args={[.0015,.002,.706]}/><meshStandardMaterial color="#c7bda7" roughness={1}/></mesh>)}
 {b.name==='Awards'&&<mesh position={[0,-.38,.399]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.045,.007,8,24]}/><meshStandardMaterial color="#cabd9d" metalness={.6} roughness={.4}/></mesh>}
<group scale={[b.w,1.16,1]}><Spine name={b.name} color={b.color}/></group></group>)}
 <mesh name="shelf-diffuser" position={[.1,-.09,-.03]}><boxGeometry args={[4.1,.025,.035]}/><meshStandardMaterial color="#ffe1a8" emissive="#ffbf66" emissiveIntensity={3}/></mesh>
</group>}
