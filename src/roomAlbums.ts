// Each src is relative to public/. Keep the shelf labels in RoomFurnishings.tsx in sync.
type RoomAlbum = { name: string; photos: { src: string; alt: string }[] };

export const roomAlbums: RoomAlbum[] = [
  { name: 'Greece', photos: [] },
  { name: 'Taiwan', photos: [] },
  { name: 'Bali', photos: [] },
  { name: 'Japan', photos: [] },
];
