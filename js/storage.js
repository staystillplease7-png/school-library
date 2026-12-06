// storage.js
// ------------------------------------------------------------
// ALL the library's information lives in ONE object called "data".
// It is saved in the browser's localStorage, so it is still there
// after you refresh the page or close the browser.
// ------------------------------------------------------------

const STORAGE_KEY = "schoolLibraryV2"; // the name our data is saved under

// What a brand-new, empty library looks like
function emptyLibrary() {
    return {
        // One item = one TITLE. "copies" says how many copies the school owns.
        books: [],      // { id, number, title, author, category, copies }
        students: [],   // { id, studentNumber, name, level, combination, section }

        // Every time a book is lent we save a "loan".
        // A loan with returnedOn === "" means the book is still out.
        loans: [],      // { id, bookId, studentId, borrowedOn, dueOn, returnedOn, fine }

        categories: ["Fiction", "Science", "History", "Textbooks"],

        settings: {
            schoolName: "School Library",
            loanDays: 7,        // how many days a book can be kept
            finePerDay: 100,    // fine for each day late
            currency: "RWF",
            username: "librarian",
            // NOTE: a real system never keeps a plain password in the browser.
            // This is a demo login: it keeps casual users out, nothing more.
            password: "library123"
        }
    };
}

// Make sure a book has a sensible "copies" number (a whole number, at least 1)
function withCopies(book) {
    return { ...book, copies: Math.max(1, Math.floor(Number(book.copies)) || 1) };
}

// Mix the saved data with the defaults, so a missing piece never crashes the app
function withDefaults(saved) {
    const base = emptyLibrary();
    const source = saved && typeof saved === "object" ? saved : {};
    return {
        // Every book has a number of copies (older saved books get 1 copy)
        books: Array.isArray(source.books) ? source.books.map(withCopies) : base.books,
        students: Array.isArray(source.students) ? source.students : base.students,
        loans: Array.isArray(source.loans) ? source.loans : base.loans,
        categories: Array.isArray(source.categories) ? source.categories : base.categories,
        settings: { ...base.settings, ...(source.settings || {}) }
    };
}

// Read the saved data from the browser (or start empty)
function loadFromBrowser() {
    try {
        return withDefaults(JSON.parse(localStorage.getItem(STORAGE_KEY)));
    } catch (error) {
        return emptyLibrary(); // saved text was broken, start fresh
    }
}

// The one object every other file uses
export const data = loadFromBrowser();

// ------------------------------------------------------------
// Pages ask to be told when the data changes, so they can redraw.
// ------------------------------------------------------------
const listeners = [];

export function onChange(listener) {
    listeners.push(listener);
}

// Call save() after EVERY change. It stores the data, then tells all pages.
export function save() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
        alert("Your browser could not save the data.");
    }
    for (const listener of listeners) {
        listener();
    }
}

// Used by "Restore backup": put new information into the same data object
export function replaceData(newData) {
    Object.assign(data, withDefaults(newData));
}
