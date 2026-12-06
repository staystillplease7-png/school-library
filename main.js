// main.js
// ------------------------------------------------------------
// Modified December 2026 for a school library system.
// Original: Bookify by Bleu24 (Apache 2.0)
//
// This is the START of the app. It does three things:
//   1. Loads every page (each page has its own file in the js/ folder)
//   2. Makes the Cancel buttons of the pop-ups work
//   3. Starts the login
//
// How the files fit together:
//   storage.js    - keeps all the data and saves it
//   helpers.js    - dates, money, messages, small tools
//   rwanda.js     - the class levels, combinations and trades (edit it for your school)
//   appearance.js - the accent colour and the tab icon
//   nav.js        - the sidebar
//   auth.js       - the librarian login
//   dashboard.js, books.js, categories.js, students.js, lending.js,
//   overdue.js, history.js, reports.js (+ charts.js), settings.js
//                 - one file for each page
// ------------------------------------------------------------
import { startAppearance } from "./js/appearance.js";
import { startNav } from "./js/nav.js";
import { startAuth } from "./js/auth.js";
import { startDashboard } from "./js/dashboard.js";
import { startBooks } from "./js/books.js";
import { startCategories } from "./js/categories.js";
import { startStudents } from "./js/students.js";
import { startLending } from "./js/lending.js";
import { startOverdue } from "./js/overdue.js";
import { startHistory } from "./js/history.js";
import { startReports } from "./js/reports.js";
import { startSettings } from "./js/settings.js";

// 1. Start every page. Each one draws itself and listens for changes.
startAppearance(); // first, so the chosen colour is used from the start
startNav();
startSettings();   // first, so the school name is shown everywhere
startDashboard();
startBooks();
startCategories();
startStudents();
startLending();
startOverdue();
startHistory();
startReports();

// 2. Every Cancel button closes the pop-up it is inside
for (const button of document.querySelectorAll(".close_btn")) {
    button.addEventListener("click", () => button.closest("dialog").close());
}

// 3. Last: show the login screen (or the app, if already logged in)
startAuth();
