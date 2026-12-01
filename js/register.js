// document
//   .getElementById("registerForm")
//   .addEventListener("submit", function (event) {
//     event.preventDefault();

//     // Get user input
//     let name = document.getElementById("name").value.trim();
//     let userType = document.getElementById("userType").value;
//     let password = document.getElementById("password").value;
//     let confirmPassword = document.getElementById("confirmPassword").value;
//     let message = document.getElementById("message");

//     // Validate full name
//     if (name === "") {
//       message.textContent = "Please enter your full name.";
//       message.className = "error";
//       return;
//     }

//     // Validate user type
//     if (userType !== "Student" && userType !== "Teacher") {
//       message.textContent = "Please select a valid user type.";
//       message.className = "error";
//       return;
//     }

//     // Validate password length
//     if (password.length < 8) {
//       message.textContent = "Password must have at least 8 characters.";
//       message.className = "error";
//       return;
//     }

//     // Validate matching passwords
//     if (password !== confirmPassword) {
//       message.textContent = "Passwords do not match.";
//       message.className = "error";
//       return;
//     }

//     // Frontend validation successful
//     message.textContent = "Validation successful. Backend connection required.";
//     message.className = "success";
//   });



// const registerForm = document.querySelector("form");

// if (registerForm) {
//   registerForm.addEventListener("submit", async (e) => {
//     e.preventDefault();

//     // Grab inputs safely by id, name attribute, or position in the form
//     const textInputs = registerForm.querySelectorAll(
//       'input[type="text"], input[type="tel"], input:not([type])',
//     );
//     const passInputs = registerForm.querySelectorAll('input[type="password"]');
//     const selectInput = registerForm.querySelector("select");

//     const name = (
//       document.getElementById("fullName")?.value ||
//       registerForm.querySelector('[name*="name" i]')?.value ||
//       textInputs[0]?.value ||
//       ""
//     ).trim();

//     const user_type = (
//       document.getElementById("userType")?.value ||
//       selectInput?.value ||
//       "Student"
//     ).trim();

//     const contact = (
//       document.getElementById("contact")?.value ||
//       registerForm.querySelector('[name*="contact" i]')?.value ||
//       textInputs[1]?.value ||
//       ""
//     ).trim();

//     const password =
//       document.getElementById("password")?.value || passInputs[0]?.value || "";

//     const confirmPassword =
//       document.getElementById("confirmPassword")?.value ||
//       passInputs[1]?.value ||
//       "";

//     if (!name || !password) {
//       alert("Please fill in your Full Name and Password.");
//       return;
//     }

//     if (confirmPassword && password !== confirmPassword) {
//       alert("Passwords do not match.");
//       return;
//     }

//     try {
//       const res = await fetch("api/register.php", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({
//           name,
//           password,
//           contact,
//           user_type,
//           role: "Librarian", // must be 'Librarian' or 'Admin' per chk_user_role
//         }),
//       });

//       const data = await res.json();

//       if (!res.ok || !data.success) {
//         alert(data.message || "Registration failed.");
//         return;
//       }

//       alert("Account created!");
//       window.location.href = "login.html";
//     } catch (err) {
//       console.error(err);
//       alert("Error connecting to backend.");
//     }
//   });
// }



// new code

document
  .getElementById("registerForm")
  .addEventListener("submit", function (event) {
    event.preventDefault();

    // Get user input
    let name = document.getElementById("name").value.trim();
    let userType = document.getElementById("userType").value;
    let password = document.getElementById("password").value;
    let confirmPassword = document.getElementById("confirmPassword").value;
    let message = document.getElementById("message");

    // Validate full name
    if (name === "") {
      message.textContent = "Please enter your full name.";
      message.className = "error";
      return;
    }

    // Validate user type
    if (userType !== "Student" && userType !== "Teacher") {
      message.textContent = "Please select a valid user type.";
      message.className = "error";
      return;
    }

    // Validate password length
    if (password.length < 8) {
      message.textContent = "Password must have at least 8 characters.";
      message.className = "error";
      return;
    }

    // Validate matching passwords
    if (password !== confirmPassword) {
      message.textContent = "Passwords do not match.";
      message.className = "error";
      return;
    }

    // Frontend validation successful
    message.textContent = "Validation successful. Backend connection required.";
    message.className = "success";
  });



const registerForm = document.querySelector("form");

if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    // Grab inputs safely by id, name attribute, or position in the form
    const textInputs = registerForm.querySelectorAll(
      'input[type="text"], input[type="tel"], input:not([type])',
    );
    const passInputs = registerForm.querySelectorAll('input[type="password"]');
    const selectInput = registerForm.querySelector("select");

    const name = (
      document.getElementById("fullName")?.value ||
      registerForm.querySelector('[name*="name" i]')?.value ||
      textInputs[0]?.value ||
      ""
    ).trim();

    const user_type = (
      document.getElementById("userType")?.value ||
      selectInput?.value ||
      "Student"
    ).trim();

    const contact = (
      document.getElementById("contact")?.value ||
      registerForm.querySelector('[name*="contact" i]')?.value ||
      textInputs[1]?.value ||
      ""
    ).trim();

    const password =
      document.getElementById("password")?.value || passInputs[0]?.value || "";

    const confirmPassword =
      document.getElementById("confirmPassword")?.value ||
      passInputs[1]?.value ||
      "";

    if (!name || !password) {
      alert("Please fill in your Full Name and Password.");
      return;
    }

    if (confirmPassword && password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    try {
      const res = await fetch("api/register.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          password,
          contact,
          user_type,
          role: "Librarian", // must be 'Librarian' or 'Admin' per chk_user_role
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(data.message || "Registration failed.");
        return;
      }

      alert("Account created!");
      window.location.href = "login.html";
    } catch (err) {
      console.error(err);
      alert("Error connecting to backend.");
    }
  });
}