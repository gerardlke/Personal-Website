import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { AmbientLight, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial, Object3D, PointLight, SpotLight } from 'three';

/** One interruptible fade drives the background and both lighting rigs together. */
export function RoomLighting({dark,reduced}:{dark:boolean;reduced:boolean}) {
 const {scene,invalidate}=useThree();
 const ambient=useRef<AmbientLight>(null!);
 const hemisphere=useRef<HemisphereLight>(null!);
 const daylight=useRef<DirectionalLight>(null!);
 const desk=useRef<SpotLight>(null!);
 const spill=useRef<(PointLight|null)[]>([]);
 const blend=useRef(dark?1:0);
 const transition=useRef({from:blend.current,to:blend.current,elapsed:.45});
 const diffuser=useRef<MeshStandardMaterial|null>(null);
 const palette=useMemo(()=>({background:[new Color('#d2c9bb'),new Color('#202522')],ambient:[new Color('#ffffff'),new Color('#e7cba5')],sky:[new Color('#fff7eb'),new Color('#e7d6be')],ground:[new Color('#746956'),new Color('#80634b')],strip:[new Color('#fff2dd'),new Color('#ffbf66')]}),[]);
 const target=useMemo(()=>{const t=new Object3D();t.position.set(.1,2.3,.5);return t},[]);
 useEffect(()=>{transition.current={from:blend.current,to:dark?1:0,elapsed:0};invalidate()},[dark,reduced,invalidate]);
 useEffect(()=>{const mesh=scene.getObjectByName('shelf-diffuser') as Mesh|undefined;diffuser.current=mesh?.material instanceof MeshStandardMaterial?mesh.material:null},[scene]);
 useFrame((_,dt)=>{
  const t=transition.current;t.elapsed+=dt;
  const p=reduced?1:Math.min(1,t.elapsed/.45),ease=p*p*(3-2*p);
  const amount=blend.current=t.from+(t.to-t.from)*ease;
  if(scene.background instanceof Color)scene.background.copy(palette.background[0]).lerp(palette.background[1],amount);
  ambient.current.intensity=.85+(.48-.85)*amount;
  ambient.current.color.copy(palette.ambient[0]).lerp(palette.ambient[1],amount);
  hemisphere.current.intensity=1.5+(.85-1.5)*amount;
  hemisphere.current.color.copy(palette.sky[0]).lerp(palette.sky[1],amount);
  hemisphere.current.groundColor.copy(palette.ground[0]).lerp(palette.ground[1],amount);
  daylight.current.intensity=2.3*(1-amount);
  desk.current.intensity=20+45*amount;
  spill.current.forEach(light=>{if(light)light.intensity=1+3*amount});
  if(diffuser.current){diffuser.current.emissive.copy(palette.strip[0]).lerp(palette.strip[1],amount);diffuser.current.emissiveIntensity=1.2+1.8*amount}
  if(p<1)invalidate();
 });
 return <>
  <color attach="background" args={['#d2c9bb']}/>
  <ambientLight ref={ambient}/>
  <hemisphereLight ref={hemisphere}/>
  <directionalLight ref={daylight} position={[-3,7,5]} color="#fffaf2" castShadow shadow-mapSize={[2048,2048]} shadow-camera-left={-6} shadow-camera-right={6} shadow-camera-top={6} shadow-camera-bottom={-6} shadow-bias={-.0003} shadow-radius={6}/>
  <primitive object={target}/>
  <spotLight ref={desk} position={[.1,6.025,-.03]} target={target} color="#ffcc80" distance={11} decay={2} angle={1.22} penumbra={1} castShadow shadow-mapSize={[2048,2048]} shadow-bias={-.00015} shadow-normalBias={.025} shadow-radius={5}/>
  {[-1.6,1.8].map((x,i)=><pointLight key={x} ref={light=>{spill.current[i]=light}} position={[x,6.015,-.03]} color="#ffd08c" distance={6} decay={2}/>)}
 </>;
}
