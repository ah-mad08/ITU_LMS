    // Import the functions you need from the SDKs you need
   import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, addDoc, getDocs, doc, setDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
    // TODO: Add SDKs for Firebase products that you want to use
    // https://firebase.google.com/docs/web/setup#available-libraries

    // Your web app's Firebase configuration
    // For Firebase JS SDK v7.20.0 and later, measurementId is optional
    const firebaseConfig = {
    apiKey: "AIzaSyC0Xpvi1Bs5xptGMbrPDXRfJ8k_0ttQw6k",
    authDomain: "itu-lms-cs26030.firebaseapp.com",
    projectId: "itu-lms-cs26030",
    storageBucket: "itu-lms-cs26030.firebasestorage.app",
    messagingSenderId: "435296945269",
    appId: "1:435296945269:web:8a4c29a988b8a37346e43c",
    measurementId: "G-8V1KN0ELND"
    };

    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    const db = getFirestore(app);

    let currentUser = null;
    let isRegisterMode = false;
    let coursesCache = [];
    let assignmentsCache = [];
    let selectedCourseId = null;

    const tabLogin = document.getElementById("tab-login");
    const tabRegister = document.getElementById("tab-register");
    const authName = document.getElementById("auth-name");
    const authSubmitBtn = document.getElementById("auth-submit-btn");
    const authError = document.getElementById("auth-error");

    tabLogin.onclick = () => {
    isRegisterMode = false;
    tabLogin.classList.add("active");
    tabRegister.classList.remove("active");
    authName.classList.add("hidden");
    authName.required = false;
    authSubmitBtn.textContent = "Login";
    authError.textContent = "";
    };

    tabRegister.onclick = () => {
    isRegisterMode = true;
    tabRegister.classList.add("active");
    tabLogin.classList.remove("active");
    authName.classList.remove("hidden");
    authName.required = true;
    authSubmitBtn.textContent = "Register";
    authError.textContent = "";
    };

    document.getElementById("auth-form").onsubmit = async (e) => {
    e.preventDefault();
    authError.textContent = "";
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const name = authName.value.trim();

    try {
        if (isRegisterMode) {
        const cred = await createUserWithEmailAndPassword(auth, email, password);
        await setDoc(doc(db, "users", cred.user.uid), {
            name,
            email,
            createdAt: serverTimestamp()
        });
        } else {
        await signInWithEmailAndPassword(auth, email, password);
        }
    } catch (err) {
        authError.textContent = err.message;
    }
    };

    document.getElementById("logout-btn").onclick = () => signOut(auth);

    onAuthStateChanged(auth, async (user) => {
    currentUser = user;
    if (user) {
        document.getElementById("auth-section").classList.add("hidden");
        document.getElementById("app-section").classList.remove("hidden");
        document.getElementById("user-display").textContent = user.email;
        await loadAllData();
    } else {
        document.getElementById("auth-section").classList.remove("hidden");
        document.getElementById("app-section").classList.add("hidden");
    }
    });

    document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.onclick = () => showView(btn.dataset.view);
    });

    function showView(viewName) {
    document.querySelectorAll(".view").forEach((v) => v.classList.add("hidden"));
    document.getElementById(`view-${viewName}`).classList.remove("hidden");
    document.querySelectorAll(".nav-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.view === viewName);
    });
    }

    async function loadAllData() {
    const courseSnap = await getDocs(collection(db, "courses"));
    coursesCache = courseSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    const assignSnap = await getDocs(collection(db, "assignments"));
    assignmentsCache = assignSnap.docs.map((d) => ({ id: d.id, ...d.data() }));

    renderDashboard();
    renderCourses();
    renderAllAssignments();
    if (selectedCourseId) renderCourseDetails(selectedCourseId);
    }

    function renderDashboard() {
    const completedCount = assignmentsCache.filter((a) => (a.completedBy || []).includes(currentUser.uid)).length;
    document.getElementById("stat-courses").textContent = coursesCache.length;
    document.getElementById("stat-assignments").textContent = assignmentsCache.length;
    document.getElementById("stat-completed").textContent = completedCount;

    const dashCourses = document.getElementById("dash-courses-list");
    dashCourses.innerHTML = coursesCache.length
        ? coursesCache.map((c) => `
            <div class="list-item">
            <div><strong>${c.code} - ${c.name}</strong><br><small>Instructor: ${c.instructor}</small></div>
            <button class="btn-complete" onclick="openCourse('${c.id}')">Open</button>
            </div>`).join("")
        : "<p>No courses yet. Add one in the Courses tab.</p>";

    const dashAssigns = document.getElementById("dash-assignments-list");
    dashAssigns.innerHTML = assignmentsCache.length
        ? assignmentsCache.slice(0, 5).map((a) => renderAssignmentItem(a)).join("")
        : "<p>No upcoming assignments.</p>";
    }

    function renderCourses() {
    const grid = document.getElementById("courses-grid");
    grid.innerHTML = coursesCache.length
        ? coursesCache.map((c) => `
            <div class="course-card" onclick="openCourse('${c.id}')">
            <span class="badge">${c.code}</span>
            <h3>${c.name}</h3>
            <p style="color:#64748b; font-size:0.9rem; margin:0.4rem 0;">${c.instructor}</p>
            <p style="font-size:0.9rem;">${c.description}</p>
            </div>`).join("")
        : "<p>No courses added yet.</p>";
    }

    document.getElementById("add-course-form").onsubmit = async (e) => {
    e.preventDefault();
    await addDoc(collection(db, "courses"), {
        code: document.getElementById("course-code").value.trim(),
        name: document.getElementById("course-name").value.trim(),
        instructor: document.getElementById("course-instructor").value.trim(),
        description: document.getElementById("course-desc").value.trim(),
        createdBy: currentUser.uid,
        createdAt: serverTimestamp()
    });
    e.target.reset();
    await loadAllData();
    };

    window.openCourse = (courseId) => {
    selectedCourseId = courseId;
    renderCourseDetails(courseId);
    showView("course-details");
    };

    document.getElementById("back-to-courses").onclick = () => showView("courses");

    function renderCourseDetails(courseId) {
    const course = coursesCache.find((c) => c.id === courseId);
    if (!course) return;
    document.getElementById("course-detail-header").innerHTML = `
        <span class="badge">${course.code}</span>
        <h2>${course.name}</h2>
        <p><strong>Instructor:</strong> ${course.instructor}</p>
        <p style="margin-top:0.5rem;">${course.description}</p>
    `;
    const courseAssigns = assignmentsCache.filter((a) => a.courseId === courseId);
    document.getElementById("course-assignments-list").innerHTML = courseAssigns.length
        ? courseAssigns.map((a) => renderAssignmentItem(a)).join("")
        : "<p>No assignments for this course yet.</p>";
    }

    document.getElementById("add-assignment-form").onsubmit = async (e) => {
    e.preventDefault();
    if (!selectedCourseId) return;
    const course = coursesCache.find((c) => c.id === selectedCourseId);
    await addDoc(collection(db, "assignments"), {
        courseId: selectedCourseId,
        courseCode: course ? course.code : "",
        title: document.getElementById("assign-title").value.trim(),
        description: document.getElementById("assign-desc").value.trim(),
        deadline: document.getElementById("assign-deadline").value,
        completedBy: [],
        createdAt: serverTimestamp()
    });
    e.target.reset();
    await loadAllData();
    };

    function renderAllAssignments() {
    document.getElementById("all-assignments-list").innerHTML = assignmentsCache.length
        ? assignmentsCache.map((a) => renderAssignmentItem(a)).join("")
        : "<p>No assignments available.</p>";
    }

    function renderAssignmentItem(a) {
    const isDone = (a.completedBy || []).includes(currentUser.uid);
    return `
        <div class="list-item ${isDone ? "completed" : ""}">
        <div>
            <span class="badge">${a.courseCode || "Course"}</span>
            <strong>${a.title}</strong>
            <p style="font-size:0.85rem; color:#475569;">${a.description}</p>
            <small>Deadline: ${a.deadline}</small>
        </div>
        <button class="btn-complete ${isDone ? "done" : ""}" onclick="toggleComplete('${a.id}', ${isDone})">
            ${isDone ? "✓ Completed" : "Mark Completed"}
        </button>
        </div>`;
    }

    window.toggleComplete = async (assignId, currentlyDone) => {
    const ref = doc(db, "assignments", assignId);
    await updateDoc(ref, {
        completedBy: currentlyDone ? arrayRemove(currentUser.uid) : arrayUnion(currentUser.uid)
    });
    await loadAllData();
    };