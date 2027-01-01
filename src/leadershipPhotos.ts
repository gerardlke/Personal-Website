import { leadershipPhotos as entries } from './leadershipGlobeContent';

const images = import.meta.glob<string>('./assets/leadership/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}', {
  eager: true, import: 'default', query: '?url',
});

// Resolve once so the WebGL textures, accessible list and room share the same URLs.
export const leadershipPhotos = entries.map(photo => ({
  ...photo,
  image: photo.image ? images['./assets/leadership/' + photo.image] : undefined,
}));
