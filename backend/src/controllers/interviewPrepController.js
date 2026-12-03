const { FRONTEND_ID_TO_CAREER_TITLE } = require("../services/aiBridge");
const storage = require("../services/storage");

const ROLE_INTERVIEW_TOPICS = {
  "Software Developer": [
    { id: "dsa-arrays", category: "Technical · DSA", title: "Arrays, Hash Maps & Two-Pointer Patterns", prompt: "Explain time/space trade-offs of hash tables vs balanced trees." },
    { id: "rest-apis", category: "Technical · Backend", title: "RESTful API Design, HTTP Status Codes & Auth", prompt: "Walk through how you validate requests and protect role-based routes." },
    { id: "sql-queries", category: "Technical · Data", title: "SQL Joins, Indexing & Schema Normalization", prompt: "How do you diagnose and optimize a slow relational or MongoDB query?" },
    { id: "star-project", category: "Behavioral · STAR", title: "Project Ownership & Debugging Walkthrough", prompt: "Describe a tough bug you solved in PathPilot or a college project using STAR." }
  ],
  "Data Analyst": [
    { id: "sql-window", category: "Technical · SQL", title: "CTEs, Aggregations & Funnel Cohorts", prompt: "Write or explain a query that computes weekly retention from user events." },
    { id: "stats-ab", category: "Technical · Stats", title: "Descriptive Stats, Outliers & A/B Comparisons", prompt: "How do you decide between mean and median for skewed metrics?" },
    { id: "viz-story", category: "Analytical · Charts", title: "Choosing Clear Charts & Executive Takeaways", prompt: "How do you present conflicting metrics to a non-technical stakeholder?" },
    { id: "star-data", category: "Behavioral · STAR", title: "Data Quality & Ambiguity Resolution", prompt: "Tell me about a time raw data was incomplete and how you handled caveats." }
  ],
  "AI/ML Engineer": [
    { id: "ml-eval", category: "Technical · ML", title: "Train/Validation Split, Overfitting & Metrics", prompt: "When do you prefer F1/PR-AUC over accuracy?" },
    { id: "python-pipe", category: "Technical · Engineering", title: "Reproducible Python Feature Pipelines", prompt: "How do you prevent data leakage during preprocessing?" },
    { id: "ai-api", category: "Technical · Integration", title: "Serving Models/Engines via Flask & Fast Fallbacks", prompt: "How do you validate inputs and handle insufficient user signals gracefully?" },
    { id: "star-ai", category: "Behavioral · STAR", title: "Model Limitations & Responsible Explainability", prompt: "How do you explain rule-based or ML score limitations honestly to users?" }
  ],
  "Cybersecurity Analyst": [
    { id: "net-tcp", category: "Technical · Network", title: "TCP/IP, DNS, TLS Handshake & Ports", prompt: "Trace what happens during an HTTPS request and where inspection occurs." },
    { id: "owasp-top10", category: "Technical · AppSec", title: "OWASP Top 10: XSS, Injection & Broken Access Control", prompt: "How do you prevent horizontal privilege escalation on API endpoints?" },
    { id: "linux-triage", category: "Technical · Systems", title: "Linux Permissions, Logs & Incident Triage", prompt: "Which logs and commands do you inspect first for suspicious auth attempts?" },
    { id: "star-sec", category: "Behavioral · STAR", title: "Communicating Risk Without Panic", prompt: "How do you prioritize remediation steps for a team on a tight deadline?" }
  ],
  "UI/UX Designer": [
    { id: "ux-discovery", category: "Research · UX", title: "User Interviews, Usability Testing & Synthesis", prompt: "How do you structure a 5-user usability test for a student portal?" },
    { id: "a11y-wcag", category: "Design · Accessibility", title: "WCAG Contrast, Keyboard Focus & Semantic Labels", prompt: "Walk through how you design accessible form errors and modals." },
    { id: "design-sys", category: "Craft · Systems", title: "Design Tokens, Spacing Hierarchy & Responsive States", prompt: "How do you design empty, loading, and error states consistently?" },
    { id: "star-ux", category: "Behavioral · STAR", title: "Defending Design Trade-offs with Evidence", prompt: "Describe a time user feedback changed your initial layout." }
  ]
};

const getInterviewPrep = async (req, res) => {
  try {
    const dbConnected = storage.getStorageStatus().mongodbConnected;
    const [prep, progress] = await Promise.all([
      storage.getInterviewPrep(req.user.id),
      storage.getProgressState(req.user.id)
    ]);

    const careerTitle = FRONTEND_ID_TO_CAREER_TITLE[progress.targetCareerId] || "Software Developer";
    const topics = ROLE_INTERVIEW_TOPICS[careerTitle] || ROLE_INTERVIEW_TOPICS["Software Developer"];

    return res.status(200).json({
      success: true,
      dbConnected,
      isDemoData: !dbConnected || prep === null,
      targetCareerTitle: careerTitle,
      topics,
      prep: prep || {
        completedTopics: [],
        confidenceRating: 3,
        mockNotes: "",
        lastPracticedAt: null
      }
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};

const saveInterviewPrep = async (req, res) => {
  try {
    const saved = await storage.saveInterviewPrep(req.user.id, req.body || {});
    return res.status(200).json({ success: true, persisted: true, prep: saved });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      success: false,
      persisted: false,
      dbConnected: storage.getStorageStatus().mongodbConnected,
      message: error.message
    });
  }
};

module.exports = { getInterviewPrep, saveInterviewPrep, ROLE_INTERVIEW_TOPICS };
