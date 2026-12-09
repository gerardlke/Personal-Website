import * as THREE from 'three';

type Continent = { lon: number; lat: number; width: number; height: number; seed: number };

/** Analytic, screen-filtered detail: no enlarged texture pixels or UV seam. */
export function createGlobeMaterial(renderer: THREE.WebGLRenderer, continents: Continent[]) {
  const skyScene = new THREE.Scene();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 skyDirection; void main(){skyDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `varying vec3 skyDirection; void main(){
      vec3 d=normalize(skyDirection), sun=normalize(vec3(-4.5,1.8,4.0));
      vec3 sky=mix(vec3(.13,.24,.30),vec3(.72,.86,.94),smoothstep(-.35,.8,d.y));
      float light=max(0.0,dot(d,sun));
      sky+=vec3(1.0,.96,.87)*(pow(light,100.0)*5.0+pow(light,18.0)*2.5);
      sky+=vec3(.94,.98,1.0)*pow(max(0.0,dot(d,normalize(vec3(-1.0,.18,.12)))),90.0)*32.0;
      gl_FragColor=vec4(sky,1.0);
    }`,
  }));
  skyScene.add(sky);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(skyScene, .03, .1, 30);
  pmrem.dispose(); sky.geometry.dispose(); sky.material.dispose();
  const material = new THREE.MeshPhysicalMaterial({
    roughness: .9, metalness: 0, clearcoat: .85, clearcoatRoughness: .12,
    envMap: environment.texture, envMapIntensity: .25,
  });
  const coastCode = continents.map(c => `land=max(land,coast(lon,lat,vec4(${c.lon.toFixed(4)},${c.lat.toFixed(4)},${c.width.toFixed(4)},${c.height.toFixed(4)}),${c.seed.toFixed(1)}));`).join('\n');
  material.onBeforeCompile = shader => {
    shader.vertexShader = `varying vec3 globePosition;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nglobePosition=position;');
    shader.fragmentShader = `
      varying vec3 globePosition;
      float gHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
      float gNoise(vec3 p){
        vec3 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.0-15.0)+10.0);
        return mix(mix(mix(gHash(i),gHash(i+vec3(1,0,0)),f.x),mix(gHash(i+vec3(0,1,0)),gHash(i+vec3(1,1,0)),f.x),f.y),
          mix(mix(gHash(i+vec3(0,0,1)),gHash(i+vec3(1,0,1)),f.x),mix(gHash(i+vec3(0,1,1)),gHash(i+vec3(1,1,1)),f.x),f.y),f.z);
      }
      float filteredNoise(vec3 p,float scale){
        float footprint=max(length(dFdx(p)),length(dFdy(p)))*scale;
        return mix(gNoise(p*scale),.5,smoothstep(.45,1.5,footprint));
      }
      float gWrap(float a){return atan(sin(a),cos(a));}
      float coast(float lon,float lat,vec4 c,float seed){
        vec2 q=vec2(gWrap(lon-c.x)/c.z,(lat-c.y)/c.w);float a=atan(q.y,q.x);
        return .85+.15*sin(a*3.0+seed)+.12*cos(a*5.0-seed)+.07*sin(a*9.0+seed)+.025*cos(a*19.0+seed)-length(q);
      }
      float gyre(vec2 q,vec2 center,vec2 size){
        vec2 d=vec2(gWrap(q.x-center.x),q.y-center.y)/size;
        return sign(center.y)*.34*exp(-dot(d,d)*1.6);
      }
      vec3 surfaceNormal(vec3 pos,vec3 n,float height){
        vec3 sx=dFdx(pos),sy=dFdy(pos),r1=cross(sy,n),r2=cross(n,sx);
        float det=dot(sx,r1);
        return normalize(abs(det)*n-sign(det)*(dFdx(height)*r1+dFdy(height)*r2));
      }
      ${shader.fragmentShader}`;
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      vec3 gp=normalize(globePosition);
      float lon=atan(gp.x,gp.z),lat=asin(clamp(gp.y,-1.0,1.0)),land=-1.0;
      ${coastCode}
      float edge=max(fwidth(land),.0004);
      float grass=smoothstep(-edge,edge,land);
      float iceEdge=.972+.003*(gNoise(gp*32.0)-.5);
      float ice=smoothstep(iceEdge-.0015,iceEdge+.0015,abs(gp.y));
      float broad=gNoise(gp*14.0);
      mat3 mossAxes=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
      vec3 mossP=mossAxes*gp;
      mossP+=.005*vec3(gNoise(gp*45.0),gNoise(gp*45.0+19.0),gNoise(gp*45.0+37.0));
      float tuft=filteredNoise(mossP,90.0)*.46+filteredNoise(mossAxes*mossP+4.0,240.0)*.34+filteredNoise(mossP+8.0,600.0)*.20;
      float cushion=smoothstep(.24,.76,tuft);
      vec3 moss=mix(vec3(.026,.12,.004),vec3(.16,.34,.010),cushion);
      moss*=(.78+.30*broad)*(.91+.18*filteredNoise(mossP,1100.0));
      // Streamfunction contours: zonal wind bands plus hemisphere-signed
      // basin gyres. A constant coastal boundary bends fronts around land.
      vec2 q=vec2(lon,lat);
      float psi=.10*sin(lat*3.0)
        +gyre(q,vec2(-.95,.50),vec2(.72,.48))
        +gyre(q,vec2(.95,-.46),vec2(.70,.46))
        +gyre(q,vec2(2.50,.54),vec2(.70,.46))
        +gyre(q,vec2(-2.60,-.50),vec2(.66,.44));
      psi*=smoothstep(0.0,.23,-land);
      float front=psi*60.0+(gNoise(gp*24.0)-.5)*.55;
      float aa=max(fwidth(front),.015);
      float filament=1.0-smoothstep(.045,.19+aa,abs(sin(front)));
      float fibres=1.0-smoothstep(.025,.10+aa,abs(sin(front+.38)));
      float moisture=smoothstep(.56,.76,gNoise(gp*5.0+vec3(9,2,4)));
      float feather=smoothstep(.28,.68,gNoise(gp*95.0));
      float streak=clamp((filament*.85+fibres*.35)*moisture*feather,0.0,1.0)
        *smoothstep(.015,.12,-land)*(1.0-ice);
      float shelf=exp(min(land,0.0)*20.0);
      vec3 water=mix(vec3(.002,.16,.32),vec3(.010,.40,.56),shelf*.65+.15);
      water=mix(water,vec3(.90,.97,.98),streak*.94);
      vec3 snow=mix(vec3(.66,.83,.87),vec3(.96,.99,1.0),filteredNoise(gp,100.0));
      diffuseColor.rgb=mix(mix(water,moss,grass),snow,ice);
      float globeSolid=max(grass,ice);
      float globeHeight=mix(filteredNoise(gp,55.0)*.00004,tuft*.0040,grass);
      globeHeight=mix(globeHeight,filteredNoise(gp,170.0)*.00065,ice);
    `);
    shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor=mix(.14,.94,globeSolid);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      normal=surfaceNormal(-vViewPosition,normal,globeHeight);
    `).replace('#include <lights_physical_fragment>', `
      #include <lights_physical_fragment>
      material.clearcoat*=1.0-globeSolid;
    `);
  };
  return { material, dispose: () => { material.dispose(); environment.dispose(); } };
}
