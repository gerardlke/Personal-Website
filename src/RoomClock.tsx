import { useEffect, useState } from 'react';
import { RoundedBox } from '@react-three/drei';

const digits = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
const segments: [string, number, number, boolean][] = [
  ['a',0,.12,true], ['b',.075,.06,false], ['c',.075,-.06,false],
  ['d',0,-.12,true], ['e',-.075,-.06,false], ['f',-.075,.06,false], ['g',0,0,true],
];

/** Real emissive LED segments, driven by the visitor's local device clock. */
export function RoomClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const update = () => setTime(new Date());
    const timer = window.setInterval(update, 1000);
    window.addEventListener('focus', update);
    return () => { clearInterval(timer); window.removeEventListener('focus', update); };
  }, []);
  const value = `${String(time.getHours()).padStart(2,'0')}${String(time.getMinutes()).padStart(2,'0')}`;
  return <group position={[-3.65, 6.8, -.78]} name={`Local time ${value.slice(0,2)}:${value.slice(2)}`}>
    <RoundedBox args={[1.15,.43,.16]} radius={.035} smoothness={3} castShadow><meshStandardMaterial color="#30362f" roughness={.6}/></RoundedBox>
    <mesh position={[0,0,.085]}><planeGeometry args={[1.04,.34]}/><meshBasicMaterial color="#111a16"/></mesh>
    {value.split('').map((digit,i) => <group key={i} position={[[-.39,-.17,.17,.39][i],0,.09]}>
      {segments.map(([id,x,y,horizontal]) => <mesh key={id} position={[x,y,0]}>
        <boxGeometry args={horizontal ? [.12,.018,.012] : [.018,.095,.012]}/>
        <meshBasicMaterial color={digits[Number(digit)].includes(id) ? '#c5f6b4' : '#203127'} toneMapped={false}/>
      </mesh>)}
    </group>)}
    {[-.055,.055].map(y => <mesh key={y} position={[0,y,.09]}><boxGeometry args={[.022,.022,.012]}/><meshBasicMaterial color="#c5f6b4" toneMapped={false}/></mesh>)}
  </group>;
}
