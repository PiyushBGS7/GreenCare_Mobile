# GreenCycle Mobile

## 1. Project Introduction
**GreenCycle Mobile** is a frontend-only academic web application prototype created to promote responsible smartphone consumption through **Repair**, **Reuse & Donate**, and **E-Waste Recycling** pathways.

> **Academic Prototype Notice:** This is a frontend-only academic prototype and does **not** connect to a real recycling service, physical collection network, or backend database.

---

## 2. Project Objectives
- Raise awareness about extending smartphone lifespans and reducing electronic waste.
- Help users evaluate whether an old smartphone should be repaired, reused/donated, or safely recycled.
- Provide a functional, transparent local registration tracker and live statistics dashboard without fabricated metrics.
- Demonstrate clean, accessible, beginner-friendly HTML5, CSS3, and Vanilla JavaScript architecture.

---

## 3. Team Name
- **Tech for Tomorrow**

---

## 4. UN Sustainable Development Goals (SDG) Alignment
- **SDG 12 — Responsible Consumption and Production (Primary):** Encourages extending device lifecycles and responsible e-waste handling.
- **SDG 4 — Quality Education:** Highlights how donating working smartphones can support student learning and digital access.
- **SDG 9 — Industry, Innovation, and Infrastructure:** Promotes repair-first and circular-economy thinking around everyday digital hardware.
- **SDG 13 — Climate Action:** Emphasizes reducing demand for energy-intensive new smartphone manufacturing.

---

## 5. Technologies Used
- **HTML5:** Semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`), accessible labels, and ARIA live regions.
- **CSS3:** Custom Claymorphism design system (pastel sage green, mint, cream, and off-white palette, soft 3D extruded/inset shadows, responsive CSS Grid/Flexbox, `:focus-visible`, and `prefers-reduced-motion` support).
- **Vanilla JavaScript (ES6+):** Form validation, duplicate detection, safe DOM rendering (`createElement` / `textContent`), `localStorage` persistence, JSON export/import, and dynamic SVG donut chart calculations.
- **SVG Assets:** Custom copyright-safe vector logo and hero illustration in `assets/`.

---

## 6. Project Folder Structure
```text
GreenCare_Mobile/
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── logo.svg
    └── hero-phone.svg
```

---

## 7. Website Features
- **Responsive Navigation:** Sticky Claymorphism navbar with mobile hamburger menu.
- **Services & Quick Pre-fill:** Repair, Reuse & Donate, and E-Waste Recycle cards that pre-fill the registration form.
- **Three Validated Registration Forms:** Main Device Registration Form, Quick Repair Interest Form, and Donation Interest Form with live inline error clearing and duplicate submission prevention.
- **Device Management:** Filterable device cards (by Action and Condition), masked email display, View Details modal, and Delete Confirmation modal.
- **Local Data Management:** Export JSON backup, Import JSON backup (with schema validation, deduplication, and merge/replace confirmation), and Clear All Data with confirmation.
- **E-Waste Recycling Guidance:** Practical checklists for data backup, account sign-out, SIM/SD removal, factory reset, safe battery handling, and authorized recycling channels.
- **Impact Dashboard:** Dynamically calculated registration counts, percentages, progress bars, and an SVG donut chart starting at `0`.

---

## 8. How to Run the Website Locally
1. **Direct Browser Open:**
   - Double-click `index.html` or open it in any modern browser (Chrome, Edge, Firefox, Safari).
2. **Local HTTP Server (Recommended):**
   - Run in the project folder:
     ```bash
     python -m http.server 8080
     ```
   - Open `http://localhost:8080` in your browser.

---

## 9. Explanation of LocalStorage
All device registrations are saved in your browser's `localStorage` under the key **`greencycle_mobile_devices_v1`** as a JSON array.
- Records persist across page refreshes on the same browser and origin.
- If `localStorage` contains corrupted or malformed data, the app safely recovers without crashing and displays a warning banner.

---

## 10. How to Export and Import Data
- **Export Data:** Click **Export Data (JSON)** in the Registered Devices section to download a `.json` backup file (`greencycle-devices-backup-YYYY-MM-DD.json`).
- **Import Data:** Click **Import Data (JSON)** and select a previously exported `.json` file. The app validates every record, skips malformed entries, prevents duplicates, and asks you to confirm whether to merge or replace existing records.
- **Clear All Data:** Click **Clear All Data** and confirm in the modal to erase all saved records from `localStorage` and reset the dashboard to `0`.

---

## 11. Privacy Considerations
- Email addresses are masked (`xx***@domain.com`) on device cards and in the View Details modal.
- No personal information is displayed in the Impact Dashboard statistics.
- **Important:** Browser `localStorage` is **not encrypted** and should not be used to store sensitive personal data. Clearing browser site data will permanently erase saved registrations unless you export a JSON backup first.

---

## 12. Prototype Limitations
- **Frontend-Only:** No backend server, remote database, or cross-device sync.
- **No Physical Operations:** GreenCycle Mobile does not physically collect, repair, or recycle devices, and does not list real third-party collection center addresses.
- **Prototype Metrics:** Dashboard numbers represent local prototype registrations only, not verified environmental outcomes.

---

## 13. Future Scope
- Backend API and database integration for multi-device persistence.
- Verified directory of authorized e-waste collection centers and certified repair shops.
- User accounts, pickup scheduling, and real-time repair/donation status tracking.
