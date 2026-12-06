// categories.js
// ------------------------------------------------------------
// The Categories page: add a category, see how many books use it,
// delete it (only when no book uses it).
// ------------------------------------------------------------
import { data, save, onChange } from "./storage.js";
import { $, esc, toast } from "./helpers.js";

function render() {
    // Count the books in each category
    const counts = new Map();
    for (const book of data.books) {
        counts.set(book.category, (counts.get(book.category) || 0) + 1);
    }

    $("#category_rows").innerHTML = data.categories.length === 0
        ? `<tr><td colspan="3" class="muted">No categories yet. Add one above.</td></tr>`
        : data.categories.map((name) => `
            <tr>
                <td>${esc(name)}</td>
                <td>${counts.get(name) || 0}</td>
                <td class="actions">
                    <button class="btn btn--danger btn--small" data-name="${esc(name)}">Delete</button>
                </td>
            </tr>`).join("");
}

function addCategory(event) {
    event.preventDefault();
    const name = $("#category_name").value.trim();
    if (name === "") return;

    const exists = data.categories.some((c) => c.toLowerCase() === name.toLowerCase());
    if (exists) {
        toast("That category already exists.", true);
        return;
    }

    data.categories.push(name);
    save();
    $("#category_form").reset();
    toast("Category added.");
}

function deleteCategory(name) {
    const used = data.books.filter((book) => book.category === name).length;
    if (used > 0) {
        toast(`${used} book(s) use "${name}". Change their category first.`, true);
        return;
    }
    if (!confirm(`Delete the category "${name}"?`)) return;

    data.categories = data.categories.filter((c) => c !== name);
    save();
}

export function startCategories() {
    onChange(render);
    $("#category_form").addEventListener("submit", addCategory);
    $("#category_rows").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (button) deleteCategory(button.dataset.name);
    });
    render();
}
