// ========================================
// LIBRESCHOOL DASHBOARD
// Frontend prototype using sample data
// ========================================

const $ = id => document.getElementById(id);

const DEMO_DATE = "2026-11-09";

// ========================================
// 1. USER DATA
// ========================================

const users = {

    STUDENT: {
        name: "Student User",
        label: "Student",
        id: "S001"
    },

    TEACHER: {
        name: "Teacher User",
        label: "Teacher",
        id: "T001"
    },

    LIBRARIAN: {
        name: "Librarian User",
        label: "Librarian",
        id: "L001"
    },

    GPM: {
        name: "Administrator User",
        label: "Administrator (GPM)",
        id: "A001"
    }
};

// ========================================
// 2. SAMPLE BORROWING DATA
// ========================================

const loans = [
    {
        user: "S001",
        title: "The River Between",
        due: "2026-11-06",
        state: "Active"
    },
    {
        user: "S001",
        title: "A Brief History of Time",
        due: "2026-11-13",
        state: "Active"
    },
    {
        user: "S001",
        title: "The Little Prince",
        due: "2026-11-20",
        state: "Active"
    },
    {
        user: "T001",
        title: "Wonder",
        due: "2026-11-09",
        state: "Active"
    },
    {
        user: "T001",
        title: "Matilda",
        due: "2026-11-02",
        state: "Returned"
    }
];

// ========================================
// 3. SAMPLE BOOKING DATA
// ========================================

const bookings = [
    {
        user: "S001",
        room: "Discussion Room 1",
        date: DEMO_DATE,
        slot: "09:00 - 10:00",
        status: "Active"
    },
    {
        user: "T001",
        room: "Discussion Room 1",
        date: DEMO_DATE,
        slot: "11:00 - 12:00",
        status: "Active"
    }
];

// ========================================
// 4. SAMPLE FINE DATA
// ========================================

const fines = [
    {
        user: "S001",
        amount: 1.50,
        status: "Unpaid"
    }
];

// Sample borrowing statistics

const daily = [2, 4, 3, 5, 6, 0, 3];

// ========================================
// 5. MODULE SETTINGS
// ========================================

// ready: true  = module available
// ready: false = module not ready

const modules = {

    catalog: {
        label: "Book Catalog",
        href: "catalog.html",
        ready: false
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
// 6. ROLE MANAGEMENT
// ========================================

const ROLE_KEY = "libreschool.dashboard.previewRole";

function savedRole() {

    try {

        const role = sessionStorage.getItem(ROLE_KEY);

        return Object.prototype.hasOwnProperty.call(users, role)
            ? role
            : "STUDENT";

    } catch (error) {

        return "STUDENT";
    }
}

function saveRole(role) {

    try {

        sessionStorage.setItem(ROLE_KEY, role);

    } catch (error) {

        // Storage unavailable
    }
}

// ========================================
// 7. ROLE-BASED SIDEBAR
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
// 8. HELPER FUNCTIONS
// ========================================

function dateText(date) {

    return new Date(date + "T00:00:00")
        .toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
}

function loanStatus(loan) {

    if (loan.state === "Returned") {

        return ["Returned", ""];
    }

    const days = Math.round(
        (Date.parse(loan.due) -
        Date.parse(DEMO_DATE)) / 86400000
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

const money = n => "RM " + n.toFixed(2);

// ========================================
// 9. MODULE NAVIGATION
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
// 10. SUMMARY CARD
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
// 11. QUICK ACTION CARD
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
// 12. SECTION HEADING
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
// 13. GENERATE TABLE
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
// 14. ALERT BANNER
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
// 15. NOTIFICATIONS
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
// 16. STUDENT / TEACHER DASHBOARD
// ========================================

function renderGeneral(role) {

    const user = users[role];

    const active = loans.filter(x =>
        x.user === user.id &&
        x.state === "Active"
    );

    const overdue = active.filter(x =>
        loanStatus(x)[1] === "overdue"
    );

    const upcoming = bookings.filter(x =>
        x.user === user.id &&
        x.status === "Active" &&
        x.date >= DEMO_DATE
    );

    const balance = fines.filter(x =>
        x.user === user.id &&
        x.status === "Unpaid"
    ).reduce(
        (total, x) => total + x.amount,
        0
    );

    // Welcome message

    $("pageTitle").textContent =
        "Welcome back, " + user.name;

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
                Sample balance only.
                Payments are recorded at the library counter.
            </p>
        `;
}

// ========================================
// 17. LIBRARIAN / ADMIN DASHBOARD
// ========================================

function renderOperations(role) {

    const admin = role === "GPM";

    const active = loans.filter(x =>
        x.state === "Active"
    );

    const overdue = active.filter(x =>
        loanStatus(x)[1] === "overdue"
    );

    const pending = fines.filter(x =>
        x.status === "Unpaid"
    );

    const todayBookings = bookings.filter(x =>
        x.date === DEMO_DATE &&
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
            "All sample active loans"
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
                    x.due === DEMO_DATE
                ).length,

            admin
                ? "Active reservations"
                : "Loans due on demo date"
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
            "Sample records for authorized operations",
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

        $("adminChart").innerHTML =

            heading(
                "Borrowing activity",
                "Illustrative issues over seven days",
                moduleLink(
                    role,
                    "reports",
                    "View reports"
                )
            )

            +

            `
                <div class="chart"
                    aria-label="Sample daily issues: ${daily.join(", ")}">

                    ${daily.map((n, i) => `

                        <div class="bar-col">

                            <strong>${n}</strong>

                            <div class="bar"
                                style="height:${n / 6 * 76}%">
                            </div>

                            <span>${i + 3} Nov</span>

                        </div>

                    `).join("")}

                </div>
            `;
    }
}

// ========================================
// 18. MAIN RENDER FUNCTION
// ========================================

function render() {

    const role = $("roleSelect").value;

    const general =

        role === "STUDENT" ||

        role === "TEACHER";

    // User information

    $("userName").textContent =
        users[role].name;

    $("userRole").textContent =
        users[role].label;

    // Sidebar heading

    $("navTitle").textContent = general

        ? "MY LIBRARY"

        : role === "GPM"

            ? "LIBRARY ADMINISTRATION"

            : "LIBRARY OPERATIONS";

    $("breadcrumb").textContent =
        users[role].label + " / Dashboard";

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
// 19. EVENT LISTENERS
// ========================================

// Display sample date

$("today").textContent =
    "Demo date: " + dateText(DEMO_DATE);

// Restore selected role

$("roleSelect").value = savedRole();

// Change dashboard role

$("roleSelect").addEventListener(
    "change",
    () => {

        saveRole($("roleSelect").value);

        render();
    }
);

// Restore role when returning to dashboard

window.addEventListener(
    "pageshow",
    () => {

        $("roleSelect").value = savedRole();

        render();
    }
);

// Exit dashboard preview

$("logoutBtn").addEventListener(
    "click",
    () => {

        try {

            sessionStorage.removeItem(ROLE_KEY);

        } catch (error) {

            // Storage unavailable
        }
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

        if (!button) return;

        const role = $("roleSelect").value;

        const key = button.dataset.module;

        if (!roleMenus[role].includes(key)) {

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
// 20. INITIALIZE DASHBOARD
// ========================================

render();

$("loadError").hidden = true;