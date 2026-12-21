// 
(function () {
  const API_BOOK = "api/book.php";
  const API_BORROW = "api/borrowing.php";

  const uiState = {
    search: "",
    category: "all",
    availability: "all",
    sort: "recommended",
    selectedBookId: null
  };

  let booksCache = [];
  let canAddBook = false;
  let canEditBook = false;
  let currentUser = { name: "Guest", role: "General User" };
  let isLoading = false;
  let detailMessage = "";

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizeBook(row) {
    const totalCopies = Number(row.Total_quantity ?? 0);
    const availableCount = Number(row.Available_quantity ?? 0);
    const status = String(row.Record_status ?? "Active");
    const bookId = Number(row.Book_id);

    return {
      id: bookId,
      code: "B" + String(bookId).padStart(3, "0"),
      title: row.Tittle || "Untitled",
      author: row.Author || "Unknown",
      isbn: row.ISBN || "-",
      category: row.Category || "General",
      sublabel: row.Category || "General",
      shelf: row.Rack_location || "-",
      loanPeriod: "14 days",
      referenceOnly: status.toLowerCase() === "reference",
      status,
      totalCopies,
      availableCount
    };
  }

  function getFilteredBooks() {
    const q = uiState.search.trim().toLowerCase();

    let list = booksCache.filter((book) => {
      const matchQuery =
        !q ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q) ||
        book.code.toLowerCase().includes(q) ||
        String(book.id).includes(q);

      const matchCat =
        uiState.category === "all" ||
        book.category.toLowerCase() === uiState.category.toLowerCase();

      let matchAvail = true;
      if (uiState.availability === "available") {
        matchAvail = !book.referenceOnly && book.status === "Active" && book.availableCount > 0;
      } else if (uiState.availability === "unavailable") {
        matchAvail = book.referenceOnly || book.status !== "Active" || book.availableCount <= 0;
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
    if (book.status === "Active" && book.availableCount > 0) {
      return `<span class="ls-badge ls-badge-ok">${book.availableCount} of ${book.totalCopies} available</span>`;
    }
    return `<span class="ls-badge ls-badge-warn">${book.availableCount} of ${book.totalCopies} available</span>`;
  }

  function renderRoleUI() {
    const userLabel = document.getElementById("activeUserLabel");
    if (userLabel) {
      userLabel.textContent = `${currentUser.name} (${currentUser.role})`;
    }

    const addSection = document.getElementById("addBookSection");
    if (addSection) {
      addSection.style.display = canAddBook ? "" : "none";
    }

    const editSection = document.getElementById("editBookSection");
    if (editSection && !canEditBook) {
      editSection.style.display = "none";
    }
  }

  function openEditForm(book) {
    if (!canEditBook || !book) return;

    const editSection = document.getElementById("editBookSection");
    if (!editSection) return;

    document.getElementById("editBookId").value = String(book.id);
    document.getElementById("editBookTitle").value = book.title;
    document.getElementById("editBookAuthor").value = book.author;
    document.getElementById("editBookIsbn").value = book.isbn === "-" ? "" : book.isbn;
    document.getElementById("editBookCategory").value = book.category;
    document.getElementById("editBookRack").value = book.shelf === "-" ? "" : book.shelf;
    document.getElementById("editBookTotalQty").value = String(book.totalCopies);
    document.getElementById("editBookAvailQty").value = String(book.availableCount);
    document.getElementById("editBookStatus").value = book.status;

    setEditFeedback("", false);
    editSection.style.display = "";
    editSection.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function closeEditForm() {
    const editSection = document.getElementById("editBookSection");
    if (editSection) {
      editSection.style.display = "none";
    }
    setEditFeedback("", false);
  }

  function renderCatalogList() {
    const listEl = document.getElementById("catalogList");
    const countEl = document.getElementById("catalogCountText");
    if (!listEl || !countEl) return;

    if (isLoading) {
      countEl.textContent = "Loading catalog from database...";
      listEl.innerHTML = `<div class="ls-book-card"><div class="ls-book-meta">Loading books...</div></div>`;
      return;
    }

    const books = getFilteredBooks();
    countEl.textContent = `${books.length} ${books.length === 1 ? "title" : "titles"} shown · PSS SMK Bukit Baru`;

    if (books.length === 0) {
      listEl.innerHTML = `
        <div class="ls-book-card">
          <div class="ls-book-meta">No books in catalog yet.</div>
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
                <div class="ls-book-shelf">${escapeHtml(book.shelf)} · ${escapeHtml(book.code)}</div>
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
    if (!cardEl || !bodyEl) return;

    const book =
      booksCache.find((b) => b.id === uiState.selectedBookId) || booksCache[0] || null;

    if (!book) {
      bodyEl.innerHTML = `<p class="ls-muted-sm">No book selected.</p>`;
      return;
    }

    uiState.selectedBookId = book.id;

    const canBorrow =
      !book.referenceOnly &&
      book.status === "Active" &&
      book.availableCount > 0;

    const actionHtml = canBorrow
      ? `<button type="button" class="ls-btn-primary" id="borrowBookBtn" style="width: 100%;">Borrow Book (14 days)</button>`
      : `<button type="button" class="ls-btn-disabled" disabled>Unavailable</button>`;

    const editBtnHtml = canEditBook
      ? `<button type="button" class="ls-btn-secondary" id="editBookBtn" style="width: 100%; margin-top: 8px;">Edit Book</button>`
      : "";

    const noteHtml = detailMessage
      ? `<div class="ls-alert-note">${escapeHtml(detailMessage)}</div>`
      : `<p class="ls-helper-note">Standard loan period: ${escapeHtml(book.loanPeriod)}.</p>`;

    bodyEl.innerHTML = `
      <h3 class="ls-detail-title">${escapeHtml(book.title)}</h3>
      <div class="ls-detail-author">${escapeHtml(book.author)}</div>

      <div class="ls-kv-grid">
        <span class="ls-kv-k">Resource ID</span>
        <span class="ls-kv-v">${escapeHtml(book.code)}</span>

        <span class="ls-kv-k">ISBN</span>
        <span class="ls-kv-v">${escapeHtml(book.isbn)}</span>

        <span class="ls-kv-k">Category</span>
        <span class="ls-kv-v">${escapeHtml(book.sublabel)}</span>

        <span class="ls-kv-k">Location</span>
        <span class="ls-kv-v">${escapeHtml(book.shelf)}</span>

        <span class="ls-kv-k">Status</span>
        <span class="ls-kv-v">${escapeHtml(book.status)} (${book.availableCount}/${book.totalCopies})</span>
      </div>

      ${actionHtml}
      ${editBtnHtml}
      ${noteHtml}
    `;

    const borrowBtn = document.getElementById("borrowBookBtn");
    if (borrowBtn) {
      borrowBtn.addEventListener("click", () => handleBorrow(book));
    }

    const editBtn = document.getElementById("editBookBtn");
    if (editBtn) {
      editBtn.addEventListener("click", () => openEditForm(book));
    }
  }

  async function handleBorrow(book) {
    detailMessage = "";
    try {
      const res = await fetch(API_BORROW, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "borrow", book_id: book.id, days: 14 })
      });

      if (res.status === 401) {
        window.location.href = "login.html";
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        detailMessage = data.message || "Could not borrow this book.";
        renderBookDetail();
        return;
      }

      detailMessage = `${data.message || "Book borrowed."} Due: ${data.due_date || "14 days"}.`;
      await loadCatalog();
    } catch (err) {
      console.error("Borrow error:", err);
      detailMessage = "Network error while borrowing.";
      renderBookDetail();
    }
  }

  async function loadCatalog() {
    isLoading = true;
    renderCatalogList();

    const params = new URLSearchParams();
    if (uiState.search.trim()) params.set("search", uiState.search.trim());
    if (uiState.category !== "all") params.set("category", uiState.category);
    if (uiState.availability !== "all") params.set("availability", uiState.availability);

    const url = params.toString() ? `${API_BOOK}?${params.toString()}` : API_BOOK;

    try {
      const res = await fetch(url, { credentials: "same-origin" });
      const data = await res.json();

      if (!res.ok || !data.success) {
        isLoading = false;
        const countEl = document.getElementById("catalogCountText");
        if (countEl) countEl.textContent = data.message || "Failed to load catalog.";
        return;
      }

      currentUser = data.user || currentUser;
      canAddBook = Boolean(data.can_add_book);
      canEditBook = Boolean(data.can_edit_book ?? data.can_add_book);
      booksCache = (data.books || []).map(normalizeBook);

      if (
        uiState.selectedBookId !== null &&
        !booksCache.some((b) => b.id === uiState.selectedBookId)
      ) {
        uiState.selectedBookId = booksCache[0]?.id ?? null;
      } else if (uiState.selectedBookId === null && booksCache.length > 0) {
        uiState.selectedBookId = booksCache[0].id;
      }

      isLoading = false;
      renderRoleUI();
      renderCatalogList();
      renderBookDetail();
    } catch (err) {
      console.error("Catalog load error:", err);
      isLoading = false;
      const countEl = document.getElementById("catalogCountText");
      if (countEl) countEl.textContent = "Error connecting to catalog API.";
    }
  }

  function setAddFeedback(msg, isError) {
    const fb = document.getElementById("addBookFeedback");
    if (!fb) return;
    fb.textContent = msg;
    fb.style.color = isError ? "#b91c1c" : "#15803d";
  }

  function setEditFeedback(msg, isError) {
    const fb = document.getElementById("editBookFeedback");
    if (!fb) return;
    fb.textContent = msg;
    fb.style.color = isError ? "#b91c1c" : "#15803d";
  }

  function bindEvents() {
    const filterForm = document.getElementById("catalogFilterForm");
    if (filterForm) {
      filterForm.addEventListener("submit", (e) => {
        e.preventDefault();
        uiState.search = document.getElementById("catalogSearch")?.value || "";
        uiState.category = document.getElementById("catalogCategory")?.value || "all";
        uiState.availability = document.getElementById("catalogAvailability")?.value || "all";
        loadCatalog();
      });
    }

    const resetBtn = document.getElementById("catalogResetBtn");
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        uiState.search = "";
        uiState.category = "all";
        uiState.availability = "all";
        uiState.sort = "recommended";
        detailMessage = "";
        if (document.getElementById("catalogSearch")) document.getElementById("catalogSearch").value = "";
        if (document.getElementById("catalogCategory")) document.getElementById("catalogCategory").value = "all";
        if (document.getElementById("catalogAvailability")) document.getElementById("catalogAvailability").value = "all";
        if (document.getElementById("catalogSort")) document.getElementById("catalogSort").value = "recommended";
        loadCatalog();
      });
    }

    const sortEl = document.getElementById("catalogSort");
    if (sortEl) {
      sortEl.addEventListener("change", (e) => {
        uiState.sort = e.target.value;
        renderCatalogList();
      });
    }

    const listEl = document.getElementById("catalogList");
    if (listEl) {
      listEl.addEventListener("click", (e) => {
        const target = e.target.closest("[data-book-id]");
        if (!target) return;
        uiState.selectedBookId = Number(target.dataset.bookId);
        detailMessage = "";
        renderCatalogList();
        renderBookDetail();
      });
    }

    const closeBtn = document.getElementById("closeDetailBtn");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        document.getElementById("catalogDetailCard")?.classList.add("hidden");
      });
    }

    const cancelEditBtn = document.getElementById("cancelEditBookBtn");
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener("click", closeEditForm);
    }

    const editForm = document.getElementById("editBookForm");
    if (editForm) {
      editForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        setEditFeedback("", false);

        const bookId = Number(document.getElementById("editBookId")?.value || 0);
        const payload = {
          Book_id: bookId,
          Tittle: document.getElementById("editBookTitle")?.value.trim() || "",
          Author: document.getElementById("editBookAuthor")?.value.trim() || "",
          ISBN: document.getElementById("editBookIsbn")?.value.trim() || "",
          Category: document.getElementById("editBookCategory")?.value.trim() || "",
          Rack_location: document.getElementById("editBookRack")?.value.trim() || "",
          Total_quantity: Number(document.getElementById("editBookTotalQty")?.value ?? 0),
          Available_quantity: Number(document.getElementById("editBookAvailQty")?.value ?? 0),
          Record_status: document.getElementById("editBookStatus")?.value || "Active"
        };

        try {
          const res = await fetch(API_BOOK, {
            method: "PUT",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });

          const data = await res.json();
          if (!res.ok || !data.success) {
            setEditFeedback(data.message || "Failed to update book.", true);
            return;
          }

          uiState.selectedBookId = bookId;
          detailMessage = data.message || "Book updated.";
          setEditFeedback(data.message || "Book updated in database.", false);
          await loadCatalog();
        } catch (err) {
          console.error("Edit book error:", err);
          setEditFeedback("Network error while updating book.", true);
        }
      });
    }

    const addForm = document.getElementById("addBookForm");
    if (addForm) {
      addForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        setAddFeedback("", false);

        const payload = {
          Tittle: document.getElementById("bookTitle")?.value.trim() || "",
          Author: document.getElementById("bookAuthor")?.value.trim() || "",
          ISBN: document.getElementById("bookIsbn")?.value.trim() || "",
          Category: document.getElementById("bookCategoryInput")?.value.trim() || "",
          Rack_location: document.getElementById("bookRack")?.value.trim() || "",
          Total_quantity: Number(document.getElementById("bookTotalQty")?.value ?? 0),
          Available_quantity: Number(document.getElementById("bookAvailQty")?.value ?? 0),
          Record_status: document.getElementById("bookStatus")?.value || "Active"
        };

        try {
          const res = await fetch(API_BOOK, {
            method: "POST",
            credentials: "same-origin",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });

          const data = await res.json();
          if (!res.ok || !data.success) {
            setAddFeedback(data.message || "Failed to add book.", true);
            return;
          }

          addForm.reset();
          setAddFeedback(data.message || "Book added to database.", false);
          await loadCatalog();
        } catch (err) {
          console.error("Add book error:", err);
          setAddFeedback("Network error while adding book.", true);
        }
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    bindEvents();
    loadCatalog();
  });
})();
