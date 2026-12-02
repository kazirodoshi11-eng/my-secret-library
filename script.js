// ======================================
// MY SECRET LIBRARY
// JavaScript Functionality
// ======================================

// 1. Get HTML elements
const bookForm = document.getElementById("bookForm");
const bookList = document.getElementById("bookList");

const bookTitle = document.getElementById("bookTitle");
const bookAuthor = document.getElementById("bookAuthor");
const bookCategory = document.getElementById("bookCategory");
const bookCover = document.getElementById("bookCover");
const bookRating = document.getElementById("bookRating");
const bookStatus = document.getElementById("bookStatus");

const searchInput = document.getElementById("searchInput");
const filterStatus = document.getElementById("filterStatus");
const filterCategory = document.getElementById("filterCategory");
const sortBooks = document.getElementById("sortBooks");

const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const importFileInput = document.getElementById("importFileInput");

const totalBooks = document.getElementById("totalBooks");
const readingBooks = document.getElementById("readingBooks");
const finishedBooks = document.getElementById("finishedBooks");

const editModal = document.getElementById("editModal");
const editForm = document.getElementById("editForm");
const editBookId = document.getElementById("editBookId");
const editTitle = document.getElementById("editTitle");
const editAuthor = document.getElementById("editAuthor");
const editCategory = document.getElementById("editCategory");
const editCover = document.getElementById("editCover");
const editStatus = document.getElementById("editStatus");
const editRating = document.getElementById("editRating");
const closeEditModalBtn = document.getElementById("closeEditModal");
const cancelEditBtn = document.getElementById("cancelEdit");

const deleteModal = document.getElementById("deleteModal");
const deleteModalMessage = document.getElementById("deleteModalMessage");
const closeDeleteModalBtn = document.getElementById("closeDeleteModal");
const cancelDeleteBtn = document.getElementById("cancelDelete");
const confirmDeleteBtn = document.getElementById("confirmDelete");

const toast = document.getElementById("toast");

const VALID_STATUSES = ["Want to Read", "Reading", "Finished"];
const SAMPLE_BOOKS = [
  {
    title: "The Little Prince",
    author: "Antoine de Saint-Exupéry",
    category: "Classic",
    cover: "",
    rating: 5,
    status: "Finished",
  },
  {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    category: "Romance",
    cover: "",
    rating: 5,
    status: "Reading",
  },
  {
    title: "Atomic Habits",
    author: "James Clear",
    category: "Self-Help",
    cover: "",
    rating: 4,
    status: "Want to Read",
  },
];

let pendingDeleteId = null;
let toastTimer = null;

function generateBookId() {
  return Date.now().toString() + Math.random().toString(16).slice(2);
}

function clampRating(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.min(5, Math.max(0, Math.round(numeric)));
}

function safeCoverUrl(url) {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed) return "";

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.href
      : "";
  } catch (error) {
    return "";
  }
}

function normalizeBook(raw) {
  if (!raw || typeof raw !== "object") return null;

  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const author = typeof raw.author === "string" ? raw.author.trim() : "";
  if (!title || !author) return null;

  const category =
    typeof raw.category === "string" && raw.category.trim()
      ? raw.category.trim()
      : "Uncategorized";
  const status = VALID_STATUSES.includes(raw.status)
    ? raw.status
    : "Want to Read";

  return {
    id:
      typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim()
        : generateBookId(),
    title: title,
    author: author,
    category: category,
    cover: safeCoverUrl(raw.cover),
    rating: clampRating(raw.rating),
    status: status,
  };
}

function showToast(message) {
  toast.textContent = message;
  toast.hidden = false;

  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () {
    toast.hidden = true;
  }, 3000);
}

// 2. Load books from LocalStorage
let books = [];

try {
  const savedBooks = localStorage.getItem("mySecretLibrary");
  const parsedBooks = savedBooks ? JSON.parse(savedBooks) : [];

  if (Array.isArray(parsedBooks)) {
    books = parsedBooks.map(normalizeBook).filter(Boolean);
  }
} catch (error) {
  books = [];
}

// 3. Save books to LocalStorage
function saveBooks() {
  localStorage.setItem("mySecretLibrary", JSON.stringify(books));
}

// 4. Add a new book
bookForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const newBook = normalizeBook({
    id: generateBookId(),
    title: bookTitle.value,
    author: bookAuthor.value,
    category: bookCategory.value,
    cover: bookCover.value,
    rating: bookRating.value,
    status: bookStatus.value,
  });

  if (!newBook) {
    showToast("Please enter both a book title and author.");
    return;
  }

  books.push(newBook);

  saveBooks();
  displayBooks();

  bookForm.reset();
  showToast("Book added to your library! 📚");
});

function updateCategoryFilter() {
  const currentCategory = filterCategory.value;
  const categories = Array.from(
    new Set(
      books.map(function (book) {
        return book.category || "Uncategorized";
      }),
    ),
  ).sort(function (a, b) {
    return a.localeCompare(b);
  });

  filterCategory.replaceChildren();

  const allOption = document.createElement("option");
  allOption.value = "All";
  allOption.textContent = "All Categories";
  filterCategory.appendChild(allOption);

  categories.forEach(function (cat) {
    const option = document.createElement("option");
    option.value = cat;
    option.textContent = cat;
    filterCategory.appendChild(option);
  });

  filterCategory.value = categories.includes(currentCategory)
    ? currentCategory
    : "All";
}

function loadSampleBooks() {
  SAMPLE_BOOKS.forEach(function (sample) {
    const normalized = normalizeBook(sample);
    if (normalized) {
      books.push(normalized);
    }
  });

  saveBooks();
  displayBooks();
  showToast("Sample books added to your shelf! ✨");
}

// 5. Display all books
function displayBooks() {
  updateCategoryFilter();
  bookList.replaceChildren();

  const searchText = searchInput.value.toLowerCase().trim();
  const selectedStatus = filterStatus.value;
  const selectedCategory = filterCategory.value;
  const sortBy = sortBooks.value;

  const filteredBooks = books.filter(function (book) {
    const matchesSearch =
      book.title.toLowerCase().includes(searchText) ||
      book.author.toLowerCase().includes(searchText) ||
      book.category.toLowerCase().includes(searchText);

    const matchesStatus =
      selectedStatus === "All" || book.status === selectedStatus;

    const matchesCategory =
      selectedCategory === "All" || book.category === selectedCategory;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  const sortedBooks =
    sortBy === "newest" ? filteredBooks.slice().reverse() : filteredBooks.slice();

  if (sortBy === "rating") {
    sortedBooks.sort(function (a, b) {
      return clampRating(b.rating) - clampRating(a.rating);
    });
  } else if (sortBy === "title") {
    sortedBooks.sort(function (a, b) {
      return a.title.localeCompare(b.title);
    });
  }

  // Show message when no books are found
  if (sortedBooks.length === 0) {
    const message = document.createElement("div");
    message.className = "empty-message";

    const text = document.createElement("p");
    text.textContent =
      books.length === 0
        ? "Your bookshelf is waiting for its first story! 📚"
        : "No books found. Try another search or filter! 🌷";
    message.appendChild(text);

    if (books.length === 0) {
      const sampleBtn = document.createElement("button");
      sampleBtn.type = "button";
      sampleBtn.className = "secondary-btn";
      sampleBtn.textContent = "Load Sample Books ✨";
      sampleBtn.addEventListener("click", loadSampleBooks);
      message.appendChild(sampleBtn);
    }

    bookList.appendChild(message);

    updateDashboard();
    return;
  }

  // Create a card for each book
  sortedBooks.forEach(function (book) {
    const card = document.createElement("div");
    card.className = "book-card";

    // Book cover
    if (book.cover) {
      const image = document.createElement("img");

      image.src = book.cover;
      image.alt = "Cover of " + book.title;

      image.addEventListener(
        "error",
        function () {
          const placeholder = document.createElement("div");
          placeholder.className = "cover-placeholder";
          placeholder.textContent = "📖";
          placeholder.setAttribute("aria-label", "Book cover unavailable");

          image.replaceWith(placeholder);
        },
        { once: true },
      );

      card.appendChild(image);
    } else {
      const placeholder = document.createElement("div");
      placeholder.className = "cover-placeholder";
      placeholder.textContent = "📖";

      card.appendChild(placeholder);
    }

    // Book title
    const title = document.createElement("h3");
    title.textContent = book.title;
    card.appendChild(title);

    // Author
    const author = document.createElement("p");
    author.textContent = "By " + book.author;
    card.appendChild(author);

    // Category
    const category = document.createElement("p");
    category.textContent = "Category: " + book.category;
    card.appendChild(category);

    // Reading status
    const status = document.createElement("span");
    status.className = "book-status";
    status.textContent = book.status;
    card.appendChild(status);
    // Star rating
    const rating = document.createElement("p");
    rating.className = "book-rating";

    const stars = clampRating(book.rating);
    rating.textContent = "★".repeat(stars) + "☆".repeat(5 - stars);

    card.appendChild(rating);

    // Action buttons
    const actions = document.createElement("div");
    actions.className = "book-actions";

    // Edit button
    const editButton = document.createElement("button");
    editButton.textContent = "Edit";

    editButton.addEventListener("click", function () {
      editBook(book.id);
    });

    // Delete button
    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-btn";
    deleteButton.textContent = "Delete";

    deleteButton.addEventListener("click", function () {
      deleteBook(book.id);
    });

    actions.appendChild(editButton);
    actions.appendChild(deleteButton);

    card.appendChild(actions);

    bookList.appendChild(card);
  });

  updateDashboard();
}

// 6. Delete a book via confirmation modal
function deleteBook(bookId) {
  const book = books.find(function (item) {
    return item.id === bookId;
  });

  if (!book) return;

  pendingDeleteId = bookId;
  deleteModalMessage.textContent =
    'Are you sure you want to remove "' + book.title + '" from your bookshelf?';
  deleteModal.hidden = false;
  confirmDeleteBtn.focus();
}

function closeDeleteModal() {
  pendingDeleteId = null;
  deleteModal.hidden = true;
}

confirmDeleteBtn.addEventListener("click", function () {
  if (!pendingDeleteId) {
    closeDeleteModal();
    return;
  }

  books = books.filter(function (book) {
    return book.id !== pendingDeleteId;
  });

  saveBooks();
  displayBooks();
  closeDeleteModal();
  showToast("Book removed from your bookshelf.");
});

closeDeleteModalBtn.addEventListener("click", closeDeleteModal);
cancelDeleteBtn.addEventListener("click", closeDeleteModal);

deleteModal.addEventListener("click", function (event) {
  if (event.target === deleteModal) {
    closeDeleteModal();
  }
});

// Edit an existing book via modal
function editBook(bookId) {
  const book = books.find(function (item) {
    return item.id === bookId;
  });

  if (!book) return;

  editBookId.value = book.id;
  editTitle.value = book.title || "";
  editAuthor.value = book.author || "";
  editCategory.value = book.category || "";
  editCover.value = book.cover || "";
  editStatus.value = VALID_STATUSES.includes(book.status)
    ? book.status
    : "Want to Read";
  editRating.value = String(clampRating(book.rating));

  editModal.hidden = false;
  editTitle.focus();
}

function closeEditModal() {
  editModal.hidden = true;
  editForm.reset();
}

editForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const book = books.find(function (item) {
    return item.id === editBookId.value;
  });

  if (!book) {
    closeEditModal();
    return;
  }

  const nextTitle = editTitle.value.trim();
  const nextAuthor = editAuthor.value.trim();

  if (!nextTitle || !nextAuthor) {
    showToast("Title and author cannot be empty.");
    return;
  }

  book.title = nextTitle;
  book.author = nextAuthor;
  book.category = editCategory.value.trim() || "Uncategorized";
  book.cover = safeCoverUrl(editCover.value);
  book.status = VALID_STATUSES.includes(editStatus.value)
    ? editStatus.value
    : "Want to Read";
  book.rating = clampRating(editRating.value);

  saveBooks();
  displayBooks();
  closeEditModal();
  showToast("Book updated! 🌷");
});

closeEditModalBtn.addEventListener("click", closeEditModal);
cancelEditBtn.addEventListener("click", closeEditModal);

editModal.addEventListener("click", function (event) {
  if (event.target === editModal) {
    closeEditModal();
  }
});

document.addEventListener("keydown", function (event) {
  if (event.key !== "Escape") return;

  if (!editModal.hidden) {
    closeEditModal();
  } else if (!deleteModal.hidden) {
    closeDeleteModal();
  }
});

// 7. Update dashboard statistics
function updateDashboard() {
  totalBooks.textContent = books.length;

  const currentlyReading = books.filter(function (book) {
    return book.status === "Reading";
  });

  const finished = books.filter(function (book) {
    return book.status === "Finished";
  });

  readingBooks.textContent = currentlyReading.length;
  finishedBooks.textContent = finished.length;
}

// 8. Export & Import JSON backup
exportBtn.addEventListener("click", function () {
  if (books.length === 0) {
    showToast("No books to export yet.");
    return;
  }

  const blob = new Blob([JSON.stringify(books, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "my-secret-library-backup.json";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  showToast("Backup downloaded! 🌷");
});

importBtn.addEventListener("click", function () {
  importFileInput.click();
});

importFileInput.addEventListener("change", function () {
  const file = importFileInput.files && importFileInput.files[0];
  if (!file) return;

  file
    .text()
    .then(function (content) {
      const parsed = JSON.parse(content);
      if (!Array.isArray(parsed)) {
        throw new Error("Invalid backup format");
      }

      const existingIds = new Set(
        books.map(function (book) {
          return book.id;
        }),
      );
      const existingKeys = new Set(
        books.map(function (book) {
          return (
            book.title.toLowerCase() + "::" + book.author.toLowerCase()
          );
        }),
      );

      let addedCount = 0;

      parsed.forEach(function (item) {
        const normalized = normalizeBook(item);
        if (!normalized) return;

        const key =
          normalized.title.toLowerCase() +
          "::" +
          normalized.author.toLowerCase();

        if (existingIds.has(normalized.id) || existingKeys.has(key)) {
          return;
        }

        books.push(normalized);
        existingIds.add(normalized.id);
        existingKeys.add(key);
        addedCount += 1;
      });

      if (addedCount > 0) {
        saveBooks();
        displayBooks();
        showToast("Imported " + addedCount + " book(s)! ✨");
      } else {
        showToast("No new books found in that backup.");
      }
    })
    .catch(function () {
      showToast("Could not import file. Please choose a valid JSON backup.");
    })
    .finally(function () {
      importFileInput.value = "";
    });
});

// 9. Search, filter, and sort books
searchInput.addEventListener("input", displayBooks);
filterStatus.addEventListener("change", displayBooks);
filterCategory.addEventListener("change", displayBooks);
sortBooks.addEventListener("change", displayBooks);

// 10. Display saved books when the website opens
displayBooks();
