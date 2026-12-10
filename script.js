/* ==========================================
   0. MULTI-USER & DATA ISOLATION
========================================== */
const students = [
    {
        id: "dirk01",
        username: "De Ocampo, Dirk Leonel, C.",
        password: "DirkDaGoat",
        firstName: "Dirk",
        fullName: "Dirk Leonel C. De Ocampo",
        role: "Senior High Student"
    },
    {
        id: "clara01",
        username: "Santos, Maria Clara, A.",
        password: "ClaraIsSmart",
        firstName: "Maria Clara",
        fullName: "Maria Clara A. Santos",
        role: "Senior High Student"
    }
];

function getCurrentUserId() {
    return localStorage.getItem("currentUser");
}

function getUserCredentials(userId) {
    const user = students.find(student => student.id === userId);
    if (!user) return { username: "", password: "" };

    try {
        return JSON.parse(localStorage.getItem(`${userId}_credentials`)) ||
            { username: user.username, password: user.password };
    } catch {
        return { username: user.username, password: user.password };
    }
}

function loadData(key, fallback) {
    const userId = getCurrentUserId();
    if (!userId) return fallback;
    try {
        const saved = localStorage.getItem(`${userId}_${key}`);
        return saved ? JSON.parse(saved) : fallback;
    } catch (e) {
        console.error("Could not load saved data:", e);
        return fallback;
    }
}

function saveData(key, value) {
    const userId = getCurrentUserId();
    if (!userId) return;
    try {
        localStorage.setItem(`${userId}_${key}`, JSON.stringify(value));
    } catch (e) {
        alert("Unable to save data in this browser.");
        console.error(e);
    }
}

/* ==========================================
   1. AUTHENTICATION & SETUP
========================================== */
const loginForm = document.getElementById("loginForm");
const loginPage = document.getElementById("loginPage");
const dashboardPage = document.getElementById("dashboardPage");

loginForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const strand = document.getElementById("strand").value;
    const course = document.getElementById("course").value;

    const user = students.find(s => {
        const savedCredentials = JSON.parse(
            localStorage.getItem(`${s.id}_credentials`) ||
            JSON.stringify({ username: s.username, password: s.password })
        );
        return savedCredentials.username === username &&
               savedCredentials.password === password;
    });

    if (user) {
        if (!strand || !course) {
            document.getElementById("errorMessage").textContent =
                "Please select your strand and course.";
            return;
        }

        localStorage.setItem("currentUser", user.id);

        saveData("academicInfo", {
            strand: strand,
            course: course
        });

        setupDashboard(user);

    } else {
        document.getElementById("errorMessage").textContent =
            "Incorrect username or password.";
    }
});

// Clear login errors when a field is edited.
["username", "password", "strand", "course"].forEach(id => {
    const field = document.getElementById(id);
    field.addEventListener("input", clearLoginError);
    field.addEventListener("change", clearLoginError);
});

function clearLoginError() {
    document.getElementById("errorMessage").textContent = "";
}

document.getElementById("togglePassword").addEventListener("click", function () {
    const pwd = document.getElementById("password");
    pwd.type = pwd.type === "password" ? "text" : "password";
    this.textContent = pwd.type === "password" ? "Show" : "Hide";
});

document.getElementById("logoutButton").addEventListener("click", function () {
    localStorage.removeItem("currentUser");
    dashboardPage.classList.add("hidden");
    loginPage.classList.remove("hidden");
    loginForm.reset();
    document.getElementById("errorMessage").textContent = "";
});

function setupDashboard(user) {
    loginPage.classList.add("hidden");
    dashboardPage.classList.remove("hidden");

    const profile = loadData("profile", {
        displayName: user.fullName,
        bio: ""
    });

    document.getElementById("profileAvatar").textContent =
        user.firstName.charAt(0).toUpperCase();

    document.getElementById("profileName").textContent =
        profile.displayName || user.fullName;

    document.getElementById("profileRole").textContent = user.role;

    const hour = new Date().getHours();
    const greeting = hour < 12
        ? "Good morning"
        : hour < 18
            ? "Good afternoon"
            : "Good evening";

    document.getElementById("overviewGreeting").textContent =
        `${greeting}, ${user.firstName}!`;

    // Display the student's academic information.
    const academicInfo = loadData("academicInfo", {
        strand: "Not selected",
        course: "Not selected"
    });

    document.getElementById("displayStrand").textContent =
        `Strand: ${academicInfo.strand}`;

    document.getElementById("displayCourse").textContent =
        `Course: ${academicInfo.course}`;

    const theme = loadData("theme", {
        mode: "light",
        accent: "#6366f1"
    });

    document.body.classList.toggle("dark", theme.mode === "dark");
    document.documentElement.style.setProperty("--primary", theme.accent);
    updateThemeButton(theme.mode);

    renderOverview();
    renderGrades();
    renderAttendance();
    renderAssignments();
    renderSchedule();
    renderNotes();
    renderSettings();
    refreshLibraryData();
}

/* ==========================================
   2. THEME & SETTINGS
========================================== */
function updateThemeButton(mode) {
    document.getElementById("themeIcon").textContent =
        mode === "dark" ? "☀" : "☾";

    document.getElementById("themeText").textContent =
        mode === "dark" ? "Light Mode" : "Dark Mode";
}

document.getElementById("themeToggle").addEventListener("click", function () {
    const theme = loadData("theme", {
        mode: "light",
        accent: "#6366f1"
    });

    theme.mode = theme.mode === "light" ? "dark" : "light";

    saveData("theme", theme);
    document.body.classList.toggle("dark", theme.mode === "dark");
    updateThemeButton(theme.mode);
});

function renderSettings() {
    const profile = loadData("profile", {
        displayName: "",
        bio: ""
    });

    const theme = loadData("theme", {
        mode: "light",
        accent: "#6366f1"
    });

    document.getElementById("settingsName").value =
        profile.displayName || "";

    document.getElementById("settingsBio").value =
        profile.bio || "";

    const credentials = getUserCredentials(getCurrentUserId());

    document.getElementById("newUsername").value =
        credentials.username;

    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("credentialsMessage").textContent = "";

    document.querySelectorAll(".color-btn").forEach(btn => {
        btn.classList.toggle(
            "active",
            btn.dataset.color === theme.accent
        );

        btn.onclick = () => {
            theme.accent = btn.dataset.color;
            saveData("theme", theme);

            document.documentElement.style.setProperty(
                "--primary",
                theme.accent
            );

            document.querySelectorAll(".color-btn").forEach(b =>
                b.classList.remove("active")
            );

            btn.classList.add("active");
        };
    });
}

document.getElementById("saveProfile").addEventListener("click", function () {
    const profile = {
        displayName: document.getElementById("settingsName").value.trim(),
        bio: document.getElementById("settingsBio").value.trim()
    };

    saveData("profile", profile);

    const user = students.find(s => s.id === getCurrentUserId());

    document.getElementById("profileName").textContent =
        profile.displayName || user.fullName;

    alert("Profile saved!");
});

/* ==========================================
   2.1 CHANGE USERNAME & PASSWORD
========================================== */
document.getElementById("saveCredentials").addEventListener("click", function () {
    const userId = getCurrentUserId();
    const user = students.find(student => student.id === userId);

    if (!user) return;

    const currentPassword =
        document.getElementById("currentPassword").value;

    const newUsername =
        document.getElementById("newUsername").value.trim();

    const newPassword =
        document.getElementById("newPassword").value;

    const message =
        document.getElementById("credentialsMessage");

    const currentCredentials = getUserCredentials(userId);

    if (currentPassword !== currentCredentials.password) {
        message.textContent = "Your current password is incorrect.";
        message.className = "settings-message error";
        return;
    }

    if (!newUsername) {
        message.textContent = "Please enter a username.";
        message.className = "settings-message error";
        return;
    }

    if (newPassword && newPassword.length < 6) {
        message.textContent =
            "Your new password must be at least 6 characters.";

        message.className = "settings-message error";
        return;
    }

    const usernameTaken = students.some(student => {
        if (student.id === userId) return false;

        return getUserCredentials(student.id).username.toLowerCase() ===
            newUsername.toLowerCase();
    });

    if (usernameTaken) {
        message.textContent = "That username is already being used.";
        message.className = "settings-message error";
        return;
    }

    const updatedCredentials = {
        username: newUsername,
        password: newPassword || currentCredentials.password
    };

    localStorage.setItem(
        `${userId}_credentials`,
        JSON.stringify(updatedCredentials)
    );

    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";

    message.textContent =
        "Login details updated! Use your new username and password next time.";

    message.className = "settings-message success";
});

/* ==========================================
   3. OVERVIEW & STATS
========================================== */
function renderOverview() {
    const grades = loadData(
        "studentGrades",
        defaultSubjects.map(s => ({ ...s }))
    );

    const validGrades = grades.filter(
        g => typeof g.grade === "number"
    );

    const avg = validGrades.length > 0
        ? (
            validGrades.reduce((s, g) => s + g.grade, 0) /
            validGrades.length
        ).toFixed(1)
        : "—";

    document.getElementById("statAvg").textContent = avg;

    const att = loadData("studentAttendance", {});
    const total = Object.keys(att).length;

    const present = Object.values(att).filter(
        v => v === "present"
    ).length;

    const attPct = total > 0
        ? Math.round((present / total) * 100) + "%"
        : "—";

    document.getElementById("statAtt").textContent = attPct;

    const assignments = loadData("assignments", []);

    const pending = assignments.filter(
        a => !a.completed
    ).length;

    document.getElementById("statTasks").textContent = pending;

    // Deadlines
    const deadlinesList = document.getElementById("deadlinesList");
    deadlinesList.innerHTML = "";

    const upcoming = assignments
        .filter(a => !a.completed)
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
        .slice(0, 3);

    if (upcoming.length === 0) {
        deadlinesList.innerHTML =
            '<div class="list-item">No upcoming deadlines!</div>';
    } else {
        upcoming.forEach(a => {
            deadlinesList.innerHTML += `
                <div class="list-item">
                    <span>${a.title}</span>
                    <span>${new Date(a.deadline).toLocaleDateString()}</span>
                </div>`;
        });
    }

    // Activity
    const activities = loadData("activities", []);
    const activityList = document.getElementById("activityList");

    activityList.innerHTML = "";

    if (activities.length === 0) {
        activityList.innerHTML =
            '<div class="list-item">No recent activity.</div>';
    } else {
        activities.slice(-5).reverse().forEach(act => {
            activityList.innerHTML += `
                <div class="list-item">
                    <span>${act.text}</span>
                    <span>${new Date(act.date).toLocaleDateString()}</span>
                </div>`;
        });
    }
}

function addActivity(text) {
    const activities = loadData("activities", []);

    activities.push({
        text,
        date: new Date().toISOString()
    });

    saveData("activities", activities.slice(-20));
    renderOverview();
}

/* ==========================================
   4. GRADES & CHART
========================================== */
const defaultSubjects = [
    { name: "Pag-aaral sa Kasaysayan", code: "SOC100", grade: 91 },
    { name: "General Mathematics", code: "MATH100", grade: 97 },
    { name: "Earth and Life Science", code: "SCI100", grade: 87 },
    { name: "English", code: "ENG100", grade: 92 },
    { name: "Filipino", code: "FIL100", grade: 93 },
    { name: "Life and Career Skills", code: "LCS100", grade: 95 },
    { name: "ICT", code: "ICT100", grade: 97 }
];

function renderGrades() {
    let subjects = loadData(
        "studentGrades",
        defaultSubjects.map(s => ({ ...s }))
    );

    const table = document.getElementById("gradesTable");
    const chart = document.getElementById("gradeChart");

    table.innerHTML = "";
    chart.innerHTML = "";

    subjects.forEach((s, i) => {
        const valid = typeof s.grade === "number";

        const status = valid
            ? (s.grade >= 75 ? "Passed" : "Failed")
            : "Not entered";

        const statusClass = valid
            ? (s.grade >= 75 ? "status-passed" : "status-failed")
            : "";

        table.innerHTML += `
            <tr>
                <td>${s.name}</td>
                <td>${s.code}</td>
                <td>
                    <input
                        class="grade-input"
                        type="number"
                        min="0"
                        max="100"
                        value="${valid ? s.grade : ""}"
                        data-index="${i}"
                    >
                </td>
                <td>
                    <span class="grade-status ${statusClass}">
                        ${status}
                    </span>
                </td>
            </tr>`;

        if (valid) {
            chart.innerHTML += `
                <div
                    class="bar"
                    style="height: ${s.grade}%"
                    title="${s.code}: ${s.grade}"
                >
                    <span class="bar-label">${s.code}</span>
                </div>`;
        }
    });

    table.querySelectorAll(".grade-input").forEach(input => {
        input.addEventListener("change", function () {
            const idx = this.dataset.index;
            const val = parseFloat(this.value);

            if (this.value === "") {
                subjects[idx].grade = null;
            } else if (val >= 0 && val <= 100) {
                subjects[idx].grade = val;
            } else {
                alert("Enter a grade between 0 and 100");
                return;
            }

            saveData("studentGrades", subjects);
            renderGrades();
            renderOverview();
        });
    });
}

document.getElementById("resetGrades").addEventListener("click", function () {
    if (confirm("Reset all grades?")) {
        saveData(
            "studentGrades",
            defaultSubjects.map(s => ({ ...s }))
        );

        renderGrades();
        renderOverview();
    }
});

/* ==========================================
   5. ATTENDANCE
========================================== */
let calendarDate = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
);

const firstSchoolDate = new Date(2026, 6, 1);
const lastSchoolDate = new Date(2027, 3, 30);

let selectedDate = getLocalDate(new Date());

function getLocalDate(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function renderAttendance() {
    const att = loadData("studentAttendance", {});
    const days = document.getElementById("calendarDays");

    days.innerHTML = "";

    const y = calendarDate.getFullYear();
    const m = calendarDate.getMonth();

    document.getElementById("calendarMonth").textContent =
        calendarDate.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric"
        });

    const firstDay = new Date(y, m, 1).getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
        days.innerHTML +=
            '<div class="calendar-day empty"></div>';
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(y, m, d);
        const key = getLocalDate(date);

        const status = att[key];
        const isToday = key === getLocalDate();
        const isSelected = key === selectedDate;

        const disabled =
            date < firstSchoolDate ||
            date > lastSchoolDate ||
            date > new Date();

        days.innerHTML += `
            <button
                class="calendar-day ${status ? "day-" + status : ""} ${isToday ? "today" : ""} ${isSelected ? "selected" : ""}"
                ${disabled ? "disabled" : ""}
                data-date="${key}"
            >
                <span>${d}</span>
                ${status ? '<span class="day-indicator"></span>' : ""}
            </button>`;
    }

    days.querySelectorAll(".calendar-day:not(.empty)").forEach(btn => {
        btn.addEventListener("click", function () {
            selectedDate = this.dataset.date;

            document.getElementById("selectedDate").textContent =
                new Date(selectedDate + "T12:00:00").toLocaleDateString(
                    "en-US",
                    {
                        weekday: "long",
                        month: "long",
                        day: "numeric"
                    }
                );

            document.getElementById("attendanceStatus").value =
                att[selectedDate] || "present";

            renderAttendance();
        });
    });

    const total = Object.keys(att).length;

    const present = Object.values(att).filter(
        v => v === "present"
    ).length;

    document.getElementById("attPercent").textContent =
        total > 0
            ? `${Math.round((present / total) * 100)}% Present`
            : "0% Present";
}

document.getElementById("previousMonth").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderAttendance();
});

document.getElementById("nextMonth").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderAttendance();
});

document.getElementById("saveAttendance").addEventListener("click", function () {
    const att = loadData("studentAttendance", {});
    const status = document.getElementById("attendanceStatus").value;

    if (status === "none") {
        delete att[selectedDate];
    } else {
        att[selectedDate] = status;
    }

    saveData("studentAttendance", att);
    renderAttendance();
    renderOverview();
});

/* ==========================================
   6. ASSIGNMENTS
========================================== */
function renderAssignments() {
    const assignments = loadData("assignments", []);
    const list = document.getElementById("assignmentsList");

    list.innerHTML = "";

    assignments.sort(
        (a, b) => new Date(a.deadline) - new Date(b.deadline)
    );

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    assignments.forEach(a => {
        const dl = new Date(a.deadline);
        dl.setHours(0, 0, 0, 0);

        const diff = Math.ceil(
            (dl - today) / (1000 * 60 * 60 * 24)
        );

        let cls = a.completed
            ? "completed"
            : (diff < 0 ? "overdue" : (diff <= 3 ? "upcoming" : ""));

        list.innerHTML += `
            <div class="task-card ${cls}">
                <h5>${a.title}</h5>
                <p>${a.subject}</p>

                <div class="task-meta">
                    <span>${dl.toLocaleDateString()}</span>

                    <div class="task-actions">
                        ${!a.completed
                            ? `<button class="btn-sm btn-complete" data-id="${a.id}">✓ Done</button>`
                            : ""
                        }

                        <button class="btn-sm btn-delete" data-id="${a.id}">
                            ✕
                        </button>
                    </div>
                </div>
            </div>`;
    });

    list.querySelectorAll(".btn-complete").forEach(btn => {
        btn.onclick = () => {
            const assn = loadData("assignments", []);
            const item = assn.find(a => a.id === btn.dataset.id);

            if (item) {
                item.completed = true;

                saveData("assignments", assn);
                addActivity(`Completed "${item.title}"`);

                renderAssignments();
                renderOverview();
            }
        };
    });

    list.querySelectorAll(".btn-delete").forEach(btn => {
        btn.onclick = () => {
            let assn = loadData("assignments", []);

            assn = assn.filter(
                a => a.id !== btn.dataset.id
            );

            saveData("assignments", assn);
            renderAssignments();
            renderOverview();
        };
    });
}

document.getElementById("assignmentForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const assn = loadData("assignments", []);

    assn.push({
        id: Date.now().toString(),
        title: document.getElementById("assnTitle").value,
        subject: document.getElementById("assnSubject").value,
        deadline: document.getElementById("assnDeadline").value,
        completed: false
    });

    saveData("assignments", assn);

    this.reset();

    addActivity("Added new assignment");

    renderAssignments();
    renderOverview();
});

/* ==========================================
   7. SCHEDULE
========================================== */
function renderSchedule() {
    const schedule = loadData("schedule", {
        Monday: [],
        Tuesday: [],
        Wednesday: [],
        Thursday: [],
        Friday: []
    });

    const grid = document.getElementById("scheduleGrid");
    grid.innerHTML = "";

    ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"].forEach(day => {
        let items = schedule[day].sort(
            (a, b) => a.time.localeCompare(b.time)
        );

        let html = `
            <div class="schedule-day">
                <h5>${day}</h5>`;

        items.forEach(item => {
            html += `
                <div class="schedule-item">
                    <strong>${item.subject}</strong>
                    <small>${item.time} · ${item.room || ""}</small>
                </div>`;
        });

        html += "</div>";

        grid.innerHTML += html;
    });
}

document.getElementById("scheduleForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const schedule = loadData("schedule", {
        Monday: [],
        Tuesday: [],
        Wednesday: [],
        Thursday: [],
        Friday: []
    });

    const day = document.getElementById("schedDay").value;

    schedule[day].push({
        time: document.getElementById("schedTime").value,
        subject: document.getElementById("schedSubject").value,
        room: document.getElementById("schedRoom").value
    });

    saveData("schedule", schedule);

    this.reset();

    renderSchedule();
});

/* ==========================================
   8. NOTES
========================================== */
function renderNotes() {
    const notes = loadData("notes", []);
    const grid = document.getElementById("notesGrid");

    grid.innerHTML = "";

    notes.forEach(n => {
        grid.innerHTML += `
            <div class="note-card">
                ${n.subject
                    ? `<span class="note-subject">${n.subject}</span>`
                    : ""
                }

                <h5>${n.title}</h5>

                <textarea
                    class="note-content"
                    data-id="${n.id}"
                    rows="4"
                >${n.content}</textarea>

                <div class="task-meta">
                    <span>${new Date(n.date).toLocaleDateString()}</span>

                    <button class="btn-sm btn-delete" data-id="${n.id}">
                        ✕
                    </button>
                </div>
            </div>`;
    });

    grid.querySelectorAll(".note-content").forEach(ta => {
        ta.addEventListener("input", function () {
            const notes = loadData("notes", []);

            const note = notes.find(
                n => n.id === this.dataset.id
            );

            if (note) {
                note.content = this.value;
                saveData("notes", notes);
            }
        });
    });

    grid.querySelectorAll(".btn-delete").forEach(btn => {
        btn.onclick = () => {
            let notes = loadData("notes", []);

            notes = notes.filter(
                n => n.id !== btn.dataset.id
            );

            saveData("notes", notes);
            renderNotes();
        };
    });
}

document.getElementById("noteForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const notes = loadData("notes", []);

    notes.push({
        id: Date.now().toString(),
        title: document.getElementById("noteTitle").value,
        subject: document.getElementById("noteSubject").value,
        content: "",
        date: new Date().toISOString()
    });

    saveData("notes", notes);

    this.reset();

    addActivity("Created a new note");

    renderNotes();
});

/* ==========================================
   9. SUBJECT LIBRARY
========================================== */
const libraryResources = [
    { id: "yt-fcc", platform: "YouTube", topic: "PROGRAMMING", title: "freeCodeCamp.org", desc: "Full-length beginner courses on HTML, CSS, JavaScript, Python and more.", url: "https://www.youtube.com/@freecodecamp" },
    { id: "yt-crashcourse", platform: "YouTube", topic: "COMPUTER SCIENCE", title: "CrashCourse", desc: "Fun, fast explainers on how computers, networks and the internet work.", url: "https://www.youtube.com/@crashcourse" },
    { id: "yt-traversy", platform: "YouTube", topic: "WEB DEVELOPMENT", title: "Traversy Media", desc: "Practical crash courses and project builds for web development.", url: "https://www.youtube.com/@TraversyMedia" },
    { id: "yt-mosh", platform: "YouTube", topic: "PROGRAMMING", title: "Programming with Mosh", desc: "Clear, beginner-friendly tutorials on Python, JavaScript and more.", url: "https://www.youtube.com/@programmingwithmosh" },
    { id: "yt-neetcode", platform: "YouTube", topic: "ALGORITHMS", title: "NeetCode", desc: "Excellent explanations of data structures, algorithms and interview prep.", url: "https://www.youtube.com/@NeetCode" },
    { id: "gh-freebooks", platform: "GitHub", topic: "FREE BOOKS", title: "Free Programming Books", desc: "A huge list of free books and courses, organised by language and subject.", url: "https://github.com/EbookFoundation/free-programming-books" },
    { id: "gh-buildx", platform: "GitHub", topic: "PROJECTS", title: "Build Your Own X", desc: "Learn by recreating technologies from scratch, step by step.", url: "https://github.com/codecrafters-io/build-your-own-x" },
    { id: "gh-fcc-repo", platform: "GitHub", topic: "CURRICULUM", title: "freeCodeCamp Repository", desc: "The open-source code and curriculum behind freeCodeCamp.", url: "https://github.com/freeCodeCamp/freeCodeCamp" },
    { id: "gh-skills", platform: "GitHub", topic: "GIT & GITHUB", title: "GitHub Skills", desc: "Interactive, hands-on courses that teach Git and GitHub inside GitHub.", url: "https://skills.github.com/" },
    { id: "docs-mdn", platform: "Docs", topic: "WEB REFERENCE", title: "MDN Web Docs", desc: "The trusted reference for HTML, CSS and JavaScript, with guides and examples.", url: "https://developer.mozilla.org/" },
    { id: "docs-w3schools", platform: "Docs", topic: "WEB BASICS", title: "W3Schools", desc: "Short lessons with a try-it-yourself editor for web and database topics.", url: "https://www.w3schools.com/" },
    { id: "docs-roadmap", platform: "Docs", topic: "ROADMAPS", title: "roadmap.sh", desc: "Visual learning paths for frontend, backend, cyber security and more.", url: "https://roadmap.sh/" },
    { id: "course-cs50", platform: "Courses", topic: "COMPUTER SCIENCE", title: "Harvard CS50", desc: "Free introduction to computer science and programming from Harvard.", url: "https://cs50.harvard.edu/x/" },
    { id: "course-khan", platform: "Courses", topic: "COMPUTING", title: "Khan Academy Computing", desc: "Free lessons on programming, algorithms and the internet.", url: "https://www.khanacademy.org/computing" },
    { id: "course-odin", platform: "Courses", topic: "WEB DEVELOPMENT", title: "The Odin Project", desc: "A free, project-based path to becoming a web developer.", url: "https://www.theodinproject.com/" },
    { id: "prac-codewars", platform: "Practice", topic: "CODING PRACTICE", title: "Codewars", desc: "Sharpen your skills with community-made coding challenges (kata).", url: "https://www.codewars.com/" },
    { id: "prac-frontend", platform: "Practice", topic: "FRONTEND PRACTICE", title: "Frontend Mentor", desc: "Build real-world HTML, CSS and JS projects from professional designs.", url: "https://www.frontendmentor.io/" },
    { id: "prac-leetcode", platform: "Practice", topic: "ALGORITHMS", title: "LeetCode", desc: "The premier platform for technical interview preparation.", url: "https://leetcode.com/" }
];

const libraryGrid = document.getElementById("libraryGrid");
const libraryFilters = document.getElementById("libraryFilters");
const librarySearch = document.getElementById("librarySearch");
const libraryEmpty = document.getElementById("libraryEmpty");
const libraryCount = document.getElementById("libraryCount");

let activePlatform = "All";
let savedResources = [];

const platformIcons = {
    YouTube: "▶",
    GitHub: "⌥",
    Docs: "❐",
    Courses: "✎",
    Practice: "⚑"
};

function refreshLibraryData() {
    savedResources = loadData("savedResources", []);
    buildLibraryFilters();
    renderLibrary();
}

function buildLibraryFilters() {
    const platforms = ["All", "★ My Saved"].concat(
        Array.from(new Set(libraryResources.map(r => r.platform)))
    );

    libraryFilters.innerHTML = "";

    platforms.forEach(function (platform) {
        const chip = document.createElement("button");

        chip.type = "button";
        chip.className =
            "chip" + (platform === activePlatform ? " active" : "");

        chip.textContent = platform;

        chip.addEventListener("click", function () {
            activePlatform = platform;
            buildLibraryFilters();
            renderLibrary();
        });

        libraryFilters.appendChild(chip);
    });
}

function renderLibrary() {
    const query = librarySearch.value.trim().toLowerCase();

    const results = libraryResources.filter(function (item) {
        let matchesPlatform = activePlatform === "All";

        if (activePlatform === "★ My Saved") {
            matchesPlatform = savedResources.includes(item.id);
        } else if (activePlatform !== "All") {
            matchesPlatform = item.platform === activePlatform;
        }

        const text = (
            item.title + " " +
            item.desc + " " +
            item.topic + " " +
            item.platform
        ).toLowerCase();

        return matchesPlatform && text.includes(query);
    });

    libraryGrid.innerHTML = "";

    results.forEach(function (item, index) {
        const isSaved = savedResources.includes(item.id);

        const card = document.createElement("a");

        card.className = "resource-card";
        card.href = item.url;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
        card.style.animationDelay = (index * 0.04) + "s";

        const top = document.createElement("div");
        top.className = "resource-top";

        const badge = document.createElement("span");
        badge.className = "platform-badge";
        badge.dataset.platform = item.platform;

        badge.textContent =
            (platformIcons[item.platform] || "•") +
            " " +
            item.platform;

        const saveBtn = document.createElement("button");

        saveBtn.type = "button";

        saveBtn.className =
            "save-btn" + (isSaved ? " saved" : "");

        saveBtn.innerHTML = isSaved ? "★ Saved" : "☆ Save";

        saveBtn.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();

            if (savedResources.includes(item.id)) {
                savedResources = savedResources.filter(
                    id => id !== item.id
                );
            } else {
                savedResources.push(item.id);
                addActivity(`Saved "${item.title}" to library`);
            }

            saveData("savedResources", savedResources);
            renderLibrary();
        });

        top.append(badge, saveBtn);

        const topic = document.createElement("span");
        topic.className = "resource-topic";
        topic.textContent = item.topic;

        const title = document.createElement("h5");
        title.textContent = item.title;

        const desc = document.createElement("p");
        desc.textContent = item.desc;

        card.append(top, topic, title, desc);

        libraryGrid.appendChild(card);
    });

    libraryEmpty.classList.toggle("hidden", results.length > 0);

    libraryCount.textContent =
        results.length +
        (results.length === 1 ? " resource" : " resources");
}

librarySearch.addEventListener("input", renderLibrary);

/* ==========================================
   10. LIVE CLOCK
========================================== */
function updateClock() {
    const clock = document.getElementById("liveClock");

    if (!clock) return;

    clock.textContent = new Date().toLocaleString("en-PH", {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
    });
}

updateClock();
setInterval(updateClock, 1000);

/* ==========================================
   11. NAVIGATION & INIT
========================================== */
document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function () {
        document.querySelectorAll(".nav-link").forEach(l =>
            l.classList.remove("active")
        );

        this.classList.add("active");
    });
});

window.addEventListener("DOMContentLoaded", () => {
    const userId = getCurrentUserId();
    const user = students.find(s => s.id === userId);

    if (user) {
        setupDashboard(user);
    } else {
        loginPage.classList.remove("hidden");
    }
});

console.log("StudentSpace initialized successfully!");