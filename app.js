import { auth, db, storage, A, F, S } from "./firebase.js";

const $ = (s) => document.querySelector(s);
const view = $("#view");
let me = null, role = "student", profile = null;

/* ---------- helpers ---------- */
const esc = (t = "") => String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); setTimeout(() => t.classList.remove("show"), 2600); }
const loading = () => (view.innerHTML = '<div class="spinner"></div>');
const errMsg = (e) => ({ "auth/invalid-credential": "Wrong email or password.", "auth/email-already-in-use": "This email is already registered.", "auth/weak-password": "Password must be at least 6 characters.", "auth/invalid-email": "Enter a valid email address." }[e.code] || e.message);

async function compress(file, max = 1280) {
  if (!file.type.startsWith("image/")) return file;
  const img = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = img.width * k; c.height = img.height * k;
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, "image/jpeg", 0.82));
}
async function upload(path, file) {
  if (!file) return "";
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("Photo must be JPG, PNG or WebP.");
  if (file.size > 8 * 1024 * 1024) throw new Error("Photo must be under 8 MB.");
  const blob = await compress(file);
  const r = S.ref(storage, path);
  await S.uploadBytes(r, blob, { contentType: "image/jpeg" });
  return S.getDownloadURL(r);
}

/* ---------- theme ---------- */
const applyTheme = (t) => document.documentElement.setAttribute("data-theme", t);
applyTheme(localStorage.getItem("theme") || "light");
$("#themeBtn").onclick = () => {
  const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", t); applyTheme(t);
};
$("#logoutBtn").onclick = () => A.signOut(auth);

/* ---------- welcome screen ---------- */
const WELCOME_DEFAULT = { enabled: true, name: "Admin", intro: "Welcome to TG College.", message: "Connect with students across Bangladesh.", photo: "", facebook: "" };
async function showWelcome() {
  if (sessionStorage.getItem("welcomed")) return;
  let w = WELCOME_DEFAULT;
  try { const s = await F.getDoc(F.doc(db, "settings", "welcome")); if (s.exists()) w = { ...w, ...s.data() }; } catch (e) { /* use defaults */ }
  if (!w.enabled) return;
  const el = $("#welcome");
  const fb = /^https:\/\//.test(w.facebook) ? `<p><a href="${esc(w.facebook)}" target="_blank" rel="noopener">Facebook profile</a></p>` : "";
  el.innerHTML = `<div class="card">
    ${w.photo ? `<img class="avatar" src="${esc(w.photo)}" alt="">` : ""}
    <h2>${esc(w.name)}</h2><p class="muted">${esc(w.intro)}</p>${fb}
    <p style="margin:14px 0">${esc(w.message)}</p>
    <div class="row" style="justify-content:center"><button class="btn" id="enter">Enter website</button><button class="btn ghost" id="skip">Skip</button></div></div>`;
  el.classList.remove("hidden");
  const close = () => { sessionStorage.setItem("welcomed", "1"); el.classList.add("hidden"); };
  $("#enter").onclick = close; $("#skip").onclick = close;
}

/* ---------- auth screens ---------- */
function authView(mode = "login") {
  $("#nav").classList.add("hidden"); $("#logoutBtn").classList.add("hidden");
  const reg = mode === "register";
  view.innerHTML = `<form class="card" id="authForm">
    <div class="tabs"><button type="button" class="btn ${reg ? "ghost" : ""}" data-m="login">Log in</button><button type="button" class="btn ${reg ? "" : "ghost"}" data-m="register">Register</button></div>
    ${reg ? `<input name="name" placeholder="Full name" required>` : ""}
    <input name="email" type="email" placeholder="Email" required>
    <input name="password" type="password" placeholder="Password (6+ characters)" minlength="6" required>
    ${reg ? `<input name="college" placeholder="College name" required><input name="department" placeholder="Department" required>
      <input name="year" placeholder="Academic year (e.g. HSC 1st year)" required><input name="studentId" placeholder="Student ID (optional)">
      <textarea name="bio" rows="2" maxlength="200" placeholder="Short bio"></textarea>
      <label>Profile photo</label><input name="photo" type="file" accept="image/*">` : ""}
    <button class="btn" style="width:100%;margin-top:8px">${reg ? "Create account" : "Log in"}</button>
    ${reg ? "" : `<p class="muted" style="margin-top:10px"><a href="#" id="forgot">Forgot password?</a></p>`}
  </form>`;
  view.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => authView(b.dataset.m)));
  const f = $("#authForm");
  if (!reg) $("#forgot").onclick = async (e) => {
    e.preventDefault();
    const email = f.email.value.trim();
    if (!email) return toast("Enter your email first.");
    try { await A.sendPasswordResetEmail(auth, email); toast("Reset link sent. Check your email."); } catch (x) { toast(errMsg(x)); }
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const btn = f.querySelector("button.btn:last-of-type"); btn.disabled = true;
    try {
      if (!reg) await A.signInWithEmailAndPassword(auth, f.email.value.trim(), f.password.value);
      else {
        const cred = await A.createUserWithEmailAndPassword(auth, f.email.value.trim(), f.password.value);
        const photoURL = await upload(`users/${cred.user.uid}/avatar.jpg`, f.photo.files[0]);
        await F.setDoc(F.doc(db, "users", cred.user.uid), {
          name: f.name.value.trim(), email: cred.user.email, college: f.college.value.trim(), department: f.department.value.trim(),
          year: f.year.value.trim(), studentId: f.studentId.value.trim(), bio: f.bio.value.trim(), photoURL, coverURL: "",
          verified: false, status: "active", role: "student", privacy: "public", createdAt: F.serverTimestamp()
        });
        await A.updateProfile(cred.user, { displayName: f.name.value.trim() });
      }
    } catch (x) { toast(errMsg(x)); btn.disabled = false; }
  };
}

/* ---------- pages ---------- */
function homeView() {
  view.innerHTML = `<div class="card"><h2>Welcome, ${esc(profile?.name)}</h2>
    <p class="muted">The news feed arrives in the next build step.</p></div>`;
}
const stub = (t) => () => (view.innerHTML = `<div class="card"><h2>${t}</h2><p class="muted">Coming in the next build step.</p></div>`);

function profileView() {
  const p = profile;
  view.innerHTML = `<div class="card" style="padding:0;overflow:hidden">
    <div class="cover" style="${p.coverURL ? `background-image:url('${esc(p.coverURL)}')` : ""}"></div>
    <div style="padding:0 16px 16px"><img class="avatar big" src="${esc(p.photoURL)}" alt="">
      <h2>${esc(p.name)} ${p.verified ? '<span class="badge">Verified</span>' : ""}</h2>
      <p class="muted">${esc(p.college)} · ${esc(p.department)} · ${esc(p.year)}</p>
      <p>${esc(p.bio)}</p>
      <div class="row" style="margin-top:12px"><button class="btn ghost" id="editBtn">Edit profile</button></div></div></div>
    <form class="card hidden" id="editForm">
      <label>Name</label><input name="name" value="${esc(p.name)}" required>
      <label>College</label><input name="college" value="${esc(p.college)}" required>
      <label>Department</label><input name="department" value="${esc(p.department)}" required>
      <label>Academic year</label><input name="year" value="${esc(p.year)}" required>
      <label>Bio</label><textarea name="bio" rows="2" maxlength="200">${esc(p.bio)}</textarea>
      <label>Privacy</label><select name="privacy"><option value="public">Public</option><option value="friends">Friends only</option></select>
      <label>New profile photo</label><input name="photo" type="file" accept="image/*">
      <label>New cover photo</label><input name="cover" type="file" accept="image/*">
      <button class="btn" style="margin-top:8px">Save changes</button></form>`;
  $("#editBtn").onclick = () => $("#editForm").classList.toggle("hidden");
  const f = $("#editForm"); f.privacy.value = p.privacy || "public";
  f.onsubmit = async (e) => {
    e.preventDefault();
    try {
      const up = {
        name: f.name.value.trim(), college: f.college.value.trim(), department: f.department.value.trim(),
        year: f.year.value.trim(), bio: f.bio.value.trim(), privacy: f.privacy.value
      };
      const a = await upload(`users/${me.uid}/avatar.jpg`, f.photo.files[0]); if (a) up.photoURL = a;
      const c = await upload(`users/${me.uid}/cover.jpg`, f.cover.files[0]); if (c) up.coverURL = c;
      await F.updateDoc(F.doc(db, "users", me.uid), up);
      profile = { ...profile, ...up }; toast("Saved changes"); profileView();
    } catch (x) { toast(errMsg(x)); }
  };
}

/* Admin: role comes from /roles/{uid}, which only a Super Admin (or the trusted Admin SDK) can write. */
function adminView() {
  if (!["superadmin", "moderator"].includes(role)) { view.innerHTML = '<div class="card"><h2>Not allowed</h2><p class="muted">This area is for administrators.</p></div>'; return; }
  const isSuper = role === "superadmin";
  view.innerHTML = `<div class="card"><h2>Admin dashboard</h2><p class="muted">Signed in as ${role}.</p></div>
    <div class="card" id="stats"><div class="spinner"></div></div>
    ${isSuper ? `<form class="card" id="welForm"><h3>Welcome screen</h3>
      <label><input type="checkbox" name="enabled" style="width:auto"> Show welcome screen</label>
      <input name="name" placeholder="Admin name"><input name="intro" placeholder="Introduction">
      <input name="facebook" placeholder="Facebook link (https://…)"><input name="message" placeholder="Welcome message">
      <label>Admin photo</label><input name="photo" type="file" accept="image/*"><button class="btn">Save welcome screen</button></form>` : ""}`;
  F.getCountFromServer(F.collection(db, "users")).then((s) => ($("#stats").innerHTML = `<h3>Registered students</h3><p style="font-size:2rem;font-weight:700">${s.data().count}</p>`)).catch(() => ($("#stats").innerHTML = "<p class='muted'>Could not load stats.</p>"));
  if (!isSuper) return;
  const f = $("#welForm");
  F.getDoc(F.doc(db, "settings", "welcome")).then((s) => { const d = { ...WELCOME_DEFAULT, ...(s.data() || {}) }; f.enabled.checked = d.enabled; ["name", "intro", "facebook", "message"].forEach((k) => (f[k].value = d[k] || "")); });
  f.onsubmit = async (e) => {
    e.preventDefault();
    const d = { enabled: f.enabled.checked, name: f.name.value.trim(), intro: f.intro.value.trim(), facebook: f.facebook.value.trim(), message: f.message.value.trim() };
    try { const u = await upload("settings/admin.jpg", f.photo.files[0]); if (u) d.photo = u; await F.setDoc(F.doc(db, "settings", "welcome"), d, { merge: true }); toast("Saved welcome screen"); } catch (x) { toast(errMsg(x)); }
  };
}

/* ---------- router ---------- */
const routes = { "/home": homeView, "/explore": stub("Explore"), "/post": stub("Create post"), "/notifications": stub("Notifications"), "/profile": profileView, "/admin": adminView };
function route() {
  if (!me || !profile) return;
  const path = location.hash.slice(1) || "/home";
  document.querySelectorAll("#nav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + path));
  (routes[path] || homeView)();
}
addEventListener("hashchange", route);

/* ---------- auth state ---------- */
A.onAuthStateChanged(auth, async (u) => {
  me = u;
  if (!u) { profile = null; role = "student"; authView(); return showWelcome(); }
  loading();
  try {
    const [p, r] = await Promise.all([F.getDoc(F.doc(db, "users", u.uid)), F.getDoc(F.doc(db, "roles", u.uid))]);
    if (!p.exists()) { await new Promise((ok) => setTimeout(ok, 1200)); return location.reload(); }
    profile = p.data(); role = r.exists() ? r.data().role : "student";
    if (profile.status === "banned" || profile.status === "suspended") { await A.signOut(auth); return toast("Your account is " + profile.status + "."); }
    $("#nav").classList.remove("hidden"); $("#logoutBtn").classList.remove("hidden");
    $("#adminLink").classList.toggle("hidden", !["superadmin", "moderator"].includes(role));
    showWelcome(); route();
  } catch (e) { view.innerHTML = `<div class="card"><h2>Could not load your account</h2><p class="muted">${esc(e.message)}</p></div>`; }
});
