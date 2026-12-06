// charts.js
// ------------------------------------------------------------
// Three tiny chart makers. No chart library needed!
// Each function returns text (SVG or HTML) that we put on the page.
// The animations are done in style.css.
//
// SVG = a picture made from text. A <circle>, <path> or <text> tag
// draws a shape at x / y positions inside a "viewBox".
// ------------------------------------------------------------
import { esc } from "./helpers.js";

const NOTHING = `<p class="empty">Nothing to show for this period.</p>`;

// Choose a round step for the side numbers, e.g. 1, 2, 5, 10, 20, 50 ...
function niceStep(number) {
    const power = Math.pow(10, Math.floor(Math.log10(number)));
    return Math.ceil(number / power) * power;
}

// 12000 -> "12k"  (keeps the side numbers short)
function shortNumber(number) {
    if (number >= 1000000) return number / 1000000 + "M";
    if (number >= 1000) return number / 1000 + "k";
    return String(number);
}

// ============================================================
// 1. LINE CHART with a coloured area under the line
//    labels = ["Mon", "Tue", ...]   values = [3, 5, ...]
// ============================================================
export function lineChart({ id, labels, values, color, width = 600, height = 260 }) {
    if (values.every((value) => value === 0)) return NOTHING;

    // The drawing has its own size (width x height). The "padding" leaves room for the numbers.
    const padLeft = 48, padRight = 16, padTop = 16, padBottom = 32;
    const plotWidth = width - padLeft - padRight;
    const plotHeight = height - padTop - padBottom;

    // The side numbers go from 0 up to "axisMax" in 4 equal steps
    const biggest = Math.max(...values, 1);
    const step = niceStep(Math.ceil(biggest / 4));
    const axisMax = step * 4;

    // Turn a position in the list into x, and a value into y.
    // (In SVG, y = 0 is the TOP, so big values need a SMALL y.)
    const xFor = (index) => padLeft + (index * plotWidth) / (values.length - 1);
    const yFor = (value) => padTop + plotHeight - (value / axisMax) * plotHeight;

    // Horizontal grid lines with their numbers
    let grid = "";
    for (let i = 0; i <= 4; i++) {
        const y = yFor(step * i);
        grid += `<line class="chart__grid" x1="${padLeft}" x2="${width - padRight}" y1="${y}" y2="${y}"/>`;
        grid += `<text class="chart__label" x="${padLeft - 8}" y="${y + 4}" text-anchor="end">${shortNumber(step * i)}</text>`;
    }

    // Names under the chart (Mon, Tue, ...)
    const names = labels.map((label, i) =>
        `<text class="chart__label" x="${xFor(i)}" y="${height - 8}" text-anchor="middle">${esc(label)}</text>`
    ).join("");

    // The line: "M x,y" means move there, "L x,y" means draw a line to there
    const points = values.map((value, i) => `${xFor(i)},${yFor(value)}`);
    const linePath = "M " + points.join(" L ");

    // The area: follow the line, then go down to the bottom and back to the start
    const bottom = yFor(0);
    const areaPath = `${linePath} L ${xFor(values.length - 1)},${bottom} L ${xFor(0)},${bottom} Z`;

    // One dot for every value. Hover a dot to see its number.
    const dots = values.map((value, i) => `
        <circle class="chart__dot" cx="${xFor(i)}" cy="${yFor(value)}" r="4.5" stroke="${color}"
                style="animation-delay:${0.8 + i * 0.05}s">
            <title>${esc(labels[i])}: ${value.toLocaleString()}</title>
        </circle>`).join("");

    return `
        <svg class="chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Line chart">
            <defs>
                <linearGradient id="fade_${id}" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="${color}" stop-opacity="0.45"/>
                    <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
                </linearGradient>
            </defs>
            ${grid}
            <path class="chart__area" d="${areaPath}" fill="url(#fade_${id})"/>
            <path class="chart__line" d="${linePath}" pathLength="1" stroke="${color}" fill="none"/>
            ${dots}
            ${names}
        </svg>`;
}

// ============================================================
// 2. DONUT CHART with a legend
//    items = [{ label: "Fiction", value: 12 }, ...]
// ============================================================
export function donutChart({ items, colors, unit }) {
    const total = items.reduce((sum, item) => sum + item.value, 0);
    if (total === 0) return NOTHING;

    // A circle with radius 15.9155 is exactly 100 long around the edge.
    // So a slice that is 25% of the total is a line 25 long. Easy!
    let start = 0; // where the next slice begins (0 to 100)

    const slices = items.map((item, i) => {
        const length = (item.value / total) * 100;
        const shown = Math.max(length - 0.8, 0.2); // leave a tiny gap between slices
        const slice = `
            <circle class="donut__slice" cx="21" cy="21" r="15.9155" fill="none"
                    stroke="${colors[i % colors.length]}" stroke-width="6"
                    stroke-dashoffset="${-start}"
                    style="--shown:${shown}; --rest:${100 - shown}; animation-delay:${i * 0.15}s">
                <title>${esc(item.label)}: ${item.value}</title>
            </circle>`;
        start += length;
        return slice;
    }).join("");

    const legend = items.map((item, i) => `
        <li>
            <span class="legend__dot" style="background:${colors[i % colors.length]}"></span>
            <span class="legend__name">${esc(item.label)}</span>
            <span class="legend__value">${item.value} (${Math.round((item.value / total) * 100)}%)</span>
        </li>`).join("");

    // rotate(-90) makes the first slice start at the top instead of the right
    return `
        <div class="donut">
            <svg class="donut__svg" viewBox="0 0 42 42" role="img" aria-label="Donut chart">
                <g transform="rotate(-90 21 21)">${slices}</g>
                <text class="donut__total" x="21" y="20.5">${total}</text>
                <text class="donut__unit" x="21" y="26.5">${esc(unit)}</text>
            </svg>
            <ul class="legend">${legend}</ul>
        </div>`;
}

// ============================================================
// 3. BAR LIST (horizontal bars that grow)
//    items = [{ label: "Matilda", value: 8 }, ...]
// ============================================================
export function barList({ items, color }) {
    if (items.length === 0) return NOTHING;

    const biggest = Math.max(...items.map((item) => item.value));

    const rows = items.map((item, i) => `
        <li class="bars__row">
            <span class="bars__label" title="${esc(item.label)}">${esc(item.label)}</span>
            <span class="bars__track">
                <span class="bars__fill" style="--width:${(item.value / biggest) * 100}%; background:${color}; animation-delay:${i * 0.1}s"></span>
            </span>
            <span class="bars__value">${item.value}</span>
        </li>`).join("");

    return `<ul class="bars">${rows}</ul>`;
}
