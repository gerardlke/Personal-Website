import { useMemo, useEffect } from 'react';
import { RoundedBox } from '@react-three/drei';
import { CanvasTexture, SRGBColorSpace } from 'three';

const rows = [
 ['Esc','1','2','3','4','5','6','7','8','9','0','Del'],
 ['Tab','Q','W','E','R','T','Y','U','I','O','P','Bk'],
 ['Caps','A','S','D','F','G','H','J','K','L',';','Enter'],
 ['Shift','Z','X','C','V','B','N','M',',','.','↑','Fn'],
 ['Ctrl','Win','Alt','Space','Alt','←','↓','→'],
];
export function DetailedKeyboard(){
 const legends=useMemo(()=>rows.map((row,r)=>row.map(label=>{const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const c=canvas.getContext('2d')!;c.fillStyle=r===0?'#b1c3c4':'#ede9db';c.fillRect(0,0,128,128);c.fillStyle='#4b554e';c.font=`${label.length>2?21:32}px Arial`;c.textAlign='center';c.fillText(label,64,76);const t=new CanvasTexture(canvas);t.colorSpace=SRGBColorSpace;t.anisotropy=4;return t})),[]);
 useEffect(()=>()=>legends.flat().forEach(t=>t.dispose()),[legends]);
 return <group position={[.17,1.61,.62]}>
  <RoundedBox args={[1.14,.075,.46]} radius={.023} smoothness={4} castShadow receiveShadow><meshStandardMaterial color="#aeb9b1" roughness={.5} metalness={.18}/></RoundedBox>
  <RoundedBox args={[1.095,.015,.415]} position={[0,.04,0]} radius={.015} smoothness={3}><meshStandardMaterial color="#47534b" roughness={.8}/></RoundedBox>
  {rows.map((row,r)=>row.map((label,i)=>{const wide=r===4&&label==='Space';const x=r===4?[-.48,-.39,-.30,-.075,.15,.30,.39,.48][i]:-.495+i*.09;const w=wide?.32:.078;return <group key={`${r}-${label}`} position={[x,.061+(4-r)*.001,-.164+r*.081]}>
   <RoundedBox args={[w,.035,.069]} radius={.009} smoothness={3} castShadow receiveShadow><meshStandardMaterial color={r===0?'#b1c3c4':'#ede9db'} roughness={.65}/></RoundedBox>
   <mesh position={[0,.0181,0]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[w-.013,.055]}/><meshStandardMaterial map={legends[r][i]} roughness={.7}/></mesh>
  </group>}))}
 </group>
}
