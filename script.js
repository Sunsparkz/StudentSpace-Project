/* =====================================================
   STUDENTSPACE — SUPABASE AUTH + DASHBOARD
   Supabase Auth and profiles are online.
   Other dashboard modules currently save per-user data
   in this browser's localStorage.
===================================================== */

// 1. SUPABASE CONNECTION
const SUPABASE_URL = "https://cxihtreolxxbgpzrcxzk.supabase.co";
const SUPABASE_KEY = "sb_publishable_uJFQJZOW3wrIvtCJZHN6fQ_t1707LHY";
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let currentUser = null;
let currentProfile = null;

// 2. USER-SCOPED LOCAL DATA
function getCurrentUserId() {
    return currentUser?.id || null;
}

function loadData(key, fallback) {
    const userId = getCurrentUserId();
    if (!userId) return fallback;

    try {
        const saved = localStorage.getItem(`${userId}_${key}`);
        return saved === null ? fallback : JSON.parse(saved);
    } catch (error) {
        console.error(`Could not load ${key}:`, error);
        return fallback;
    }
}

function saveData(key, value) {
    const userId = getCurrentUserId();
    if (!userId) return;

    try {
        localStorage.setItem(`${userId}_${key}`, JSON.stringify(value));
    } catch (error) {
        console.error(`Could not save ${key}:`, error);
        alert("Unable to save data in this browser.");
    }
}

// 3. PAGE ELEMENTS
const loginPage = document.getElementById("loginPage");
const dashboardPage = document.getElementById("dashboardPage");
const signInSection = document.getElementById("signInSection");
const signUpSection = document.getElementById("signUpSection");
const loginForm = document.getElementById("loginForm");
const signUpForm = document.getElementById("signUpForm");

function showSignIn() {
    signInSection?.classList.remove("hidden");
    signUpSection?.classList.add("hidden");

    const message = document.getElementById("signUpMessage");
    if (message) message.textContent = "";

    const error = document.getElementById("errorMessage");
    if (error) error.textContent = "";
}

function showSignUp() {
    signInSection?.classList.add("hidden");
    signUpSection?.classList.remove("hidden");

    const message = document.getElementById("signUpMessage");
    if (message) message.textContent = "";
}

document.getElementById("showSignUp")?.addEventListener("click", showSignUp);
document.getElementById("showSignIn")?.addEventListener("click", showSignIn);

// Show/hide login password
document.getElementById("togglePassword")?.addEventListener("click", function () {
    const field = document.getElementById("password");
    if (!field) return;

    field.type = field.type === "password" ? "text" : "password";
    this.textContent = field.type === "password" ? "Show" : "Hide";
});

// 4. SIGN IN WITH SUPABASE
loginForm?.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail")?.value.trim();
    const password = document.getElementById("password")?.value;
    const errorMessage = document.getElementById("errorMessage");

    if (errorMessage) errorMessage.textContent = "";

    if (!email || !password) {
        if (errorMessage) errorMessage.textContent = "Enter your email and password.";
        return;
    }

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        if (errorMessage) errorMessage.textContent = error.message;
        return;
    }

    await loadStudentDashboard(data.user);
});

// Clear login errors while the user edits the form
["loginEmail", "password"].forEach(id => {
    document.getElementById(id)?.addEventListener("input", () => {
        const error = document.getElementById("errorMessage");
        if (error) error.textContent = "";
    });
});

// 5. CREATE A NEW ACCOUNT
signUpForm?.addEventListener("submit", async function (event) {
    event.preventDefault();

    const message = document.getElementById("signUpMessage");
    const fullName = document.getElementById("signupFullName")?.value.trim();
    const username = document.getElementById("signupUsername")?.value.trim();
    const email = document.getElementById("signupEmail")?.value.trim();
    const password = document.getElementById("signupPassword")?.value;
    const strand = document.getElementById("signupStrand")?.value || "";
    const course = document.getElementById("signupCourse")?.value || "";

    if (message) {
        message.className = "";
        message.textContent = "";
    }

    if (!fullName || !username || !email || !password || !strand || !course) {
        if (message) {
            message.className = "error";
            message.textContent = "Please complete all fields.";
        }
        return;
    }

    if (password.length < 6) {
        if (message) {
            message.className = "error";
            message.textContent = "Password must be at least 6 characters.";
        }
        return;
    }

    const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
            data: { full_name: fullName, username, strand, course }
        }
    });

    if (error) {
        if (message) {
            message.className = "error";
            message.textContent = error.message;
        }
        return;
    }

    if (data.session && data.user) {
        await loadStudentDashboard(data.user);
    } else {
        if (message) {
            message.className = "success";
            message.textContent = "Account created! Check your email to confirm it, then sign in.";
        }

        signUpForm.reset();
        showSignIn();

        const error = document.getElementById("errorMessage");
        if (error) error.textContent = "Account created. Confirm your email, then sign in.";
    }
});

// 6. LOAD THE PROFILE FOR THE SIGNED-IN ACCOUNT
async function loadStudentDashboard(user) {
    const { data: profile, error } = await supabaseClient
        .from("profiles")
        .select("id, full_name, username, strand, course")
        .eq("id", user.id)
        .single();

    if (error) {
        console.error("Profile loading error:", error);
        alert("Your account was signed in, but the profile could not be loaded. Check your profiles table and RLS policies.");
        return;
    }

    currentUser = user;
    currentProfile = profile;

    setupDashboard(user);
}

function setupDashboard(user) {
    loginPage?.classList.add("hidden");
    dashboardPage?.classList.remove("hidden");

    const fullName = currentProfile?.full_name || user.user_metadata?.full_name || "Student";
    const firstName = fullName.trim().split(/\s+/)[0] || "Student";
    const profileData = loadData("profile", { displayName: fullName, bio: "" });

    const avatar = document.getElementById("profileAvatar");
    const profileName = document.getElementById("profileName");
    const profileRole = document.getElementById("profileRole");

    if (avatar) avatar.textContent = firstName.charAt(0).toUpperCase();
    if (profileName) profileName.textContent = profileData.displayName || fullName;
    if (profileRole) profileRole.textContent = "Senior High Student";

    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    const greetingElement = document.getElementById("overviewGreeting");

    if (greetingElement) greetingElement.textContent = `${greeting}, ${firstName}!`;

    const strandElement = document.getElementById("displayStrand");
    const courseElement = document.getElementById("displayCourse");

    if (strandElement) strandElement.textContent = `Strand: ${currentProfile?.strand || "Not selected"}`;
    if (courseElement) courseElement.textContent = `Course: ${currentProfile?.course || "Not selected"}`;

    const theme = loadData("theme", { mode: "light", accent: "#6366f1" });
    document.body.classList.toggle("dark", theme.mode === "dark");
    document.documentElement.style.setProperty("--primary", theme.accent || "#6366f1");

    updateThemeButton(theme.mode || "light");

    renderOverview();
    renderGrades();
    renderAttendance();
    renderAssignments();
    renderSchedule();
    renderNotes();
    renderSettings();
    refreshLibraryData();

    if (typeof renderAchievements === "function") renderAchievements();
    if (typeof updateTimerDisplay === "function") updateTimerDisplay();
}

// 7. LOG OUT
document.getElementById("logoutButton")?.addEventListener("click", async function () {
    const { error } = await supabaseClient.auth.signOut();
    if (error) console.error("Sign-out error:", error);

    currentUser = null;
    currentProfile = null;

    dashboardPage?.classList.add("hidden");
    loginPage?.classList.remove("hidden");

    loginForm?.reset();
    signUpForm?.reset();
    showSignIn();
});

// 8. RESTORE A SESSION AFTER PAGE RELOAD
async function initializeApp() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) console.error("Session restore error:", error);

    if (data?.session?.user) {
        await loadStudentDashboard(data.session.user);
    } else {
        loginPage?.classList.remove("hidden");
        dashboardPage?.classList.add("hidden");
    }
}

/* ==========================================
   9. THEME & SETTINGS
========================================== */
function updateThemeButton(mode) {
    const icon = document.getElementById("themeIcon");
    const text = document.getElementById("themeText");

    if (icon) icon.textContent = mode === "dark" ? "☀" : "☾";
    if (text) text.textContent = mode === "dark" ? "Light Mode" : "Dark Mode";
}

document.getElementById("themeToggle")?.addEventListener("click", function () {
    const theme = loadData("theme", { mode: "light", accent: "#6366f1" });

    theme.mode = theme.mode === "light" ? "dark" : "light";

    saveData("theme", theme);
    document.body.classList.toggle("dark", theme.mode === "dark");
    updateThemeButton(theme.mode);
});

function renderSettings() {
    const profile = loadData("profile", {
        displayName: currentProfile?.full_name || "",
        bio: ""
    });

    const theme = loadData("theme", { mode: "light", accent: "#6366f1" });

    const nameInput = document.getElementById("settingsName");
    const bioInput = document.getElementById("settingsBio");
    const usernameInput = document.getElementById("newUsername");

    if (nameInput) nameInput.value = profile.displayName || currentProfile?.full_name || "";
    if (bioInput) bioInput.value = profile.bio || "";
    if (usernameInput) usernameInput.value = currentProfile?.username || "";

    const currentPassword = document.getElementById("currentPassword");
    const newPassword = document.getElementById("newPassword");
    const message = document.getElementById("credentialsMessage");

    if (currentPassword) currentPassword.value = "";
    if (newPassword) newPassword.value = "";
    if (message) message.textContent = "";

    document.querySelectorAll(".color-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.color === theme.accent);

        btn.onclick = () => {
            theme.accent = btn.dataset.color;
            saveData("theme", theme);

            document.documentElement.style.setProperty("--primary", theme.accent);

            document.querySelectorAll(".color-btn").forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
        };
    });
}

document.getElementById("saveProfile")?.addEventListener("click", async function () {
    if (!currentUser || !currentProfile) return;

    const profile = {
        displayName: document.getElementById("settingsName").value.trim(),
        bio: document.getElementById("settingsBio").value.trim()
    };

    if (!profile.displayName) {
        alert("Please enter a display name.");
        return;
    }

    const { error } = await supabaseClient.from("profiles")
        .update({ full_name: profile.displayName })
        .eq("id", currentUser.id);

    if (error) {
        alert(error.message);
        return;
    }

    currentProfile.full_name = profile.displayName;
    saveData("profile", profile);

    document.getElementById("profileName").textContent = profile.displayName;

    const firstName = profile.displayName.split(/\s+/)[0];
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

    document.getElementById("overviewGreeting").textContent = `${greeting}, ${firstName}!`;

    alert("Profile saved!");
});

document.getElementById("saveCredentials")?.addEventListener("click", async function () {
    if (!currentUser || !currentProfile) return;

    const currentPassword = document.getElementById("currentPassword").value;
    const newUsername = document.getElementById("newUsername").value.trim();
    const newPassword = document.getElementById("newPassword").value;
    const message = document.getElementById("credentialsMessage");

    const setMessage = (text, type) => {
        message.textContent = text;
        message.className = `settings-message ${type}`;
    };

    if (!currentPassword) {
        return setMessage("Enter your current password to confirm changes.", "error");
    }

    if (!newUsername) {
        return setMessage("Please enter a username.", "error");
    }

    if (newPassword && newPassword.length < 6) {
        return setMessage("Your new password must be at least 6 characters.", "error");
    }

    const { error: verifyError } = await supabaseClient.auth.signInWithPassword({
        email: currentUser.email,
        password: currentPassword
    });

    if (verifyError) {
        return setMessage("Your current password is incorrect.", "error");
    }

    if (newUsername !== currentProfile.username) {
        const { data: duplicate, error: duplicateError } = await supabaseClient
            .from("profiles")
            .select("id")
            .ilike("username", newUsername)
            .neq("id", currentUser.id)
            .maybeSingle();

        if (duplicateError) return setMessage(duplicateError.message, "error");
        if (duplicate) return setMessage("That username is already being used.", "error");

        const { error: usernameError } = await supabaseClient.from("profiles")
            .update({ username: newUsername })
            .eq("id", currentUser.id);

        if (usernameError) return setMessage(usernameError.message, "error");

        currentProfile.username = newUsername;
    }

    if (newPassword) {
        const { error: passwordError } = await supabaseClient.auth.updateUser({
            password: newPassword
        });

        if (passwordError) return setMessage(passwordError.message, "error");
    }

    document.getElementById("currentPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("newUsername").value = currentProfile.username;

    setMessage("Login details updated successfully.", "success");
});

/* ==========================================
   3. OVERVIEW & STATS
========================================== */
function renderOverview() {
    const grades = loadData("studentGrades", []);
    const validGrades = grades.filter(g => typeof g.grade === "number");

    const avg = validGrades.length > 0
        ? (validGrades.reduce((s, g) => s + g.grade, 0) / validGrades.length).toFixed(1)
        : "—";

    document.getElementById("statAvg").textContent = avg;

    const att = loadData("studentAttendance", {});
    const total = Object.keys(att).length;
    const present = Object.values(att).filter(v => v === "present").length;

    const attPct = total > 0 ? Math.round((present / total) * 100) + "%" : "—";
    document.getElementById("statAtt").textContent = attPct;

    const assignments = loadData("assignments", []);
    const pending = assignments.filter(a => !a.completed).length;

    document.getElementById("statTasks").textContent = pending;

    const stats = loadData("studyStats", { xp: 0, streak: 0 });
    document.getElementById("statXP").textContent = stats.xp;

    // Deadlines
    const deadlinesList = document.getElementById("deadlinesList");
    deadlinesList.innerHTML = "";

    const upcoming = assignments
        .filter(a => !a.completed)
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
        .slice(0, 3);

    if (upcoming.length === 0) {
        deadlinesList.innerHTML = '<div class="list-item">No upcoming deadlines!</div>';
    } else {
        upcoming.forEach(a => {
            deadlinesList.innerHTML += `<div class="list-item"><span>${a.title}</span><span>${new Date(a.deadline).toLocaleDateString()}</span></div>`;
        });
    }

    // Activity
    const activities = loadData("activities", []);
    const activityList = document.getElementById("activityList");

    activityList.innerHTML = "";

    if (activities.length === 0) {
        activityList.innerHTML = '<div class="list-item">No recent activity.</div>';
    } else {
        activities.slice(-5).reverse().forEach(act => {
            activityList.innerHTML += `<div class="list-item"><span>${act.text}</span><span>${new Date(act.date).toLocaleDateString()}</span></div>`;
        });
    }

    renderAchievements();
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
    let subjects = loadData("studentGrades", []);

    const table = document.getElementById("gradesTable");
    const chart = document.getElementById("gradeChart");

    table.innerHTML = "";
    chart.innerHTML = "";

    subjects.forEach((s, i) => {
        const valid = typeof s.grade === "number";
        const status = valid ? (s.grade >= 75 ? "Passed" : "Failed") : "Not entered";
        const statusClass = valid ? (s.grade >= 75 ? "status-passed" : "status-failed") : "";

        table.innerHTML += `<tr>
            <td>${s.name}</td>
            <td>${s.code}</td>
            <td><input class="grade-input" type="number" min="0" max="100" value="${valid ? s.grade : ""}" data-index="${i}"></td>
            <td><span class="grade-status ${statusClass}">${status}</span></td>
        </tr>`;

        if (valid) {
            chart.innerHTML += `<div class="bar" style="height: ${s.grade}%" title="${s.code}: ${s.grade}"><span class="bar-label">${s.code}</span></div>`;
        }
    });

    table.querySelectorAll(".grade-input").forEach(input => {
        input.addEventListener("change", function () {
            const idx = this.dataset.index;
            const val = parseFloat(this.value);

            if (this.value === "") subjects[idx].grade = null;
            else if (val >= 0 && val <= 100) subjects[idx].grade = val;
            else {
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
        saveData("studentGrades", []);
        renderGrades();
        renderOverview();
    }
});

/* ==========================================
   5. ATTENDANCE
========================================== */
let calendarDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
const firstSchoolDate = new Date(2026, 6, 1);
const lastSchoolDate = new Date(2027, 3, 30);
let selectedDate = getLocalDate(new Date());

function getLocalDate(d = new Date()) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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
        days.innerHTML += '<div class="calendar-day empty"></div>';
    }

    for (let d = 1; d <= daysInMonth; d++) {
        const date = new Date(y, m, d);
        const key = getLocalDate(date);
        const status = att[key];
        const isToday = key === getLocalDate();
        const isSelected = key === selectedDate;

        const disabled = date < firstSchoolDate ||
            date > lastSchoolDate ||
            date > new Date();

        days.innerHTML += `<button class="calendar-day ${status ? 'day-' + status : ''} ${isToday ? 'today' : ''} ${isSelected ? 'selected' : ''}" ${disabled ? 'disabled' : ''} data-date="${key}">
            <span>${d}</span>${status ? '<span class="day-indicator"></span>' : ''}
        </button>`;
    }

    days.querySelectorAll(".calendar-day:not(.empty)").forEach(btn => {
        btn.addEventListener("click", function () {
            selectedDate = this.dataset.date;

            document.getElementById("selectedDate").textContent =
                new Date(selectedDate + "T12:00:00").toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric"
                });

            document.getElementById("attendanceStatus").value =
                att[selectedDate] || "present";

            renderAttendance();
        });
    });

    const total = Object.keys(att).length;
    const present = Object.values(att).filter(v => v === "present").length;

    document.getElementById("attPercent").textContent =
        total > 0 ? `${Math.round((present / total) * 100)}% Present` : "0% Present";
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

    assignments.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    assignments.forEach(a => {
        const dl = new Date(a.deadline);
        dl.setHours(0, 0, 0, 0);

        const diff = Math.ceil((dl - today) / (1000 * 60 * 60 * 24));

        let cls = a.completed
            ? "completed"
            : (diff < 0 ? "overdue" : (diff <= 3 ? "upcoming" : ""));

        list.innerHTML += `<div class="task-card ${cls}">
            <h5>${a.title}</h5>
            <p>${a.subject}</p>
            <div class="task-meta">
                <span>${dl.toLocaleDateString()}</span>
                <div class="task-actions">
                    ${!a.completed ? `<button class="btn-sm btn-complete" data-id="${a.id}">✓ Done</button>` : ''}
                    <button class="btn-sm btn-delete" data-id="${a.id}">✕</button>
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

                const stats = loadData("studyStats", { xp: 0, streak: 0 });
                stats.xp = (stats.xp || 0) + 10;

                saveData("studyStats", stats);

                addActivity(`Completed "${item.title}"`);
                renderAssignments();
                renderOverview();
            }
        };
    });

    list.querySelectorAll(".btn-delete").forEach(btn => {
        btn.onclick = () => {
            let assn = loadData("assignments", []);
            assn = assn.filter(a => a.id !== btn.dataset.id);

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
        let items = schedule[day].sort((a, b) => a.time.localeCompare(b.time));

        let html = `<div class="schedule-day"><h5>${day}</h5>`;

        items.forEach(item => {
            html += `<div class="schedule-item"><strong>${item.subject}</strong><small>${item.time} · ${item.room || ''}</small></div>`;
        });

        html += `</div>`;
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
        grid.innerHTML += `<div class="note-card">
            ${n.subject ? `<span class="note-subject">${n.subject}</span>` : ''}
            <h5>${n.title}</h5>
            <textarea class="note-content" data-id="${n.id}" rows="4">${n.content}</textarea>
            <div class="task-meta">
                <span>${new Date(n.date).toLocaleDateString()}</span>
                <button class="btn-sm btn-delete" data-id="${n.id}">✕</button>
            </div>
        </div>`;
    });

    grid.querySelectorAll(".note-content").forEach(ta => {
        ta.addEventListener("input", function () {
            const notes = loadData("notes", []);
            const note = notes.find(n => n.id === this.dataset.id);

            if (note) {
                note.content = this.value;
                saveData("notes", notes);
            }
        });
    });

    grid.querySelectorAll(".btn-delete").forEach(btn => {
        btn.onclick = () => {
            let notes = loadData("notes", []);
            notes = notes.filter(n => n.id !== btn.dataset.id);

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
        chip.className = "chip" + (platform === activePlatform ? " active" : "");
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
        badge.textContent = (platformIcons[item.platform] || "•") + " " + item.platform;

        const saveBtn = document.createElement("button");
        saveBtn.type = "button";
        saveBtn.className = "save-btn" + (isSaved ? " saved" : "");
        saveBtn.innerHTML = isSaved ? "★ Saved" : "☆ Save";

        saveBtn.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopPropagation();

            if (savedResources.includes(item.id)) {
                savedResources = savedResources.filter(id => id !== item.id);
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
        results.length + (results.length === 1 ? " resource" : " resources");
}

librarySearch.addEventListener("input", renderLibrary);

/* ==========================================
   10. FOCUS TIMER & ACHIEVEMENTS
========================================== */
let timerInterval = null;
let timerRemaining = 25 * 60;
let timerIsBreak = false;
let timerRunning = false;

function updateTimerDisplay() {
    const minutes = Math.floor(timerRemaining / 60);
    const seconds = timerRemaining % 60;

    document.getElementById("timerDisplay").textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

    document.getElementById("timerMode").textContent =
        timerIsBreak ? "Break Time" : "Focus Mode";

    document.getElementById("timerStart").textContent =
        timerRunning ? "Pause" : "Start";
}

function resetTimer() {
    clearInterval(timerInterval);

    timerInterval = null;
    timerRunning = false;
    timerIsBreak = false;

    timerRemaining =
        Math.max(1, Number(document.getElementById("focusDuration").value) || 25) * 60;

    updateTimerDisplay();
}

function finishTimerSession() {
    clearInterval(timerInterval);

    timerInterval = null;
    timerRunning = false;

    if (!timerIsBreak) {
        const stats = loadData("studyStats", {
            xp: 0,
            streak: 0,
            lastStudyDate: ""
        });

        const today = getLocalDate();

        stats.xp = (stats.xp || 0) + 25;

        if (stats.lastStudyDate !== today) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);

            stats.streak = stats.lastStudyDate === getLocalDate(yesterday)
                ? (stats.streak || 0) + 1
                : 1;

            stats.lastStudyDate = today;
        }

        saveData("studyStats", stats);

        addActivity("Completed a focus session (+25 XP)");

        alert("Focus session completed! You earned 25 XP.");

        timerIsBreak = true;

        timerRemaining =
            Math.max(1, Number(document.getElementById("breakDuration").value) || 5) * 60;

    } else {
        timerIsBreak = false;

        timerRemaining =
            Math.max(1, Number(document.getElementById("focusDuration").value) || 25) * 60;

        alert("Break finished. Ready for another focus session?");
    }

    updateTimerDisplay();
    renderAchievements();
}

document.getElementById("timerStart").addEventListener("click", function () {
    if (timerRunning) {
        clearInterval(timerInterval);

        timerInterval = null;
        timerRunning = false;

        updateTimerDisplay();
        return;
    }

    timerRunning = true;
    updateTimerDisplay();

    timerInterval = setInterval(() => {
        timerRemaining -= 1;

        updateTimerDisplay();

        if (timerRemaining <= 0) {
            finishTimerSession();
        }
    }, 1000);
});

document.getElementById("timerReset").addEventListener("click", resetTimer);

document.getElementById("focusDuration").addEventListener("change", () => {
    if (!timerRunning && !timerIsBreak) {
        resetTimer();
    }
});

function renderAchievements() {
    const stats = loadData("studyStats", {
        xp: 0,
        streak: 0
    });

    const xp = stats.xp || 0;
    const streak = stats.streak || 0;
    const levelProgress = xp % 100;

    document.getElementById("streakCount").textContent = streak;
    document.getElementById("xpBar").style.width = `${levelProgress}%`;

    document.getElementById("xpText").textContent =
        `${levelProgress} / 100 XP to next level`;

    const badges = [
        {
            title: "First Focus",
            detail: "Complete your first focus session",
            earned: xp >= 25,
            icon: "◷"
        },
        {
            title: "Getting Started",
            detail: "Earn 100 XP",
            earned: xp >= 100,
            icon: "✦"
        },
        {
            title: "Dedicated Learner",
            detail: "Earn 250 XP",
            earned: xp >= 250,
            icon: "★"
        },
        {
            title: "3-Day Streak",
            detail: "Study on 3 different days",
            earned: streak >= 3,
            icon: "🔥"
        }
    ];

    const grid = document.getElementById("badgesGrid");
    grid.innerHTML = "";

    badges.forEach(badge => {
        const item = document.createElement("div");
        item.className = `achievement-badge${badge.earned ? " earned" : ""}`;

        const icon = document.createElement("span");
        icon.className = "achievement-icon";
        icon.textContent = badge.icon;

        const title = document.createElement("strong");
        title.textContent = badge.title;

        const detail = document.createElement("small");
        detail.textContent = badge.detail;

        item.append(icon, title, detail);
        grid.appendChild(item);
    });
}

/* ==========================================
   11. LIVE CLOCK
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
   12. NAVIGATION & INIT
========================================== */
document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", function () {
        document.querySelectorAll(".nav-link").forEach(l => {
            l.classList.remove("active");
        });

        this.classList.add("active");
    });
});

window.addEventListener("DOMContentLoaded", initializeApp);