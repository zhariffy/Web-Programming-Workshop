(function () {
  const SHARED_KEY = "libreschool_shared_state_v1";

  const DEFAULT_BOOKS = [
    {
      id: "B001",
      title: "The River Between",
      author: "Ngũgĩ wa Thiong'o",
      isbn: "9780143107491",
      category: "Fiction",
      sublabel: "Fiction · English",
      shelf: "Shelf FIC NGU",
      loanPeriod: "14 days",
      referenceOnly: false,
      totalCopies: 4,
      availableCount: 2,
      activeLoanCopy: "C003",
      dueDate: "6 Nov 2026",
      synopsis:
        "A story of two neighbouring communities in Kenya navigating tradition, schooling, and cultural change.",
      copies: [
        { code: "C001 / C002", status: "Available" },
        { code: "C003", status: "On loan · Student User (Overdue)" },
        { code: "C004", status: "On loan · Aina Rahman" }
      ]
    },
    {
      id: "B002",
      title: "A Brief History of Time",
      author: "Stephen Hawking",
      isbn: "9780553380163",
      category: "Science",
      sublabel: "Science · Cosmology",
      shelf: "Shelf 523 HAW",
      loanPeriod: "14 days",
      referenceOnly: false,
      totalCopies: 3,
      availableCount: 1,
      activeLoanCopy: "C006",
      dueDate: "13 Nov 2026",
      synopsis:
        "An accessible guide to black holes, relativity, expanding space, and the origin of time.",
      copies: [
        { code: "C001", status: "Available" },
        { code: "C006", status: "On loan · Student User" },
        { code: "C003", status: "On loan · Daniel Lee" }
      ]
    },
    {
      id: "B003",
      title: "The Little Prince",
      author: "Antoine de Saint-Exupéry",
      isbn: "9780156012195",
      category: "Fiction",
      sublabel: "Fiction · Classic",
      shelf: "Shelf FIC SAI",
      loanPeriod: "14 days",
      referenceOnly: false,
      totalCopies: 3,
      availableCount: 1,
      activeLoanCopy: "C009",
      dueDate: "20 Nov 2026",
      synopsis:
        "A reflective tale of travel across small asteroids exploring friendship, responsibility, and imagination.",
      copies: [
        { code: "C001", status: "Available" },
        { code: "C009", status: "On loan · Student User" },
        { code: "C002", status: "On loan · Nurul Iman" }
      ]
    },
    {
      id: "B004",
      title: "Laskar Pelangi",
      author: "Andrea Hirata",
      isbn: "9789793062792",
      category: "Fiction",
      sublabel: "Fiction · Regional",
      shelf: "Shelf FIC HIR",
      loanPeriod: "14 days",
      referenceOnly: false,
      totalCopies: 5,
      availableCount: 3,
      activeLoanCopy: null,
      dueDate: null,
      synopsis:
        "Follows determined students and teachers in Belitung striving to keep their school alive.",
      copies: [
        { code: "C001 / C002 / C003", status: "Available" },
        { code: "C004", status: "On loan · Haziq Syahmi" },
        { code: "C005", status: "On loan · Sofia Nadia" }
      ]
    },
    {
      id: "B005",
      title: "Atlas of the World",
      author: "National Geographic",
      isbn: "9781426219335",
      category: "Reference",
      sublabel: "Reference · Geography",
      shelf: "Shelf REF 912",
      loanPeriod: "Library use only",
      referenceOnly: true,
      totalCopies: 2,
      availableCount: 0,
      activeLoanCopy: null,
      dueDate: null,
      synopsis:
        "Reference atlas containing physical and political maps for classroom research at PSS SMK Bukit Baru.",
      copies: [
        { code: "C001", status: "Library use only" },
        { code: "C002", status: "Library use only" }
      ]
    }
  ];

  function loadSharedState() {
    try {
      const raw = localStorage.getItem(SHARED_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Fallback
    }

    const initial = {
      userName: "Student User",
      overdueCount: 1,
      books: DEFAULT_BOOKS,
      reservedBookIds: [],
      bookings: [
        {
          id: "BK-101",
          facility: "Discussion Room 1",
          date: "2026-11-29",
          slot: "09:00 - 10:00",
          purpose: "Group Study",
          user: "Student User",
          status: "Active"
        }
      ],
      reports: [
        {
          id: "RPT-101",
          title: "PSS SMK Bukit Baru Borrowing & Overdue Summary",
          period: "2 Nov 2026 – 9 Nov 2026",
          scope: "All Library Activities",
          generatedBy: "PSS Staff",
          format: "PDF",
          status: "Ready"
        }
      ]
    };

    saveSharedState(initial);
    return initial;
  }

  function saveSharedState(data) {
    try {
      localStorage.setItem(SHARED_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }
  }

  const appState = loadSharedState();
  const uiState = {
    search: "",
    category: "all",
    availability: "all",
    sort: "recommended",
    selectedBookId: appState.books[0]?.id || "B001"
  };

  function getFilteredBooks() {
    const q = uiState.search.trim().toLowerCase();

    let list = appState.books.filter((book) => {
      const matchQuery =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q) ||
        book.id.toLowerCase().includes(q);

      const matchCat =
        uiState.category === "all" ||
        book.category.toLowerCase() === uiState.category.toLowerCase();

      let matchAvail = true;
      if (uiState.availability === "available") {
        matchAvail = !book.referenceOnly && book.availableCount > 0;
      } else if (uiState.availability === "unavailable") {
        matchAvail = book.referenceOnly || book.availableCount === 0;
      }

      return matchQuery && matchCat && matchAvail;
    });

    if (uiState.sort === "title") {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else if (uiState.sort === "available") {
      list = [...list].sort((a, b) => b.availableCount - a.availableCount);
    }

    return list;
  }

  function renderBadge(book) {
    if (book.referenceOnly) {
      return `<span class="ls-badge ls-badge-muted">Library use only</span>`;
    }
    if (book.availableCount > 0) {
      return `<span class="ls-badge ls-badge-ok">${book.availableCount} of ${book.totalCopies} available</span>`;
    }
    return `<span class="ls-badge ls-badge-warn">0 of ${book.totalCopies} available</span>`;
  }

  function renderCatalogList() {
    const listEl = document.getElementById("catalogList");
    const countEl = document.getElementById("catalogCountText");
    const books = getFilteredBooks();

    countEl.textContent = `${books.length} ${books.length === 1 ? "title" : "titles"} shown · PSS SMK Bukit Baru`;

    if (books.length === 0) {
      listEl.innerHTML = `
        <div class="ls-book-card">
          <div class="ls-book-meta">No books match your search or filter selection.</div>
        </div>
      `;
      return;
    }

    listEl.innerHTML = books
      .map((book) => {
        const activeClass = book.id === uiState.selectedBookId ? "active" : "";
        return `
          <article class="ls-book-card ${activeClass}" data-book-id="${escapeHtml(book.id)}">
            <div class="ls-book-left">
              <div class="ls-cover-box">PSS<br />Book</div>
              <div>
                <div class="ls-book-title">${escapeHtml(book.title)}</div>
                <div class="ls-book-meta">${escapeHtml(book.author)} · ${escapeHtml(book.category)}</div>
                <div class="ls-book-shelf">${escapeHtml(book.shelf)} · ID: ${escapeHtml(book.id)}</div>
              </div>
            </div>
            <div class="ls-book-right">
              ${renderBadge(book)}
              <button type="button" class="ls-link-btn" data-book-id="${escapeHtml(book.id)}">View details</button>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderBookDetail() {
    const cardEl = document.getElementById("catalogDetailCard");
    const bodyEl = document.getElementById("catalogDetailBody");
    const book = appState.books.find((b) => b.id === uiState.selectedBookId) || appState.books[0];

    if (!book) {
      cardEl.classList.add("hidden");
      return;
    }

    cardEl.classList.remove("hidden");

    const isReserved = appState.reservedBookIds.includes(book.id);
    const hasOverdueBlock = appState.overdueCount > 0;

    let actionHtml = `<button type="button" class="ls-btn-disabled" disabled>Reserve Copy</button>`;
    let noteHtml = "";

    if (book.referenceOnly) {
      noteHtml = `<p class="ls-helper-note">Reference copy for reading area use at PSS SMK Bukit Baru.</p>`;
    } else if (book.activeLoanCopy) {
      noteHtml = `
        <div class="ls-alert-note">
          Currently on loan to <strong>${escapeHtml(appState.userName)}</strong> (Copy ${escapeHtml(book.activeLoanCopy)}, due ${escapeHtml(book.dueDate || "soon")}). Return it at the counter before reserving another copy.
        </div>
      `;
    } else if (hasOverdueBlock) {
      noteHtml = `
        <div class="ls-alert-note">
          New reservations are paused while you have an overdue book (<em>The River Between</em>). Visit <a href="borrowing.html">Borrowing</a> to review your loans.
        </div>
      `;
    } else if (isReserved) {
      actionHtml = `<button type="button" class="ls-btn-disabled" disabled>Reserved for ${escapeHtml(appState.userName)}</button>`;
      noteHtml = `<p class="ls-helper-note">Reservation saved. Collect your copy at the PSS SMK Bukit Baru counter.</p>`;
    } else if (book.availableCount > 0) {
      actionHtml = `<button type="button" class="ls-btn-primary" id="reserveBookBtn" style="width: 100%;">Reserve Copy</button>`;
      noteHtml = `<p class="ls-helper-note">Standard loan period: ${escapeHtml(book.loanPeriod)}.</p>`;
    } else {
      noteHtml = `<p class="ls-helper-note">No copies are currently available on the shelf.</p>`;
    }

    const copyRows = book.copies
      .map(
        (copy) => `
          <tr>
            <td>${escapeHtml(copy.code)}</td>
            <td>${escapeHtml(copy.status)}</td>
          </tr>
        `
      )
      .join("");

    bodyEl.innerHTML = `
      <h3 class="ls-detail-title">${escapeHtml(book.title)}</h3>
      <div class="ls-detail-author">${escapeHtml(book.author)}</div>

      <div class="ls-kv-grid">
        <span class="ls-kv-k">Resource ID</span>
        <span class="ls-kv-v">${escapeHtml(book.id)}</span>

        <span class="ls-kv-k">ISBN</span>
        <span class="ls-kv-v">${escapeHtml(book.isbn)}</span>

        <span class="ls-kv-k">Category</span>
        <span class="ls-kv-v">${escapeHtml(book.sublabel)}</span>

        <span class="ls-kv-k">Location</span>
        <span class="ls-kv-v">${escapeHtml(book.shelf)}</span>

        <span class="ls-kv-k">Loan period</span>
        <span class="ls-kv-v">${escapeHtml(book.loanPeriod)}</span>
      </div>

      <p class="ls-synopsis">${escapeHtml(book.synopsis)}</p>

      <table class="ls-table">
        <thead>
          <tr>
            <th>Copy</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${copyRows}</tbody>
      </table>

      ${actionHtml}
      ${noteHtml}
    `;

    const reserveBtn = document.getElementById("reserveBookBtn");
    if (reserveBtn) {
      reserveBtn.addEventListener("click", () => {
        if (book.availableCount <= 0 || appState.reservedBookIds.includes(book.id)) return;
        book.availableCount -= 1;
        appState.reservedBookIds.push(book.id);
        saveSharedState(appState);
        renderCatalogList();
        renderBookDetail();
      });
    }
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function bindEvents() {
    document.getElementById("catalogFilterForm").addEventListener("submit", (e) => {
      e.preventDefault();
      uiState.search = document.getElementById("catalogSearch").value;
      uiState.category = document.getElementById("catalogCategory").value;
      uiState.availability = document.getElementById("catalogAvailability").value;
      renderCatalogList();
    });

    document.getElementById("catalogResetBtn").addEventListener("click", () => {
      document.getElementById("catalogSearch").value = "";
      document.getElementById("catalogCategory").value = "all";
      document.getElementById("catalogAvailability").value = "all";
      document.getElementById("catalogSort").value = "recommended";
      uiState.search = "";
      uiState.category = "all";
      uiState.availability = "all";
      uiState.sort = "recommended";
      renderCatalogList();
    });

    document.getElementById("catalogSort").addEventListener("change", (e) => {
      uiState.sort = e.target.value;
      renderCatalogList();
    });

    document.getElementById("catalogList").addEventListener("click", (e) => {
      const target = e.target.closest("[data-book-id]");
      if (!target) return;
      uiState.selectedBookId = target.dataset.bookId;
      renderCatalogList();
      renderBookDetail();
    });

    document.getElementById("closeDetailBtn").addEventListener("click", () => {
      document.getElementById("catalogDetailCard").classList.add("hidden");
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("activeUserLabel").textContent = appState.userName;
    bindEvents();
    renderCatalogList();
    renderBookDetail();
  });
})();

// wire php

// document.addEventListener("DOMContentLoaded", () => {
//   const booksContainer = document.getElementById("booksContainer");
//   const searchInput = document.getElementById("searchInput");
//   const categoryFilter = document.getElementById("categoryFilter");
//   const searchBtn = document.getElementById("searchBtn");
//   const catalogMessage = document.getElementById("catalogMessage");

//   function setMessage(text) {
//     if (catalogMessage) {
//       catalogMessage.textContent = text;
//     }
//   }

//   function escapeHtml(val) {
//     return String(val ?? "")
//       .replace(/&/g, "&amp;")
//       .replace(/</g, "&lt;")
//       .replace(/>/g, "&gt;")
//       .replace(/"/g, "&quot;");
//   }

//   function populateCategories(books) {
//     if (!categoryFilter) return;
//     const current = categoryFilter.value || "all";
//     const categories = [...new Set(books.map((b) => b.Category).filter(Boolean))];

//     categoryFilter.innerHTML =
//       `<option value="all">All Categories</option>` +
//       categories
//         .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
//         .join("");

//     categoryFilter.value = categories.includes(current) ? current : "all";
//   }

//   function renderBooks(books) {
//     if (!booksContainer) return;

//     if (!books.length) {
//       booksContainer.innerHTML = "<p>No books found.</p>";
//       return;
//     }

//     booksContainer.innerHTML = books
//       .map(
//         (book) => `
//         <div class="book-card" data-id="${escapeHtml(book.book_id)}">
//           <h3>${escapeHtml(book.Tittle)}</h3>
//           <p><strong>Author:</strong> ${escapeHtml(book.Author)}</p>
//           <p><strong>ISBN:</strong> ${escapeHtml(book.ISBN || "-")}</p>
//           <p><strong>Category:</strong> ${escapeHtml(book.Category)}</p>
//           <p><strong>Rack:</strong> ${escapeHtml(book.Rack_location)}</p>
//           <p><strong>Available:</strong> ${escapeHtml(book.Available_quantity)} / ${escapeHtml(book.Total_quantity)}</p>
//           <p><strong>Status:</strong> ${escapeHtml(book.Record_status)}</p>
//         </div>
//       `
//       )
//       .join("");
//   }

//   async function fetchBooks() {
//     setMessage("Loading books...");
//     const params = new URLSearchParams();
//     const searchVal = searchInput ? searchInput.value.trim() : "";
//     const categoryVal = categoryFilter ? categoryFilter.value : "all";

//     if (searchVal !== "") params.set("search", searchVal);
//     if (categoryVal && categoryVal !== "all") params.set("category", categoryVal);

//     const queryString = params.toString();
//     const url = queryString ? `api/books.php?${queryString}` : "api/books.php";

//     try {
//       const res = await fetch(url);
//       const data = await res.json();

//       if (!res.ok || !data.success) {
//         setMessage(data.message || "Failed to load books.");
//         return;
//       }

//       const books = data.books || [];
//       if (!categoryVal || categoryVal === "all") {
//         populateCategories(books);
//       }
//       renderBooks(books);
//       setMessage(`${books.length} book(s) found.`);
//     } catch (err) {
//       console.error("Error loading books:", err);
//       setMessage("Error connecting to books API.");
//     }
//   }

//   if (searchBtn) {
//     searchBtn.addEventListener("click", fetchBooks);
//   }
//   if (searchInput) {
//     searchInput.addEventListener("keydown", (e) => {
//       if (e.key === "Enter") {
//         e.preventDefault();
//         fetchBooks();
//       }
//     });
//   }
//   if (categoryFilter) {
//     categoryFilter.addEventListener("change", fetchBooks);
//   }

//   fetchBooks();
// });

document.addEventListener("DOMContentLoaded", () => {
  const booksContainer = document.getElementById("booksContainer");
  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const searchBtn = document.getElementById("searchBtn");
  const catalogMessage = document.getElementById("catalogMessage");

  function setMessage(text) {
    if (catalogMessage) {
      catalogMessage.textContent = text;
    }
  }

  function escapeHtml(val) {
    return String(val ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function populateCategories(books) {
    if (!categoryFilter) return;
    const current = categoryFilter.value || "all";
    const categories = [...new Set(books.map((b) => b.Category).filter(Boolean))];

    categoryFilter.innerHTML =
      `<option value="all">All Categories</option>` +
      categories
        .map((cat) => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
        .join("");

    categoryFilter.value = categories.includes(current) ? current : "all";
  }

  function renderBooks(books) {
    if (!booksContainer) return;

    if (!books.length) {
      booksContainer.innerHTML = "<p>No books found.</p>";
      return;
    }

    booksContainer.innerHTML = books
      .map(
        (book) => `
        <div class="book-card" data-id="${escapeHtml(book.book_id)}">
          <h3>${escapeHtml(book.Tittle)}</h3>
          <p><strong>Author:</strong> ${escapeHtml(book.Author)}</p>
          <p><strong>ISBN:</strong> ${escapeHtml(book.ISBN || "-")}</p>
          <p><strong>Category:</strong> ${escapeHtml(book.Category)}</p>
          <p><strong>Rack:</strong> ${escapeHtml(book.Rack_location)}</p>
          <p><strong>Available:</strong> ${escapeHtml(book.Available_quantity)} / ${escapeHtml(book.Total_quantity)}</p>
          <p><strong>Status:</strong> ${escapeHtml(book.Record_status)}</p>
        </div>
      `
      )
      .join("");
  }

  async function fetchBooks() {
    setMessage("Loading books...");
    const params = new URLSearchParams();
    const searchVal = searchInput ? searchInput.value.trim() : "";
    const categoryVal = categoryFilter ? categoryFilter.value : "all";

    if (searchVal !== "") params.set("search", searchVal);
    if (categoryVal && categoryVal !== "all") params.set("category", categoryVal);

    const queryString = params.toString();
    const url = queryString ? `api/book.php?${queryString}` : "api/book.php";

    try {
      const res = await fetch(url);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setMessage(data.message || "Failed to load books.");
        return;
      }

      const books = data.books || [];
      if (!categoryVal || categoryVal === "all") {
        populateCategories(books);
      }
      renderBooks(books);
      setMessage(`${books.length} book(s) found.`);
    } catch (err) {
      console.error("Error loading books:", err);
      setMessage("Error connecting to book API.");
    }
  }

  if (searchBtn) {
    searchBtn.addEventListener("click", fetchBooks);
  }
  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        fetchBooks();
      }
    });
  }
  if (categoryFilter) {
    categoryFilter.addEventListener("change", fetchBooks);
  }

  fetchBooks();
});