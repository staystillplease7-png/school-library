// nav.js
// ------------------------------------------------------------
// The sidebar.
//  - Clicking a button shows one page and hides the rest.
//    Any button with data-goto="books" opens the page with id="page_books".
//  - The button in the top bar collapses the sidebar (on a phone it
//    opens and closes the sidebar instead).
// ------------------------------------------------------------
import { $, $$ } from "./helpers.js";

const COLLAPSE_KEY = "libraryMenuCollapsed"; // remembers the choice after a refresh

// A phone or a small window? (the same number as in style.css)
const isSmallScreen = () => window.innerWidth <= 900;

export function showPage(name) {
    // Show the chosen page, hide all the others
    for (const page of $$(".page")) {
        page.hidden = page.id !== "page_" + name;
    }

    // Highlight the matching sidebar button and show its name in the top bar
    for (const item of $$(".nav__item[data-goto]")) {
        const isThisPage = item.dataset.goto === name;
        item.classList.toggle("active", isThisPage);
        if (isThisPage) $("#page_title").textContent = item.title;
    }

    $("#sidebar").classList.remove("open"); // close the menu on phones
    window.scrollTo(0, 0);
    // Tell the pages "a page was shown" (the Reports page redraws its charts)
    document.dispatchEvent(new CustomEvent("pageshown", { detail: name }));
}

export function startNav() {
    // ONE listener for every button that has data-goto
    document.addEventListener("click", (event) => {
        const link = event.target.closest("[data-goto]");
        if (link) showPage(link.dataset.goto);

        // On a phone, tapping outside the open menu closes it
        const menuIsOpen = $("#sidebar").classList.contains("open");
        if (menuIsOpen && !event.target.closest("#sidebar") && !event.target.closest("#menu_btn")) {
            $("#sidebar").classList.remove("open");
        }
    });

    // Start collapsed or open, like the last time
    try {
        $("#app").classList.toggle("collapsed", localStorage.getItem(COLLAPSE_KEY) === "yes");
    } catch (error) { /* the browser does not allow saving: ignore */ }

    // The menu button in the top bar
    $("#menu_btn").addEventListener("click", () => {
        if (isSmallScreen()) {
            $("#sidebar").classList.toggle("open");     // phone: slide the sidebar in or out
        } else {
            const collapsed = $("#app").classList.toggle("collapsed"); // computer: icons only
            try {
                localStorage.setItem(COLLAPSE_KEY, collapsed ? "yes" : "no");
            } catch (error) { /* ignore */ }
        }
    });
}
