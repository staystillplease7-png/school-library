// students.js
// ------------------------------------------------------------
// The Students page. A student has:
//   level        S1 - S6 or L3 - L5
//   combination  the A-level combination (S4 - S6) or the TVET trade (L3 - L5)
//   section      optional, like A or B
// The lists of levels, combinations and trades are in rwanda.js
// ------------------------------------------------------------
import { data, save, onChange } from "./storage.js";
import { $, esc, newId, toast, paginate, drawPager, isOut, classLabel } from "./helpers.js";
import { LEVELS, A_LEVELS, TVET_LEVELS, A_LEVEL_COMBINATIONS, TVET_TRADES } from "./rwanda.js";

let page = 1;
let editingId = null; // null = adding a new student

// ---------- Drop-downs of levels (made from the list in rwanda.js) ----------
// <optgroup> draws a group title inside a drop-down
function levelOptions(firstText) {
    return `<option value="">${firstText}</option>` + LEVELS.map((group) =>
        `<optgroup label="${group.group}">` +
        group.levels.map((level) => `<option value="${level}">${level}</option>`).join("") +
        `</optgroup>`
    ).join("");
}

// The two filter drop-downs above the table
function fillFilters() {
    const levelSelect = $("#student_level_filter");
    const comboSelect = $("#student_combo_filter");
    const keepLevel = levelSelect.value;
    const keepCombo = comboSelect.value;

    levelSelect.innerHTML = levelOptions("All levels");

    // Only offer the combinations and trades that students really have
    const used = [...new Set(data.students.map((s) => s.combination).filter(Boolean))].sort();
    comboSelect.innerHTML = `<option value="">All combinations / trades</option>` +
        used.map((name) => `<option value="${esc(name)}">${esc(name)}</option>`).join("");

    levelSelect.value = keepLevel;
    comboSelect.value = keepCombo;
    if (levelSelect.value !== keepLevel) levelSelect.value = "";
    if (comboSelect.value !== keepCombo) comboSelect.value = "";
}

// ---------- Draw the table ----------
function render() {
    fillFilters();

    const search = $("#student_search").value.trim().toLowerCase();
    const level = $("#student_level_filter").value;
    const combination = $("#student_combo_filter").value;

    // Count how many books each student has out right now
    const booksOut = new Map();
    for (const loan of data.loans.filter(isOut)) {
        booksOut.set(loan.studentId, (booksOut.get(loan.studentId) || 0) + 1);
    }

    const matches = data.students.filter((student) => {
        const text = `${student.studentNumber} ${student.name} ${classLabel(student)}`.toLowerCase();
        return text.includes(search)
            && (level === "" || student.level === level)
            && (combination === "" || student.combination === combination);
    });

    const { rows, current, pages } = paginate(matches, page);
    page = current;

    $("#student_rows").innerHTML = rows.map((student) => `
        <tr data-id="${esc(student.id)}">
            <td>${esc(student.studentNumber)}</td>
            <td>${esc(student.name)}</td>
            <td>${esc(student.level || student.className || "-")}</td>
            <td>${esc(student.combination || "-")}</td>
            <td>${esc(student.section || "-")}</td>
            <td>${booksOut.get(student.id) || 0}</td>
            <td class="actions">
                <button class="btn btn--plain btn--small" data-action="edit">Edit</button>
                <button class="btn btn--danger btn--small" data-action="delete">Delete</button>
            </td>
        </tr>`).join("");

    $("#student_empty").hidden = matches.length > 0;
    drawPager($("#student_pager"), current, pages, (newPage) => {
        page = newPage;
        render();
    });
}

// ---------- The add / edit pop-up ----------
// The combination box changes with the level:
//   S1 - S3  -> not needed (the box is switched off)
//   S4 - S6  -> a combination such as MPC
//   L3 - L5  -> a trade such as Software Development
function updateCombinationField() {
    const level = $("#student_level").value;
    const input = $("#student_combination");
    const list = $("#combination_options");

    if (A_LEVELS.includes(level)) {
        $("#student_combination_label").textContent = "Combination (for example MPC)";
        list.innerHTML = A_LEVEL_COMBINATIONS
            .map(([code, subjects]) => `<option value="${code}" label="${esc(subjects)}"></option>`).join("");
        input.disabled = false;
    } else if (TVET_LEVELS.includes(level)) {
        $("#student_combination_label").textContent = "Trade (for example Software Development)";
        list.innerHTML = TVET_TRADES.map((trade) => `<option value="${esc(trade)}"></option>`).join("");
        input.disabled = false;
    } else {
        $("#student_combination_label").textContent = "Combination / trade (not needed for S1 - S3)";
        list.innerHTML = "";
        input.value = "";
        input.disabled = true;
    }

    input.required = !input.disabled; // students in S4 and above must have one
    showSubjects();
}

// Under the box, show the subjects of the combination that was typed
function showSubjects() {
    const typed = $("#student_combination").value.trim().toUpperCase();
    const found = A_LEVEL_COMBINATIONS.find(([code]) => code === typed);
    $("#student_combination_hint").textContent = found && A_LEVELS.includes($("#student_level").value)
        ? found[1] : "";
}

function openForm(student) {
    editingId = student ? student.id : null;
    $("#student_dialog_title").textContent = student ? "Edit Student" : "Add Student";
    $("#student_form").reset();

    if (student) {
        $("#student_number").value = student.studentNumber;
        $("#student_name").value = student.name;
        $("#student_level").value = student.level || "";
        $("#student_section").value = student.section || "";
    }
    updateCombinationField();
    if (student) {
        $("#student_combination").value = student.combination || "";
        showSubjects();
    }
    $("#student_dialog").showModal();
}

function saveForm(event) {
    event.preventDefault();

    const level = $("#student_level").value;
    let combination = $("#student_combination").value.trim();
    if (A_LEVELS.includes(level)) combination = combination.toUpperCase(); // mpc -> MPC

    const details = {
        studentNumber: $("#student_number").value.trim(),
        name: $("#student_name").value.trim(),
        level: level,
        combination: combination,
        section: $("#student_section").value.trim().toUpperCase()
    };

    const duplicate = data.students.some((student) =>
        String(student.studentNumber).toLowerCase() === details.studentNumber.toLowerCase()
        && student.id !== editingId
    );
    if (duplicate) {
        toast("Another student already has this ID.", true);
        return;
    }

    if (editingId === null) {
        data.students.push({ id: newId(), ...details });
    } else {
        const student = data.students.find((s) => s.id === editingId);
        Object.assign(student, details);
        delete student.className; // the old single "class" text is replaced by level + combination + section
    }

    save();
    $("#student_dialog").close();
    toast("Student saved.");
}

function deleteStudent(student) {
    const hasBooks = data.loans.some((loan) => isOut(loan) && loan.studentId === student.id);
    if (hasBooks) {
        toast("This student still has books. Return them first.", true);
        return;
    }
    if (!confirm(`Delete ${student.name}?`)) return;

    data.students = data.students.filter((s) => s.id !== student.id);
    save();
    toast("Student deleted.");
}

export function startStudents() {
    onChange(render);

    $("#student_level").innerHTML = levelOptions("Choose a level");
    $("#student_level").addEventListener("input", updateCombinationField);
    $("#student_combination").addEventListener("input", showSubjects);

    $("#student_add_btn").addEventListener("click", () => openForm(null));
    $("#student_form").addEventListener("submit", saveForm);

    for (const id of ["#student_search", "#student_level_filter", "#student_combo_filter"]) {
        $(id).addEventListener("input", () => { page = 1; render(); });
    }

    $("#student_rows").addEventListener("click", (event) => {
        const button = event.target.closest("button");
        if (!button) return;
        const student = data.students.find((s) => s.id === button.closest("tr").dataset.id);
        if (button.dataset.action === "edit") openForm(student);
        if (button.dataset.action === "delete") deleteStudent(student);
    });

    render();
}
