/* Career Catalog — Illustrative Demo Role Profiles & Roadmap Templates */

export const CAREER_CATALOG = [
  {
    id: 'fullstack-dev',
    title: 'Full-Stack Software Engineer',
    icon: '💻',
    domain: 'Software & Cloud',
    tagline: 'Design and build complete web applications from UI to APIs and databases.',
    summary: 'Combines frontend craftsmanship with backend services, data modeling, and automated testing to ship end-to-end digital products.',
    illustrativeOutlook: 'High Student Demand (Demo Tier)',
    recommendedFields: ['Computer Science / IT', 'Engineering'],
    interests: ['building-apps', 'automation', 'cloud-infra'],
    workStyleTarget: { analytical: 4, creative: 4, collaboration: 4, systemsFocus: 4, handsOn: 5 },
    responsibilities: [
      'Build responsive, accessible user interfaces and modular client logic',
      'Design RESTful APIs, database schemas, and authentication flows',
      'Write automated tests, review code, and deploy reliable releases'
    ],
    requiredSkills: [
      { skillId: 'html-css', name: 'HTML & CSS', targetLevel: 80, weight: 2, priority: 'core' },
      { skillId: 'javascript', name: 'JavaScript (ES6+)', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'apis-rest', name: 'REST APIs & Backend', targetLevel: 80, weight: 3, priority: 'core' },
      { skillId: 'databases-sql', name: 'SQL & Databases', targetLevel: 75, weight: 2, priority: 'important' },
      { skillId: 'git', name: 'Git & Version Control', targetLevel: 75, weight: 2, priority: 'important' },
      { skillId: 'testing', name: 'Testing & Debugging', targetLevel: 70, weight: 2, priority: 'important' },
      { skillId: 'docker', name: 'Docker & Containers', targetLevel: 60, weight: 1, priority: 'nice' }
    ],
    roadmapTemplates: [
      {
        id: 'fs-m1', phase: 'Phase 1 · Foundations', title: 'Semantic HTML, Modern CSS & Responsive Layout',
        skillId: 'html-css', hours: 10, resourceType: 'Interactive Guide + Layout Lab',
        description: 'Master Grid, Flexbox, accessible forms, and responsive breakpoints.'
      },
      {
        id: 'fs-m2', phase: 'Phase 1 · Foundations', title: 'Modular JavaScript & Async State Management',
        skillId: 'javascript', hours: 14, resourceType: 'Code Exercises',
        description: 'Build clean ES modules, fetch workflows, and DOM state patterns.'
      },
      {
        id: 'fs-m3', phase: 'Phase 2 · Core Stack', title: 'REST API Design & SQL Data Modeling',
        skillId: 'apis-rest', hours: 16, resourceType: 'Backend Mini-Service',
        description: 'Create validated CRUD endpoints backed by normalized relational tables.'
      },
      {
        id: 'fs-m4', phase: 'Phase 2 · Core Stack', title: 'Database Queries, Indexing & Persistence',
        skillId: 'databases-sql', hours: 12, resourceType: 'SQL Practice Lab',
        description: 'Write joins, aggregations, and safe parameterized queries.'
      },
      {
        id: 'fs-m5', phase: 'Phase 3 · Applied Capstone', title: 'Automated Testing & Containerized Deployment',
        skillId: 'testing', hours: 12, resourceType: 'Capstone Project',
        description: 'Add integration tests, Dockerize your app, and publish a live demo.'
      },
      {
        id: 'fs-m6', phase: 'Phase 4 · Readiness', title: 'Git Collaboration Workflow & System Walkthrough',
        skillId: 'git', hours: 8, resourceType: 'Portfolio Review',
        description: 'Document architecture decisions, PR hygiene, and technical case study.'
      }
    ]
  },
  {
    id: 'ai-app-engineer',
    title: 'AI Application Engineer',
    icon: '⚡',
    domain: 'Data & AI',
    tagline: 'Integrate machine learning and LLM capabilities into reliable user-facing products.',
    summary: 'Bridges software engineering and applied AI—connecting prompts, evaluation pipelines, APIs, and clean interfaces.',
    illustrativeOutlook: 'Rapidly Emerging (Demo Tier)',
    recommendedFields: ['Computer Science / IT', 'Engineering', 'Science'],
    interests: ['data-ai', 'building-apps', 'automation'],
    workStyleTarget: { analytical: 4, creative: 4, collaboration: 4, systemsFocus: 4, handsOn: 5 },
    responsibilities: [
      'Design structured LLM prompts, retrieval workflows, and fallback logic',
      'Build Python/JS backend services and evaluation test harnesses',
      'Monitor latency, accuracy, and safety guardrails in production demos'
    ],
    requiredSkills: [
      { skillId: 'python', name: 'Python', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'prompt-llm', name: 'LLM & Prompt Engineering', targetLevel: 80, weight: 3, priority: 'core' },
      { skillId: 'apis-rest', name: 'REST APIs & Backend', targetLevel: 78, weight: 3, priority: 'core' },
      { skillId: 'javascript', name: 'JavaScript (ES6+)', targetLevel: 72, weight: 2, priority: 'important' },
      { skillId: 'ml-basics', name: 'Machine Learning', targetLevel: 68, weight: 2, priority: 'important' },
      { skillId: 'testing', name: 'Testing & Debugging', targetLevel: 70, weight: 2, priority: 'important' },
      { skillId: 'git', name: 'Git & Version Control', targetLevel: 75, weight: 1, priority: 'nice' }
    ],
    roadmapTemplates: [
      {
        id: 'ai-m1', phase: 'Phase 1 · Foundations', title: 'Python Data Structures & Async HTTP Clients',
        skillId: 'python', hours: 12, resourceType: 'Coding Track',
        description: 'Strengthen Python typing, virtual environments, and API calls.'
      },
      {
        id: 'ai-m2', phase: 'Phase 2 · Core Stack', title: 'Structured Prompting & Evaluation Harnesses',
        skillId: 'prompt-llm', hours: 14, resourceType: 'Applied Lab',
        description: 'Design JSON-schema outputs, few-shot prompts, and automated eval checks.'
      },
      {
        id: 'ai-m3', phase: 'Phase 2 · Core Stack', title: 'Inference Service API & Frontend Streaming UI',
        skillId: 'apis-rest', hours: 14, resourceType: 'Full-Stack Build',
        description: 'Expose AI scoring endpoints cleanly with validation and fallback handling.'
      },
      {
        id: 'ai-m4', phase: 'Phase 3 · Applied Capstone', title: 'Embeddings, Similarity Search & ML Scoring',
        skillId: 'ml-basics', hours: 16, resourceType: 'Capstone Project',
        description: 'Combine vector similarity with transparent feature weighting.'
      },
      {
        id: 'ai-m5', phase: 'Phase 4 · Readiness', title: 'Regression Testing & Responsible AI Checklist',
        skillId: 'testing', hours: 8, resourceType: 'Quality Audit',
        description: 'Verify edge cases, bias checks, and clear user-facing explainability.'
      }
    ]
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist / ML Explorer',
    icon: '🤖',
    domain: 'Data & AI',
    tagline: 'Model complex patterns, run experiments, and build predictive intelligence.',
    summary: 'Uses statistical reasoning, feature engineering, and machine learning algorithms to answer high-impact questions from raw data.',
    illustrativeOutlook: 'High Student Demand (Demo Tier)',
    recommendedFields: ['Computer Science / IT', 'Science', 'Engineering'],
    interests: ['data-ai', 'research', 'automation'],
    workStyleTarget: { analytical: 5, creative: 3, collaboration: 3, systemsFocus: 4, handsOn: 4 },
    responsibilities: [
      'Clean, explore, and engineer features from messy multi-source datasets',
      'Train, validate, and tune supervised and unsupervised ML models',
      'Communicate model trade-offs and limitations clearly to stakeholders'
    ],
    requiredSkills: [
      { skillId: 'python', name: 'Python', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'statistics', name: 'Statistics & Probability', targetLevel: 82, weight: 3, priority: 'core' },
      { skillId: 'pandas-numpy', name: 'Data Wrangling (Pandas)', targetLevel: 82, weight: 3, priority: 'core' },
      { skillId: 'ml-basics', name: 'Machine Learning', targetLevel: 80, weight: 3, priority: 'core' },
      { skillId: 'data-viz', name: 'Data Visualization', targetLevel: 72, weight: 2, priority: 'important' },
      { skillId: 'databases-sql', name: 'SQL & Databases', targetLevel: 72, weight: 2, priority: 'important' },
      { skillId: 'communication', name: 'Communication & Storytelling', targetLevel: 68, weight: 1, priority: 'nice' }
    ],
    roadmapTemplates: [
      {
        id: 'ds-m1', phase: 'Phase 1 · Foundations', title: 'Probability, Distributions & Hypothesis Testing',
        skillId: 'statistics', hours: 14, resourceType: 'Concept + Workbook',
        description: 'Build intuition for variance, confidence intervals, and A/B testing.'
      },
      {
        id: 'ds-m2', phase: 'Phase 1 · Foundations', title: 'Data Cleaning & Feature Pipelines with Pandas',
        skillId: 'pandas-numpy', hours: 12, resourceType: 'Notebook Lab',
        description: 'Handle missing values, joins, groupbys, and reproducible transforms.'
      },
      {
        id: 'ds-m3', phase: 'Phase 2 · Core Stack', title: 'SQL Analytical Queries & Window Functions',
        skillId: 'databases-sql', hours: 10, resourceType: 'Query Drills',
        description: 'Extract clean training cohorts directly from relational data.'
      },
      {
        id: 'ds-m4', phase: 'Phase 2 · Core Stack', title: 'Supervised Learning, Validation & Error Analysis',
        skillId: 'ml-basics', hours: 18, resourceType: 'Model Workshop',
        description: 'Compare baselines, tree ensembles, and cross-validation metrics.'
      },
      {
        id: 'ds-m5', phase: 'Phase 3 · Applied Capstone', title: 'End-to-End Predictive Case Study & Visual Story',
        skillId: 'data-viz', hours: 14, resourceType: 'Capstone Notebook',
        description: 'Publish a reproducible experiment with clear charts and takeaway notes.'
      }
    ]
  },
  {
    id: 'data-analyst',
    title: 'Data & Business Intelligence Analyst',
    icon: '📊',
    domain: 'Data & AI',
    tagline: 'Transform raw operational data into clear dashboards and actionable decisions.',
    summary: 'Focuses on SQL querying, KPI design, visual storytelling, and partnering with product or business teams to measure impact.',
    illustrativeOutlook: 'Steady Entry Track (Demo Tier)',
    recommendedFields: ['Business / Commerce', 'Science', 'Computer Science / IT'],
    interests: ['data-ai', 'research', 'product-leadership'],
    workStyleTarget: { analytical: 5, creative: 3, collaboration: 5, systemsFocus: 3, handsOn: 4 },
    responsibilities: [
      'Write clean SQL and spreadsheet models to track key performance metrics',
      'Build intuitive dashboards and executive visual summaries',
      'Investigate anomalies and recommend data-backed process improvements'
    ],
    requiredSkills: [
      { skillId: 'databases-sql', name: 'SQL & Databases', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'spreadsheets', name: 'Excel / Spreadsheets', targetLevel: 82, weight: 3, priority: 'core' },
      { skillId: 'data-viz', name: 'Data Visualization', targetLevel: 82, weight: 3, priority: 'core' },
      { skillId: 'statistics', name: 'Statistics & Probability', targetLevel: 72, weight: 2, priority: 'important' },
      { skillId: 'communication', name: 'Communication & Storytelling', targetLevel: 80, weight: 2, priority: 'important' },
      { skillId: 'python', name: 'Python', targetLevel: 60, weight: 1, priority: 'nice' }
    ],
    roadmapTemplates: [
      {
        id: 'da-m1', phase: 'Phase 1 · Foundations', title: 'Spreadsheet Modeling, Pivot Tables & Lookups',
        skillId: 'spreadsheets', hours: 10, resourceType: 'Hands-on Sheet',
        description: 'Build clean summary models and automated KPI trackers.'
      },
      {
        id: 'da-m2', phase: 'Phase 2 · Core Stack', title: 'SQL Joins, CTEs & Cohort Analysis',
        skillId: 'databases-sql', hours: 14, resourceType: 'SQL Challenge Set',
        description: 'Answer real product funnel and retention questions using SQL.'
      },
      {
        id: 'da-m3', phase: 'Phase 2 · Core Stack', title: 'Chart Selection & Visual Dashboard Design',
        skillId: 'data-viz', hours: 12, resourceType: 'Dashboard Build',
        description: 'Eliminate chart clutter and highlight decision-driving trends.'
      },
      {
        id: 'da-m4', phase: 'Phase 3 · Applied Capstone', title: 'Executive Insight Memo & Metric Storytelling',
        skillId: 'communication', hours: 10, resourceType: 'Case Study',
        description: 'Present findings concisely with clear recommendations and caveats.'
      }
    ]
  },
  {
    id: 'uiux-designer',
    title: 'UI/UX Product Designer',
    icon: '🎨',
    domain: 'UI/UX & Product',
    tagline: 'Craft intuitive, accessible interfaces grounded in real user research.',
    summary: 'Shapes how students and users experience software—from discovery interviews and user flows to high-fidelity design systems.',
    illustrativeOutlook: 'Consistent Demand (Demo Tier)',
    recommendedFields: ['Arts / Humanities', 'Computer Science / IT', 'Business / Commerce'],
    interests: ['design-ux', 'product-leadership', 'building-apps'],
    workStyleTarget: { analytical: 3, creative: 5, collaboration: 5, systemsFocus: 3, handsOn: 4 },
    responsibilities: [
      'Conduct user interviews, usability tests, and journey mapping',
      'Create wireframes, interactive prototypes, and reusable component systems',
      'Collaborate with engineers to preserve accessibility and visual polish'
    ],
    requiredSkills: [
      { skillId: 'ui-design', name: 'UI Visual Design', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'wireframing', name: 'Wireframing & Prototyping', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'ux-research', name: 'User Research & Testing', targetLevel: 80, weight: 3, priority: 'core' },
      { skillId: 'accessibility', name: 'Web Accessibility (a11y)', targetLevel: 76, weight: 2, priority: 'important' },
      { skillId: 'communication', name: 'Communication & Storytelling', targetLevel: 78, weight: 2, priority: 'important' },
      { skillId: 'html-css', name: 'HTML & CSS', targetLevel: 65, weight: 1, priority: 'nice' },
      { skillId: 'product-thinking', name: 'Product Strategy', targetLevel: 68, weight: 2, priority: 'important' }
    ],
    roadmapTemplates: [
      {
        id: 'ux-m1', phase: 'Phase 1 · Foundations', title: 'Typography, Hierarchy & Spacing Systems',
        skillId: 'ui-design', hours: 12, resourceType: 'Visual Critique Lab',
        description: 'Master contrast, grid alignment, and clean component states.'
      },
      {
        id: 'ux-m2', phase: 'Phase 1 · Foundations', title: 'User Flows & Clickable Low-Fi Prototypes',
        skillId: 'wireframing', hours: 12, resourceType: 'Prototype Sprint',
        description: 'Map edge cases, empty states, and error recovery journeys.'
      },
      {
        id: 'ux-m3', phase: 'Phase 2 · Core Stack', title: 'Moderated Usability Testing & Synthesis',
        skillId: 'ux-research', hours: 12, resourceType: 'Field Study',
        description: 'Test prototypes with 5 users and turn observations into fixes.'
      },
      {
        id: 'ux-m4', phase: 'Phase 2 · Core Stack', title: 'Accessible Components & Design-to-CSS Handoff',
        skillId: 'accessibility', hours: 10, resourceType: 'Audit Checklist',
        description: 'Verify WCAG contrast, focus order, and semantic labels.'
      },
      {
        id: 'ux-m5', phase: 'Phase 3 · Applied Capstone', title: 'End-to-End Product Redesign Case Study',
        skillId: 'product-thinking', hours: 16, resourceType: 'Portfolio Case Study',
        description: 'Document problem framing, iterations, and measurable usability gains.'
      }
    ]
  },
  {
    id: 'cybersecurity-analyst',
    title: 'Cybersecurity Analyst',
    icon: '🛡️',
    domain: 'Security & Systems',
    tagline: 'Protect systems, investigate threats, and harden modern applications.',
    summary: 'Monitors network traffic and security logs, assesses application vulnerabilities, and guides teams on defensive best practices.',
    illustrativeOutlook: 'Critical Growth Area (Demo Tier)',
    recommendedFields: ['Computer Science / IT', 'Engineering'],
    interests: ['security', 'research', 'cloud-infra'],
    workStyleTarget: { analytical: 5, creative: 3, collaboration: 4, systemsFocus: 5, handsOn: 4 },
    responsibilities: [
      'Triage security alerts, inspect logs, and trace suspicious network behavior',
      'Perform vulnerability assessments across web apps and Linux hosts',
      'Document incident timelines and recommend actionable hardening steps'
    ],
    requiredSkills: [
      { skillId: 'networking', name: 'Computer Networks (TCP/IP)', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'security-basics', name: 'Security Fundamentals', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'linux', name: 'Linux & Shell Scripting', targetLevel: 78, weight: 3, priority: 'core' },
      { skillId: 'threat-analysis', name: 'Threat & Log Analysis', targetLevel: 80, weight: 2, priority: 'important' },
      { skillId: 'appsec', name: 'Application Security (OWASP)', targetLevel: 75, weight: 2, priority: 'important' },
      { skillId: 'python', name: 'Python', targetLevel: 65, weight: 1, priority: 'nice' }
    ],
    roadmapTemplates: [
      {
        id: 'sec-m1', phase: 'Phase 1 · Foundations', title: 'TCP/IP, DNS, HTTP & Packet Inspection',
        skillId: 'networking', hours: 14, resourceType: 'Network Lab',
        description: 'Understand ports, TLS handshakes, and traffic capture basics.'
      },
      {
        id: 'sec-m2', phase: 'Phase 1 · Foundations', title: 'Linux Permissions, Processes & Bash Triage',
        skillId: 'linux', hours: 12, resourceType: 'Terminal Drills',
        description: 'Audit running services, auth logs, and file permissions safely.'
      },
      {
        id: 'sec-m3', phase: 'Phase 2 · Core Stack', title: 'IAM, Cryptography & Threat Modeling',
        skillId: 'security-basics', hours: 14, resourceType: 'Security Workshop',
        description: 'Apply least privilege, hashing, and defense-in-depth patterns.'
      },
      {
        id: 'sec-m4', phase: 'Phase 2 · Core Stack', title: 'OWASP Top 10 & Secure Code Review',
        skillId: 'appsec', hours: 14, resourceType: 'Hands-on Sandbox',
        description: 'Identify XSS, injection, broken auth, and misconfigurations.'
      },
      {
        id: 'sec-m5', phase: 'Phase 3 · Applied Capstone', title: 'Incident Log Investigation & Hardening Report',
        skillId: 'threat-analysis', hours: 12, resourceType: 'Blue-Team Simulation',
        description: 'Reconstruct a simulated alert timeline and write remediation notes.'
      }
    ]
  },
  {
    id: 'cloud-devops',
    title: 'Cloud & DevOps Engineer',
    icon: '☁️',
    domain: 'Software & Cloud',
    tagline: 'Automate deployments, containerize services, and keep systems resilient.',
    summary: 'Builds the infrastructure backbone that lets engineering teams ship quickly and reliably across cloud environments.',
    illustrativeOutlook: 'High Infrastructure Demand (Demo Tier)',
    recommendedFields: ['Computer Science / IT', 'Engineering'],
    interests: ['cloud-infra', 'automation', 'security'],
    workStyleTarget: { analytical: 4, creative: 3, collaboration: 4, systemsFocus: 5, handsOn: 5 },
    responsibilities: [
      'Containerize applications and build automated CI/CD release pipelines',
      'Provision cloud compute, storage, and secure networking policies',
      'Set up telemetry, alerting, and post-incident reliability improvements'
    ],
    requiredSkills: [
      { skillId: 'linux', name: 'Linux & Shell Scripting', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'docker', name: 'Docker & Containers', targetLevel: 84, weight: 3, priority: 'core' },
      { skillId: 'cloud-foundations', name: 'Cloud Platforms (AWS/GCP)', targetLevel: 80, weight: 3, priority: 'core' },
      { skillId: 'ci-cd', name: 'CI/CD Pipelines', targetLevel: 78, weight: 2, priority: 'important' },
      { skillId: 'networking', name: 'Computer Networks (TCP/IP)', targetLevel: 74, weight: 2, priority: 'important' },
      { skillId: 'monitoring', name: 'System Monitoring & Logs', targetLevel: 72, weight: 2, priority: 'important' },
      { skillId: 'git', name: 'Git & Version Control', targetLevel: 75, weight: 1, priority: 'nice' }
    ],
    roadmapTemplates: [
      {
        id: 'cld-m1', phase: 'Phase 1 · Foundations', title: 'Linux Administration & Shell Automation',
        skillId: 'linux', hours: 12, resourceType: 'CLI Practice',
        description: 'Write reliable bash scripts, manage systemd services, and debug ports.'
      },
      {
        id: 'cld-m2', phase: 'Phase 2 · Core Stack', title: 'Multi-Stage Dockerfiles & Compose Stacks',
        skillId: 'docker', hours: 14, resourceType: 'Container Lab',
        description: 'Package frontend, backend, and database containers cleanly.'
      },
      {
        id: 'cld-m3', phase: 'Phase 2 · Core Stack', title: 'Cloud IAM, Compute & Managed Storage',
        skillId: 'cloud-foundations', hours: 16, resourceType: 'Cloud Sandbox',
        description: 'Deploy a web service with least-privilege roles and budget alerts.'
      },
      {
        id: 'cld-m4', phase: 'Phase 3 · Applied Capstone', title: 'Automated GitHub Actions CI/CD + Health Checks',
        skillId: 'ci-cd', hours: 12, resourceType: 'Capstone Pipeline',
        description: 'Run automated tests, build artifacts, and verify live health endpoints.'
      }
    ]
  },
  {
    id: 'product-manager',
    title: 'Associate Product Manager (Tech)',
    icon: '📦',
    domain: 'UI/UX & Product',
    tagline: 'Define what gets built next by uniting user needs, data, and engineering.',
    summary: 'Translates ambiguous user problems into prioritized roadmaps, crisp specifications, and measurable product experiments.',
    illustrativeOutlook: 'Selective Competitive Track (Demo Tier)',
    recommendedFields: ['Business / Commerce', 'Computer Science / IT', 'Engineering'],
    interests: ['product-leadership', 'design-ux', 'data-ai'],
    workStyleTarget: { analytical: 4, creative: 4, collaboration: 5, systemsFocus: 3, handsOn: 3 },
    responsibilities: [
      'Synthesize user feedback and product analytics into prioritized features',
      'Write clear PRDs, acceptance criteria, and milestone trade-offs',
      'Align design, engineering, and AI teams around measurable outcomes'
    ],
    requiredSkills: [
      { skillId: 'product-thinking', name: 'Product Strategy', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'communication', name: 'Communication & Storytelling', targetLevel: 85, weight: 3, priority: 'core' },
      { skillId: 'ux-research', name: 'User Research & Testing', targetLevel: 76, weight: 2, priority: 'important' },
      { skillId: 'agile-scrum', name: 'Agile & Roadmapping', targetLevel: 78, weight: 2, priority: 'important' },
      { skillId: 'data-viz', name: 'Data Visualization', targetLevel: 70, weight: 2, priority: 'important' },
      { skillId: 'databases-sql', name: 'SQL & Databases', targetLevel: 65, weight: 1, priority: 'nice' }
    ],
    roadmapTemplates: [
      {
        id: 'pm-m1', phase: 'Phase 1 · Foundations', title: 'Problem Framing, User Personas & Success Metrics',
        skillId: 'product-thinking', hours: 10, resourceType: 'Product Teardown',
        description: 'Analyze how leading student tools define north-star metrics.'
      },
      {
        id: 'pm-m2', phase: 'Phase 2 · Core Stack', title: 'Discovery Interviews & Opportunity Trees',
        skillId: 'ux-research', hours: 12, resourceType: 'Discovery Exercise',
        description: 'Separate user symptoms from root workflow pain points.'
      },
      {
        id: 'pm-m3', phase: 'Phase 2 · Core Stack', title: 'Sprint Prioritization & Writing Crisp PRDs',
        skillId: 'agile-scrum', hours: 10, resourceType: 'Spec Workshop',
        description: 'Use RICE scoring and write testable acceptance criteria.'
      },
      {
        id: 'pm-m4', phase: 'Phase 3 · Applied Capstone', title: 'Launch Plan & Funnel Experiment Pitch',
        skillId: 'communication', hours: 12, resourceType: 'Capstone Deck',
        description: 'Present a complete feature spec with launch risks and metrics.'
      }
    ]
  }
];
