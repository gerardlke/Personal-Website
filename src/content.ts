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

export interface Project {
  summary: string;
  name: string;
  type: string;
  date: string;
  description: string;
  details: string;
  tags: string[];
  className: string;
  // Local path under public/ (e.g. assets/projects/onion-demo.mp4) or an HTTPS video file.
  // Enables the card preview and the full Video tab; image stays as poster/fallback.
  videoUrl?: string;
  sandboxUrl?: string;
  id: string;
  repository: string;
  role: string;
  workflow: string[];
  image?: string;
  imageAlt?: string;
}

export const projects: Project[] = [
  {
    id: 'onion', summary: 'Turn study notes into a 3D concept map, then ask questions grounded in your materials.', name: 'Project Onion', type: 'Explore the connections in your notes', date: 'NUS Orbital · 2026',
    description: 'Turn study materials into an explorable 3D concept map. Inspect how ideas relate, then ask questions grounded in your own notes.',
    details: 'Built a pipeline for concept extraction and embeddings, with PCA-based dimensionality reduction for visualisation.',
    tags: ['FastAPI', 'React Three Fiber', 'pgvector', 'PCA'], className: 'onion',
    repository: 'https://github.com/gerardlke/Project-Onion', role: 'Semantic processing pipeline',
    workflow: ['Organise documents by topic', 'Extract concepts and classify relationships', 'Explore the 3D universe and ask grounded questions'],
    image: 'assets/projects/onion-architecture.png', imageAlt: 'Project Onion architecture diagram from the repository',
  },
  {
    id: 'veasna', summary: 'Connect clinic registration, screening and pharmacy through one shared local network, without internet.', name: 'Project Veasna', type: 'One clinic, connected locally', date: 'NUS · In progress',
    description: 'A patient-screening system for clinic teams, from registration and station queues to referrals and pharmacy. A host laptop serves staff devices over a shared router, without internet.',
    details: 'Working with medical students on health-screening software for underserved communities. The shared clinic system uses Express and PostgreSQL, with a Next.js interface and an optional Electron wrapper.',
    tags: ['Next.js', 'Express', 'PostgreSQL', 'Local network'], className: 'veasna',
    repository: 'https://github.com/ziheng119/veasna', role: 'Clinic software development',
    workflow: ['Register a patient', 'Route the visit through screening stations', 'Record consultation, referrals and prescriptions'],
  },
  {
    id: 'rag', summary: 'Explore document answers with visual context and inspect the sources behind each response.', name: 'Multimodal RAG', type: 'Answers with source context', date: 'NVIDIA × SMC · 2024', className: 'rag',
    description: 'A hackathon assistant combining document retrieval with visual context. The team explored vector and graph retrieval, with citations that let readers inspect the source behind an answer.',
    details: 'Full-stack development for the team’s RAG prototype. The repository documents modular Docker services, Milvus retrieval, NVIDIA NIM models and a vision-language component.',
    role: 'Full-stack developer', tags: ['Python', 'NVIDIA NIM', 'Milvus', 'Docker'], repository: 'https://github.com/cvu-opensource/Nvidia-RAG-Codefest-2024',
    workflow: ['Ask a document question', 'Retrieve supporting context', 'Inspect the response and source citation'],
    image: 'assets/projects/rag-response.jpg', imageAlt: 'RAG assistant response with source citation, from the team repository',
  },
  {
    id: 'geekedin', summary: 'Discover people, events and discussions through shared interests and graph-based recommendations.', name: 'GeekedIn', type: 'Find people through shared interests', date: 'HackOMania · 2025', className: 'geekedin',
    description: 'A community prototype connecting people, events and discussions through shared interests. Graph relationships and similarity search support event and profile discovery.',
    details: 'API management and UI development. The team combined a TypeScript frontend, FastAPI and Neo4j with a Chroma recommendation service.',
    role: 'API manager · UI', tags: ['TypeScript', 'FastAPI', 'Neo4j', 'Chroma'], repository: 'https://github.com/cvu-opensource/GeeksHacking-HackOMania2025',
    workflow: ['Choose interests', 'Discover relevant events and people', 'Explore forums and profiles'],
    image: 'assets/projects/geekedin-events.jpg', imageAlt: 'GeekedIn event discovery interface from the hackathon repository',
  },
  {
    id: 'highlieter', summary: 'Inspect how text is framed, then compare its claims with supporting sources.', name: 'High-Lie-ter', type: 'Look more closely at what you read', date: 'NTU Deep Learning Week · 2025', className: 'highlieter',
    description: 'A browser-extension prototype for inspecting selected text. It separates linguistic bias analysis from a retrieval-based comparison with other sources; its scores are model estimates, not verdicts.',
    details: 'Fine-tuning and APIs. The team explored contrastive pretraining, LoRA adaptation and a separate search-and-FAISS pipeline for comparing claims.',
    role: 'Fine-tuning · APIs', tags: ['LoRA', 'Self-supervised learning', 'FAISS', 'FastAPI'], repository: 'https://github.com/cvu-opensource/NTU-DLWeek2025',
    workflow: ['Select a passage', 'Inspect framing separately from claims', 'Review the model output and supporting sources'],
    image: 'assets/projects/high-lie-ter.png', imageAlt: 'High-Lie-ter highlighted text interface from the team repository',
  },
  {
    id: 'same', summary: 'Bring traffic cameras, incident context and AI-assisted planning into one expressway-monitoring prototype.', name: 'SAME', type: 'From traffic monitoring to planning', date: 'ITS × LTA Hackathon · 2025', className: 'same',
    description: 'Software Advisor for Monitoring of Expressways: a team prototype bringing camera views, traffic summaries and incident alerts into one interface, with an LLM debate tool for exploring planning ideas.',
    details: 'The repository combines computer-vision monitoring, an interactive camera map and a planning dialogue between creative and feasibility-focused models. Individual responsibilities are not listed in its README.',
    role: 'Team project', tags: ['Computer vision', 'Traffic maps', 'LLM debate'], repository: 'https://github.com/cvu-opensource/ITSSxLTA-Hackathon2025',
    workflow: ['Inspect a camera location', 'Review traffic and incident context', 'Compare a planning proposal with feasibility concerns'],
    image: 'assets/projects/same-map.png', imageAlt: 'SAME interactive traffic camera map from the hackathon repository',
  },
];

export const experience = [
  { title: 'Application Developer Intern', place: 'Accenture', date: 'May – Jul 2026', text: 'Supported AWS deployments and infrastructure. Implemented Cognito token caching in Python, cutting Lambda execution latency by 50%.' },
  { title: 'Sensors Department Intern', place: 'DSO National Laboratories', date: 'Feb – Jul 2025', text: 'Pretrained and fine-tuned Vision Transformers, curated satellite imagery, and built preprocessing pipelines for multi-sensor data.' },
  { title: 'Senior Developer', place: 'SAF Computer Vision Unit', date: 'May 2023 – Jan 2025', text: 'Developed computer vision models, deployed inference in Docker, built FastAPI and PostgreSQL services, and delivered Python and machine learning training.' },
];
