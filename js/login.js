// // Get HTML elements

// const loginForm = document.getElementById("loginForm");
// const username = document.getElementById("username");
// const password = document.getElementById("password");
// const showPassword = document.getElementById("showPassword");
// const message = document.getElementById("message");

// // Show or Hide Password

// showPassword.addEventListener("change", function () {
//   if (showPassword.checked) {
//     password.type = "text";
//   } else {
//     password.type = "password";
//   }
// });

// // Login Form Validation

// loginForm.addEventListener("submit", function (event) {
//   event.preventDefault();

//   // Validate username

//   if (username.value.trim() === "") {
//     message.textContent = "Please enter your username.";
//     message.className = "error";
//     return;
//   }

//   // Validate password

//   if (password.value === "") {
//     message.textContent = "Please enter your password.";
//     message.className = "error";
//     return;
//   }

//   // Frontend validation successful

//   message.textContent = "Validation successful. Backend connection required.";

//   message.className = "success";
// });

// const loginForm = document.querySelector("form");

// if (loginForm) {
//   loginForm.addEventListener("submit", async (e) => {
//     e.preventDefault();

//     const textInputs = loginForm.querySelectorAll(
//       'input[type="text"], input:not([type])',
//     );
//     const passInput = loginForm.querySelector('input[type="password"]');

//     const name = (
//       document.getElementById("username")?.value ||
//       document.getElementById("loginName")?.value ||
//       loginForm.querySelector('[name*="user" i], [name*="name" i]')?.value ||
//       textInputs[0]?.value ||
//       ""
//     ).trim();

//     const password =
//       document.getElementById("password")?.value ||
//       document.getElementById("loginPassword")?.value ||
//       passInput?.value ||
//       "";

//     if (!name || !password) {
//       alert("Please enter your username and password.");
//       return;
//     }

//     try {
//       const res = await fetch("api/login.php", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ name, password }),
//       });

//       const data = await res.json();

//       if (!res.ok || !data.success) {
//         alert(data.message || "Invalid credentials.");
//         return;
//       }

//       localStorage.setItem("libreschool_user", JSON.stringify(data.user));
//       window.location.href = "dashboard.html";
//     } catch (err) {
//       console.error(err);
//       alert("Error connecting to login backend.");
//     }
//   });
// }

// new code

// // Get HTML elements
// const loginForm =
//   document.getElementById("loginForm") || document.querySelector("form");
// const usernameInput =
//   document.getElementById("username") ||
//   document.getElementById("loginName") ||
//   loginForm?.querySelector('input[type="text"], input:not([type])');
// const passwordInput =
//   document.getElementById("password") ||
//   document.getElementById("loginPassword") ||
//   loginForm?.querySelector('input[type="password"]');
// const showPassword = document.getElementById("showPassword");
// const message = document.getElementById("message");

// function setMessage(text, type = "error") {
//   if (message) {
//     message.textContent = text;
//     message.className = type;
//   } else {
//     alert(text);
//   }
// }

// // Show or Hide Password
// if (showPassword && passwordInput) {
//   showPassword.addEventListener("change", function () {
//     passwordInput.type = showPassword.checked ? "text" : "password";
//   });
// }

// // Login Form Validation & Backend Request
// if (loginForm) {
//   loginForm.addEventListener("submit", async function (event) {
//     event.preventDefault();

//     const name = (usernameInput?.value || "").trim();
//     const password = passwordInput?.value || "";

//     if (name === "") {
//       setMessage("Please enter your username.", "error");
//       return;
//     }

//     if (password === "") {
//       setMessage("Please enter your password.", "error");
//       return;
//     }

//     setMessage("Logging in...", "success");

//     try {
//       const res = await fetch("api/login.php", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ name, password }),
//       });

//       const data = await res.json();

//       if (!res.ok || !data.success) {
//         setMessage(data.message || "Invalid username or password.", "error");
//         return;
//       }

//       if (data.user) {
//         localStorage.setItem("libreschool_user", JSON.stringify(data.user));
//       }

//       setMessage("Login successful! Redirecting...", "success");
//       window.location.href = "dashboard.html";
//     } catch (err) {
//       console.error("Login fetch error:", err);
//       setMessage("Error connecting to login backend.", "error");
//     }
//   });
// }


//newer code
// Get HTML elements
const loginForm =
  document.getElementById("loginForm") || document.querySelector("form");
const usernameInput =
  document.getElementById("username") ||
  document.getElementById("loginName") ||
  loginForm?.querySelector('input[type="text"], input:not([type])');
const passwordInput =
  document.getElementById("password") ||
  document.getElementById("loginPassword") ||
  loginForm?.querySelector('input[type="password"]');
const showPassword = document.getElementById("showPassword");
const message = document.getElementById("message");

function setMessage(text, type = "error") {
  if (message) {
    message.textContent = text;
    message.className = type;
  } else {
    alert(text);
  }
}

// Show or Hide Password
if (showPassword && passwordInput) {
  showPassword.addEventListener("change", function () {
    passwordInput.type = showPassword.checked ? "text" : "password";
  });
}

// Login Form Validation & Backend Request
if (loginForm) {
  loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const name = (usernameInput?.value || "").trim();
    const password = passwordInput?.value || "";

    if (name === "") {
      setMessage("Please enter your username.", "error");
      return;
    }

    if (password === "") {
      setMessage("Please enter your password.", "error");
      return;
    }

    setMessage("Logging in...", "success");

    try {
      const res = await fetch("api/login.php", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setMessage(data.message || "Invalid username or password.", "error");
        return;
      }

      if (data.user) {
        localStorage.setItem("libreschool_user", JSON.stringify(data.user));
      }

      setMessage("Login successful! Redirecting...", "success");
      window.location.href = "dashboard.html";
    } catch (err) {
      console.error("Login fetch error:", err);
      setMessage("Error connecting to login backend.", "error");
    }
  });
}
