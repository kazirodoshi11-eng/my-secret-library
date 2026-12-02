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
const installAppBtn = document.getElementById("installAppBtn");

const userBadge = document.getElementById("userBadge");
const openAuthBtn = document.getElementById("openAuthBtn");
const logoutBtn = document.getElementById("logoutBtn");
const authModal = document.getElementById("authModal");
const authModalTitle = document.getElementById("authModalTitle");
const authSubtitle = document.getElementById("authSubtitle");
const closeAuthModalBtn = document.getElementById("closeAuthModal");
const authForm = document.getElementById("authForm");
const authEmail = document.getElementById("authEmail");
const authPassword = document.getElementById("authPassword");
const authError = document.getElementById("authError");
const authSubmitBtn = document.getElementById("authSubmitBtn");
const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");
const googleAuthBtn = document.getElementById("googleAuthBtn");
const authSwitchText = document.getElementById("authSwitchText");
const toggleAuthModeBtn = document.getElementById("toggleAuthModeBtn");

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAivV_vcbNNbisfcdzzY_6oa0RbTNvd824",
  authDomain: "my-secret-library-f8737.firebaseapp.com",
  projectId: "my-secret-library-f8737",
  storageBucket: "my-secret-library-f8737.firebasestorage.app",
  messagingSenderId: "157925004338",
  appId: "1:157925004338:web:a9b9e00dd0480dab40d82b",
  measurementId: "G-3QQXR0B9HS",
};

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

  const numericCreated = Number(raw.createdAt);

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
    createdAt: Number.isFinite(numericCreated) ? numericCreated : 0,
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

// 2. Storage & Firebase State
const STORAGE_KEY = "mySecretLibrary";
let books = [];
let currentUser = null;
let unsubscribeBooks = null;
let auth = null;
let db = null;
let fb = null;
let authMode = "login";

function readGuestBooks() {
  try {
    const savedBooks = localStorage.getItem(STORAGE_KEY);
    const parsedBooks = savedBooks ? JSON.parse(savedBooks) : [];
    return Array.isArray(parsedBooks)
      ? parsedBooks.map(normalizeBook).filter(Boolean)
      : [];
  } catch (error) {
    return [];
  }
}

function loadGuestBooks() {
  books = readGuestBooks();
}

function saveGuestBooks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(books));
}

async function persistBook(book) {
  if (currentUser && db && fb) {
    await fb.setDoc(
      fb.doc(db, "users", currentUser.uid, "books", book.id),
      book,
      { merge: true },
    );
    return;
  }

  const index = books.findIndex(function (item) {
    return item.id === book.id;
  });

  if (index >= 0) {
    books[index] = book;
  } else {
    books.push(book);
  }

  saveGuestBooks();
  displayBooks();
}

async function persistManyBooks(newItems) {
  if (newItems.length === 0) return;

  if (currentUser && db && fb) {
    for (let i = 0; i < newItems.length; i += 400) {
      const batch = fb.writeBatch(db);
      newItems.slice(i, i + 400).forEach(function (book) {
        batch.set(
          fb.doc(db, "users", currentUser.uid, "books", book.id),
          book,
          { merge: true },
        );
      });
      await batch.commit();
    }
    return;
  }

  books = books.concat(newItems);
  saveGuestBooks();
  displayBooks();
}

async function removeBookFromStore(bookId) {
  if (currentUser && db && fb) {
    await fb.deleteDoc(fb.doc(db, "users", currentUser.uid, "books", bookId));
    return;
  }

  books = books.filter(function (book) {
    return book.id !== bookId;
  });
  saveGuestBooks();
  displayBooks();
}

loadGuestBooks();

// 4. Add a new book
bookForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const newBook = normalizeBook({
    id: generateBookId(),
    title: bookTitle.value,
    author: bookAuthor.value,
    category: bookCategory.value,
    cover: bookCover.value,
    rating: bookRating.value,
    status: bookStatus.value,
    createdAt: Date.now(),
  });

  if (!newBook) {
    showToast("Please enter both a book title and author.");
    return;
  }

  try {
    await persistBook(newBook);
    bookForm.reset();
    showToast("Book added to your library! 📚");
  } catch (error) {
    showToast("Could not save book. Please check your connection.");
  }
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

async function loadSampleBooks() {
  const now = Date.now();
  const samples = SAMPLE_BOOKS.map(function (sample, index) {
    return normalizeBook({
      id: generateBookId(),
      title: sample.title,
      author: sample.author,
      category: sample.category,
      cover: sample.cover,
      rating: sample.rating,
      status: sample.status,
      createdAt: now + index,
    });
  }).filter(Boolean);

  try {
    await persistManyBooks(samples);
    showToast("Sample books added to your shelf! ✨");
  } catch (error) {
    showToast("Could not load sample books right now.");
  }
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

  if (sortBy === "newest") {
    sortedBooks.sort(function (a, b) {
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  } else if (sortBy === "rating") {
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

confirmDeleteBtn.addEventListener("click", async function () {
  if (!pendingDeleteId) {
    closeDeleteModal();
    return;
  }

  const targetId = pendingDeleteId;

  try {
    await removeBookFromStore(targetId);
    closeDeleteModal();
    showToast("Book removed from your bookshelf.");
  } catch (error) {
    showToast("Could not remove book. Please check your connection.");
  }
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

editForm.addEventListener("submit", async function (event) {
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

  const updatedBook = normalizeBook({
    id: book.id,
    title: nextTitle,
    author: nextAuthor,
    category: editCategory.value.trim() || "Uncategorized",
    cover: safeCoverUrl(editCover.value),
    status: VALID_STATUSES.includes(editStatus.value)
      ? editStatus.value
      : "Want to Read",
    rating: clampRating(editRating.value),
    createdAt: book.createdAt || Date.now(),
  });

  if (!updatedBook) return;

  try {
    await persistBook(updatedBook);
    closeEditModal();
    showToast("Book updated! 🌷");
  } catch (error) {
    showToast("Could not update book. Please check your connection.");
  }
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
  } else if (!authModal.hidden) {
    closeAuthModal();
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
    .then(async function (content) {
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

      const booksToAdd = [];

      parsed.forEach(function (item, index) {
        const normalized = normalizeBook(item);
        if (!normalized) return;

        if (!normalized.createdAt) {
          normalized.createdAt = Date.now() + index;
        }

        const key =
          normalized.title.toLowerCase() +
          "::" +
          normalized.author.toLowerCase();

        if (existingIds.has(normalized.id) || existingKeys.has(key)) {
          return;
        }

        booksToAdd.push(normalized);
        existingIds.add(normalized.id);
        existingKeys.add(key);
      });

      if (booksToAdd.length > 0) {
        await persistManyBooks(booksToAdd);
        showToast("Imported " + booksToAdd.length + " book(s)! ✨");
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

// 11. PWA Install Prompt & Service Worker
let deferredInstallPrompt = null;

window.addEventListener("beforeinstallprompt", function (event) {
  event.preventDefault();
  deferredInstallPrompt = event;
  installAppBtn.hidden = false;
});

installAppBtn.addEventListener("click", function () {
  if (!deferredInstallPrompt) return;

  deferredInstallPrompt.prompt();
  deferredInstallPrompt.userChoice.then(function (choiceResult) {
    if (choiceResult.outcome === "accepted") {
      installAppBtn.hidden = true;
    }
    deferredInstallPrompt = null;
  });
});

window.addEventListener("appinstalled", function () {
  deferredInstallPrompt = null;
  installAppBtn.hidden = true;
  showToast("My Secret Library installed! 📲");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("./sw.js").catch(function () {
      // Ignore registration errors when opened via local file://
    });
  });
}

// 12. Firebase Authentication & Cloud Firestore Sync
function setAuthError(message) {
  if (!message) {
    authError.textContent = "";
    authError.hidden = true;
    return;
  }

  authError.textContent = message;
  authError.hidden = false;
}

function setAuthMode(mode) {
  authMode = mode === "signup" ? "signup" : "login";
  const isSignup = authMode === "signup";

  authModalTitle.textContent = isSignup
    ? "Create Account ✨"
    : "Welcome Back 📚";
  authSubtitle.textContent = isSignup
    ? "Sign up to save your bookshelf safely in the cloud."
    : "Log in to sync your bookshelf across all your devices.";
  authSubmitBtn.textContent = isSignup ? "Create Account" : "Log In";
  authPassword.setAttribute(
    "autocomplete",
    isSignup ? "new-password" : "current-password",
  );
  forgotPasswordBtn.hidden = isSignup;
  authSwitchText.textContent = isSignup
    ? "Already have an account?"
    : "New to My Secret Library?";
  toggleAuthModeBtn.textContent = isSignup ? "Log in" : "Create an account";
  setAuthError("");
}

function openAuthModal(mode) {
  setAuthMode(mode || "login");
  authModal.hidden = false;
  authEmail.focus();
}

function closeAuthModal() {
  authModal.hidden = true;
  authForm.reset();
  setAuthError("");
}

function setAuthBusy(isBusy) {
  authSubmitBtn.disabled = isBusy;
  googleAuthBtn.disabled = isBusy;
  forgotPasswordBtn.disabled = isBusy;
}

function formatAuthError(error) {
  const code = error && error.code ? error.code : "";
  switch (code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try logging in.";
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Authentication settings.";
    case "auth/operation-not-allowed":
      return "This sign-in method is not enabled in Firebase Console yet.";
    case "auth/popup-closed-by-user":
      return "Sign-in popup was closed before completing.";
    default:
      return (error && error.message) || "Authentication failed. Please try again.";
  }
}

function updateAuthUI(user) {
  if (user) {
    const label = user.displayName || user.email || "Reader";
    userBadge.textContent = "Signed in as " + label;
    userBadge.hidden = false;
    openAuthBtn.hidden = true;
    logoutBtn.hidden = false;
  } else {
    userBadge.textContent = "";
    userBadge.hidden = true;
    openAuthBtn.hidden = false;
    logoutBtn.hidden = true;
  }
}

async function migrateGuestBooksToCloud(uid) {
  const guestBooks = readGuestBooks();
  if (guestBooks.length === 0) return 0;

  const colRef = fb.collection(db, "users", uid, "books");
  const snapshot = await fb.getDocs(colRef);

  const existingIds = new Set();
  const existingKeys = new Set();

  snapshot.forEach(function (docSnap) {
    existingIds.add(docSnap.id);
    const data = docSnap.data();
    if (data && data.title && data.author) {
      existingKeys.add(
        String(data.title).toLowerCase() +
          "::" +
          String(data.author).toLowerCase(),
      );
    }
  });

  const toUpload = guestBooks.filter(function (book) {
    const key = book.title.toLowerCase() + "::" + book.author.toLowerCase();
    return !existingIds.has(book.id) && !existingKeys.has(key);
  });

  for (let i = 0; i < toUpload.length; i += 400) {
    const batch = fb.writeBatch(db);
    toUpload.slice(i, i + 400).forEach(function (book) {
      batch.set(fb.doc(db, "users", uid, "books", book.id), book, {
        merge: true,
      });
    });
    await batch.commit();
  }

  localStorage.removeItem(STORAGE_KEY);
  return toUpload.length;
}

function subscribeToCloudBooks(uid) {
  if (unsubscribeBooks) {
    unsubscribeBooks();
    unsubscribeBooks = null;
  }

  const colRef = fb.collection(db, "users", uid, "books");
  unsubscribeBooks = fb.onSnapshot(
    colRef,
    function (snapshot) {
      const cloudBooks = [];
      snapshot.forEach(function (docSnap) {
        const normalized = normalizeBook(
          Object.assign({}, docSnap.data(), { id: docSnap.id }),
        );
        if (normalized) {
          cloudBooks.push(normalized);
        }
      });

      books = cloudBooks;
      displayBooks();
    },
    function () {
      showToast("Could not sync with cloud library. Check Firestore rules.");
    },
  );
}

openAuthBtn.addEventListener("click", function () {
  openAuthModal("login");
});

closeAuthModalBtn.addEventListener("click", closeAuthModal);

authModal.addEventListener("click", function (event) {
  if (event.target === authModal) {
    closeAuthModal();
  }
});

toggleAuthModeBtn.addEventListener("click", function () {
  setAuthMode(authMode === "login" ? "signup" : "login");
});

authForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  if (!auth || !fb) {
    setAuthError("Cloud login is unavailable right now. Check your connection.");
    return;
  }

  const email = authEmail.value.trim();
  const password = authPassword.value;
  if (!email || !password) return;

  setAuthError("");
  setAuthBusy(true);

  try {
    if (authMode === "signup") {
      await fb.createUserWithEmailAndPassword(auth, email, password);
      showToast("Account created! Welcome to My Secret Library ✨");
    } else {
      await fb.signInWithEmailAndPassword(auth, email, password);
      showToast("Welcome back! 📚");
    }
    closeAuthModal();
  } catch (error) {
    setAuthError(formatAuthError(error));
  } finally {
    setAuthBusy(false);
  }
});

googleAuthBtn.addEventListener("click", async function () {
  if (!auth || !fb) {
    setAuthError("Cloud login is unavailable right now. Check your connection.");
    return;
  }

  setAuthError("");
  setAuthBusy(true);

  try {
    const provider = new fb.GoogleAuthProvider();
    await fb.signInWithPopup(auth, provider);
    closeAuthModal();
    showToast("Signed in with Google! ✨");
  } catch (error) {
    setAuthError(formatAuthError(error));
  } finally {
    setAuthBusy(false);
  }
});

forgotPasswordBtn.addEventListener("click", async function () {
  if (!auth || !fb) {
    setAuthError("Cloud login is unavailable right now. Check your connection.");
    return;
  }

  const email = authEmail.value.trim();
  if (!email) {
    setAuthError("Enter your email above first to reset your password.");
    authEmail.focus();
    return;
  }

  setAuthError("");
  setAuthBusy(true);

  try {
    await fb.sendPasswordResetEmail(auth, email);
    showToast("Password reset email sent! Check your inbox.");
  } catch (error) {
    setAuthError(formatAuthError(error));
  } finally {
    setAuthBusy(false);
  }
});

logoutBtn.addEventListener("click", async function () {
  if (!auth || !fb) return;

  try {
    await fb.signOut(auth);
    showToast("Logged out.");
  } catch (error) {
    showToast("Could not log out. Please try again.");
  }
});

async function initFirebase() {
  try {
    const [appMod, authMod, firestoreMod] = await Promise.all([
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js"),
      import("https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js"),
    ]);

    const app = appMod.initializeApp(FIREBASE_CONFIG);
    auth = authMod.getAuth(app);
    db = firestoreMod.getFirestore(app);
    fb = Object.assign({}, authMod, firestoreMod);

    authMod.onAuthStateChanged(auth, async function (user) {
      currentUser = user;
      updateAuthUI(user);

      if (user) {
        try {
          const migrated = await migrateGuestBooksToCloud(user.uid);
          if (migrated > 0) {
            showToast("Synced " + migrated + " local book(s) to your account! ☁️");
          }
        } catch (error) {
          // Proceed to cloud subscription even if migration fails
        }
        subscribeToCloudBooks(user.uid);
      } else {
        if (unsubscribeBooks) {
          unsubscribeBooks();
          unsubscribeBooks = null;
        }
        loadGuestBooks();
        displayBooks();
      }
    });
  } catch (error) {
    // Offline or blocked CDN: app continues working in local guest mode
  }
}

initFirebase();
