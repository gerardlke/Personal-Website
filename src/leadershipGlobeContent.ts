/** Leadership globe content. Geography and photo placement live in leadershipGlobeScene.ts. */
export type LeadershipContinent = {
  id: string; title: string;
};
export type LeadershipPhoto = {
  id: string; groupId: string; title: string; description: string;
  image?: string; alt?: string; aspectRatio: number;
  /** Local calendar date, YYYY-MM-DD. Leave blank to hide the date. */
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

// Use filenames from src/assets/leadership. Keep IDs stable for saved likes.
export const leadershipPhotos: LeadershipPhoto[] = [
  {
    id: 'leadership-temasek', groupId: 'temasek', title: 'The team', takenOn: '2026-01-17',
    description: '25/26 IHG Softball team. Never would I have expected to enjoy softball again, or at all, after so many years. But this group of people can make me confidently say Softball has been one of my core University experiences!',
    image: 'leadership-temasek.jpg', alt: 'Team photo', aspectRatio: 1280 / 853
  },
  {
    id: 'leadership-temasek-photobooth', groupId: 'temasek', title: 'Photobooth!', takenOn: '2026-09-14',
    description: "A few of us from the 26/27 IHG softball team, possibly the last team I'll lead. The faces change each season, but one of the joys of being captain is getting to know each player and watching them grow!",
    image: 'leadership-temasek-photobooth.jpg', alt: 'Team photobooth', aspectRatio: 1280 / 719
  },
  {
    id: 'leadership-temasek-friends', groupId: 'temasek', title: '10 years together', takenOn: '2026-01-17',
    description: 'All the way from Catholic High, to Eunoia, and now to Temasek, this unexpected combination shares a common struggle across the 10 years we have known each other for.',
    image: 'leadership-temasek-friends.jpg', alt: 'Longest teammates of 10 years', aspectRatio: 1280 / 853
  },
  {
    id: 'leadership-ns-brainhack', groupId: 'national-service', title: 'Attending hackathons', takenOn: '2024-06-13',
    description: "SCVU goes external? I wanted hackathons to become a way for us to learn from one another at SCVU. With so many talented problem solvers in the unit, I was curious to see what we could do beyond our four walls. Brainhack was one of many hackathons where we represented the unit, and a few of us even walked away with thousands!",
    image: 'leadership-ns-brainhack.jpg', alt: 'Attending brainhack as a unit', aspectRatio: 1280 / 1012
  },
  {
    id: 'leadership-ns-heartlink', groupId: 'national-service', title: 'Heartlink!', takenOn: '2024-11-29',
    description: "Heartlink gave us the opportunity to plan events on a much larger scale, coordinating across units and working with suppliers. We wanted to give our peers something to remember amidst the mundane NS days. What I didn't expect was how many memories I'd make with the friends I found along the way!",
    image: 'leadership-ns-heartlink.jpg', alt: 'Heartlink member', aspectRatio: 4 / 3
  },
  {
    id: 'leadership-ns-ord', groupId: 'national-service', title: 'ORDing as a batch', takenOn: '2025-01-03',
    description: "I first learnt Python when I joined SCVU. By the end of NS, I was leading software teams and teaching new colleagues Python and machine learning. I'll always be grateful for the chance to pass on what I learnt, and for the camaraderie we built along the way.",
    image: 'leadership-ns-ord.jpg', alt: 'ORD picture', aspectRatio: 4 / 3
  },
  {
    id: 'leadership-eunoia-bonding', groupId: 'eunoia', title: 'BBQ Bonding', takenOn: '2021-04-25',
    description: "As a recently appointed Captain, one of my biggest concerns was how well my team would bond together. Turns out, I was stressing for nothing. Also, we somehow set an electric grill on fire later that night...",
    image: 'leadership-eunoia-bonding.jpg', alt: 'Team BBQ bonding', aspectRatio: 4 / 3
  },
  {
    id: 'leadership-eunoia', groupId: 'eunoia', title: 'The Team', takenOn: '2022-05-26',
    description: "\"Be proud if you cried, because it shows how much this meant to you.\" As captain, I had to find a way to bring players with different levels of experience together. We knew we were the underdogs, but we never backed down. Our season ended that day, but the friendships we built over the past year carried on. We built something. And we were proud.",
    image: 'leadership-eunoia.jpg', alt: 'Team picture after NSG', aspectRatio: 1280 / 853
  },
  {
    id: 'leadership-eunoia-graduation', groupId: 'eunoia', title: 'Graduating together', takenOn: '2022-10-14',
    description: "If you squinted hard enough, this picture would almost look like a band of brothers before they got sent to war... Sorry, I think I've been watching one too many WW2 movies... But this team will always be one of my special takeaways from JC!",
    image: 'leadership-eunoia-graduation.jpg', alt: 'Team picture at graduation', aspectRatio: 1280 / 853
  },
  {
    id: 'leadership-chs', groupId: 'catholic-high', title: 'Captains', takenOn: '2018-08-18',
    description: 'The trophies speak for themselves',
    image: 'leadership-chs.jpg', alt: 'Vice-captain and Quarter-master for the team', aspectRatio: 4 / 3
  },
  {
    id: 'leadership-chs-win', groupId: 'catholic-high', title: 'C Division Champions', takenOn: '2018-08-18',
    description: 'What a feeling it was! Running down the field with our school flag, knowing we had done it...',
    image: 'leadership-chs-win.jpg', alt: 'C division gold medal', aspectRatio: 3 / 4
  },
  {
    id: 'leadership-chs-presenting', groupId: 'catholic-high', title: 'Award Ceremony', takenOn: '2018-08-29',
    description: "I don't remember much anymore, but I do remember that this was my first time speaking in front of the whole school. And I also remember my voice breaking in front of the whole school... Well, at least everyone was paying attention now.",
    image: 'leadership-chs-presenting.jpg', alt: 'Prize presentation ceremony', aspectRatio: 4 / 3
  },
];
