// AI Career & Skill Mapping Analytics Dashboard
const chartInstances = {};

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function destroyChart(key) {
  if (chartInstances[key]) {
    chartInstances[key].destroy();
    delete chartInstances[key];
  }
}

async function loadDashboard(useSample = false) {
  const badge = document.getElementById("dataSourceBadge");
  const recEl = document.getElementById("careerRecommendation");

  try {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token") || "";
    const query = useSample
      ? "?demo=sample"
      : token
        ? `?token=${encodeURIComponent(token)}`
        : "";

    const response = await fetch(`/api/student${query}`);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data?.error || "Unable to load live analytics.");
    }

    const sourceLabel =
      data.dataSource === "mongodb"
        ? "MongoDB Connected"
        : data.dataSource === "sample-json-demo"
          ? "Sample JSON (Demo)"
          : data.aiEngineUsed
            ? `Backend + Python AI (${data.storageMode || "dev"})`
            : `Backend API (${data.storageMode || "dev"})`;

    if (badge) badge.textContent = sourceLabel;

    updateSummary(data);
    createSkillChart(data.skills || []);
    createGapChart(data.skills || []);
    createCareerChart(data.careers || []);
    createProgressChart(data.learning || { completed: 0, remaining: 100 });
    showRecommendation(data);
  } catch (error) {
    if (badge) badge.textContent = "No Live Data Yet";
    if (recEl) {
      recEl.innerHTML = `<p><strong>Notice:</strong> ${escapeHtml(error.message)} Complete your student assessment in PathPilot or click <em>Preview Sample JSON</em>.</p>`;
    }
  }
}

function updateSummary(data) {
  const name = data.student?.name || "Student Explorer";
  const match = data.student?.careerMatch ?? 0;
  const progress = data.student?.learningProgress ?? 0;

  document.getElementById("welcomeTitle").textContent = `Analytics for ${name}`;
  document.getElementById("careerMatch").textContent = `${match}%`;
  document.getElementById("skillsCount").textContent = String((data.skills || []).length);
  document.getElementById("learningProgress").textContent = `${progress}%`;
}

function createSkillChart(skills) {
  destroyChart("skill");
  const ctx = document.getElementById("skillChart");
  if (!ctx || typeof Chart === "undefined") return;
  chartInstances.skill = new Chart(ctx, {
    type: "bar",
    data: {
      labels: skills.length ? skills.map((s) => s.name) : ["No skills yet"],
      datasets: [{
        label: "Proficiency (%)",
        data: skills.length ? skills.map((s) => s.proficiency) : [0],
        backgroundColor: "#3b82f6",
        borderRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, max: 100 } }
    }
  });
}

function createGapChart(skills) {
  destroyChart("gap");
  const ctx = document.getElementById("gapChart");
  if (!ctx || typeof Chart === "undefined") return;
  chartInstances.gap = new Chart(ctx, {
    type: "bar",
    data: {
      labels: skills.length ? skills.map((s) => s.name) : ["No skills yet"],
      datasets: [
        {
          label: "Current Skill",
          data: skills.length ? skills.map((s) => s.proficiency) : [0],
          backgroundColor: "#22c55e"
        },
        {
          label: "Target Benchmark",
          data: skills.length ? skills.map((s) => s.required) : [0],
          backgroundColor: "#f59e0b"
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { y: { beginAtZero: true, max: 100 } }
    }
  });
}

function createCareerChart(careers) {
  destroyChart("career");
  const ctx = document.getElementById("careerChart");
  if (!ctx || typeof Chart === "undefined") return;
  chartInstances.career = new Chart(ctx, {
    type: "bar",
    data: {
      labels: careers.length ? careers.map((c) => c.name) : ["Assessment Pending"],
      datasets: [{
        label: "Career Match (%)",
        data: careers.length ? careers.map((c) => c.match) : [0],
        backgroundColor: "#8b5cf6",
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      scales: { x: { beginAtZero: true, max: 100 } }
    }
  });
}

function createProgressChart(learning) {
  destroyChart("progress");
  const ctx = document.getElementById("progressChart");
  if (!ctx || typeof Chart === "undefined") return;
  chartInstances.progress = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["Completed", "Remaining"],
      datasets: [{
        data: [Number(learning.completed || 0), Number(learning.remaining ?? 100)],
        backgroundColor: ["#2563eb", "#dbeafe"],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: "bottom" } }
    }
  });
}

function showRecommendation(data) {
  document.getElementById("careerRecommendation").innerHTML = `
    <h3>${escapeHtml(data.recommendation || "Pending")}</h3>
    <p>${escapeHtml(data.recommendationMessage || "")}</p>
  `;
}

document.getElementById("refreshBtn")?.addEventListener("click", () => loadDashboard(false));
document.getElementById("loadSampleBtn")?.addEventListener("click", () => loadDashboard(true));

loadDashboard(false);
