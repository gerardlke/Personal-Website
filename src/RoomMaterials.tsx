import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';

const MaterialContext = createContext<((color: string) => MeshStandardMaterial) | null>(null);
function texture(kind: 'wood' | 'fabric') {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const pixels = c.createImageData(256, 256);
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const grain = kind === 'wood'
      ? 238 + 8 * Math.sin(y * .5 + Math.sin(x * .025) * 2) + 4 * Math.sin(y * 2.7 + x * .008)
      : 240 + (x % 4 < 2 ? 6 : -6) + (y % 4 < 2 ? 4 : -4);
    const i = (y * 256 + x) * 4;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = grain; pixels.data[i + 3] = 255;
  }
  c.putImageData(pixels, 0, 0);
  const result = new CanvasTexture(canvas);
  result.wrapS = result.wrapT = RepeatWrapping; result.colorSpace = SRGBColorSpace; result.anisotropy = 4;
  return result;
}
export function RoomMaterials({ children }: { children: ReactNode }) {
  const resources = useMemo(() => ({ wood: texture('wood'), fabric: texture('fabric'), materials: new Map<string, MeshStandardMaterial>() }), []);
  const getMaterial = useMemo(() => {
    const map = resources.materials;
    return (color: string) => {
      let material = map.get(color);
      if (!material) {
        const wood = ['#624a36', '#73573f', '#664c36', '#564232', '#876647'].includes(color);
        const fabric = ['#e9e3d4', '#a9afa1', '#444e48', '#647168'].includes(color);
        material = new MeshStandardMaterial({ color, roughness: fabric ? .95 : wood ? .66 : .78, map: wood ? resources.wood : fabric ? resources.fabric : null });
        map.set(color, material);
      }
      return material;
    };
  }, [resources]);
  useEffect(() => () => { resources.wood.dispose(); resources.fabric.dispose(); resources.materials.forEach(m => m.dispose()); }, [resources]);
  return <MaterialContext.Provider value={getMaterial}>{children}</MaterialContext.Provider>;
}
export function useRoomMaterial(color: string) {
  return useContext(MaterialContext)!(color);
}
