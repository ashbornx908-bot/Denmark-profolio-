export interface SkillNode {
  id: string;
  index: string;
  title: string;
  summary: string;
  tools: string[];
  metric: string;
  senseHeading: string;
  senseNote: string;
  // Normalized constellation coordinates (percent inside 1000x520 SVG web space)
  webX: number;
  webY: number;
}

export const HERO_ARTWORK_SRC =
  '/assets/aistudio/a573d0730cf99e3ab7c25d3ef1efcd97_230a0de1.jpg';

export const SPIDER_VIDEO_SRC =
  '/assets/aistudio/6471187b202fef78510ef15734492978_720w__1__6956f336.mp4';

export const SKILLS_CONSTELLATION: SkillNode[] = [
  {
    id: 'video-editing',
    index: '01',
    title: 'Video Editing',
    summary:
      'High-impact rhythmic cuts, speed-ramps, cinematic color grading, and theatrical trailer pacing built for maximum visual retention.',
    tools: ['Premiere Pro', 'DaVinci Resolve', 'After Effects'],
    metric: '120+ Cuts Shipped',
    senseHeading: 'Signature Rhythm',
    senseNote:
      'Frame-accurate beat syncing, custom sound risers, and theatrical color LUTs tuned for a crisp 24fps cinema feel.',
    webX: 180,
    webY: 130,
  },
  {
    id: 'graphic-design',
    index: '02',
    title: 'Graphic Design',
    summary:
      'Comic-noir poster art, expressive ink typography, halftone textures, and high-contrast visual identities that command attention.',
    tools: ['Photoshop', 'Illustrator', 'Figma'],
    metric: '45+ Brand Systems',
    senseHeading: 'Print-Plate Craft',
    senseNote:
      'Layered ink textures, Ben-Day halftone depth, and stark poster typography engineered to hold contrast at any scale.',
    webX: 500,
    webY: 95,
  },
  {
    id: 'ai-tools',
    index: '03',
    title: 'AI Tools',
    summary:
      'Generative visual pipelines, custom concept-art workflows, automated post-production acceleration, and rapid creative prototyping.',
    tools: ['Generative Video', 'ComfyUI Pipelines', 'LLM Workflows'],
    metric: '3.5x Concept Speed',
    senseHeading: 'Pipeline Edge',
    senseNote:
      'Custom look-dev setups and storyboard-to-motion pipelines that accelerate iteration without sacrificing artistic control.',
    webX: 820,
    webY: 130,
  },
  {
    id: 'web-development',
    index: '04',
    title: 'Web Development',
    summary:
      'Scroll-choreographed React & Framer Motion experiences, hardware-accelerated parallax scenes, and responsive 60fps web engineering.',
    tools: ['React', 'TypeScript', 'Framer Motion', 'Three.js'],
    metric: '60 fps Motion Craft',
    senseHeading: 'Motion Architecture',
    senseNote:
      'GPU-composited scroll choreography, responsive SVG web geometry, and zero-jank interactive physics built in React.',
    webX: 320,
    webY: 380,
  },
  {
    id: 'creative-direction',
    index: '05',
    title: 'Creative Direction',
    summary:
      'End-to-end narrative architecture uniting motion, sound design, editorial visuals, and interactive engineering into one cohesive universe.',
    tools: ['Storyboarding', 'Art Direction', 'Launch Strategy'],
    metric: '18M+ Total Reach',
    senseHeading: 'World-Building Focus',
    senseNote:
      'Unifying trailer pacing, graphic identity, sound cues, and interactive web scenes into one unmistakable narrative arc.',
    webX: 680,
    webY: 380,
  },
];
