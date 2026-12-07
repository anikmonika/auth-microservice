const $ = (id) => document.getElementById(id);
const authView = $("auth-view"), dashboard = $("dashboard"), message = $("message");
function showMessage(text, error = true) { message.textContent = text; message.style.color = error ? "#b00020" : "#16733a"; }
function showLogin() {
  $("login-form").classList.remove("hidden"); $("register-form").classList.add("hidden");
  $("login-tab").classList.add("active"); $("register-tab").classList.remove("active"); showMessage("");
}
function showRegister() {
  $("login-form").classList.add("hidden"); $("register-form").classList.remove("hidden");
  $("register-tab").classList.add("active"); $("login-tab").classList.remove("active"); showMessage("");
}
async function api(url, data) {
  const response = await fetch(url, { method: data ? "POST" : "GET", headers: data ? {"Content-Type":"application/json"} : {}, body: data ? JSON.stringify(data) : undefined, credentials:"same-origin" });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Request gagal.");
  return result;
}
function showDashboard(username) {
  authView.classList.add("hidden"); dashboard.classList.remove("hidden");
  $("username").textContent = username; showMessage("");
}
$("login-tab").onclick = showLogin; $("register-tab").onclick = showRegister;
$("to-register").onclick = (e) => { e.preventDefault(); showRegister(); };
$("to-login").onclick = (e) => { e.preventDefault(); showLogin(); };

$("login-form").onsubmit = async (e) => {
  e.preventDefault(); const data = Object.fromEntries(new FormData(e.target));
  try { const result = await api("/api/login", data); showDashboard(result.username); }
  catch (err) { showMessage(err.message); }
};
$("register-form").onsubmit = async (e) => {
  e.preventDefault(); const data = Object.fromEntries(new FormData(e.target));
  try { const result = await api("/api/register", data); showDashboard(result.username); }
  catch (err) { showMessage(err.message); }
};
$("logout").onclick = async () => {
  try { await api("/api/logout", {}); dashboard.classList.add("hidden"); authView.classList.remove("hidden"); showLogin(); }
  catch (err) { showMessage(err.message); }
};
(async () => {
  try { const me = await api("/api/me"); showDashboard(me.username); }
  catch { authView.classList.remove("hidden"); dashboard.classList.add("hidden"); showLogin(); }
})();
