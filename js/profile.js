document.addEventListener("DOMContentLoaded", () => {
    initRoleTabs();
    initActionButtons();
});

/**
 * Menguruskan penukaran paparan peranan melalui tab
 */
function initRoleTabs() {
    const roleButtons = document.querySelectorAll(".role-btn");
    const cards = document.querySelectorAll(".profile-card");

    roleButtons.forEach(button => {
        button.addEventListener("click", () => {
            // Tukar butang aktif
            roleButtons.forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");

            const filter = button.getAttribute("data-filter");

            // Tapis kad profil
            cards.forEach(card => {
                const cardRole = card.getAttribute("data-role");
                if (filter === "all" || cardRole === filter) {
                    card.style.display = "flex";
                } else {
                    card.style.display = "none";
                }
            });
        });
    });
}

/**
 * Event listener untuk semua butang tindakan profil & tetapan keselamatan
 */
function initActionButtons() {
    // 1. Student Actions
    const btnViewBorrowings = document.querySelector(".btn-view-borrowings");
    if (btnViewBorrowings) {
        btnViewBorrowings.addEventListener("click", () => {
            alert("Navigating to Danish's borrowing history...");
            window.location.href = "borrowing.html";
        });
    }

    const btnNilamRecord = document.querySelector(".btn-nilam-record");
    if (btnNilamRecord) {
        btnNilamRecord.addEventListener("click", () => {
            alert("Opening NILAM Record log for Muhammad Danish Bin Razak (Form 5 Amanah). Current count: 42 books.");
        });
    }

    // 2. Teacher Actions
    const btnBookRoom = document.querySelector(".btn-book-room");
    if (btnBookRoom) {
        btnBookRoom.addEventListener("click", () => {
            alert("Redirecting to Study Room Booking workspace with Teacher priority access...");
            window.location.href = "booking.html";
        });
    }

    const btnClassNilam = document.querySelector(".btn-class-nilam");
    if (btnClassNilam) {
        btnClassNilam.addEventListener("click", () => {
            alert("Opening Class NILAM Mentor Dashboard for Form 4 Cekal (Puan Noraini Binti Ahmad).");
        });
    }

    // 3. Librarian Actions
    const btnIssueBook = document.querySelector(".btn-issue-book");
    if (btnIssueBook) {
        btnIssueBook.addEventListener("click", () => {
            alert("Opening M02 Circulation: Issue Book / Checkout modal tool.");
        });
    }

    const btnProcessReturn = document.querySelector(".btn-process-return");
    if (btnProcessReturn) {
        btnProcessReturn.addEventListener("click", () => {
            alert("Opening M02 Circulation: Process Return / Check-In tool.");
        });
    }

    const btnReviewFines = document.querySelector(".btn-review-fines");
    if (btnReviewFines) {
        btnReviewFines.addEventListener("click", () => {
            alert("Loading Fine Management Settlement log (M02).");
        });
    }

    // 4. Admin (GPM) Actions
    const btnManageUsers = document.querySelector(".btn-manage-users");
    if (btnManageUsers) {
        btnManageUsers.addEventListener("click", () => {
            alert("Opening User Management & RBAC Permissions module (GPM Master Access).");
        });
    }

    const btnSystemSettings = document.querySelector(".btn-system-settings");
    if (btnSystemSettings) {
        btnSystemSettings.addEventListener("click", () => {
            alert("Opening System Configurations & Facility Reservation Policies (GPM Master Access).");
        });
    }

    // 5. Account Security Links
    const btnEditProfile = document.querySelector(".btn-edit-profile");
    if (btnEditProfile) {
        btnEditProfile.addEventListener("click", (e) => {
            e.preventDefault();
            alert("Edit Profile: Form modal is loading to update details.");
        });
    }

    const btnChangePassword = document.querySelector(".btn-change-password");
    if (btnChangePassword) {
        btnChangePassword.addEventListener("click", (e) => {
            e.preventDefault();
            alert("Change Password: Secure Bcrypt reset wizard initiated.");
        });
    }

    const btnAccessLogs = document.querySelector(".btn-access-logs");
    if (btnAccessLogs) {
        btnAccessLogs.addEventListener("click", (e) => {
            e.preventDefault();
            alert("Viewing Authentication & RBAC Access Audit Logs.");
        });
    }

    const btnPrivacySettings = document.querySelector(".btn-privacy-settings");
    if (btnPrivacySettings) {
        btnPrivacySettings.addEventListener("click", (e) => {
            e.preventDefault();
            alert("Opening Privacy & Consent Settings.");
        });
    }
}
