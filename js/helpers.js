// helpers.js
// ------------------------------------------------------------
// Small tools that many pages use: dates, money, messages,
// finding a book or student, and the page-by-page buttons.
// ------------------------------------------------------------
import { data, onChange } from "./storage.js";

// ---------- Short names for finding things on the page ----------
export const $ = (selector) => document.querySelector(selector);
export const $$ = (selector) => document.querySelectorAll(selector);

// ---------- Safe text ----------
// If someone types <b> or a script as a book title, we must not let the
// browser run it as HTML. esc() turns special characters into harmless text.
export function esc(text) {
    const replacements = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(text).replace(/[&<>"']/g, (character) => replacements[character]);
}

// ---------- Dates ----------
// Dates are saved as text like "2026-12-02" (year-month-day).
// This format sorts correctly, and the <input type="date"> uses it too.

// Turn a Date object into "YYYY-MM-DD"
export function isoDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0"); // months start at 0
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

export function today() {
    return isoDate(new Date());
}

// "2026-12-02" plus 7 days = "2026-12-09"
export function addDays(iso, days) {
    const date = new Date(iso + "T00:00:00");
    date.setDate(date.getDate() + days);
    return isoDate(date);
}

// How many days from the first date to the second
export function daysBetween(fromIso, toIso) {
    const from = new Date(fromIso + "T00:00:00");
    const to = new Date(toIso + "T00:00:00");
    return Math.round((to - from) / 86400000); // 86400000 milliseconds in a day
}

// ---------- Ids and money ----------
// A unique id for every book, student and loan
export function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function money(amount) {
    return `${Number(amount).toLocaleString()} ${data.settings.currency}`;
}

// ---------- Finding a book or student quickly ----------
// A Map is like a phone book: give it an id, get the item back instantly.
let bookMap = new Map();
let studentMap = new Map();

function rebuildLookups() {
    bookMap = new Map(data.books.map((book) => [book.id, book]));
    studentMap = new Map(data.students.map((student) => [student.id, student]));
}
rebuildLookups();
onChange(rebuildLookups); // rebuild every time the data changes

export const findBook = (id) => bookMap.get(id);
export const findStudent = (id) => studentMap.get(id);
export const bookName = (id) => (findBook(id) ? findBook(id).title : "(deleted book)");
export const studentName = (id) => (findStudent(id) ? findStudent(id).name : "(deleted student)");

// The class of a student as one short text, e.g. "S5 MPC A" or "L3 Software Development B"
export function classLabel(student) {
    if (!student) return "-";
    if (!student.level) return student.className || "-"; // students saved by an older version
    return [student.level, student.combination, student.section].filter(Boolean).join(" ");
}

// ---------- Loan rules ----------
// A loan is "out" until it has a return date
export const isOut = (loan) => loan.returnedOn === "";

// Overdue = still out AND the due date is before today
export const isOverdue = (loan) => isOut(loan) && loan.dueOn < today();

// A book title can have SEVERAL copies (for example 12 copies of one textbook).
// This Map says, for every title that has copies out, how many are out
// and how many of those are late.
// Example: Map { "bookId1" => { out: 3, overdue: 1 } }
export function stockMap() {
    const map = new Map();
    for (const loan of data.loans) {
        if (!isOut(loan)) continue;
        const stock = map.get(loan.bookId) || { out: 0, overdue: 0 };
        stock.out += 1;
        if (isOverdue(loan)) stock.overdue += 1;
        map.set(loan.bookId, stock);
    }
    return map;
}

// The stock of ONE book: copies in total, out, left on the shelf, and late
export function stockOf(book, map) {
    const stock = map.get(book.id) || { out: 0, overdue: 0 };
    return {
        copies: book.copies,
        out: stock.out,
        left: Math.max(0, book.copies - stock.out),
        overdue: stock.overdue
    };
}

// How many days late is this loan? (0 if it is not late)
export function daysLate(loan) {
    const endDay = loan.returnedOn || today(); // not returned yet? count until today
    return Math.max(0, daysBetween(loan.dueOn, endDay));
}

// The fine for a loan. Returned books keep the fine they got on the return day.
export function loanFine(loan) {
    return isOut(loan) ? daysLate(loan) * data.settings.finePerDay : loan.fine;
}

// ---------- Message at the bottom of the screen ----------
let toastTimer;
export function toast(message, isError = false) {
    const box = $("#toast");
    box.textContent = message;
    box.className = isError ? "toast toast--error show" : "toast show";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { box.className = "toast"; }, 3500);
}

// ---------- Long lists: show 10 rows per page ----------
const PAGE_SIZE = 10;

// Cut a long list into pages. Returns the rows for this page.
export function paginate(items, page) {
    const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const current = Math.min(Math.max(page, 1), pages); // keep the number in range
    const start = (current - 1) * PAGE_SIZE;
    return { rows: items.slice(start, start + PAGE_SIZE), current, pages };
}

// Draw the Previous / Next buttons inside "box"
export function drawPager(box, current, pages, goToPage) {
    if (pages <= 1) {
        box.innerHTML = "";
        return;
    }
    box.innerHTML = `
        <button class="btn btn--plain btn--small" data-page="${current - 1}" ${current === 1 ? "disabled" : ""}>Previous</button>
        <span>Page ${current} of ${pages}</span>
        <button class="btn btn--plain btn--small" data-page="${current + 1}" ${current === pages ? "disabled" : ""}>Next</button>`;
    box.onclick = (event) => {
        const button = event.target.closest("button");
        if (button && !button.disabled) goToPage(Number(button.dataset.page));
    };
}

// ---------- Number cards with a counting animation ----------
// Count from 0 up to "target" in about a second
function animateNumber(element, target) {
    const duration = 900;
    const startTime = performance.now();

    function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);   // 0 to 1
        const eased = 1 - Math.pow(1 - progress, 3);                  // starts fast, ends slow
        element.textContent = Math.round(target * eased).toLocaleString();
        if (progress < 1) requestAnimationFrame(step);                // keep going
    }
    requestAnimationFrame(step);
}

// cards = [{ label, value, suffix, tone }]. A value of null shows a dash.
export function drawStats(box, cards) {
    box.innerHTML = cards.map((card) => `
        <div class="stat ${card.tone || ""}">
            <div class="stat__label">${esc(card.label)}</div>
            <div class="stat__value"><span class="count">0</span>${card.suffix && card.value !== null ? `<small>${esc(card.suffix)}</small>` : ""}</div>
        </div>`).join("");

    // Only play the counting animation when the cards can be SEEN.
    // (box.offsetParent is null when the page is hidden, e.g. behind the login.)
    const canBeSeen = box.offsetParent !== null;

    box.querySelectorAll(".count").forEach((element, index) => {
        const value = cards[index].value;
        if (value === null) element.textContent = "-";
        else if (canBeSeen) animateNumber(element, value);
        else element.textContent = value.toLocaleString(); // hidden: just write the number
    });
}

// ---------- Save a text file to the computer (used for backups) ----------
export function downloadFile(filename, text) {
    const blob = new Blob([text], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
