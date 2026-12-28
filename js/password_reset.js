(function () {
  const panel = document.getElementById("resetPanel");
  const list = document.getElementById("resetList");
  const result = document.getElementById("resetResult");

  function cell(text) {
    const td = document.createElement("td");
    td.textContent = text;          // textContent = selamat daripada XSS
    return td;
  }

  async function loadRequests() {
    let res;
    try {
      res = await fetch("api/password_request.php", { credentials: "same-origin" });
    } catch (e) {
      return;
    }
    if (!res.ok) return;            // student/teacher: panel kekal tersembunyi

    const data = await res.json();
    panel.hidden = false;
    list.innerHTML = "";

    if (!data.requests.length) {
      const p = document.createElement("p");
      p.className = "empty";
      p.textContent = "No pending requests.";
      list.appendChild(p);
      return;
    }

    const wrap = document.createElement("div");
    wrap.className = "table-wrapper";
    const t = document.createElement("table");
    t.innerHTML =
      "<thead><tr><th>User</th><th>Type</th><th>Contact</th><th>Requested</th><th>Action</th></tr></thead>";
    const tb = document.createElement("tbody");

    data.requests.forEach(r => {
      const tr = document.createElement("tr");
      tr.appendChild(cell(r.Name));
      tr.appendChild(cell(r.User_type));
      tr.appendChild(cell(r.Contact || "-"));
      tr.appendChild(cell(r.Requested_at));

      const td = document.createElement("td");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "primary-btn";
      btn.textContent = "Reset";
      btn.addEventListener("click", () => resetPassword(r, btn));
      td.appendChild(btn);
      tr.appendChild(td);

      tb.appendChild(tr);
    });

    t.appendChild(tb);
    wrap.appendChild(t);
    list.appendChild(wrap);
  }

  async function resetPassword(r, btn) {
    if (!confirm("Verify " + r.Name + "'s identity first. Reset password?")) return;
    btn.disabled = true;

    const res = await fetch("api/reset_password.php", {
      method: "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ request_id: Number(r.Request_id) })
    });
    const data = await res.json();

    if (!res.ok || !data.success) {
      result.textContent = data.message || "Reset failed.";
      btn.disabled = false;
      return;
    }

    result.textContent =
      "Temporary password for " + data.name + ": " + data.temp_password +
      "  (shown once only. Give it to the user at the counter.)";
    loadRequests();
  }

  loadRequests();
})();