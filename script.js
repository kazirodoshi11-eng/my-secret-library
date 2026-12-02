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

const VALID_STATUSES = ["Want to Read", "Reading", "Finished"];

function clampRating(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 0;
  return Math.min(5, Math.max(0, Math.round(numeric)));
}

// 2. Load books from LocalStorage
let books = [];

try {
  const savedBooks = localStorage.getItem("mySecretLibrary");
  books = savedBooks ? JSON.parse(savedBooks) : [];

  if (!Array.isArray(books)) {
    books = [];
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

  const newBook = {
    id: Date.now().toString() + Math.random().toString(16).slice(2),
    title: bookTitle.value.trim(),
    author: bookAuthor.value.trim(),
    category: bookCategory.value.trim() || "Uncategorized",
    cover: bookCover.value.trim(),
    rating: clampRating(bookRating.value),
    status: bookStatus.value,
  };

  if (!newBook.title || !newBook.author) {
    alert("Please enter the book title and author.");
    return;
  }

  books.push(newBook);

  saveBooks();
  displayBooks();

  bookForm.reset();
});

// 5. Display all books
function displayBooks() {
  bookList.replaceChildren();

  const searchText = searchInput.value.toLowerCase().trim();
  const selectedStatus = filterStatus.value;

  const filteredBooks = books.filter(function (book) {
    const matchesSearch =
      book.title.toLowerCase().includes(searchText) ||
      book.author.toLowerCase().includes(searchText);

    const matchesStatus =
      selectedStatus === "All" || book.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  // Show message when no books are found
  if (filteredBooks.length === 0) {
    const message = document.createElement("div");
    message.className = "empty-message";

    message.textContent =
      books.length === 0
        ? "Your bookshelf is waiting for its first story! 📚"
        : "No books found. Try another search! 🌷";

    bookList.appendChild(message);

    updateDashboard();
    return;
  }

  // Create a card for each book
  filteredBooks.forEach(function (book) {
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

// 6. Delete a book
function deleteBook(bookId) {
  const confirmed = confirm("Are you sure you want to delete this book?");

  if (!confirmed) {
    return;
  }

  books = books.filter(function (book) {
    return book.id !== bookId;
  });

  saveBooks();
  displayBooks();
}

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
    alert("Title and author cannot be empty.");
    return;
  }

  book.title = nextTitle;
  book.author = nextAuthor;
  book.category = editCategory.value.trim() || "Uncategorized";
  book.cover = editCover.value.trim();
  book.status = VALID_STATUSES.includes(editStatus.value)
    ? editStatus.value
    : "Want to Read";
  book.rating = clampRating(editRating.value);

  saveBooks();
  displayBooks();
  closeEditModal();
});

closeEditModalBtn.addEventListener("click", closeEditModal);
cancelEditBtn.addEventListener("click", closeEditModal);

editModal.addEventListener("click", function (event) {
  if (event.target === editModal) {
    closeEditModal();
  }
});

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape" && !editModal.hidden) {
    closeEditModal();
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

// 8. Search books
searchInput.addEventListener("input", displayBooks);

// 9. Filter books by status
filterStatus.addEventListener("change", displayBooks);

// 10. Display saved books when the website opens
displayBooks();
