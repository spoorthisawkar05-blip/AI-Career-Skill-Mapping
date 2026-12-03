/* Bridge between Node.js/Express Backend and Python Flask AI Engine */

const DEFAULT_AI_URL = "http://127.0.0.1:5001";

function getAiBaseUrl() {
  return (process.env.AI_ENGINE_URL || DEFAULT_AI_URL).replace(/\/$/, "");
}

const CAREER_TITLE_TO_FRONTEND_ID = {
  "Software Developer": "fullstack-dev",
  "Data Analyst": "data-analyst",
  "AI/ML Engineer": "ai-app-engineer",
  "Cybersecurity Analyst": "cybersecurity-analyst",
  "UI/UX Designer": "uiux-designer"
};

const FRONTEND_ID_TO_CAREER_TITLE = {
  "fullstack-dev": "Software Developer",
  "data-analyst": "Data Analyst",
  "ai-app-engineer": "AI/ML Engineer",
  "data-scientist": "AI/ML Engineer",
  "cybersecurity-analyst": "Cybersecurity Analyst",
  "uiux-designer": "UI/UX Designer",
  "cloud-devops": "Software Developer",
  "product-manager": "Data Analyst"
};

const SKILL_ID_TO_AI_NAME = {
  "html-css": "html",
  javascript: "programming",
  python: "python",
  java: "java",
  "apis-rest": "programming",
  "databases-sql": "sql",
  git: "git",
  testing: "problem solving",
  statistics: "statistics",
  "data-viz": "data visualization",
  "pandas-numpy": "data analysis",
  "ml-basics": "machine learning",
  "prompt-llm": "artificial intelligence",
  spreadsheets: "excel",
  "ui-design": "visual design",
  "ux-research": "user research",
  wireframing: "wireframing",
  accessibility: "user experience",
  "product-thinking": "business",
  "agile-scrum": "business",
  linux: "linux",
  docker: "technology",
  "cloud-foundations": "technology",
  "ci-cd": "git",
  monitoring: "networking",
  networking: "networking",
  "security-basics": "security fundamentals",
  "threat-analysis": "cybersecurity",
  appsec: "security fundamentals",
  "problem-solving": "problem solving",
  communication: "business",
  "system-design": "data structures"
};

const INTEREST_ID_TO_AI_NAME = {
  "building-apps": "software development",
  "data-ai": "artificial intelligence",
  "design-ux": "design",
  security: "cybersecurity",
  "cloud-infra": "technology",
  "product-leadership": "business",
  research: "data analysis",
  automation: "technology"
};

const CAREER_META = {
  "Software Developer": {
    id: "fullstack-dev",
    icon: "💻",
    domain: "Software & Cloud",
    tagline: "Design and build software applications, backend APIs, and databases.",
    illustrativeOutlook: "High Student Demand (Demo Tier)",
    responsibilities: [
      "Build responsive user interfaces and modular application logic",
      "Design APIs, SQL schemas, and clean data structures",
      "Test, debug, and collaborate via Git version control"
    ]
  },
  "Data Analyst": {
    id: "data-analyst",
    icon: "📊",
    domain: "Data & AI",
    tagline: "Analyze datasets with SQL, statistics, and clear visual dashboards.",
    illustrativeOutlook: "Steady Entry Track (Demo Tier)",
    responsibilities: [
      "Query structured databases using SQL and spreadsheets",
      "Build clear visual charts and performance dashboards",
      "Communicate data-driven findings to product teams"
    ]
  },
  "AI/ML Engineer": {
    id: "ai-app-engineer",
    icon: "🤖",
    domain: "Data & AI",
    tagline: "Build intelligent systems using Python, statistics, and machine learning.",
    illustrativeOutlook: "Rapidly Emerging (Demo Tier)",
    responsibilities: [
      "Prepare datasets and engineer predictive features",
      "Train, evaluate, and iterate on ML models",
      "Integrate AI scoring services into user-facing products"
    ]
  },
  "Cybersecurity Analyst": {
    id: "cybersecurity-analyst",
    icon: "🛡️",
    domain: "Security & Systems",
    tagline: "Protect networks, Linux hosts, and applications from digital threats.",
    illustrativeOutlook: "Critical Growth Area (Demo Tier)",
    responsibilities: [
      "Analyze network traffic, Linux permissions, and security logs",
      "Apply security fundamentals and least-privilege controls",
      "Document vulnerabilities and defensive remediation steps"
    ]
  },
  "UI/UX Designer": {
    id: "uiux-designer",
    icon: "🎨",
    domain: "UI/UX & Product",
    tagline: "Design intuitive, accessible digital experiences grounded in user research.",
    illustrativeOutlook: "Consistent Demand (Demo Tier)",
    responsibilities: [
      "Conduct user research and plan wireframes & user flows",
      "Build interactive prototypes and clean visual layouts",
      "Partner with frontend builders using HTML/CSS standards"
    ]
  }
};

function mapEducationToAi(profile = {}) {
  const combined = `${profile.fieldStudy || ""} ${profile.education || ""}`.toLowerCase();
  if (combined.includes("computer science") || combined.includes("it")) return "Computer Science";
  if (combined.includes("engineering")) return "Computer Engineering";
  if (combined.includes("science") || combined.includes("math")) return "Mathematics";
  if (combined.includes("arts") || combined.includes("design")) return "Design";
  if (combined.includes("business")) return "Business";
  return profile.fieldStudy || profile.education || "Computer Science";
}

function mapSkillsToAiArray(skillsInput) {
  if (Array.isArray(skillsInput)) return skillsInput;
  if (!skillsInput || typeof skillsInput !== "object") return [];
  const list = new Set();
  for (const [id, level] of Object.entries(skillsInput)) {
    if (Number(level) > 0) {
      list.add(SKILL_ID_TO_AI_NAME[id] || id.replace(/-/g, " "));
    }
  }
  return [...list];
}

function mapInterestsToAiArray(interests = []) {
  if (!Array.isArray(interests)) return [];
  return [...new Set(interests.map((id) => INTEREST_ID_TO_AI_NAME[id] || id.replace(/-/g, " ")))];
}

function buildAiStudentPayload(input = {}) {
  const profile = input.profile || {};
  const skills = mapSkillsToAiArray(input.skills);
  const interests = mapInterestsToAiArray(input.interests);
  const education = mapEducationToAi(profile.fieldStudy || profile.education ? profile : input);
  const goals = [];
  if (profile.preferredDomain && profile.preferredDomain !== "Still Exploring") {
    goals.push(profile.preferredDomain);
  } else if (Array.isArray(input.goals)) {
    goals.push(...input.goals);
  }
  if (!goals.length && interests.length) {
    goals.push(interests[0]);
  }
  return { education, skills, interests, goals, top_n: 5 };
}

async function callAiEngine(path, payload) {
  const url = `${getAiBaseUrl()}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } finally {
    clearTimeout(timer);
  }
}

async function checkAiHealth() {
  const url = `${getAiBaseUrl()}/api/health`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const data = await res.json();
    return { reachable: res.ok, url, ...data };
  } catch (error) {
    return { reachable: false, url, error: error.message };
  } finally {
    clearTimeout(timer);
  }
}

function transformRecommendation(aiRec, weeklyHours = 6, overrides = {}) {
  const meta = CAREER_META[aiRec.career_title] || {
    id: aiRec.career_title.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    icon: "🧭",
    domain: "Technology",
    tagline: aiRec.description,
    illustrativeOutlook: "Demo Track",
    responsibilities: [aiRec.description]
  };
  const matchScore = Math.round(Number(aiRec.match_score || 0));
  const gap = aiRec.skill_gap_analysis || {};
  const missingCount = (aiRec.missing_skills || []).length;
  const matchedCount = (aiRec.matched_skills || []).length;
  const estimatedMissingHours = Math.max(8, missingCount * 10);
  const estimatedWeeks = Math.max(2, Math.ceil(estimatedMissingHours / Math.max(1, weeklyHours)));

  const requiredSkills = [
    ...(aiRec.matched_skills || []).map((s) => ({
      skillId: s,
      name: s,
      targetLevel: 75,
      weight: 2,
      priority: "core",
      current: 75
    })),
    ...(aiRec.missing_skills || []).map((s) => ({
      skillId: s,
      name: s,
      targetLevel: 75,
      weight: 2,
      priority: "core",
      current: 20
    }))
  ];

  return {
    career: {
      id: meta.id,
      title: aiRec.career_title,
      icon: meta.icon,
      domain: meta.domain,
      tagline: meta.tagline,
      summary: aiRec.description,
      illustrativeOutlook: overrides[meta.id] || meta.illustrativeOutlook,
      responsibilities: meta.responsibilities,
      requiredSkills
    },
    matchScore,
    breakdown: {
      skillScore: Math.round(Number(gap.skill_coverage_percentage ?? (matchedCount / Math.max(1, matchedCount + missingCount)) * 100)),
      interestScore: (aiRec.matched_interests || []).length ? 85 : 45,
      workStyleScore: (aiRec.matched_education || []).length ? 85 : 65,
      contextBonus: 70
    },
    readinessTier: matchScore >= 70 ? "Ready Soon" : matchScore >= 45 ? "Moderate Ramp" : "Stretch Goal",
    estimatedMissingHours,
    estimatedWeeks,
    gapSummary: {
      masteredCount: matchedCount,
      strengthenCount: 0,
      missingCount
    },
    explainability: aiRec.explanation || [],
    aiRaw: aiRec
  };
}

module.exports = {
  CAREER_TITLE_TO_FRONTEND_ID,
  FRONTEND_ID_TO_CAREER_TITLE,
  CAREER_META,
  mapSkillsToAiArray,
  buildAiStudentPayload,
  callAiEngine,
  checkAiHealth,
  transformRecommendation
};
