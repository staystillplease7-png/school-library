// books.js
// ------------------------------------------------------------
// The Books page: a table with search, filters, add, edit, delete.
//
// IMPORTANT IDEA: one row = one TITLE, and the row says how many
// COPIES the school has. So 12 copies of "Mathematics Senior 4" is
// ONE book with copies = 12, not 12 separate books.
// Different books (Mathematics S1, Mathematics S2 ...) are different titles.
// ------------------------------------------------------------
import { data, save, onChange } from "./storage.js";
import {
    $, esc, newId, toast, paginate, drawPager, stockMap, stockOf
} from "./helpers.js";

let page = 1;           // which page of the table we are on
let editingId = null;   // null = adding a new book, otherwise the id of the book we edit

// ---------- The category drop-down above the table ----------
function fillCategoryFilter() {
    const select = $("#book_category_filter");
    const keep = select.value; // remember what was chosen
    select.innerHTML = `<option value="">All categories</option>` +
        data.categories.map((name) => `<option value="${esc(name)}">${esc(name)}</option>`).join("");
    select.value = keep;
    if (select.value !== keep) select.value = ""; // that category was deleted
}

// Does this stock match the status filter?
function matchesStatus(stock, wanted) {
    if (wanted === "available") return stock.left > 0;
    if (wanted === "borrowed") return stock.out > 0;
    if (wanted === "overdue") return stock.overdue > 0;
    return true; // "" = all
}

// ---------- Draw the table ----------
function render() {
    fillCategoryFilter();

    const search = $("#book_search").value.trim().toLowerCase();
    const category = $("#book_category_filter").value;
    const status = $("#book_status_filter").value;
    const stocks = stockMap(); // how many copies of each book are out

    // Keep only the books that match the search and filters
    const matches = data.books.filter((book) => {
        const text = `${book.number} ${book.title} ${book.author}`.toLowerCase();
        return text.includes(search)
            && (category === "" || book.category === category)
            && matchesStatus(stockOf(book, stocks), status);
    });

    // Only show the rows for the current page
    const { rows, current, pages } = paginate(matches, page);
    page = current;

    $("#book_rows").innerHTML = rows.map((book) => {
        const stock = stockOf(book, stocks);

        // Status: green if at least one copy is on the shelf, amber if all are out
        let statusHtml = stock.left > 0
            ? `<span class="badge badge--ok">Available</span>`
            : `<span class="badge badge--warn">All copies out</span>`;
        if (stock.overdue > 0) {
            statusHtml += `<span class="badge badge--bad">${stock.overdue} overdue</span>`;
        }

        return `
            <tr data-id="${esc(book.id)}">
                <td>${esc(book.number)}</td>
                <td>${esc(book.title)}</td>
                <td>${esc(book.author)}</td>
                <td>${esc(book.category || "-")}</td>
                <td>${stock.left} of ${stock.copies}</td>
                <td>${statusHtml}</td>
                <td class="actions">
                    <button class="btn btn--plain btn--small" data-action="edit">Edit</button>
                    <button class="btn btn--danger btn--small" data-action="delete">Delete</button>
                </td>
            </tr>`;
    }).join("");

    $("#book_empty").hidden = matches.length > 0;
    drawPager($("#book_pager"), current, pages, (newPage) => {
        page = newPage;
        render();
    });
}

// ---------- The add / edit pop-up ----------
function fillCategorySelect(selected) {
    $("#book_category").innerHTML = `<option value="">No category</option>` +
        data.categories.map((name) =>
            `<option value="${esc(name)}" ${name === selected ? "selected" : ""}>${esc(name)}</option>`
        ).join("");
}

function openForm(book) {
    editingId = book ? book.id : null;
    $("#book_dialog_title").textContent = book ? "Edit Book" : "Add Book";
    $("#book_form").reset();
    fillCategorySelect(book ? book.category : "");

    if (book) { // editing: fill the form with the current details
        $("#book_number").value = book.number;
        $("#book_title").value = book.title;
        $("#book_author").value = book.author;
        $("#book_copies").value = book.copies;
    }
    $("#book_dialog").showModal(); // open the pop-up in the middle of the screen
}

function saveForm(event) {
    event.preventDefault(); // stop the page from reloading

    const details = {
        number: $("#book_number").value.trim(),   // trim() removes extra spaces
        title: $("#book_title").value.trim(),
        author: $("#book_author").value.trim(),
        category: $("#book_category").value,
        copies: Math.floor(Number($("#book_copies").value))
    };

    if (!(details.copies >= 1)) {
        toast("A book needs at least 1 copy.", true);
        return;
    }

    // Two titles must not share the same number
    const duplicate = data.books.some((book) =>
        String(book.number).toLowerCase() === details.number.toLowerCase() && book.id !== editingId
    );
    if (duplicate) {
        toast("Another book already has this number.", true);
        return;
    }

    if (editingId === null) {
        data.books.push({ id: newId(), ...details });   // new book
    } else {
        const book = data.books.find((b) => b.id === editingId);

        // You cannot own fewer copies than the number that are out right now
        const out = stockOf(book, stockMap()).out;
        if (details.copies < out) {
            toast(`${out} copies are borrowed right now, so the school needs at least ${out}.`, true);
            return;
        }
        Object.assign(book, details);                   // copy the new details over the old
    }

    save();
    $("#book_dialog").close();
    toast("Book saved.");
}

function deleteBook(book) {
    const out = stockOf(book, stockMap()).out;
    if (out > 0) {
        toast(`${out} cop${out === 1 ? "y is" : "ies are"} borrowed. Wait until they are returned.`, true);
        return;
    }
    if (!confirm(`Delete "${book.title}" and all its copies?`)) return;

    data.books = data.books.filter((b) => b.id !== book.id); // keep all the other books
    save();
    toast("Book deleted.");
}

// ---------- Connect the buttons ----------
export function startBooks() {
    onChange(render);

    $("#book_add_btn").addEventListener("click", () => openForm(null));
    $("#book_form").addEventListener("submit", saveForm);

    // Searching or filtering goes back to page 1
    for (const id of ["#book_search", "#book_category_filter", "#book_status_filter"]) {
        $(id).addEventListener("input", () => { page = 1; render(); });
    }

    // ONE listener for the Edit and Delete buttons of every row
    $("#book_rows").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;
        const book = data.books.find((b) => b.id === button.closest("tr").dataset.id);
        if (button.dataset.action === "edit") openForm(book);
        if (button.dataset.action === "delete") deleteBook(book);
    });

    render();
}
