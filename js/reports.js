// reports.js
// ------------------------------------------------------------
// The Reports page: number cards and animated charts for a
// period the librarian picks (7 days, 4 weeks, 6 months, 12 months).
// ------------------------------------------------------------
import { data, onChange } from "./storage.js";
import { $, $$, drawStats, isoDate, today, addDays, isOut, findBook, studentName, bookName } from "./helpers.js";
import { lineChart, donutChart, barList } from "./charts.js";
import { accentColour } from "./appearance.js";

let range = "week"; // the period that is selected now

// Chart colours (the first one is replaced by the accent colour every time we draw)
const COLORS = ["#8b5cf6", "#38bdf8", "#34d399", "#fbbf24", "#f472b6", "#fb7185", "#a3e635"];

// ---------- Cut the period into "buckets" (one bar / dot each) ----------
// Each bucket has a label and a start and end date.
function makeBuckets() {
    const buckets = [];

    if (range === "week") {
        // 7 buckets: one for each of the last 7 days
        for (let back = 6; back >= 0; back--) {
            const day = addDays(today(), -back);
            const label = new Date(day + "T00:00:00").toLocaleDateString("en", { weekday: "short" });
            buckets.push({ label, start: day, end: day });
        }
    } else if (range === "month") {
        // 4 buckets: one for each of the last 4 weeks
        for (let back = 3; back >= 0; back--) {
            const end = addDays(today(), -back * 7);
            const start = addDays(end, -6);
            const label = new Date(start + "T00:00:00").toLocaleDateString("en", { day: "numeric", month: "short" });
            buckets.push({ label, start, end });
        }
    } else {
        // 6 or 12 buckets: one for each calendar month
        const count = range === "six" ? 6 : 12;
        const now = new Date();
        for (let back = count - 1; back >= 0; back--) {
            const first = new Date(now.getFullYear(), now.getMonth() - back, 1);
            const last = new Date(now.getFullYear(), now.getMonth() - back + 1, 0); // day 0 = last day of the month before
            buckets.push({
                label: first.toLocaleDateString("en", { month: "short" }),
                start: isoDate(first),
                end: isoDate(last)
            });
        }
    }
    return buckets;
}

// For every bucket, add up the items whose date falls inside it
function totalsPerBucket(buckets, items, getDate, getValue) {
    const totals = buckets.map(() => 0);
    for (const item of items) {
        const date = getDate(item);
        const index = buckets.findIndex((bucket) => date >= bucket.start && date <= bucket.end);
        if (index !== -1) totals[index] += getValue(item);
    }
    return totals;
}

// Count how many times each name appears, biggest first, keep the top few
function topCounts(names, howMany) {
    const counts = new Map();
    for (const name of names) {
        counts.set(name, (counts.get(name) || 0) + 1);
    }
    return [...counts]
        .map(([label, value]) => ({ label, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, howMany);
}

// ---------- Draw everything ----------
function render() {
    COLORS[0] = accentColour(); // the first chart colour follows the accent
    if ($("#page_reports").hidden) return; // nobody is looking, so skip the work

    // Highlight the selected period button
    for (const chip of $$("#range_buttons .chip")) {
        chip.classList.toggle("active", chip.dataset.range === range);
    }

    const buckets = makeBuckets();
    const labels = buckets.map((bucket) => bucket.label);
    const firstDay = buckets[0].start;
    const lastDay = buckets[buckets.length - 1].end;

    // The loans made during this period
    const loans = data.loans.filter((loan) => loan.borrowedOn >= firstDay && loan.borrowedOn <= lastDay);
    const returned = loans.filter((loan) => !isOut(loan));
    const onTime = returned.filter((loan) => loan.returnedOn <= loan.dueOn).length;

    // Numbers for each bucket
    const borrowedPerBucket = totalsPerBucket(buckets, loans, (loan) => loan.borrowedOn, () => 1);
    const finesPerBucket = totalsPerBucket(
        buckets,
        data.loans.filter((loan) => !isOut(loan)),   // fines are charged when a book comes back
        (loan) => loan.returnedOn,
        (loan) => loan.fine
    );
    const totalFines = finesPerBucket.reduce((sum, amount) => sum + amount, 0);
    const borrowers = new Set(loans.map((loan) => loan.studentId)).size;

    // ----- Number cards (they count up) -----
    drawStats($("#report_stats"), [
        { label: "Books borrowed", value: loans.length },
        { label: "Returned on time", value: returned.length ? Math.round((onTime / returned.length) * 100) : null, suffix: "%" },
        { label: "Students borrowing", value: borrowers },
        { label: "Fines charged", value: totalFines, suffix: data.settings.currency }
    ]);

    // ----- Chart 1: books borrowed -----
    // On a phone we draw the chart smaller, so the text does not become tiny
    const phone = window.innerWidth < 900;
    $("#chart_loans").innerHTML = lineChart({
        id: "loans", labels, values: borrowedPerBucket, color: COLORS[0],
        width: phone ? 400 : 600, height: phone ? 280 : 330
    });

    // ----- Chart 2: borrowed by category (top 5, the rest become "Other") -----
    const categoryList = topCounts(
        loans.map((loan) => (findBook(loan.bookId) && findBook(loan.bookId).category) || "No category"),
        100
    );
    const topFive = categoryList.slice(0, 5);
    const otherTotal = categoryList.slice(5).reduce((sum, item) => sum + item.value, 0);
    if (otherTotal > 0) topFive.push({ label: "Other", value: otherTotal });
    $("#chart_categories").innerHTML = donutChart({ items: topFive, colors: COLORS, unit: "loans" });

    // ----- Chart 3: fines -----
    // (this chart sits in a narrow box, so we draw it smaller: the text stays readable)
    $("#chart_fines").innerHTML = lineChart({ id: "fines", labels, values: finesPerBucket, color: COLORS[4], width: 400, height: 260 });

    // ----- Chart 4 and 5: most borrowed books and top borrowers -----
    $("#chart_books").innerHTML = barList({
        items: topCounts(loans.map((loan) => bookName(loan.bookId)), 5),
        color: COLORS[1]  /* blue */
    });
    $("#chart_students").innerHTML = barList({
        items: topCounts(loans.map((loan) => studentName(loan.studentId)), 5),
        color: COLORS[2]
    });
}

export function startReports() {
    onChange(render);

    // Clicking a period button
    $("#range_buttons").addEventListener("click", (event) => {
        const button = event.target.closest("[data-range]");
        if (!button) return;
        range = button.dataset.range;
        render(); // drawing again replays the animations
    });

    // Draw again every time the page is opened
    document.addEventListener("pageshown", (event) => {
        if (event.detail === "reports") render();
    });
}
