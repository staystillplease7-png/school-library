// dashboard.js
// ------------------------------------------------------------
// The Dashboard page: number cards, recent activity, overdue list.
// ------------------------------------------------------------
import { data, onChange } from "./storage.js";
import {
    $, esc, drawStats, isOut, isOverdue, daysLate, loanFine, bookName, studentName
} from "./helpers.js";

// One line of an activity list: a coloured circle, a badge, a date, a title, a sub-title
function feedItem(tone, badgeText, date, title, subtitle) {
    return `
        <li class="feed__item">
            <span class="feed__icon feed__icon--${tone}"></span>
            <div class="feed__body">
                <div class="feed__top">
                    <span class="badge badge--${tone}">${esc(badgeText)}</span>
                    <small>${esc(date)}</small>
                </div>
                <div class="feed__title">${esc(title)}</div>
                <div class="feed__sub">${esc(subtitle)}</div>
            </div>
        </li>`;
}

function render() {
    const outLoans = data.loans.filter(isOut);          // copies that are out now
    const overdueLoans = outLoans.filter(isOverdue);    // ...and late
    const fineNow = overdueLoans.reduce((sum, loan) => sum + loanFine(loan), 0);
    const totalCopies = data.books.reduce((sum, book) => sum + book.copies, 0);

    drawStats($("#dash_stats"), [
        { label: "Book titles", value: data.books.length },
        { label: "Total copies", value: totalCopies },
        { label: "Copies available", value: Math.max(0, totalCopies - outLoans.length) },
        { label: "Copies borrowed", value: outLoans.length },
        { label: "Overdue", value: overdueLoans.length, tone: "stat--bad" },
        { label: "Students", value: data.students.length },
        { label: "Fines owed now", value: fineNow, suffix: data.settings.currency }
    ]);

    // Recent activity: the 6 newest loans (the day it was borrowed, or returned)
    const lastDay = (loan) => loan.returnedOn || loan.borrowedOn;
    const newest = [...data.loans]
        .sort((a, b) => lastDay(b).localeCompare(lastDay(a)))
        .slice(0, 6);

    $("#dash_recent").innerHTML = newest.length === 0
        ? `<li class="muted">Nothing yet. Lend a book to get started.</li>`
        : newest.map((loan) => {
            let tone = "info", text = "Borrowed";
            if (!isOut(loan)) { tone = "ok"; text = "Returned"; }
            else if (isOverdue(loan)) { tone = "bad"; text = "Overdue"; }
            return feedItem(tone, text, lastDay(loan), bookName(loan.bookId), studentName(loan.studentId));
        }).join("");

    // Overdue now: the 5 most late
    const mostLate = [...overdueLoans]
        .sort((a, b) => a.dueOn.localeCompare(b.dueOn)) // oldest due date first
        .slice(0, 5);

    $("#dash_overdue").innerHTML = mostLate.length === 0
        ? `<li class="muted">Nothing is overdue.</li>`
        : mostLate.map((loan) =>
            feedItem("bad", `${daysLate(loan)} days late`, "due " + loan.dueOn, bookName(loan.bookId), studentName(loan.studentId))
        ).join("");
}

export function startDashboard() {
    onChange(render);                       // redraw when the data changes
    document.addEventListener("pageshown", (event) => {
        if (event.detail === "dashboard") render(); // replay the animation
    });
    render();
}
