// Shared copy. The two-part lines allow a desktop line break.
export const profile = {
  "role": "Aspiring AI / Backend Software Developer",
  "intro": [
    "I like discussing ideas, bringing people together, building things,",
    "and spending time on the softball field!"
  ],
  "experienceIntro": "Currently studying Computer Science at the National University of Singapore, I've been exploring use cases in AI, backend development and infrastructure!",
  "invitation": [
    "Share an idea, an opportunity,",
    "or even a hello!"
  ],
  "signoff": "Good conversations are a pretty good place to start."
};

export const sections = [
  { id: 'projects', label: 'Projects', object: 'The laptop', hint: 'Things I’m building', title: 'Ideas, put to work.', description: 'A look at what I’m building, how I think, and the problems I’m drawn to.' },
  { id: 'softball', label: 'Softball', object: 'The softball', hint: 'Life beyond the screen', title: 'A different kind of field.', description: 'From school teams to Temasek Hall. A journey shaped by practice, teammates, and showing up for each other.' },
  { id: 'about', label: 'About me', object: 'The notebook', hint: 'A few things about me', title: 'Hello, I’m Gerard.', description: 'Computer science student at NUS. AI and backend developer. Softball player, captain, and someone who likes building useful things.' },
  { id: 'leadership', label: 'Leadership', object: 'The pinboard', hint: 'People, teams & milestones', title: 'Better, together.', description: 'On the field, in a development team, or in the community — helping people move forward is part of my story.' },
  { id: 'resume', label: 'Résumé', object: 'The résumé', hint: 'The story on paper', title: 'The story on paper.', description: 'My experience, education, projects, and skills, in one place.' },
  { id: 'contact', label: 'Contact', object: 'The contact card', hint: 'Start a conversation', title: 'Let’s make a connection.', description: 'Have an idea, a question, or something interesting to share? I’d love to hear from you.' },
] as const;

export type SectionId = typeof sections[number]['id'];
export const contacts = {
  email: 'gerardlke7@gmail.com',
  linkedin: 'https://www.linkedin.com/in/gerardlumkaien',
  github: 'https://github.com/gerardlke',
};

export type ProjectCategory = 'Projects' | 'Hackathons';

export interface ProjectImageFocus {
  /** Horizontal focal point (CSS object-position / transform-origin), e.g. '50%'. */
  x: string;
  /** Vertical focal point (CSS object-position / transform-origin), e.g. '34%'. */
  y: string;
  /** Zoom factor (>= 1) to focus tightly on the key part of the artwork. */
  zoom: number;
}

export interface Project {
  id: string;
  name: string;
  category: ProjectCategory;
  date: string;
  /**
   * One-line card pitch. Wrap any phrase in <angle brackets> to underline it on focus/hover.
   * Example: "Turn messy notes into a <3D concept map> you can explore."
   */
  summary: string;
  /** Compact pitch shown automatically when cards shrink on smaller viewports. Supports <...> underlines. */
  shortSummary: string;
  /** Editable skills list shown on the floating card footer and expanded project view. */
  skills: string[];
  /** Fuller overview shown in the expanded project view. */
  description: string;
  details: string;
  repository: string;
  role: string;
  workflow: string[];
  image?: string;
  imageAlt?: string;
  imageFocus?: ProjectImageFocus;
  // Local path under public/ (e.g. assets/projects/onion-demo.mp4) or an HTTPS video file.
  // Enables the card preview and full video playback in the shared reader.
  videoUrl?: string;
  sandboxUrl?: string;
}

/** Strips <...> highlight markers for plain-text or screen-reader contexts. */
export const plainSummary = (summary: string) => summary.replace(/<([^<>]+)>/g, '$1');

// Wrap any phrase in <angle brackets> for a swipe underline. Multiple phrases work.
// Edit shortSummary separately for shallow cards. Plain views strip the markers.
export const projects: Project[] = [
  {
    id: 'onion',
    name: 'Project Onion',
    category: 'Projects',
    date: 'NUS Orbital · 2026',
    summary: 'What connects two lectures weeks apart? Onion turns your notes into a <3D knowledge map> and answers questions from the material you uploaded.',
    shortSummary: 'Trace connections across lectures in a <3D knowledge map>.',
    skills: ['FastAPI', 'React Three Fiber', 'pgvector', 'PCA'],
    description: 'Upload lecture notes by topic, map how concepts connect in an interactive 3D space, and ask questions grounded in your own materials.',
    details: 'Built the semantic processing pipeline for concept extraction and embeddings, with PCA-based dimensionality reduction for 3D visualisation.',
    repository: 'https://github.com/gerardlke/Project-Onion',
    role: 'Semantic processing pipeline',
    workflow: ['Organise documents by topic', 'Extract concepts and classify relationships', 'Explore the 3D universe and ask grounded questions'],
    image: 'assets/projects/onion-architecture.png',
    imageAlt: 'Project Onion architecture diagram from the repository',
    imageFocus: { x: '50%', y: '34%', zoom: 1.45 },
  },
  {
    id: 'veasna',
    name: 'Project Veasna',
    category: 'Projects',
    date: 'NUS · In progress',
    summary: 'The internet goes down. The clinic keeps moving. One laptop and a router connect <registration, consultations and pharmacy> across a pop-up clinic.',
    shortSummary: 'Keep a clinic moving <without internet>, from check-in to pharmacy.',
    skills: ['Next.js', 'Express', 'PostgreSQL', 'Local network'],
    description: 'Patient-screening software for community clinic teams covering registration, station queues, consultations, referrals and pharmacy — served from a host laptop with no internet required.',
    details: 'Working with medical students on health-screening software for underserved communities using Express, PostgreSQL, a Next.js interface and an optional Electron wrapper.',
    repository: 'https://github.com/ziheng119/veasna',
    role: 'Clinic software development',
    workflow: ['Register a patient', 'Route the visit through screening stations', 'Record consultation, referrals and prescriptions'],
  },
  {
    id: 'rag',
    name: 'Multimodal RAG',
    category: 'Hackathons',
    date: 'NVIDIA × SMC · 2024',
    summary: 'What if the answer is inside a diagram? This assistant searches <text and visuals> together and cites the source so you can check its reasoning.',
    shortSummary: 'Ask about a diagram and follow the <source citations>.',
    skills: ['Python', 'NVIDIA NIM', 'Milvus', 'Docker'],
    description: 'A hackathon assistant combining vector and graph document retrieval with visual context, pairing every answer with citations back to the original source.',
    details: 'Full-stack development across modular Docker services, Milvus retrieval, NVIDIA NIM models and a vision-language component.',
    role: 'Full-stack developer',
    repository: 'https://github.com/cvu-opensource/Nvidia-RAG-Codefest-2024',
    workflow: ['Ask a document question', 'Retrieve supporting context', 'Inspect the response and source citation'],
    image: 'assets/projects/rag-response.jpg',
    imageAlt: 'RAG assistant response with source citation, from the team repository',
    imageFocus: { x: '18%', y: '18%', zoom: 1.42 },
  },
  {
    id: 'geekedin',
    name: 'GeekedIn',
    category: 'Hackathons',
    date: 'HackOMania · 2025',
    summary: 'Find the people behind your next obsession. GeekedIn uses a <community graph> to connect your interests with events, discussions and people worth meeting.',
    shortSummary: 'Follow <shared interests> to new events and people.',
    skills: ['TypeScript', 'FastAPI', 'Neo4j', 'Chroma'],
    description: 'A community prototype pairing graph relationships with similarity search to recommend relevant events, discussions and profiles.',
    details: 'API management and UI development combining a TypeScript frontend, FastAPI and Neo4j with a Chroma recommendation service.',
    role: 'API manager · UI',
    repository: 'https://github.com/cvu-opensource/GeeksHacking-HackOMania2025',
    workflow: ['Choose interests', 'Discover relevant events and people', 'Explore forums and profiles'],
    image: 'assets/projects/geekedin-events.jpg',
    imageAlt: 'GeekedIn event discovery interface from the hackathon repository',
    imageFocus: { x: '38%', y: '62%', zoom: 1.55 },
  },
  {
    id: 'highlieter',
    name: 'High-Lie-ter',
    category: 'Hackathons',
    date: 'NTU Deep Learning Week · 2025',
    summary: 'A single word can change how a headline lands. Highlight a passage to spot <loaded language> and compare its claims with other sources.',
    shortSummary: 'Spot <loaded language> and compare claims across sources.',
    skills: ['LoRA', 'Self-supervised learning', 'FAISS', 'FastAPI'],
    description: 'A browser-extension prototype for inspecting selected text, separating linguistic bias analysis from retrieval-based source comparison; scores are model estimates, not verdicts.',
    details: 'Fine-tuning and APIs using contrastive pretraining, LoRA adaptation and a search-and-FAISS pipeline for comparing claims.',
    role: 'Fine-tuning · APIs',
    repository: 'https://github.com/cvu-opensource/NTU-DLWeek2025',
    workflow: ['Select a passage', 'Inspect framing separately from claims', 'Review the model output and supporting sources'],
    image: 'assets/projects/high-lie-ter.png',
    imageAlt: 'High-Lie-ter highlighted text interface from the team repository',
    imageFocus: { x: '6%', y: '50%', zoom: 1.08 },
  },
  {
    id: 'same',
    name: 'SAME',
    category: 'Hackathons',
    date: 'ITS × LTA Hackathon · 2025',
    summary: 'An expressway alert is only the first question. Inspect the camera feed, then watch <two AI models debate> a plan and challenge its feasibility.',
    shortSummary: 'From a traffic alert to <two AI models debating> a plan.',
    skills: ['Computer vision', 'Traffic maps', 'LLM debate'],
    description: 'Software Advisor for Monitoring of Expressways: a team prototype uniting live camera views, traffic summaries and incident alerts with an LLM debate tool for weighing planning ideas.',
    details: 'Combines computer-vision monitoring, an interactive camera map and a planning dialogue between creative and feasibility-focused models. Individual responsibilities are not listed in its README.',
    role: 'Team project',
    repository: 'https://github.com/cvu-opensource/ITSSxLTA-Hackathon2025',
    workflow: ['Inspect a camera location', 'Review traffic and incident context', 'Compare a planning proposal with feasibility concerns'],
    image: 'assets/projects/same-map.png',
    imageAlt: 'SAME interactive traffic camera map from the hackathon repository',
    imageFocus: { x: '46%', y: '74%', zoom: 1.52 },
  },
];

export type WorkPhoto = { folder: string; placeholder: string };
export const experience: {
  title: string; place: string; date: string; text: string; note: string[]; photo: WorkPhoto; tag?: string;
}[] = [
  { tag: 'National Service', title: 'Junior Developer', place: 'SAF Computer Vision Unit', date: 'May 2023 – May 2024',
    text: 'Began programming as a junior developer with the SAF Computer Vision Unit.',
    note: ['First time', 'touching code!'],
    photo: { folder: '01-scvu-junior', placeholder: 'assets/gerard.jpg' } },
  { title: 'Senior Developer', place: 'SAF Computer Vision Unit', date: 'May 2024 – Jan 2025',
    text: 'Led a project team, developed computer vision models and deployed inference services with Docker. Built APIs with FastAPI and PostgreSQL and trained colleagues in Python and machine learning.',
    note: ['First time leading', 'a project team!!'],
    photo: { folder: '02-scvu-senior', placeholder: 'assets/images/leadership/display/IMG_1240.jpg' } },
  { tag: "I'm free", title: 'Sensors Department Intern', place: 'DSO National Laboratories', date: 'Feb – Jul 2025',
    text: 'Curated satellite imagery and built preprocessing pipelines for data from multiple sensors. Pretrained and fine-tuned Vision Transformers.',
    note: ['Made so many intern', 'friends and memories...'],
    photo: { folder: '03-dso', placeholder: 'assets/images/leadership/display/studio session dnd-294.jpg' } },
  { tag: 'University', title: 'Application Developer Intern', place: 'Accenture', date: 'May – Jul 2026',
    text: 'Supported AWS infrastructure and application deployments. Reduced Lambda execution latency by 50% by implementing Cognito token caching in Python.',
    note: ['First time working', 'on infrastructure!!'],
    photo: { folder: '04-accenture', placeholder: 'assets/images/leadership/display/649715404.jpg' } },
];

export const skillGroups = [
  { name: 'Languages', skills: [['Python', 60], ['Java', 15], ['SQL', 25]] },
  { name: 'Backend & databases', skills: [['FastAPI', 35], ['PostgreSQL', 45], ['Milvus', 20]] },
  { name: 'AI & computer vision', skills: [['PyTorch', 20], ['OpenCV', 35], ['RAG', 20], ['Embeddings', 25]] },
  { name: 'Infrastructure & tools', skills: [['AWS', 20], ['Docker', 40], ['Git', 40]] },
] as const;

export const bookPages = [
  { title: 'Hello, I’m Gerard.', heading: 'A curious mind. A practical streak.', text: 'I’m studying Computer Science at NUS, and working towards a career in AI and backend software development.', note: 'NUS · Computer Science · 2025–2029' },
  { title: 'Behind the code.', heading: 'Making ideas useful.', text: 'From computer vision work in the SAF to software development at DSO and Accenture, I enjoy turning complex problems into systems people can use.', note: 'Python · JavaScript · SQL · AI' },
  { title: 'Away from the desk.', heading: 'Better with a team.', text: 'Softball has been part of my life since school. Today, I’m a captain and coach at Temasek Hall, planning training and helping players find their footing.', note: 'Softball · Leadership · Community' },
];

export interface DynamicBubbleData {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  placement: 'left-top' | 'right-top' | 'left-bottom' | 'bottom-center' | 'top-center';
  icon?: 'sparkles' | 'quote' | 'coffee';
}

export const DEFAULT_BUBBLES: DynamicBubbleData[] = [
  {
    id: 'intro',
    tag: 'whoami',
    title: "Hello!! I'm Gerard!",
    subtitle: 'Always happy to talk systems, ideas, or even Softball',
    placement: 'left-top',
    icon: 'sparkles',
  },
  {
    id: 'drink',
    tag: 'My Go-To Fuel',
    title: 'Kopi C Peng Siu Dai',
    subtitle: 'Less sugar makes me feel less guilty...',
    placement: 'right-top',
    icon: 'coffee',
  },
  {
    id: 'quote',
    tag: 'Quote of the Day',
    title: 'First make it work.',
    subtitle: 'Then make it right, then TRY to make it fast',
    placement: 'left-bottom',
    icon: 'quote',
  },
];
