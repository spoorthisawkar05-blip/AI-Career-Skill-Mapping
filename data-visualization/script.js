
// AI Career & Skill Mapping Dashboard

async function loadDashboard() {
    try {
        const response = await fetch("data/sample-data.json");

        if (!response.ok) {
            throw new Error("Unable to load dashboard data.");
        }

        const data = await response.json();

        updateSummary(data);
        createSkillChart(data);
        createGapChart(data);
        createCareerChart(data);
        createProgressChart(data);
        showRecommendation(data);

    } catch (error) {
        console.error("Dashboard Error:", error);

        document.getElementById("careerRecommendation").textContent =
            "Unable to load dashboard data. Please run the project using Live Server and check sample-data.json.";
    }
}

// Update summary cards
function updateSummary(data) {
    document.getElementById("careerMatch").textContent =
        data.student.careerMatch + "%";

    document.getElementById("skillsCount").textContent =
        data.skills.length;

    document.getElementById("learningProgress").textContent =
        data.student.learningProgress + "%";
}

// Skill proficiency chart
function createSkillChart(data) {
    new Chart(document.getElementById("skillChart"), {
        type: "bar",
        data: {
            labels: data.skills.map(skill => skill.name),
            datasets: [{
                label: "Proficiency (%)",
                data: data.skills.map(skill => skill.proficiency),
                backgroundColor: "#3b82f6",
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    });
}

// Skill gap chart
function createGapChart(data) {
    new Chart(document.getElementById("gapChart"), {
        type: "bar",
        data: {
            labels: data.skills.map(skill => skill.name),
            datasets: [{
                label: "Current Skill",
                data: data.skills.map(skill => skill.proficiency),
                backgroundColor: "#22c55e"
            }, {
                label: "Required Skill",
                data: data.skills.map(skill => skill.required),
                backgroundColor: "#f59e0b"
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    });
}

// Career comparison chart
function createCareerChart(data) {
    new Chart(document.getElementById("careerChart"), {
        type: "bar",
        data: {
            labels: data.careers.map(career => career.name),
            datasets: [{
                label: "Career Match (%)",
                data: data.careers.map(career => career.match),
                backgroundColor: "#8b5cf6",
                borderRadius: 6
            }]
        },
        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                x: {
                    beginAtZero: true,
                    max: 100
                }
            }
        }
    });
}

// Learning progress chart
function createProgressChart(data) {
    new Chart(document.getElementById("progressChart"), {
        type: "doughnut",
        data: {
            labels: ["Completed", "Remaining"],
            datasets: [{
                data: [
                    data.learning.completed,
                    data.learning.remaining
                ],
                backgroundColor: ["#2563eb", "#dbeafe"],
                borderWidth: 0
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: "bottom"
                }
            }
        }
    });
}

// Display career recommendation
function showRecommendation(data) {
    document.getElementById("careerRecommendation").innerHTML =
        `<h3>${data.recommendation}</h3>
         <p>${data.recommendationMessage}</p>`;
}

// Start dashboard
loadDashboard();
