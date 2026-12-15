// ========================================
// LIBRESCHOOL DASHBOARD
// Data comes from MySQL through api/dashboard.php
// ========================================

const $ = id => document.getElementById(id);

// ========================================
// 1. DATA (filled by load())
// ========================================

let me = null;          // { name, role, label } from the logged-in session
let TODAY = "";         // server date, YYYY-MM-DD
let loans = [];
let bookings = [];
let fines = [];
let daily = [];         // [{ date, count }] admin only

// Escape text from the database before using it in innerHTML
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
}[c]));

// ========================================
// 2. MODULE SETTINGS
// ========================================

// ready: true  = module available
// ready: false = module not ready

const modules = {

    catalog: {
        label: "Book Catalog",
        href: "catalog.html",
        ready: true
    },

    borrowing: {
        label: "My Borrowings",
        href: "borrowing.html",
        ready: true
    },

    booking: {
        label: "My Room Bookings",
        href: "booking.html",
        ready: true
    },

    personalFines: {
        label: "My Fines",
        panel: "secondaryPanel",
        ready: true
    },

    circulation: {
        label: "Circulation Management",
        ready: false
    },

    fines: {
        label: "Fine Management",
        ready: false
    },

    inventory: {
        label: "Book Management",
        ready: false
    },

    facilities: {
        label: "Facility Management",
        ready: false
    },

    reports: {
        label: "Reports & Analytics",
        href: "reports.html",
        ready: false
    },

    users: {
        label: "User Management",
        ready: false
    }
};

// ========================================
// 3. ROLE-BASED SIDEBAR
// ========================================

const roleMenus = {

    STUDENT: [
        "catalog",
        "borrowing",
        "booking",
        "personalFines"
    ],

    TEACHER: [
        "catalog",
        "borrowing",
        "booking",
        "personalFines"
    ],

    LIBRARIAN: [
        "catalog",
        "circulation",
        "fines"
    ],

    GPM: [
        "catalog",
        "inventory",
        "circulation",
        "fines",
        "facilities",
        "reports",
        "users"
    ]
};

// ========================================
// 4. HELPER FUNCTIONS
// ========================================

function dateText(date) {

    return new Date(date + "T00:00:00")
        .toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

function shortDate(date) {

    return new Date(date + "T00:00:00")
        .toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short"
        });
}

function loanStatus(loan) {

    if (loan.state === "Returned") {

        return ["Returned", ""];
    }

    const days = Math.round(
        (Date.parse(loan.due) -
        Date.parse(TODAY)) / 86400000
    );

    if (days < 0) {

        return [
            "Overdue · " + Math.abs(days) + " day(s)",
            "overdue"
        ];
    }

    if (days === 0) {

        return ["Due today", "due"];
    }

    if (days <= 5) {

        return [
            "Due in " + days + " day(s)",
            "due"
        ];
    }

    return ["On loan", ""];
}

const status = (label, kind = "") =>
    `<span class="status ${kind}">${label}</span>`;

const money = n => "RM " + Number(n).toFixed(2);

// ========================================
// 5. MODULE NAVIGATION
// ========================================

function moduleLink(
    role,
    key,
    label,
    className = "action-link"
) {

    if (!roleMenus[role].includes(key)) {

        return "";
    }

    const module = modules[key];
    const text = label || module.label;

    // Module not completed

    if (!module.ready) {

        return `
            <button type="button"
                class="${className} unavailable"
                disabled>

                ${text}

                <span class="module-state">
                    Coming soon
                </span>

            </button>
        `;
    }

    // Open existing page

    if (module.href) {

        return `
            <a class="${className}"
                href="${module.href}">

                ${text}

            </a>
        `;
    }

    return `
        <button type="button"
            class="${className}"
            data-module="${key}">

            ${text}

        </button>
    `;
}

// ========================================
// 6. SUMMARY CARD
// ========================================

function metric(label, value, note) {

    return `
        <article class="metric">

            <div class="label">
                ${label}
            </div>

            <div class="value">
                ${value}
            </div>

            <small>${note}</small>

        </article>
    `;
}

// ========================================
// 7. QUICK ACTION CARD
// ========================================

function action(
    role,
    key,
    title,
    description,
    label
) {

    return `
        <article class="action-card">

            <h3>${title}</h3>

            <p>${description}</p>

            ${moduleLink(role, key, label)}

        </article>
    `;
}

// ========================================
// 8. SECTION HEADING
// ========================================

function heading(
    title,
    subtitle = "",
    link = ""
) {

    return `
        <div class="section-heading">

            <div>

                <h2>${title}</h2>

                ${subtitle
                    ? `<p class="muted">${subtitle}</p>`
                    : ""
                }

            </div>

            ${link}

        </div>
    `;
}

// ========================================
// 9. GENERATE TABLE
// ========================================

function table(columns, rows) {

    if (!rows.length) {

        return `
            <p class="empty">
                No records found.
            </p>
        `;
    }

    return `
        <div class="table-wrapper">

            <table>

                <thead>
                    <tr>

                        ${columns.map(x =>
                            `<th scope="col">${x}</th>`
                        ).join("")}

                    </tr>
                </thead>

                <tbody>

                    ${rows.map(row => `
                        <tr>

                            ${row.map(x =>
                                `<td>${x}</td>`
                            ).join("")}

                        </tr>
                    `).join("")}

                </tbody>

            </table>

        </div>
    `;
}

// ========================================
// 10. ALERT BANNER
// ========================================

function banner(
    title,
    message,
    warning = false
) {

    $("alertBanner")
        .classList.toggle("warning", warning);

    $("alertBanner").innerHTML = `

        <span class="alert-symbol"
            aria-hidden="true">

            ${warning ? "!" : "i"}

        </span>

        <div>

            <strong>${title}</strong>

            <p>${message}</p>

        </div>
    `;
}

// ========================================
// 11. NOTIFICATIONS
// ========================================

function notices(items) {

    $("notificationCount").textContent =
        items.length;

    $("noticeboard").innerHTML =

        heading("Notifications") +

        (
            items.length

            ? items.map(([title, body]) => `

                <div class="notice">

                    <strong>${title}</strong>

                    <p>${body}</p>

                </div>

            `).join("")

            : `
                <p class="empty">
                    No new notifications.
                </p>
            `
        );
}

// ========================================
// 12. STUDENT / TEACHER DASHBOARD
// The server already returns only this user's records.
// ========================================

function renderGeneral(role) {

    const active = loans.filter(x =>
        x.state === "Active"
    );

    const overdue = active.filter(x =>
        loanStatus(x)[1] === "overdue"
    );

    const upcoming = bookings.filter(x =>
        x.status === "Active" &&
        x.date >= TODAY
    );

    const balance = fines.reduce(
        (total, x) => total + x.amount,
        0
    );

    // Welcome message

    $("pageTitle").textContent =
        "Welcome back, " + me.name;

    $("description").textContent =
        "Your school library, borrowing records and study spaces in one place.";

    // Overdue warning

    banner(

        overdue.length
            ? "Overdue book reminder"
            : "Your library at a glance",

        overdue.length
            ? `${overdue.length} overdue book(s). Please visit the library counter.`
            : "Check your due dates and upcoming reservations.",

        overdue.length > 0
    );

    // Summary cards

    $("summary").innerHTML = [

        metric(
            "Books on loan",
            active.length,
            "Current personal loans"
        ),

        metric(
            "Overdue books",
            overdue.length,
            "Return overdue items at the counter"
        ),

        metric(
            "Active bookings",
            upcoming.length,
            upcoming[0]
                ? upcoming[0].room
                : "No active bookings"
        ),

        metric(
            "Outstanding fines",
            money(balance),
            "Offline settlement at the counter"
        )

    ].join("");

    // Quick actions

    $("quickActions").innerHTML = [

        action(
            role,
            "catalog",
            "Find a book",
            "Search books and check availability.",
            "Browse catalog"
        ),

        action(
            role,
            "borrowing",
            "My borrowings",
            "View your own loan history and due dates.",
            "View loans"
        ),

        action(
            role,
            "booking",
            "Book a facility",
            "Check available slots and manage your reservations.",
            "Open booking"
        ),

        action(
            role,
            "personalFines",
            "Check fines",
            "View your own unpaid balance.",
            "View fines"
        )

    ].join("");

    // Borrowing records

    $("primaryPanel").innerHTML =

        heading(
            "Books to return",
            "Your active loans",
            moduleLink(
                role,
                "borrowing",
                "View all loans"
            )
        )

        +

        table(

            ["Book", "Return by", "Status"],

            active.map(x => [

                x.title,

                dateText(x.due),

                status(...loanStatus(x))
            ])
        );

    // Notifications

    const reminders = active.filter(x =>
        loanStatus(x)[1]
    ).map(x => [

        loanStatus(x)[0],

        x.title + " · " + dateText(x.due)
    ]);

    notices(reminders);

    // Booking and fines

    $("secondaryPanel").innerHTML =

        heading(
            "My room bookings",
            "Your reservations",
            moduleLink(
                role,
                "booking",
                "View bookings"
            )
        )

        +

        table(

            ["Facility", "Date", "Time slot", "Status"],

            upcoming.map(x => [

                x.room,

                dateText(x.date),

                x.slot,

                status(x.status)
            ])
        )

        +

        `
            <h2 class="fine-heading">
                My fines
            </h2>

            <p>
                Outstanding balance:
                <strong>${money(balance)}</strong>
            </p>

            <p class="muted">
                Payments are recorded at the library counter.
            </p>
        `;
}

// ========================================
// 13. LIBRARIAN / ADMIN DASHBOARD
// The server returns system-wide records for these roles.
// ========================================

function renderOperations(role) {

    const admin = role === "GPM";

    const active = loans.filter(x =>
        x.state === "Active"
    );

    const overdue = active.filter(x =>
        loanStatus(x)[1] === "overdue"
    );

    const pending = fines;

    const todayBookings = bookings.filter(x =>
        x.date === TODAY &&
        x.status === "Active"
    );

    // Heading

    $("pageTitle").textContent = admin

        ? "Library dashboard"

        : "Library operations dashboard";

    $("description").textContent = admin

        ? "Monitor circulation, facilities and administrative reporting."

        : "Manage authorized daily circulation and fine records.";

    // Alert

    banner(

        overdue.length
            ? "Circulation needs attention"
            : "Daily circulation",

        `${overdue.length} overdue loan(s) require follow-up.`,

        overdue.length > 0
    );

    // Summary cards

    $("summary").innerHTML = [

        metric(
            "Active book loans",
            active.length,
            "All active loans"
        ),

        metric(
            "Overdue loans",
            overdue.length,
            "Requires follow-up"
        ),

        metric(
            "Unpaid fine records",
            pending.length,
            "Offline settlement"
        ),

        metric(

            admin
                ? "Room bookings today"
                : "Due today",

            admin
                ? todayBookings.length
                : active.filter(x =>
                    x.due === TODAY
                ).length,

            admin
                ? "Active reservations"
                : "Loans due today"
        )

    ].join("");

    // Quick actions

    $("quickActions").innerHTML = [

        action(
            role,
            "circulation",
            "Process circulation",
            "Record checkout, return and authorized renewals.",
            "Open circulation"
        ),

        action(
            role,
            "fines",
            "Manage fines",
            "Review overdue fines and record settlement.",
            "Open fine management"
        ),

        action(
            role,
            "catalog",
            "Book catalog",
            "Check inventory availability.",
            "Browse catalog"
        ),

        ...(admin ? [

            action(
                role,
                "inventory",
                "Manage inventory",
                "Maintain book records.",
                "Book management"
            ),

            action(
                role,
                "facilities",
                "Manage facilities",
                "Configure rooms and availability.",
                "Facility management"
            ),

            action(
                role,
                "reports",
                "Reports & analytics",
                "View monthly borrowing and verified NILAM metrics.",
                "Open reports"
            )

        ] : [])

    ].join("");

    // Borrowing records

    $("primaryPanel").innerHTML =

        heading(
            "Active borrowing records",
            "Records for authorized operations",
            moduleLink(
                role,
                "circulation",
                "Open circulation"
            )
        )

        +

        table(

            ["Borrower", "Book", "Due date", "Status"],

            active.map(x => [

                x.user,

                x.title,

                dateText(x.due),

                status(...loanStatus(x))
            ])
        );

    // Notifications

    notices([

        ...overdue.map(x => [

            "Overdue loan",

            x.user + " · " + x.title
        ]),

        ...pending.map(x => [

            "Unpaid fine",

            x.user + " · " + money(x.amount)
        ])
    ]);

    // Admin or Librarian information

    if (admin) {

        $("secondaryPanel").innerHTML =

            heading(
                "Room bookings today",
                "Monitor active facility reservations",
                moduleLink(
                    role,
                    "facilities",
                    "Manage facilities"
                )
            )

            +

            table(

                ["Borrower", "Facility", "Time slot", "Status"],

                todayBookings.map(x => [

                    x.user,

                    x.room,

                    x.slot,

                    status(x.status)
                ])
            );

    } else {

        $("secondaryPanel").innerHTML =

            heading(
                "Fine settlement records",
                "Authorized operational view",
                moduleLink(
                    role,
                    "fines",
                    "Open fine management"
                )
            )

            +

            table(

                ["Borrower", "Amount", "Status"],

                pending.map(x => [

                    x.user,

                    money(x.amount),

                    status(x.status, "due")
                ])
            );
    }

    // Administrator borrowing chart

    if (admin) {

        const max = Math.max(
            ...daily.map(d => d.count),
            1
        );

        $("adminChart").innerHTML =

            heading(
                "Borrowing activity",
                "Books issued in the last 7 days",
                moduleLink(
                    role,
                    "reports",
                    "View reports"
                )
            )

            +

            `
                <div class="chart"
                    aria-label="Daily issues: ${daily.map(d => d.count).join(", ")}">

                    ${daily.map(d => `

                        <div class="bar-col">

                            <strong>${d.count}</strong>

                            <div class="bar"
                                style="height:${d.count / max * 76}%">
                            </div>

                            <span>${shortDate(d.date)}</span>

                        </div>

                    `).join("")}

                </div>
            `;
    }
}

// ========================================
// 14. MAIN RENDER FUNCTION
// ========================================

function render() {

    const role = me.role;

    const general =

        role === "STUDENT" ||

        role === "TEACHER";

    // User information

    $("userName").textContent = me.name;

    $("userRole").textContent = me.label;

    // Sidebar heading

    $("navTitle").textContent = general

        ? "MY LIBRARY"

        : role === "GPM"

            ? "LIBRARY ADMINISTRATION"

            : "LIBRARY OPERATIONS";

    $("breadcrumb").textContent =
        me.label + " / Dashboard";

    // Generate sidebar

    $("navigation").innerHTML =

        `
            <a href="dashboard.html"
                class="nav-item active"
                aria-current="page">

                Dashboard

            </a>
        `

        +

        roleMenus[role].map(key =>

            moduleLink(
                role,
                key,
                modules[key].label,
                "nav-item"
            )

        ).join("");

    // Administrator chart

    $("adminChart").hidden =
        role !== "GPM";

    $("adminChart").innerHTML = "";

    // Render correct dashboard

    if (general) {

        renderGeneral(role);

    } else {

        renderOperations(role);
    }
}

// ========================================
// 15. LOAD DATA FROM THE DATABASE
// ========================================

async function load() {

    try {

        const res = await fetch(
            "api/dashboard.php",
            { credentials: "same-origin" }
        );

        // Not logged in
        if (res.status === 401) {

            location.href = "login.html";

            return;
        }

        if (!res.ok) {

            throw new Error("HTTP " + res.status);
        }

        const d = await res.json();

        me = d.user;

        TODAY = d.today;

        loans = d.loans.map(x => ({
            ...x,
            user: esc(x.user),
            title: esc(x.title)
        }));

        bookings = d.bookings.map(x => ({
            ...x,
            user: esc(x.user),
            room: esc(x.room)
        }));

        fines = d.fines.map(x => ({
            ...x,
            user: esc(x.user),
            amount: Number(x.amount)
        }));

        daily = d.daily || [];

        $("today").textContent = dateText(TODAY);

        render();

        $("loadError").hidden = true;

    } catch (error) {

        $("loadError").hidden = false;

        $("loadError").textContent =
            "Could not load dashboard data. Please refresh the page or log in again.";
    }
}

// ========================================
// 16. EVENT LISTENERS
// ========================================

// Reload data when returning with the back button

window.addEventListener(
    "pageshow",
    event => {

        if (event.persisted) load();
    }
);

// Open notifications

$("notificationBtn").addEventListener(
    "click",
    () => {

        $("noticeboard").focus();

        $("noticeboard").scrollIntoView({

            block: "center",

            behavior: "smooth"
        });
    }
);

// Open dashboard section

document.addEventListener(
    "click",
    event => {

        const button =
            event.target.closest("[data-module]");

        if (!button || !me) return;

        const key = button.dataset.module;

        if (!roleMenus[me.role].includes(key)) {

            return;
        }

        const module = modules[key];

        if (module.ready && module.panel) {

            $(module.panel).scrollIntoView({

                behavior: "smooth"
            });
        }
    }
);

// ========================================
// 17. INITIALIZE DASHBOARD
// ========================================

load();