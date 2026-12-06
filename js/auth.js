// auth.js
// ------------------------------------------------------------
// The librarian login.
// REMEMBER: this only runs in the browser, so it is a demo login.
// Real security needs a server (a backend) that checks the password.
// ------------------------------------------------------------
import { data } from "./storage.js";
import { $ } from "./helpers.js";
import { showPage } from "./nav.js";

function showApp() {
    $("#login_screen").hidden = true;
    $("#app").hidden = false;
    showPage("dashboard");
}

function showLogin() {
    $("#app").hidden = true;
    $("#login_screen").hidden = false;
    $("#login_form").reset();
    $("#login_error").hidden = true;
}

export function startAuth() {
    // sessionStorage lasts until the browser tab is closed,
    // so a page refresh does not log you out.
    if (sessionStorage.getItem("loggedIn") === "yes") {
        showApp();
    } else {
        showLogin();
    }

    $("#login_form").addEventListener("submit", (event) => {
        event.preventDefault();
        const username = $("#login_user").value.trim().toLowerCase();
        const password = $("#login_pass").value;

        if (username === data.settings.username.toLowerCase() && password === data.settings.password) {
            sessionStorage.setItem("loggedIn", "yes");
            showApp();
        } else {
            $("#login_error").hidden = false; // show "Wrong username or password"
        }
    });

    $("#logout_btn").addEventListener("click", () => {
        sessionStorage.removeItem("loggedIn");
        showLogin();
    });
}
