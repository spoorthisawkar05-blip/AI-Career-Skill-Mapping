/* Questionnaire Definitions & Form Options */

export const EDUCATION_LEVELS = [
  'B.Tech / B.E.',
  'BCA / B.Sc',
  'MCA / M.Tech',
  'Diploma',
  'Undergraduate',
  'Postgraduate',
  'Bootcamp / Self-Taught'
];

export const GRADUATION_YEARS = [
  '2025',
  '2026',
  '2027',
  '2028',
  '2029',
  '2030'
];

export const EXPERIENCE_LEVELS = [
  'Beginner (Learning Foundations)',
  'Intermediate (Built Academic Projects)',
  'Project-Ready (Internship / Hackathon Experience)'
];

export const PLACEMENT_PRIORITIES = [
  'Campus Placements (LAKSHYA)',
  'Summer Internship',
  'DSA & Coding Rounds',
  'System Design & Projects',
  'Resume & Portfolio Polish',
  'Mock HR & Technical Interviews'
];

export const STUDY_FIELDS = [
  'Computer Science / IT',
  'Engineering',
  'Business / Commerce',
  'Science',
  'Arts / Humanities',
  'Other'
];

export const PREFERRED_DOMAINS = [
  'Still Exploring',
  'Software & Cloud',
  'Data & AI',
  'UI/UX & Product',
  'Security & Systems'
];

export const WEEKLY_HOUR_OPTIONS = [
  { value: 3, label: '1–3 hours / week (Light pace)' },
  { value: 5, label: '4–6 hours / week (Steady pace)' },
  { value: 8, label: '7–10 hours / week (Focused pace)' },
  { value: 12, label: '10+ hours / week (Accelerated)' }
];

export const LEARNING_STYLES = [
  'Project-first (build & learn)',
  'Structured courses & videos',
  'Documentation & deep reading',
  'Visual & guided notebooks',
  'Critique, prototypes & case studies'
];

export const WORK_STYLE_QUESTIONS = [
  {
    key: 'analytical',
    prompt: 'I enjoy breaking down complex logic, numbers, or root causes step by step.',
    lowLabel: 'Prefer intuitive',
    highLabel: 'Highly analytical'
  },
  {
    key: 'creative',
    prompt: 'I feel energized when designing visuals, crafting user experiences, or inventing fresh ideas.',
    lowLabel: 'Prefer structured rules',
    highLabel: 'Highly creative'
  },
  {
    key: 'collaboration',
    prompt: 'I do my best work when coordinating closely with teammates, users, or cross-functional peers.',
    lowLabel: 'Prefer solo deep work',
    highLabel: 'Love team collaboration'
  },
  {
    key: 'systemsFocus',
    prompt: 'I am drawn to behind-the-scenes architecture, reliability, security, or infrastructure.',
    lowLabel: 'Prefer surface/story',
    highLabel: 'Love deep systems'
  },
  {
    key: 'handsOn',
    prompt: 'I learn fastest by building prototypes, writing code, or experimenting directly rather than only reading.',
    lowLabel: 'Prefer theory first',
    highLabel: 'Hands-on builder'
  }
];
