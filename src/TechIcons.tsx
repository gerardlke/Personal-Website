import type { ReactNode } from 'react';

/** Vibrant brand / neon hover accent color for each skill in the tech stack marquee. */
export function skillBrandColor(skill: string): string {
  const key = skill.toLowerCase();
  if (key.includes('fastapi')) return '#00b89c';
  if (key.includes('three') || key.includes('3d')) return '#0ea5e9';
  if (key.includes('pgvector') || key.includes('postgres')) return '#336791';
  if (key.includes('pca')) return '#9333ea';
  if (key.includes('next')) return '#0284c7';
  if (key.includes('express')) return '#d97706';
  if (key.includes('local network')) return '#10b981';
  if (key.includes('python')) return '#2b6cb0';
  if (key.includes('nvidia')) return '#76b900';
  if (key.includes('milvus')) return '#00a1ea';
  if (key.includes('faiss')) return '#2563eb';
  if (key.includes('chroma')) return '#e11d74';
  if (key.includes('docker')) return '#0db7ed';
  if (key.includes('typescript')) return '#3178c6';
  if (key.includes('neo4j')) return '#008cc1';
  if (key.includes('lora') || key.includes('self-supervised')) return '#8b5cf6';
  if (key.includes('computer vision')) return '#0d9488';
  if (key.includes('traffic')) return '#ea580c';
  if (key.includes('llm') || key.includes('debate')) return '#7c3aed';
  return '#16a34a';
}

/** Crisp monochrome geometric SVG marks for each technology in the project showcase marquee. */
export function TechSkillIcon({ skill }: { skill: string }): ReactNode {
  const key = skill.toLowerCase();
  const base = {
    width: 20,
    height: 20,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.65,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
  };

  if (key.includes('fastapi')) {
    return (
      <svg {...base}>
        <circle cx="12" cy="12" r="9.5" />
        <path d="M13 6.5L8.5 13h4l-1.5 4.5L15.5 11h-4L13 6.5Z" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (key.includes('three') || key.includes('3d')) {
    return (
      <svg {...base}>
        <polygon points="12 3 21 8 21 16 12 21 3 16 3 8 12 3" />
        <path d="M12 12L21 8M12 12L3 8M12 12v9" />
      </svg>
    );
  }
  if (key.includes('pgvector') || key.includes('postgres')) {
    return (
      <svg {...base}>
        <ellipse cx="12" cy="6" rx="8" ry="3.2" />
        <path d="M4 6v12c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V6" />
        <path d="M4 12c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2" />
      </svg>
    );
  }
  if (key.includes('pca')) {
    return (
      <svg {...base}>
        <path d="M4 19L20 5" />
        <path d="M4 5v14h16" strokeOpacity="0.45" />
        <circle cx="8" cy="15.5" r="1.5" fill="currentColor" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" />
        <circle cx="16.5" cy="8" r="1.5" fill="currentColor" />
      </svg>
    );
  }
  if (key.includes('next')) {
    return (
      <svg {...base}>
        <circle cx="12" cy="12" r="9.5" />
        <path d="M8.5 16V8l8.2 10.6" />
        <path d="M15.5 8v5.2" />
      </svg>
    );
  }
  if (key.includes('express')) {
    return (
      <svg {...base}>
        <path d="M4 8.5h7M4 12h6M4 15.5h7" />
        <path d="M14 9l6 6M20 9l-6 6" />
      </svg>
    );
  }
  if (key.includes('local network')) {
    return (
      <svg {...base}>
        <rect x="4" y="14" width="16" height="5" rx="1.5" />
        <path d="M8.5 10.5a5 5 0 0 1 7 0M6 8a8.5 8.5 0 0 1 12 0" />
        <circle cx="8" cy="16.5" r="0.8" fill="currentColor" />
        <circle cx="11" cy="16.5" r="0.8" fill="currentColor" />
      </svg>
    );
  }
  if (key.includes('python')) {
    return (
      <svg {...base}>
        <path d="M8 7.5C8 5.6 9.5 4 12 4s4 1.4 4 3.5V11H9.5C7 11 5 12.6 5 15s2 4 4.5 4" />
        <path d="M16 16.5c0 1.9-1.5 3.5-4 3.5s-4-1.4-4-3.5V13h6.5c2.5 0 4.5-1.6 4.5-4s-2-4-4.5-4" />
        <circle cx="10.2" cy="7.2" r="0.8" fill="currentColor" />
        <circle cx="13.8" cy="16.8" r="0.8" fill="currentColor" />
      </svg>
    );
  }
  if (key.includes('nvidia')) {
    return (
      <svg {...base}>
        <path d="M3.5 12c2.2-4.2 5.4-6.5 9.5-6.5 4.2 0 7.2 2.4 7.5 6.5-.3 4.1-3.3 6.5-7.5 6.5-4.1 0-7.3-2.3-9.5-6.5Z" />
        <circle cx="12.5" cy="12" r="3" />
      </svg>
    );
  }
  if (key.includes('milvus') || key.includes('faiss') || key.includes('chroma')) {
    return (
      <svg {...base}>
        <circle cx="7" cy="7" r="2.2" />
        <circle cx="17" cy="7" r="2.2" />
        <circle cx="12" cy="17" r="2.2" />
        <path d="M9 8.2L11 15M15 8.2L13 15M9.2 7h5.6" />
      </svg>
    );
  }
  if (key.includes('docker')) {
    return (
      <svg {...base}>
        <rect x="6" y="7" width="3.5" height="3.5" rx="0.5" />
        <rect x="10.2" y="7" width="3.5" height="3.5" rx="0.5" />
        <rect x="14.4" y="7" width="3.5" height="3.5" rx="0.5" />
        <rect x="10.2" y="3" width="3.5" height="3.5" rx="0.5" />
        <path d="M3.5 13h17c-.5 4-3.5 6.5-8.5 6.5S4 17 3.5 13Z" />
      </svg>
    );
  }
  if (key.includes('typescript')) {
    return (
      <svg {...base}>
        <rect x="3.5" y="3.5" width="17" height="17" rx="2.5" />
        <path d="M7.5 10.5h5M10 10.5v6M17 11.2c-.5-.5-1.2-.8-2-.8-1.1 0-1.8.6-1.8 1.4 0 2 3.8 1.2 3.8 3.4 0 1-.8 1.6-2 1.6-1 0-1.8-.4-2.2-1" />
      </svg>
    );
  }
  if (key.includes('neo4j')) {
    return (
      <svg {...base}>
        <circle cx="12" cy="12" r="3" />
        <circle cx="5.5" cy="6.5" r="1.8" />
        <circle cx="18.5" cy="7.5" r="1.8" />
        <circle cx="6.5" cy="18" r="1.8" />
        <circle cx="18" cy="17.5" r="1.8" />
        <path d="M9.8 10L7 7.8M14.5 10.3L17 8.7M9.9 14.1L7.8 16.5M14.4 13.8L16.7 16.1" />
      </svg>
    );
  }
  if (key.includes('lora') || key.includes('self-supervised')) {
    return (
      <svg {...base}>
        <path d="M5 7h4v10H5zM15 7h4v10h-4z" />
        <path d="M9 10h6M9 14h6" />
      </svg>
    );
  }
  if (key.includes('computer vision')) {
    return (
      <svg {...base}>
        <path d="M3 8V5a2 2 0 0 1 2-2h3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M21 16v3a2 2 0 0 1-2 2h-3" />
        <circle cx="12" cy="12" r="3.2" />
      </svg>
    );
  }
  if (key.includes('traffic')) {
    return (
      <svg {...base}>
        <path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2V6Z" />
        <path d="M9 4v14M15 6v14" />
      </svg>
    );
  }
  if (key.includes('llm') || key.includes('debate')) {
    return (
      <svg {...base}>
        <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h7A2.5 2.5 0 0 1 16 6.5v4A2.5 2.5 0 0 1 13.5 13H9l-3.5 2.5V13A2.5 2.5 0 0 1 4 10.5v-4Z" />
        <path d="M16 9h1.5A2.5 2.5 0 0 1 20 11.5v4a2.5 2.5 0 0 1-2.5 2.5H16v2l-3-2h-2.5" />
      </svg>
    );
  }
  return (
    <svg {...base}>
      <circle cx="12" cy="12" r="7" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}
