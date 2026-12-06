// overdue.js
// ------------------------------------------------------------
// The Overdue page: books that should already be back.
// ------------------------------------------------------------
import { data, onChange } from "./storage.js";
import {
    $, esc, drawStats, isOverdue, daysLate, loanFine, money,
    bookName, studentName, findStudent, classLabel
} from "./helpers.js";
import { returnLoan } from "./lending.js"; // reuse the same Return code

function render() {
    // Most late first = oldest due date first
    const overdue = data.loans
        .filter(isOverdue)
        .sort((a, b) => a.dueOn.localeCompare(b.dueOn));

    const totalFines = overdue.reduce((sum, loan) => sum + loanFine(loan), 0);

    drawStats($("#overdue_stats"), [
        { label: "Overdue books", value: overdue.length, tone: "stat--bad" },
        { label: "Fines so far", value: totalFines, suffix: data.settings.currency }
    ]);

    $("#overdue_rows").innerHTML = overdue.map((loan) => {
        const student = findStudent(loan.studentId);
        return `
            <tr data-id="${esc(loan.id)}">
                <td>${esc(bookName(loan.bookId))}</td>
                <td>${esc(studentName(loan.studentId))}</td>
                <td>${esc(classLabel(student))}</td>
                <td>${loan.dueOn}</td>
                <td><span class="badge badge--bad">${daysLate(loan)} days</span></td>
                <td>${money(loanFine(loan))}</td>
                <td class="actions"><button class="btn btn--small">Return</button></td>
            </tr>`;
    }).join("");

    $("#overdue_empty").hidden = overdue.length > 0;
}

export function startOverdue() {
    onChange(render);

    $("#overdue_rows").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (button) returnLoan(button.closest("tr").dataset.id);
    });

    // The same loan can become overdue overnight, so redraw when the page opens
    document.addEventListener("pageshown", (event) => {
        if (event.detail === "overdue") render();
    });

    render();
}
