// rwanda.js
// ------------------------------------------------------------
// The class levels, combinations and trades used in Rwandan schools.
// These are just plain lists, so you can EDIT them to match your school:
// add a line, remove a line, save, refresh the page.
//
// Where the information comes from (checked December 2026):
//  - Ordinary Level is S1 - S3. Advanced Level is S4 - S6.
//  - TVET (technical schools) uses Level 3, 4 and 5 (L3 - L5).
//  - From September 2025, REB groups the Advanced Level combinations into
//    three pathways: Mathematics and Sciences, Arts and Humanities, Languages.
//    Existing combinations continue under these pathways.
//  - Schools offer different combinations, so the student form also lets you
//    TYPE any combination that is not in the list.
// ------------------------------------------------------------

// The level drop-down: a group name and the levels inside it
export const LEVELS = [
    { group: "Ordinary Level", levels: ["S1", "S2", "S3"] },
    { group: "Advanced Level", levels: ["S4", "S5", "S6"] },
    { group: "TVET", levels: ["L3", "L4", "L5"] }
];

// Which levels need a combination, and which need a trade
export const A_LEVELS = ["S4", "S5", "S6"];
export const TVET_LEVELS = ["L3", "L4", "L5"];

// Advanced Level combinations: [code, subjects]
export const A_LEVEL_COMBINATIONS = [
    ["MPC", "Mathematics, Physics, Computer Science"],
    ["MCB", "Mathematics, Chemistry, Biology"],
    ["MPG", "Mathematics, Physics, Geography"],
    ["MEG", "Mathematics, Economics, Geography"],
    ["MCE", "Mathematics, Computer Science, Economics"],
    ["HEG", "History, Economics, Geography"],
    ["HGL", "History, Geography, Literature in English"],
    ["HLP", "History, Literature in English, Psychology"]
];

// TVET trades, grouped by sector (the sector is only a comment for you)
export const TVET_TRADES = [
    // ICT and multimedia
    "Software Development",
    "Multimedia Production",
    "Networking and Internet Technologies",
    "Software Programming and Embedded Systems",
    "Computer Systems and Architecture",
    // Construction
    "Building Construction",
    "Public Works",
    "Land Surveying",
    "Interior Design",
    "Plumbing Technology",
    // Agriculture and food
    "Agriculture",
    "Animal Health",
    "Food Processing",
    "Wood Technology",
    "Forestry",
    "Water and Irrigation",
    "Leather Technology",
    // Energy and technical services
    "Electrical Technology",
    "Renewable Energy",
    "Electronics and Telecommunication",
    // Hospitality and tourism
    "Food and Beverage Operations",
    "Tourism",
    "Front Office and Housekeeping Operations",
    // Arts and crafts
    "Fashion Design",
    "Music and Performing Arts",
    "Fine and Plastic Arts",
    // Transport, manufacturing and mining
    "Automobile Technology",
    "Heavy Machinery",
    "Manufacturing Technology",
    "Mining Technology",
    // Business
    "Accounting"
];
