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

const registerForm = document.getElementById("registerForm");

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    // Get user input
    const name = document.getElementById("name").value.trim();
    const userType = document.getElementById("userType").value;
    const contact = document.getElementById("contact").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const message = document.getElementById("message");
    const submitButton = registerForm.querySelector('[type="submit"]');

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

    // Prevent repeated submission
    submitButton.disabled = true;
    message.textContent = "Creating your account...";
    message.className = "";

    try {

        // Send registration data to backend
        const response = await fetch("api/register.php", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                name: name,
                user_type: userType,
                contact: contact,
                password: password
            })
        });

        const data = await response.json();

        // Handle registration failure
        if (!response.ok || !data.success) {
            message.textContent = data.message || "Registration failed.";
            message.className = "error";
            return;
        }

        // Registration successful
        message.textContent = "Account created successfully!";
        message.className = "success";

        alert("Account created successfully!");

        // Redirect to login page
        window.location.href = "login.html";

    } catch (error) {

        console.error("Registration error:", error);

        message.textContent = "Error connecting to backend.";
        message.className = "error";

    } finally {

        submitButton.disabled = false;

    }
});