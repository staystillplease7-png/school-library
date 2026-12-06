// settings.js
// ------------------------------------------------------------
// The Settings page: school name, loan days, fines, login,
// backup / restore, sample data.
// ------------------------------------------------------------
import { data, save, onChange, replaceData } from "./storage.js";
import { $, $$, newId, today, addDays, daysLate, toast, downloadFile, stockMap, stockOf } from "./helpers.js";

// ---------- Show the saved settings in the forms ----------
function render() {
    const s = data.settings;
    $("#set_school").value = s.schoolName;
    $("#set_days").value = s.loanDays;
    $("#set_fine").value = s.finePerDay;
    $("#set_currency").value = s.currency;
    $("#set_user").value = s.username;
    $("#set_pass").value = "";
    $("#set_pass2").value = "";

    // The school name appears in the sidebar, the login page and the tab title
    for (const element of $$(".school_name")) element.textContent = s.schoolName;
    $("#topbar_user").textContent = s.username; // the name shown at the top right
    document.title = s.schoolName;
}

// ---------- Save the library settings (loan days and fines) ----------
function saveSettings(event) {
    event.preventDefault();
    data.settings.schoolName = $("#set_school").value.trim() || "School Library";
    data.settings.loanDays = Math.max(1, Number($("#set_days").value));
    data.settings.finePerDay = Math.max(0, Number($("#set_fine").value));
    data.settings.currency = $("#set_currency").value.trim();
    save();
    toast("Settings saved.");
}

// ---------- Save the librarian login ----------
function saveAccount(event) {
    event.preventDefault();
    const newPassword = $("#set_pass").value;

    if (newPassword !== "" && newPassword.length < 4) {
        toast("The password needs at least 4 characters.", true);
        return;
    }
    if (newPassword !== $("#set_pass2").value) {
        toast("The two passwords are not the same.", true);
        return;
    }

    data.settings.username = $("#set_user").value.trim();
    if (newPassword !== "") data.settings.password = newPassword; // empty = keep the old one
    save();
    toast("Login saved.");
}

// ---------- Backup and restore ----------
function downloadBackup() {
    // Copy the data, but leave the login out of the file
    const copy = JSON.parse(JSON.stringify(data));
    delete copy.settings.username;
    delete copy.settings.password;
    downloadFile(`library-backup-${today()}.json`, JSON.stringify(copy, null, 2));
}

async function restoreBackup(event) {
    const file = event.target.files[0];
    if (!file) return;

    try {
        const imported = JSON.parse(await file.text());
        const looksRight = Array.isArray(imported.books) && Array.isArray(imported.students) && Array.isArray(imported.loans);
        if (!looksRight) throw new Error("not a backup");

        if (confirm("Restoring a backup REPLACES everything in this library. Continue?")) {
            const login = { username: data.settings.username, password: data.settings.password };
            replaceData(imported);
            Object.assign(data.settings, login); // keep the current login
            save();
            toast("Backup restored.");
        }
    } catch (error) {
        toast("That file is not a valid backup.", true);
    }
    event.target.value = ""; // so the same file can be chosen again
}

// ---------- Sample data (to try the app and the Reports page) ----------
const SAMPLE_BOOKS = [
    ["Fiction", "Things Fall Apart", "Chinua Achebe"],
    ["Fiction", "Matilda", "Roald Dahl"],
    ["Fiction", "The Lion, the Witch and the Wardrobe", "C. S. Lewis"],
    ["Fiction", "Animal Farm", "George Orwell"],
    ["Fiction", "Harry Potter and the Philosopher's Stone", "J. K. Rowling"],
    ["Fiction", "The Alchemist", "Paulo Coelho"],
    ["Science", "A Brief History of Time", "Stephen Hawking"],
    ["Science", "The Selfish Gene", "Richard Dawkins"],
    ["Science", "Cosmos", "Carl Sagan"],
    ["Science", "Silent Spring", "Rachel Carson"],
    ["Science", "Astrophysics for People in a Hurry", "Neil deGrasse Tyson"],
    ["Science", "The Magic of Reality", "Richard Dawkins"],
    ["History", "Long Walk to Freedom", "Nelson Mandela"],
    ["History", "Guns, Germs, and Steel", "Jared Diamond"],
    ["History", "The Diary of a Young Girl", "Anne Frank"],
    ["History", "Left to Tell", "Immaculee Ilibagiza"],
    ["History", "Africa: A Biography of the Continent", "John Reader"],
    ["History", "A Short History of the World", "H. G. Wells"],
    ["Textbooks", "Mathematics for Secondary Schools", "Various authors"],
    ["Textbooks", "Biology for Secondary Schools", "Various authors"],
    ["Textbooks", "Chemistry for Secondary Schools", "Various authors"],
    ["Textbooks", "Physics for Secondary Schools", "Various authors"],
    ["Textbooks", "English Grammar in Use", "Raymond Murphy"],
    ["Textbooks", "Atlas of the World", "Oxford"],
    ["Biography", "I Am Malala", "Malala Yousafzai"],
    ["Biography", "Born a Crime", "Trevor Noah"],
    ["Biography", "Becoming", "Michelle Obama"],
    ["Biography", "Wings of Fire", "A. P. J. Abdul Kalam"],
    ["Biography", "The Boy Who Harnessed the Wind", "William Kamkwamba"],
    ["Biography", "Unbroken", "Laura Hillenbrand"],
    ["Poetry", "And Still I Rise", "Maya Angelou"],
    ["Poetry", "Leaves of Grass", "Walt Whitman"],
    ["Poetry", "Song of Lawino", "Okot p'Bitek"],
    ["Poetry", "Songs of Innocence", "William Blake"],
    ["Poetry", "The Waste Land", "T. S. Eliot"],
    ["Poetry", "Selected Poems", "Emily Dickinson"]
];

// [name, level, combination or trade, section]
const SAMPLE_STUDENTS = [
    ["Aline Uwase", "S1", "", "A"], ["Eric Mugisha", "S1", "", "B"],
    ["Grace Ingabire", "S2", "", "A"], ["Jean Claude Niyonzima", "S3", "", "B"],
    ["Diane Mukamana", "S4", "MPC", "A"], ["Patrick Habimana", "S4", "MCB", "A"],
    ["Sandrine Uwimana", "S5", "HEG", "A"], ["Kevin Nshuti", "S5", "MEG", "B"],
    ["Chantal Mutesi", "S6", "MPG", "A"], ["Olivier Ndayisaba", "S6", "MCB", "B"],
    ["Belyse Umutoni", "L3", "Software Development", "A"], ["David Iradukunda", "L4", "Accounting", "A"],
    ["Esther Mukeshimana", "L5", "Electrical Technology", "A"], ["Samuel Kamanzi", "L3", "Building Construction", "B"]
];

// A random whole number from min to max
const random = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// The borrowing history of ONE copy of a book over the last year:
// borrowed, returned, a pause, borrowed again ... until today.
function makeHistoryForOneCopy(book) {
    const loans = [];
    let day = addDays(today(), -random(250, 360)); // the first time this copy is borrowed

    while (day <= today()) {
        const student = data.students[random(0, data.students.length - 1)];

        // About 1 loan in 4 is returned late, the others on time
        const isLate = random(1, 100) <= 25;
        const keptDays = isLate
            ? data.settings.loanDays + random(1, 6)
            : random(1, data.settings.loanDays);
        const returnDay = addDays(day, keptDays);

        const loan = {
            id: newId(), bookId: book.id, studentId: student.id,
            borrowedOn: day, dueOn: addDays(day, data.settings.loanDays),
            returnedOn: "", fine: 0
        };

        if (returnDay <= today()) {
            loan.returnedOn = returnDay;
            loan.fine = daysLate(loan) * data.settings.finePerDay;
        }
        loans.push(loan);

        if (returnDay > today()) break;             // this copy is still out
        day = addDays(returnDay, random(20, 120));  // borrowed again later
    }
    return loans;
}

function loadSampleData() {
    if (!confirm("Replace ALL books, students and loans with sample data?")) return;

    data.categories = ["Fiction", "Science", "History", "Textbooks", "Biography", "Poetry"];

    // Textbooks come in many copies, other books in a few
    data.books = SAMPLE_BOOKS.map(([category, title, author], index) => ({
        id: newId(),
        number: "B" + String(index + 1).padStart(3, "0"),
        title, author, category,
        copies: category === "Textbooks" ? random(6, 12) : random(1, 4)
    }));

    data.students = SAMPLE_STUDENTS.map(([name, level, combination, section], index) => ({
        id: newId(),
        studentNumber: "ST" + String(index + 1).padStart(3, "0"),
        name, level, combination, section
    }));

    // Make a believable year of borrowing. Every COPY of a book gets its own history.
    data.loans = [];
    for (const book of data.books) {
        for (let copy = 0; copy < book.copies; copy++) {
            data.loans.push(...makeHistoryForOneCopy(book));
        }
    }

    // Make 4 books overdue, so the Overdue page has something to show.
    // We only pick books that still have a copy on the shelf.
    const days = data.settings.loanDays;
    let made = 0;
    for (const book of [...data.books].sort(() => Math.random() - 0.5)) {
        if (made === 4) break;
        if (stockOf(book, stockMap()).left < 1) continue;

        // Borrowed long enough ago that the due date has already passed
        const borrowedOn = addDays(today(), -random(days + 2, days + 13));
        data.loans.push({
            id: newId(), bookId: book.id,
            studentId: data.students[random(0, data.students.length - 1)].id,
            borrowedOn, dueOn: addDays(borrowedOn, data.settings.loanDays),
            returnedOn: "", fine: 0
        });
        made += 1;
    }

    save();
    toast("Sample data loaded. Open Reports to see the charts.");
}

function deleteAllData() {
    if (!confirm("Delete ALL books, students and loans? This cannot be undone.")) return;
    data.books = [];
    data.students = [];
    data.loans = [];
    data.categories = ["Fiction", "Science", "History", "Textbooks"];
    save();
    toast("All data deleted.");
}

export function startSettings() {
    onChange(render);

    $("#settings_form").addEventListener("submit", saveSettings);
    $("#account_form").addEventListener("submit", saveAccount);
    $("#backup_btn").addEventListener("click", downloadBackup);
    $("#restore_file").addEventListener("change", restoreBackup);
    $("#sample_btn").addEventListener("click", loadSampleData);
    $("#clear_btn").addEventListener("click", deleteAllData);

    render();
}
