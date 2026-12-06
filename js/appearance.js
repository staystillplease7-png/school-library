// appearance.js
// ------------------------------------------------------------
// The accent colour of the whole app.
//
// How it works (the trick is simple):
//   style.css builds EVERY colour from one number called --hue
//   (0 to 360, the position on the colour wheel: 0 red, 120 green, 240 blue).
//   Here we change that one number, and the whole app changes colour.
//   We also draw a new tab icon (favicon) in the same colour.
//
// The choice is saved in this browser only (not inside the library data).
// ------------------------------------------------------------
import { $ } from "./helpers.js";

const SAVE_KEY = "libraryAppearance";
const DEFAULT_HUE = 217; // blue

// The ready-made colours: a name and a hue
const PRESETS = [
    { name: "Blue", hue: 217 },
    { name: "Teal", hue: 174 },
    { name: "Green", hue: 145 },
    { name: "Purple", hue: 262 },
    { name: "Rose", hue: 345 },
    { name: "Amber", hue: 38 }
];

let currentHue = DEFAULT_HUE;

// The main colour for a hue, as text the browser understands.
// Other files (the charts) use this too.
export function accentColour() {
    return `hsl(${currentHue}, 90%, 66%)`;
}

// ---------- The tab icon ----------
// An SVG picture written as text: a rounded square with a white book.
function setFavicon(hue) {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
            <rect width="24" height="24" rx="6" fill="hsl(${hue}, 78%, 52%)"/>
            <g transform="translate(4 4) scale(0.667)" fill="none" stroke="white"
               stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>
            </g>
        </svg>`;
    // A link can hold a picture directly as "data:" text
    $("#favicon").href = "data:image/svg+xml," + encodeURIComponent(svg);
}

// ---------- Turning a colour picker value into a hue ----------
// The colour picker gives "#rrggbb". We only need its hue number.
function hueFromHex(hex) {
    const red = parseInt(hex.slice(1, 3), 16) / 255;
    const green = parseInt(hex.slice(3, 5), 16) / 255;
    const blue = parseInt(hex.slice(5, 7), 16) / 255;
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    const gap = max - min;

    if (gap === 0) return DEFAULT_HUE; // grey has no hue: keep the default

    let hue;
    if (max === red) hue = ((green - blue) / gap) % 6;
    else if (max === green) hue = (blue - red) / gap + 2;
    else hue = (red - green) / gap + 4;

    return Math.round((hue * 60 + 360) % 360);
}

// A hue back to "#rrggbb", to show it in the colour picker
function hexFromHue(hue) {
    const s = 0.9, l = 0.66;
    const a = s * Math.min(l, 1 - l);
    const channel = (n) => {
        const k = (n + hue / 30) % 12;
        const value = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(value * 255).toString(16).padStart(2, "0");
    };
    return "#" + channel(0) + channel(8) + channel(4);
}

// ---------- Use a hue everywhere ----------
function applyHue(hue, save = true) {
    currentHue = hue;
    document.documentElement.style.setProperty("--hue", hue); // the whole app follows
    setFavicon(hue);

    // Mark the matching colour button as chosen
    for (const button of document.querySelectorAll(".swatch[data-hue]")) {
        button.classList.toggle("active", Number(button.dataset.hue) === hue);
    }
    $("#custom_colour").value = hexFromHue(hue);

    if (save) {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify({ hue }));
        } catch (error) { /* the browser does not allow saving: ignore */ }
    }
}

// ---------- Start ----------
export function startAppearance() {
    // Draw one button for every ready-made colour
    $("#swatches").innerHTML = PRESETS.map((colour) => `
        <button type="button" class="swatch" data-hue="${colour.hue}">
            <span class="swatch__dot" style="background: hsl(${colour.hue}, 90%, 66%)"></span>
            ${colour.name}
        </button>`).join("");

    // One listener for all the buttons
    $("#swatches").addEventListener("click", (event) => {
        const button = event.target.closest(".swatch");
        if (button) applyHue(Number(button.dataset.hue));
    });

    // The "Custom" colour picker
    $("#custom_colour").addEventListener("input", (event) => {
        applyHue(hueFromHex(event.target.value));
    });

    // Use the saved colour, or blue
    let hue = DEFAULT_HUE;
    try {
        const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
        if (saved && typeof saved.hue === "number") hue = saved.hue;
    } catch (error) { /* nothing saved yet */ }

    applyHue(hue, false);
}
