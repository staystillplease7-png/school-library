// history.js
// ------------------------------------------------------------
// The History page: every loan ever made, newest first.
// ------------------------------------------------------------
import { data, onChange } from "./storage.js";
import {
    $, esc, paginate, drawPager, isOut, daysLate, loanFine, money,
    bookName, studentName, findBook, findStudent
} from "./helpers.js";

let page = 1;

function render() {
    const search = $("#history_search").value.trim().toLowerCase();
    const filter = $("#history_filter").value; // "", "out", "returned" or "late"

    const matches = data.loans
        .filter((loan) => {
            const book = findBook(loan.bookId);
            const student = findStudent(loan.studentId);
            const text = `${book ? book.number + " " + book.title : ""} ${student ? student.name : ""}`.toLowerCase();

            if (!text.includes(search)) return false;
            if (filter === "out") return isOut(loan);
            if (filter === "returned") return !isOut(loan);
            if (filter === "late") return daysLate(loan) > 0;
            return true;
        })
        .sort((a, b) => b.borrowedOn.localeCompare(a.borrowedOn)); // newest first

    const { rows, current, pages } = paginate(matches, page);
    page = current;

    $("#history_rows").innerHTML = rows.map((loan) => {
        const fine = loanFine(loan);
        return `
            <tr>
                <td>${loan.borrowedOn}</td>
                <td>${esc(bookName(loan.bookId))}</td>
                <td>${esc(studentName(loan.studentId))}</td>
                <td>${loan.dueOn}</td>
                <td>${isOut(loan) ? `<span class="badge badge--warn">Not yet</span>` : loan.returnedOn}</td>
                <td>${fine > 0 ? money(fine) : "-"}</td>
            </tr>`;
    }).join("");

    $("#history_empty").hidden = matches.length > 0;
    drawPager($("#history_pager"), current, pages, (newPage) => {
        page = newPage;
        render();
    });
}

export function startHistory() {
    onChange(render);
    $("#history_search").addEventListener("input", () => { page = 1; render(); });
    $("#history_filter").addEventListener("input", () => { page = 1; render(); });
    render();
}
