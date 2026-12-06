// lending.js
// ------------------------------------------------------------
// The Lend / Return page.
//  - Lend: pick a student and a book, choose a due date.
//  - Return: see every copy that is out, click Return.
//
// A title can have several copies, so lending works like this:
//   copies left = copies the school owns - copies that are out
// You can lend while there is at least 1 copy left.
// ------------------------------------------------------------
import { data, save, onChange } from "./storage.js";
import {
    $, esc, newId, today, addDays, toast, paginate, drawPager,
    stockMap, stockOf, isOut, isOverdue, daysLate, money, bookName, studentName,
    findBook, findStudent, classLabel
} from "./helpers.js";

let page = 1;

// The text shown in the suggestion lists
const bookLabel = (book) => `${book.number} - ${book.title}`;
const studentLabel = (student) => `${student.studentNumber} - ${student.name} (${classLabel(student)})`;

// ---------- Return a book (also used by the Overdue page) ----------
export function returnLoan(loanId) {
    const loan = data.loans.find((l) => l.id === loanId);
    if (!loan || !isOut(loan)) return;

    loan.returnedOn = today();
    // The fine is saved on the return day: days late x fine per day
    loan.fine = daysLate(loan) * data.settings.finePerDay;
    save();

    if (loan.fine > 0) {
        toast(`Returned. Fine to collect: ${money(loan.fine)} (${daysLate(loan)} days late).`);
    } else {
        toast("Book returned. Thank you!");
    }
}

// ---------- The lend form ----------
// Fill the two suggestion lists. Only books with a copy left are offered.
function fillSuggestions() {
    const stocks = stockMap();

    $("#book_options").innerHTML = data.books
        .filter((book) => stockOf(book, stocks).left > 0)
        .map((book) => {
            const stock = stockOf(book, stocks);
            // "label" is the small grey text next to the suggestion
            return `<option value="${esc(bookLabel(book))}" label="${stock.left} of ${stock.copies} available"></option>`;
        }).join("");

    $("#student_options").innerHTML = data.students
        .map((student) => `<option value="${esc(studentLabel(student))}"></option>`).join("");
}

// The due date starts as "today + loan days" (set in Settings)
function setDefaultDueDate() {
    $("#lend_due").min = today();
    $("#lend_due").value = addDays(today(), data.settings.loanDays);
}

function lendBook(event) {
    event.preventDefault();

    // Find the student and book the librarian typed or picked
    const typedStudent = $("#lend_student").value.trim().toLowerCase();
    const typedBook = $("#lend_book").value.trim().toLowerCase();
    const student = data.students.find((s) => studentLabel(s).toLowerCase() === typedStudent);
    const book = data.books.find((b) => bookLabel(b).toLowerCase() === typedBook);
    const dueOn = $("#lend_due").value;

    if (!student) { toast("Pick a student from the list.", true); return; }
    if (!book) { toast("Pick an available book from the list.", true); return; }
    if (stockOf(book, stockMap()).left < 1) { toast("All copies of that book are borrowed.", true); return; }
    if (dueOn < today()) { toast("The due date cannot be in the past.", true); return; }

    // One student should not hold two copies of the same book
    const alreadyHasOne = data.loans.some((loan) =>
        isOut(loan) && loan.bookId === book.id && loan.studentId === student.id
    );
    if (alreadyHasOne) { toast("This student already has a copy of that book.", true); return; }

    // A loan is just one more item in the list
    data.loans.push({
        id: newId(),
        bookId: book.id,
        studentId: student.id,
        borrowedOn: today(),
        dueOn: dueOn,
        returnedOn: "",   // empty = not returned yet
        fine: 0
    });
    save();

    $("#lend_form").reset();
    setDefaultDueDate();
    toast(`"${book.title}" lent to ${student.name}.`);
}

// ---------- The table of copies that are out ----------
function render() {
    fillSuggestions();

    const search = $("#out_search").value.trim().toLowerCase();

    const outLoans = data.loans
        .filter(isOut)
        .filter((loan) => {
            const book = findBook(loan.bookId);
            const student = findStudent(loan.studentId);
            const text = `${book ? book.number + " " + book.title : ""} ${student ? student.name : ""}`.toLowerCase();
            return text.includes(search);
        })
        .sort((a, b) => a.dueOn.localeCompare(b.dueOn)); // earliest due date first

    const { rows, current, pages } = paginate(outLoans, page);
    page = current;

    $("#out_rows").innerHTML = rows.map((loan) => `
        <tr data-id="${esc(loan.id)}">
            <td>${esc(bookName(loan.bookId))}</td>
            <td>${esc(studentName(loan.studentId))}</td>
            <td>${loan.borrowedOn}</td>
            <td>${loan.dueOn}</td>
            <td>${isOverdue(loan)
                ? `<span class="badge badge--bad">${daysLate(loan)} days late</span>`
                : `<span class="badge badge--info">Borrowed</span>`}</td>
            <td class="actions"><button class="btn btn--small">Return</button></td>
        </tr>`).join("");

    $("#out_empty").hidden = outLoans.length > 0;
    drawPager($("#out_pager"), current, pages, (newPage) => {
        page = newPage;
        render();
    });
}

export function startLending() {
    onChange(render);

    $("#lend_form").addEventListener("submit", lendBook);
    $("#out_search").addEventListener("input", () => { page = 1; render(); });

    $("#out_rows").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (button) returnLoan(button.closest("tr").dataset.id);
    });

    // Every time this page is opened, reset the due date
    document.addEventListener("pageshown", (event) => {
        if (event.detail === "lending") setDefaultDueDate();
    });

    setDefaultDueDate();
    render();
}
