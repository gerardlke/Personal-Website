/** Leadership globe content. Geography and photo placement live in leadershipGlobeScene.ts. */
export type LeadershipContinent = {
  id: string; title: string;
};
export type LeadershipPhoto = {
  id: string; groupId: string; title: string; description: string;
  image?: string; alt?: string; aspectRatio: number;
  /** Local calendar date, YYYY-MM-DD. Omit for a visibly provisional date. */
  takenOn?: string;
  /** Visual staging only; groupId remains the factual association. */
  placementId?: string;
};

export const leadershipContinents: LeadershipContinent[] = [
  { id: 'temasek', title: 'Temasek Hall' },
  { id: 'national-service', title: 'National Service' },
  { id: 'eunoia', title: 'Eunoia JC' },
  { id: 'catholic-high', title: 'Catholic High' },
];

// The event associations of the supplied images are not confirmed yet.
// To assign one, change groupId; globe placement uses that continent's local offsets.
export const leadershipPhotos: LeadershipPhoto[] = [
  { id: 'shared-moment', groupId: 'to-sort', placementId: 'temasek', title: 'A shared moment', description: 'Supplied photograph. Add the occasion, date, and the story behind this moment.', image: 'assets/images/leadership/display/649715404.jpg', alt: 'A group posing together at an indoor event.', aspectRatio: 4000 / 2666 },
  { id: 'team-photo', groupId: 'to-sort', placementId: 'temasek', title: 'Together on the field', description: 'Supplied team photograph. Confirm the team and occasion before moving this print into a softball group.', image: 'assets/images/leadership/display/IMG_1240.jpg', alt: 'A softball team posing together on a field.', aspectRatio: 4610 / 2676 },
  { id: 'costume-photo', groupId: 'to-sort', placementId: 'temasek', title: 'Behind the scenes', description: 'Supplied photograph. Add the event, who was involved, and a memory from the day.', image: 'assets/images/leadership/display/studio session dnd-294.jpg', alt: 'Five people posing together in colorful costumes.', aspectRatio: 6048 / 4024 },
  { id: 'sort-next', groupId: 'national-service', title: 'Another memory', description: 'Placeholder. Replace this empty print with a photograph and its description.', aspectRatio: 3 / 4 },
  { id: 'temasek-team', groupId: 'temasek', title: 'The team', description: 'Placeholder for a Temasek Hall Softball team photograph. Add a date and the story you want to share.', aspectRatio: 3 / 2 },
  { id: 'temasek-practice', groupId: 'temasek', title: 'A day on the field', description: 'Placeholder for a practice or match photograph. Add a specific memory rather than a generic summary.', aspectRatio: 4 / 3 },
  { id: 'temasek-memory', groupId: 'temasek', title: 'Off the field', description: 'Placeholder for a shared moment with the team.', aspectRatio: 3 / 2 },
  { id: 'eunoia-team', groupId: 'eunoia', title: 'The team', description: 'Placeholder for an Eunoia Softball team photograph. Add the year and a personal memory.', aspectRatio: 3 / 2 },
  { id: 'eunoia-practice', groupId: 'eunoia', title: 'Practice days', description: 'Placeholder for an Eunoia practice photograph and its story.', aspectRatio: 3 / 4 },
  { id: 'eunoia-memory', groupId: 'eunoia', title: 'One to remember', description: 'Placeholder for a moment from the Eunoia Softball years.', aspectRatio: 3 / 2 },
  { id: 'future-moment', groupId: 'catholic-high', title: 'A story to add', description: 'Placeholder. Add a photo, a short title, and the detail that makes this moment worth remembering.', aspectRatio: 3 / 2 },
  { id: 'future-portrait', groupId: 'catholic-high', title: 'Something to keep', description: 'Placeholder for a future photograph and description.', aspectRatio: 4 / 5 },
];

