/* Skills, Interests & Illustrative Demo Personas */

export const SKILL_CATEGORIES = [
  'All',
  'Programming & Web',
  'Data & AI',
  'Design & Product',
  'Cloud & DevOps',
  'Cybersecurity',
  'Core & Soft Skills'
];

export const SKILL_CATALOG = [
  // Programming & Web
  { id: 'html-css', name: 'HTML & CSS', category: 'Programming & Web' },
  { id: 'javascript', name: 'JavaScript (ES6+)', category: 'Programming & Web' },
  { id: 'python', name: 'Python', category: 'Programming & Web' },
  { id: 'java', name: 'Java / OOP', category: 'Programming & Web' },
  { id: 'apis-rest', name: 'REST APIs & Backend', category: 'Programming & Web' },
  { id: 'databases-sql', name: 'SQL & Databases', category: 'Programming & Web' },
  { id: 'git', name: 'Git & Version Control', category: 'Programming & Web' },
  { id: 'testing', name: 'Testing & Debugging', category: 'Programming & Web' },

  // Data & AI
  { id: 'statistics', name: 'Statistics & Probability', category: 'Data & AI' },
  { id: 'data-viz', name: 'Data Visualization', category: 'Data & AI' },
  { id: 'pandas-numpy', name: 'Data Wrangling (Pandas)', category: 'Data & AI' },
  { id: 'ml-basics', name: 'Machine Learning', category: 'Data & AI' },
  { id: 'prompt-llm', name: 'LLM & Prompt Engineering', category: 'Data & AI' },
  { id: 'spreadsheets', name: 'Excel / Spreadsheets', category: 'Data & AI' },

  // Design & Product
  { id: 'ui-design', name: 'UI Visual Design', category: 'Design & Product' },
  { id: 'ux-research', name: 'User Research & Testing', category: 'Design & Product' },
  { id: 'wireframing', name: 'Wireframing & Prototyping', category: 'Design & Product' },
  { id: 'accessibility', name: 'Web Accessibility (a11y)', category: 'Design & Product' },
  { id: 'product-thinking', name: 'Product Strategy', category: 'Design & Product' },
  { id: 'agile-scrum', name: 'Agile & Roadmapping', category: 'Design & Product' },

  // Cloud & DevOps
  { id: 'linux', name: 'Linux & Shell Scripting', category: 'Cloud & DevOps' },
  { id: 'docker', name: 'Docker & Containers', category: 'Cloud & DevOps' },
  { id: 'cloud-foundations', name: 'Cloud Platforms (AWS/GCP)', category: 'Cloud & DevOps' },
  { id: 'ci-cd', name: 'CI/CD Pipelines', category: 'Cloud & DevOps' },
  { id: 'monitoring', name: 'System Monitoring & Logs', category: 'Cloud & DevOps' },

  // Cybersecurity
  { id: 'networking', name: 'Computer Networks (TCP/IP)', category: 'Cybersecurity' },
  { id: 'security-basics', name: 'Security Fundamentals', category: 'Cybersecurity' },
  { id: 'threat-analysis', name: 'Threat & Log Analysis', category: 'Cybersecurity' },
  { id: 'appsec', name: 'Application Security (OWASP)', category: 'Cybersecurity' },

  // Core & Soft Skills
  { id: 'problem-solving', name: 'Problem Solving & DSA', category: 'Core & Soft Skills' },
  { id: 'communication', name: 'Communication & Storytelling', category: 'Core & Soft Skills' },
  { id: 'system-design', name: 'Architecture & System Design', category: 'Core & Soft Skills' }
];

export const INTEREST_CATALOG = [
  { id: 'building-apps', label: 'Building Apps & Software', icon: '💻' },
  { id: 'data-ai', label: 'AI, ML & Data Insights', icon: '🤖' },
  { id: 'design-ux', label: 'Visual Design & UX', icon: '🎨' },
  { id: 'security', label: 'Cybersecurity & Defense', icon: '🛡️' },
  { id: 'cloud-infra', label: 'Cloud & Infrastructure', icon: '☁️' },
  { id: 'product-leadership', label: 'Product Strategy & Leadership', icon: '📦' },
  { id: 'research', label: 'Research & Analytical Puzzles', icon: '🔎' },
  { id: 'automation', label: 'Automation & Developer Tools', icon: '⚙️' }
];

export const DEMO_PERSONAS = [
  {
    id: 'persona-cs',
    badge: 'Demo Persona · CS Undergrad',
    profile: {
      fullName: 'Aarav Sharma',
      email: 'aarav.demo@farms-ignitron.edu',
      phone: '+91 90000 10001',
      institution: 'National Institute of Engineering',
      education: 'Undergraduate',
      fieldStudy: 'Computer Science / IT',
      yearTerm: '3rd Year · Sem 5',
      preferredDomain: 'Software & Cloud',
      weeklyHours: 8,
      learningStyle: 'Project-first (build & learn)',
      githubUrl: 'https://github.com/aarav-demo',
      linkedinUrl: 'https://linkedin.com/in/aarav-demo',
      bio: 'Enjoy building interactive web tools and curious about scalable backend & AI integrations.'
    },
    interests: ['building-apps', 'automation', 'cloud-infra'],
    skills: {
      'html-css': 82,
      'javascript': 76,
      'python': 68,
      'git': 74,
      'apis-rest': 55,
      'databases-sql': 52,
      'problem-solving': 70,
      'docker': 35,
      'communication': 65
    },
    workStyle: {
      analytical: 4,
      creative: 4,
      collaboration: 4,
      systemsFocus: 4,
      handsOn: 5
    },
    targetCareerId: 'fullstack-dev',
    compareCareerIds: ['fullstack-dev', 'ai-app-engineer', 'cloud-devops'],
    completedMilestones: ['fs-m1', 'fs-m2'],
    studyLogs: [
      { id: 'log-1', date: '2026-11-28', topic: 'REST API Error Handling & Validation', hours: 2.5, skillId: 'apis-rest' },
      { id: 'log-2', date: '2026-11-30', topic: 'SQL Joins & Indexing Practice', hours: 2.0, skillId: 'databases-sql' },
      { id: 'log-3', date: '2026-12-02', topic: 'Docker Compose Local Dev Setup', hours: 1.5, skillId: 'docker' }
    ]
  },
  {
    id: 'persona-data',
    badge: 'Demo Persona · Data Explorer',
    profile: {
      fullName: 'Meera Nair',
      email: 'meera.demo@farms-ignitron.edu',
      phone: '+91 90000 10002',
      institution: 'IGNITRON Tech University',
      education: 'Undergraduate',
      fieldStudy: 'Science',
      yearTerm: '2nd Year · Sem 4',
      preferredDomain: 'Data & AI',
      weeklyHours: 6,
      learningStyle: 'Visual & guided notebooks',
      githubUrl: 'https://github.com/meera-demo',
      linkedinUrl: 'https://linkedin.com/in/meera-demo',
      bio: 'Passionate about finding meaningful patterns in datasets and building interpretable ML workflows.'
    },
    interests: ['data-ai', 'research', 'product-leadership'],
    skills: {
      'python': 74,
      'statistics': 72,
      'pandas-numpy': 66,
      'data-viz': 70,
      'spreadsheets': 80,
      'databases-sql': 58,
      'ml-basics': 45,
      'communication': 75
    },
    workStyle: {
      analytical: 5,
      creative: 3,
      collaboration: 4,
      systemsFocus: 3,
      handsOn: 4
    },
    targetCareerId: 'data-scientist',
    compareCareerIds: ['data-scientist', 'data-analyst', 'ai-app-engineer'],
    completedMilestones: ['ds-m1'],
    studyLogs: [
      { id: 'log-4', date: '2026-11-29', topic: 'Exploratory Data Analysis with Pandas', hours: 2.0, skillId: 'pandas-numpy' },
      { id: 'log-5', date: '2026-12-01', topic: 'Cross-Validation & Regression Metrics', hours: 2.5, skillId: 'ml-basics' }
    ]
  },
  {
    id: 'persona-design',
    badge: 'Demo Persona · Design & Frontend',
    profile: {
      fullName: 'Rohan Kulkarni',
      email: 'rohan.demo@farms-ignitron.edu',
      phone: '+91 90000 10003',
      institution: 'School of Digital Design',
      education: 'Diploma',
      fieldStudy: 'Arts / Humanities',
      yearTerm: 'Final Year',
      preferredDomain: 'UI/UX & Product',
      weeklyHours: 10,
      learningStyle: 'Critique, prototypes & case studies',
      githubUrl: '',
      linkedinUrl: 'https://linkedin.com/in/rohan-demo',
      bio: 'Focused on accessible interfaces, human-centered flows, and turning prototypes into crisp frontend code.'
    },
    interests: ['design-ux', 'building-apps', 'product-leadership'],
    skills: {
      'ui-design': 84,
      'wireframing': 80,
      'ux-research': 68,
      'html-css': 72,
      'accessibility': 60,
      'javascript': 42,
      'communication': 78,
      'product-thinking': 64
    },
    workStyle: {
      analytical: 3,
      creative: 5,
      collaboration: 5,
      systemsFocus: 2,
      handsOn: 4
    },
    targetCareerId: 'uiux-designer',
    compareCareerIds: ['uiux-designer', 'fullstack-dev', 'product-manager'],
    completedMilestones: ['ux-m1', 'ux-m2'],
    studyLogs: [
      { id: 'log-6', date: '2026-12-01', topic: 'WCAG Contrast & Keyboard Navigation Audit', hours: 3.0, skillId: 'accessibility' }
    ]
  }
];
