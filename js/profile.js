// Papar maklumat user yang log masuk (disimpan oleh login.js)
let user = {};
try {
    user = JSON.parse(localStorage.getItem("libreschool_user")) || {};
} catch (e) {}

const fields = { userId: user.user_id, userName: user.name, userType: user.user_type, userRole: user.role };
for (const [id, value] of Object.entries(fields)) {
    document.getElementById(id).textContent = value || "-";
}

document.getElementById("logoutLink").addEventListener("click", () => {
    localStorage.removeItem("libreschool_user");
});
