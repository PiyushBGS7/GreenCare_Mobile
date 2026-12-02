/**
 * GreenCycle Mobile — Interactive Logic & LocalStorage Persistence
 * Team: Tech for Tomorrow
 * Supports: Device registration, live validation, duplicate prevention,
 *           filtering, accessible modals, JSON export/import, and Impact Dashboard.
 */

(function () {
  "use strict";

  const STORAGE_KEY = "greencycle_mobile_devices_v1";
  const DONUT_CIRCUMFERENCE = 2 * Math.PI * 58; // r = 58 -> ~364.42
  const VALID_CONDITIONS = ["Working", "Needs Repair", "Not Working"];
  const VALID_ACTIONS = ["Repair", "Reuse/Donate", "Recycle"];

  // Application state
  let storageWarningMessage = "";
  let devices = loadDevices();
  let pendingDeleteId = null;
  let pendingImportRecords = [];
  let lastFocusedElement = null;

  // DOM References
  const navToggle = document.getElementById("navToggle");
  const navMenu = document.getElementById("navMenu");
  const navLinks = document.querySelectorAll(".nav-link, .nav-cta");

  const deviceForm = document.getElementById("deviceForm");
  const formFeedback = document.getElementById("formFeedback");

  const repairInterestForm = document.getElementById("repairInterestForm");
  const repairFeedback = document.getElementById("repairFeedback");

  const donationInterestForm = document.getElementById("donationInterestForm");
  const donateFeedback = document.getElementById("donateFeedback");

  const storageWarningBanner = document.getElementById("storageWarningBanner");
  const filterAction = document.getElementById("filterAction");
  const filterCondition = document.getElementById("filterCondition");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const recordCountLabel = document.getElementById("recordCountLabel");
  const devicesGrid = document.getElementById("devicesGrid");
  const emptyDevicesState = document.getElementById("emptyDevicesState");
  const emptyStateMessage = document.getElementById("emptyStateMessage");

  // Data Management Controls
  const exportDataBtn = document.getElementById("exportDataBtn");
  const importDataBtn = document.getElementById("importDataBtn");
  const importFileInput = document.getElementById("importFileInput");
  const clearAllDataBtn = document.getElementById("clearAllDataBtn");
  const dataMgmtFeedback = document.getElementById("dataMgmtFeedback");

  // Dashboard Elements
  const statTotal = document.getElementById("statTotal");
  const statRepair = document.getElementById("statRepair");
  const statReuse = document.getElementById("statReuse");
  const statRecycle = document.getElementById("statRecycle");

  const pctRepair = document.getElementById("pctRepair");
  const pctReuse = document.getElementById("pctReuse");
  const pctRecycle = document.getElementById("pctRecycle");
  const barRepair = document.getElementById("barRepair");
  const barReuse = document.getElementById("barReuse");
  const barRecycle = document.getElementById("barRecycle");

  const segRepair = document.getElementById("segRepair");
  const segReuse = document.getElementById("segReuse");
  const segRecycle = document.getElementById("segRecycle");
  const chartTotalText = document.getElementById("chartTotalText");

  // Modals
  const detailModal = document.getElementById("detailModal");
  const detailModalBody = document.getElementById("detailModalBody");
  const closeDetailModal = document.getElementById("closeDetailModal");
  const closeDetailBtn = document.getElementById("closeDetailBtn");

  const deleteModal = document.getElementById("deleteModal");
  const deleteDeviceName = document.getElementById("deleteDeviceName");
  const closeDeleteModal = document.getElementById("closeDeleteModal");
  const cancelDeleteBtn = document.getElementById("cancelDeleteBtn");
  const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

  const importModal = document.getElementById("importModal");
  const importSummaryText = document.getElementById("importSummaryText");
  const importReplaceCheckbox = document.getElementById("importReplaceCheckbox");
  const closeImportModal = document.getElementById("closeImportModal");
  const cancelImportBtn = document.getElementById("cancelImportBtn");
  const confirmImportBtn = document.getElementById("confirmImportBtn");

  const clearAllModal = document.getElementById("clearAllModal");
  const clearAllCountText = document.getElementById("clearAllCountText");
  const closeClearAllModal = document.getElementById("closeClearAllModal");
  const cancelClearAllBtn = document.getElementById("cancelClearAllBtn");
  const confirmClearAllBtn = document.getElementById("confirmClearAllBtn");

  /* --------------------------------------------------------------------------
     Validation & Storage Helpers
     -------------------------------------------------------------------------- */
  function isValidEmail(email) {
    return typeof email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  }

  function isValidDeviceRecord(item) {
    if (!item || typeof item !== "object") return false;
    if (typeof item.ownerName !== "string" || item.ownerName.trim().length < 2) return false;
    if (!isValidEmail(item.ownerEmail)) return false;
    if (typeof item.phoneModel !== "string" || item.phoneModel.trim().length < 2) return false;
    if (!VALID_CONDITIONS.includes(item.condition)) return false;
    if (!VALID_ACTIONS.includes(item.action)) return false;
    return true;
  }

  function normalizeDeviceRecord(item) {
    return {
      id:
        typeof item.id === "string" && item.id.trim()
          ? item.id.trim()
          : `dev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      ownerName: item.ownerName.trim(),
      ownerEmail: item.ownerEmail.trim(),
      phoneModel: item.phoneModel.trim(),
      condition: item.condition,
      action: item.action,
      description: typeof item.description === "string" ? item.description.trim().slice(0, 300) : "",
      createdAt:
        typeof item.createdAt === "string" && !Number.isNaN(new Date(item.createdAt).getTime())
          ? item.createdAt
          : new Date().toISOString(),
    };
  }

  function loadDevices() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);

      if (!Array.isArray(parsed)) {
        storageWarningMessage =
          "Corrupted LocalStorage data was detected and safely reset so the app continues working.";
        localStorage.removeItem(STORAGE_KEY);
        return [];
      }

      const validRecords = parsed.filter(isValidDeviceRecord).map(normalizeDeviceRecord);
      if (validRecords.length < parsed.length) {
        storageWarningMessage =
          "Some invalid or corrupted device records in LocalStorage were skipped during loading.";
        saveDevices(validRecords);
      }
      return validRecords;
    } catch (err) {
      console.error("Corrupted LocalStorage data:", err);
      storageWarningMessage =
        "Malformed LocalStorage data was detected and safely cleared to prevent errors.";
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (removeErr) {
        console.error("Could not clear corrupted LocalStorage:", removeErr);
      }
      return [];
    }
  }

  function saveDevices(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch (err) {
      console.error("Failed to save devices to localStorage:", err);
      return false;
    }
  }

  /* --------------------------------------------------------------------------
     Utility & Privacy Helpers
     -------------------------------------------------------------------------- */
  function maskEmail(email) {
    const parts = String(email).split("@");
    if (parts.length !== 2) return "Hidden";
    const local = parts[0];
    const visible = local.slice(0, 2);
    return `${visible}***@${parts[1]}`;
  }

  function formatDate(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return "Just now";
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  function getActionBadgeClass(action) {
    if (action === "Repair") return "badge-repair";
    if (action === "Reuse/Donate") return "badge-reuse";
    return "badge-recycle";
  }

  function setFieldError(inputEl, errorEl, message) {
    if (!inputEl || !errorEl) return;
    errorEl.textContent = message;
    if (message) {
      inputEl.classList.add("input-error");
      inputEl.setAttribute("aria-invalid", "true");
    } else {
      inputEl.classList.remove("input-error");
      inputEl.removeAttribute("aria-invalid");
    }
  }

  function showFeedback(el, message, type) {
    if (!el) return;
    el.textContent = message;
    el.className = `form-feedback ${type}`;
    el.hidden = false;
  }

  function isDuplicateDevice(candidate, existingList) {
    const cEmail = candidate.ownerEmail.trim().toLowerCase();
    const cModel = candidate.phoneModel.trim().toLowerCase();
    return existingList.some(
      (item) =>
        (candidate.id && item.id === candidate.id) ||
        (item.ownerEmail.toLowerCase() === cEmail &&
          item.phoneModel.toLowerCase() === cModel &&
          item.condition === candidate.condition &&
          item.action === candidate.action)
    );
  }

  /* --------------------------------------------------------------------------
     Core Record Operations
     -------------------------------------------------------------------------- */
  function addDeviceRecord({ ownerName, ownerEmail, phoneModel, condition, action, description }) {
    const newRecord = normalizeDeviceRecord({
      ownerName,
      ownerEmail,
      phoneModel,
      condition,
      action,
      description,
      createdAt: new Date().toISOString(),
    });

    devices.unshift(newRecord);
    saveDevices(devices);
    renderDevices();
    updateDashboard();
    return newRecord;
  }

  function deleteDeviceById(id) {
    devices = devices.filter((item) => item.id !== id);
    saveDevices(devices);
    renderDevices();
    updateDashboard();
  }

  /* --------------------------------------------------------------------------
     Rendering Device Cards (Safe DOM APIs only — no innerHTML with user data)
     -------------------------------------------------------------------------- */
  function createDeviceCardElement(device) {
    const card = document.createElement("article");
    card.className = "clay-card device-card";

    const top = document.createElement("div");
    top.className = "device-card-top";

    const title = document.createElement("h3");
    title.className = "device-model";
    title.textContent = device.phoneModel;
    top.appendChild(title);

    const badges = document.createElement("div");
    badges.className = "device-badges";

    const actionBadge = document.createElement("span");
    actionBadge.className = `badge ${getActionBadgeClass(device.action)}`;
    actionBadge.textContent = device.action;

    const conditionBadge = document.createElement("span");
    conditionBadge.className = "badge badge-condition";
    conditionBadge.textContent = device.condition;

    badges.appendChild(actionBadge);
    badges.appendChild(conditionBadge);

    const meta = document.createElement("div");
    meta.className = "device-meta";

    const dateLine = document.createElement("span");
    dateLine.textContent = `Registered: ${formatDate(device.createdAt)}`;

    const contactLine = document.createElement("span");
    contactLine.textContent = `Contact: ${maskEmail(device.ownerEmail)}`;

    meta.appendChild(dateLine);
    meta.appendChild(contactLine);

    card.appendChild(top);
    card.appendChild(badges);
    card.appendChild(meta);

    if (device.description) {
      const notes = document.createElement("p");
      notes.className = "device-notes";
      notes.textContent = device.description;
      card.appendChild(notes);
    }

    const actions = document.createElement("div");
    actions.className = "device-actions";

    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.className = "btn btn-soft";
    viewBtn.textContent = "View Details";
    viewBtn.addEventListener("click", () => openDetailModal(device));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn btn-secondary";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => openDeleteModal(device));

    actions.appendChild(viewBtn);
    actions.appendChild(deleteBtn);
    card.appendChild(actions);

    return card;
  }

  function renderDevices() {
    const selectedAction = filterAction.value;
    const selectedCondition = filterCondition.value;

    const filtered = devices.filter((device) => {
      const matchesAction = selectedAction === "All" || device.action === selectedAction;
      const matchesCondition = selectedCondition === "All" || device.condition === selectedCondition;
      return matchesAction && matchesCondition;
    });

    devicesGrid.textContent = "";
    recordCountLabel.textContent = `Showing ${filtered.length} of ${devices.length} device${devices.length === 1 ? "" : "s"}`;

    if (filtered.length === 0) {
      emptyDevicesState.hidden = false;
      emptyStateMessage.textContent =
        devices.length === 0
          ? "Register your first smartphone above to start tracking your Repair, Reuse, and Recycle registrations."
          : "No registered devices match the selected filters. Try resetting the filters.";
      return;
    }

    emptyDevicesState.hidden = true;
    const fragment = document.createDocumentFragment();
    filtered.forEach((device) => {
      fragment.appendChild(createDeviceCardElement(device));
    });
    devicesGrid.appendChild(fragment);
  }

  /* --------------------------------------------------------------------------
     Impact Dashboard Calculations
     -------------------------------------------------------------------------- */
  function updateDashboard() {
    const total = devices.length;
    const repairCount = devices.filter((d) => d.action === "Repair").length;
    const reuseCount = devices.filter((d) => d.action === "Reuse/Donate").length;
    const recycleCount = devices.filter((d) => d.action === "Recycle").length;

    statTotal.textContent = total;
    statRepair.textContent = repairCount;
    statReuse.textContent = reuseCount;
    statRecycle.textContent = recycleCount;
    chartTotalText.textContent = total;

    const repairPct = total > 0 ? Math.round((repairCount / total) * 100) : 0;
    const reusePct = total > 0 ? Math.round((reuseCount / total) * 100) : 0;
    const recyclePct = total > 0 ? Math.round((recycleCount / total) * 100) : 0;

    pctRepair.textContent = `${repairPct}%`;
    pctReuse.textContent = `${reusePct}%`;
    pctRecycle.textContent = `${recyclePct}%`;

    barRepair.style.width = `${repairPct}%`;
    barReuse.style.width = `${reusePct}%`;
    barRecycle.style.width = `${recyclePct}%`;

    if (total === 0) {
      segRepair.setAttribute("stroke-dasharray", `0 ${DONUT_CIRCUMFERENCE}`);
      segReuse.setAttribute("stroke-dasharray", `0 ${DONUT_CIRCUMFERENCE}`);
      segRecycle.setAttribute("stroke-dasharray", `0 ${DONUT_CIRCUMFERENCE}`);
      return;
    }

    const repairLen = (repairCount / total) * DONUT_CIRCUMFERENCE;
    const reuseLen = (reuseCount / total) * DONUT_CIRCUMFERENCE;
    const recycleLen = (recycleCount / total) * DONUT_CIRCUMFERENCE;

    segRepair.setAttribute("stroke-dasharray", `${repairLen} ${DONUT_CIRCUMFERENCE}`);
    segRepair.setAttribute("stroke-dashoffset", "0");

    segReuse.setAttribute("stroke-dasharray", `${reuseLen} ${DONUT_CIRCUMFERENCE}`);
    segReuse.setAttribute("stroke-dashoffset", `${-repairLen}`);

    segRecycle.setAttribute("stroke-dasharray", `${recycleLen} ${DONUT_CIRCUMFERENCE}`);
    segRecycle.setAttribute("stroke-dashoffset", `${-(repairLen + reuseLen)}`);
  }

  /* --------------------------------------------------------------------------
     Accessible Modals
     -------------------------------------------------------------------------- */
  function openModal(modalEl, focusTarget) {
    lastFocusedElement = document.activeElement;
    modalEl.hidden = false;
    if (focusTarget) {
      focusTarget.focus();
    }
  }

  function closeModal(modalEl) {
    if (modalEl.hidden) return;
    modalEl.hidden = true;
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  function openDetailModal(device) {
    detailModalBody.textContent = "";
    const dl = document.createElement("dl");

    const fields = [
      ["Phone Model", device.phoneModel],
      ["Condition", device.condition],
      ["Preferred Action", device.action],
      ["Registered By", device.ownerName],
      ["Contact Email (Masked)", maskEmail(device.ownerEmail)],
      ["Registration Date", formatDate(device.createdAt)],
      ["Notes", device.description || "No additional notes provided."],
    ];

    fields.forEach(([label, value]) => {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      dl.appendChild(dt);
      dl.appendChild(dd);
    });

    detailModalBody.appendChild(dl);
    openModal(detailModal, closeDetailBtn);
  }

  function openDeleteModal(device) {
    pendingDeleteId = device.id;
    deleteDeviceName.textContent = device.phoneModel;
    openModal(deleteModal, cancelDeleteBtn);
  }

  function closeAllModals() {
    pendingDeleteId = null;
    pendingImportRecords = [];
    closeModal(detailModal);
    closeModal(deleteModal);
    closeModal(importModal);
    closeModal(clearAllModal);
  }

  /* --------------------------------------------------------------------------
     Local Data Export, Import & Clear All
     -------------------------------------------------------------------------- */
  function handleExportData() {
    if (devices.length === 0) {
      showFeedback(dataMgmtFeedback, "There are no registered devices to export yet.", "error");
      return;
    }

    const payload = {
      app: "GreenCycle Mobile",
      exportedAt: new Date().toISOString(),
      records: devices,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.download = `greencycle-devices-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showFeedback(
      dataMgmtFeedback,
      `Exported ${devices.length} device record${devices.length === 1 ? "" : "s"} as JSON.`,
      "success"
    );
  }

  function handleImportFileSelect(event) {
    const file = event.target.files && event.target.files[0];
    importFileInput.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rawList = Array.isArray(parsed)
          ? parsed
          : parsed && Array.isArray(parsed.records)
          ? parsed.records
          : null;

        if (!rawList) {
          showFeedback(
            dataMgmtFeedback,
            "Invalid backup format. Expected a JSON array or a GreenCycle backup file.",
            "error"
          );
          return;
        }

        const validItems = rawList.filter(isValidDeviceRecord).map(normalizeDeviceRecord);
        const rejectedCount = rawList.length - validItems.length;

        if (validItems.length === 0) {
          showFeedback(
            dataMgmtFeedback,
            "Import rejected: no valid device records were found in the selected file.",
            "error"
          );
          return;
        }

        pendingImportRecords = validItems;
        importReplaceCheckbox.checked = false;
        importSummaryText.textContent =
          `Found ${validItems.length} valid record${validItems.length === 1 ? "" : "s"}` +
          (rejectedCount > 0 ? ` (${rejectedCount} invalid record${rejectedCount === 1 ? "" : "s"} will be skipped)` : "") +
          ". Choose whether to merge with or replace your current local data.";

        openModal(importModal, cancelImportBtn);
      } catch (err) {
        console.error("Import JSON parse error:", err);
        showFeedback(
          dataMgmtFeedback,
          "Import failed: the selected file does not contain valid JSON.",
          "error"
        );
      }
    };

    reader.onerror = () => {
      showFeedback(dataMgmtFeedback, "Could not read the selected file.", "error");
    };

    reader.readAsText(file);
  }

  function confirmImport() {
    if (pendingImportRecords.length === 0) {
      closeModal(importModal);
      return;
    }

    const replaceAll = importReplaceCheckbox.checked;
    let addedCount = 0;
    let skippedDuplicates = 0;

    if (replaceAll) {
      const deduped = [];
      pendingImportRecords.forEach((rec) => {
        if (!isDuplicateDevice(rec, deduped)) {
          deduped.push(rec);
          addedCount += 1;
        } else {
          skippedDuplicates += 1;
        }
      });
      devices = deduped;
    } else {
      pendingImportRecords.forEach((rec) => {
        if (!isDuplicateDevice(rec, devices)) {
          devices.unshift(rec);
          addedCount += 1;
        } else {
          skippedDuplicates += 1;
        }
      });
    }

    saveDevices(devices);
    renderDevices();
    updateDashboard();
    pendingImportRecords = [];
    closeModal(importModal);

    showFeedback(
      dataMgmtFeedback,
      `Imported ${addedCount} record${addedCount === 1 ? "" : "s"}` +
        (skippedDuplicates > 0 ? ` (${skippedDuplicates} duplicate${skippedDuplicates === 1 ? "" : "s"} skipped)` : "") +
        ".",
      "success"
    );
  }

  function handleClearAllClick() {
    if (devices.length === 0) {
      showFeedback(dataMgmtFeedback, "LocalStorage is already empty — there are no records to clear.", "error");
      return;
    }
    clearAllCountText.textContent = `${devices.length} saved`;
    openModal(clearAllModal, cancelClearAllBtn);
  }

  function confirmClearAllData() {
    devices = [];
    saveDevices(devices);
    renderDevices();
    updateDashboard();
    closeModal(clearAllModal);
    showFeedback(dataMgmtFeedback, "All local device records have been cleared.", "success");
  }

  /* --------------------------------------------------------------------------
     Live Error Clearing & Form Validation
     -------------------------------------------------------------------------- */
  function attachLiveClear(inputId, errorId, validatorFn) {
    const inputEl = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (!inputEl || !errorEl) return;

    const eventType = inputEl.tagName === "SELECT" || inputEl.type === "checkbox" ? "change" : "input";
    inputEl.addEventListener(eventType, () => {
      if (!validatorFn || validatorFn(inputEl)) {
        setFieldError(inputEl, errorEl, "");
      }
    });
  }

  function setupLiveValidation() {
    attachLiveClear("ownerName", "ownerNameError", (el) => el.value.trim().length >= 2);
    attachLiveClear("ownerEmail", "ownerEmailError", (el) => isValidEmail(el.value));
    attachLiveClear("phoneModel", "phoneModelError", (el) => el.value.trim().length >= 2);
    attachLiveClear("deviceCondition", "deviceConditionError", (el) => Boolean(el.value));
    attachLiveClear("preferredAction", "preferredActionError", (el) => Boolean(el.value));
    attachLiveClear("consentCheckbox", "consentError", (el) => el.checked);

    attachLiveClear("repairName", "repairNameError", (el) => el.value.trim().length >= 2);
    attachLiveClear("repairEmail", "repairEmailError", (el) => isValidEmail(el.value));
    attachLiveClear("repairModel", "repairModelError", (el) => el.value.trim().length >= 2);

    attachLiveClear("donateName", "donateNameError", (el) => el.value.trim().length >= 2);
    attachLiveClear("donateEmail", "donateEmailError", (el) => isValidEmail(el.value));
    attachLiveClear("donateModel", "donateModelError", (el) => el.value.trim().length >= 2);
  }

  function handleMainRegistration(event) {
    event.preventDefault();
    formFeedback.hidden = true;

    const ownerName = document.getElementById("ownerName");
    const ownerEmail = document.getElementById("ownerEmail");
    const phoneModel = document.getElementById("phoneModel");
    const deviceCondition = document.getElementById("deviceCondition");
    const preferredAction = document.getElementById("preferredAction");
    const deviceDescription = document.getElementById("deviceDescription");
    const consentCheckbox = document.getElementById("consentCheckbox");

    const ownerNameError = document.getElementById("ownerNameError");
    const ownerEmailError = document.getElementById("ownerEmailError");
    const phoneModelError = document.getElementById("phoneModelError");
    const deviceConditionError = document.getElementById("deviceConditionError");
    const preferredActionError = document.getElementById("preferredActionError");
    const consentError = document.getElementById("consentError");

    let isValid = true;

    if (ownerName.value.trim().length < 2) {
      setFieldError(ownerName, ownerNameError, "Please enter your full name (at least 2 characters).");
      isValid = false;
    } else {
      setFieldError(ownerName, ownerNameError, "");
    }

    if (!isValidEmail(ownerEmail.value)) {
      setFieldError(ownerEmail, ownerEmailError, "Please enter a valid email address.");
      isValid = false;
    } else {
      setFieldError(ownerEmail, ownerEmailError, "");
    }

    if (phoneModel.value.trim().length < 2) {
      setFieldError(phoneModel, phoneModelError, "Please enter your smartphone model (at least 2 characters).");
      isValid = false;
    } else {
      setFieldError(phoneModel, phoneModelError, "");
    }

    if (!VALID_CONDITIONS.includes(deviceCondition.value)) {
      setFieldError(deviceCondition, deviceConditionError, "Please select the device condition.");
      isValid = false;
    } else {
      setFieldError(deviceCondition, deviceConditionError, "");
    }

    if (!VALID_ACTIONS.includes(preferredAction.value)) {
      setFieldError(preferredAction, preferredActionError, "Please select a preferred action.");
      isValid = false;
    } else {
      setFieldError(preferredAction, preferredActionError, "");
    }

    if (!consentCheckbox.checked) {
      consentError.textContent = "Please confirm local browser storage consent to continue.";
      isValid = false;
    } else {
      consentError.textContent = "";
    }

    if (!isValid) {
      showFeedback(formFeedback, "Please fix the highlighted fields before submitting.", "error");
      return;
    }

    const candidate = {
      ownerName: ownerName.value,
      ownerEmail: ownerEmail.value,
      phoneModel: phoneModel.value,
      condition: deviceCondition.value,
      action: preferredAction.value,
      description: deviceDescription.value,
    };

    if (isDuplicateDevice(candidate, devices)) {
      showFeedback(
        formFeedback,
        "A matching registration for this email, phone model, condition, and action already exists.",
        "error"
      );
      return;
    }

    addDeviceRecord(candidate);
    deviceForm.reset();
    showFeedback(
      formFeedback,
      "Device registered successfully! Your Registered Devices list and Impact Dashboard have been updated.",
      "success"
    );
  }

  function handleRepairInterest(event) {
    event.preventDefault();
    repairFeedback.hidden = true;

    const name = document.getElementById("repairName");
    const email = document.getElementById("repairEmail");
    const model = document.getElementById("repairModel");
    const issue = document.getElementById("repairIssue");

    let isValid = true;

    if (name.value.trim().length < 2) {
      setFieldError(name, document.getElementById("repairNameError"), "Enter your name (at least 2 characters).");
      isValid = false;
    } else {
      setFieldError(name, document.getElementById("repairNameError"), "");
    }

    if (!isValidEmail(email.value)) {
      setFieldError(email, document.getElementById("repairEmailError"), "Enter a valid email address.");
      isValid = false;
    } else {
      setFieldError(email, document.getElementById("repairEmailError"), "");
    }

    if (model.value.trim().length < 2) {
      setFieldError(model, document.getElementById("repairModelError"), "Enter the phone model (at least 2 characters).");
      isValid = false;
    } else {
      setFieldError(model, document.getElementById("repairModelError"), "");
    }

    if (!isValid) return;

    const candidate = {
      ownerName: name.value,
      ownerEmail: email.value,
      phoneModel: model.value,
      condition: "Needs Repair",
      action: "Repair",
      description: `Repair interest: ${issue.value}`,
    };

    if (isDuplicateDevice(candidate, devices)) {
      showFeedback(repairFeedback, "This repair registration already exists in your local records.", "error");
      return;
    }

    addDeviceRecord(candidate);
    repairInterestForm.reset();
    showFeedback(repairFeedback, "Repair registration saved! View it in Registered Devices.", "success");
  }

  function handleDonationInterest(event) {
    event.preventDefault();
    donateFeedback.hidden = true;

    const name = document.getElementById("donateName");
    const email = document.getElementById("donateEmail");
    const model = document.getElementById("donateModel");
    const notes = document.getElementById("donateNotes");

    let isValid = true;

    if (name.value.trim().length < 2) {
      setFieldError(name, document.getElementById("donateNameError"), "Enter your name (at least 2 characters).");
      isValid = false;
    } else {
      setFieldError(name, document.getElementById("donateNameError"), "");
    }

    if (!isValidEmail(email.value)) {
      setFieldError(email, document.getElementById("donateEmailError"), "Enter a valid email address.");
      isValid = false;
    } else {
      setFieldError(email, document.getElementById("donateEmailError"), "");
    }

    if (model.value.trim().length < 2) {
      setFieldError(model, document.getElementById("donateModelError"), "Enter the phone model (at least 2 characters).");
      isValid = false;
    } else {
      setFieldError(model, document.getElementById("donateModelError"), "");
    }

    if (!isValid) return;

    const candidate = {
      ownerName: name.value,
      ownerEmail: email.value,
      phoneModel: model.value,
      condition: "Working",
      action: "Reuse/Donate",
      description: notes.value.trim()
        ? `Donation notes: ${notes.value.trim()}`
        : "Working device offered for reuse/donation.",
    };

    if (isDuplicateDevice(candidate, devices)) {
      showFeedback(donateFeedback, "This donation registration already exists in your local records.", "error");
      return;
    }

    addDeviceRecord(candidate);
    donationInterestForm.reset();
    showFeedback(donateFeedback, "Donation registration saved! Thank you for supporting reuse.", "success");
  }

  /* --------------------------------------------------------------------------
     Navigation, Service Pre-fill & Scroll Reveal
     -------------------------------------------------------------------------- */
  function setupNavigation() {
    navToggle.addEventListener("click", () => {
      const isOpen = navMenu.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        navMenu.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });

    document.querySelectorAll(".select-action-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const action = btn.getAttribute("data-action");
        const condition = btn.getAttribute("data-condition");
        const actionSelect = document.getElementById("preferredAction");
        const conditionSelect = document.getElementById("deviceCondition");

        if (actionSelect && action) actionSelect.value = action;
        if (conditionSelect && condition) conditionSelect.value = condition;

        document.getElementById("register").scrollIntoView({ behavior: "smooth" });
        document.getElementById("ownerName").focus({ preventScroll: true });
      });
    });
  }

  function setupScrollReveal() {
    const revealEls = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );

    revealEls.forEach((el) => observer.observe(el));
  }

  /* --------------------------------------------------------------------------
     Initialize App
     -------------------------------------------------------------------------- */
  function init() {
    document.getElementById("currentYear").textContent = new Date().getFullYear();

    if (storageWarningMessage) {
      storageWarningBanner.textContent = storageWarningMessage;
      storageWarningBanner.hidden = false;
    }

    setupNavigation();
    setupScrollReveal();
    setupLiveValidation();

    deviceForm.addEventListener("submit", handleMainRegistration);
    deviceForm.addEventListener("reset", () => {
      formFeedback.hidden = true;
      document.querySelectorAll("#deviceForm .error-msg").forEach((el) => (el.textContent = ""));
      document.querySelectorAll("#deviceForm .input-error").forEach((el) => {
        el.classList.remove("input-error");
        el.removeAttribute("aria-invalid");
      });
    });

    repairInterestForm.addEventListener("submit", handleRepairInterest);
    donationInterestForm.addEventListener("submit", handleDonationInterest);

    filterAction.addEventListener("change", renderDevices);
    filterCondition.addEventListener("change", renderDevices);
    resetFiltersBtn.addEventListener("click", () => {
      filterAction.value = "All";
      filterCondition.value = "All";
      renderDevices();
    });

    // Data management listeners
    exportDataBtn.addEventListener("click", handleExportData);
    importDataBtn.addEventListener("click", () => importFileInput.click());
    importFileInput.addEventListener("change", handleImportFileSelect);
    clearAllDataBtn.addEventListener("click", handleClearAllClick);

    // Modal listeners
    closeDetailModal.addEventListener("click", () => closeModal(detailModal));
    closeDetailBtn.addEventListener("click", () => closeModal(detailModal));
    detailModal.addEventListener("click", (e) => {
      if (e.target === detailModal) closeModal(detailModal);
    });

    closeDeleteModal.addEventListener("click", () => closeModal(deleteModal));
    cancelDeleteBtn.addEventListener("click", () => closeModal(deleteModal));
    confirmDeleteBtn.addEventListener("click", () => {
      if (pendingDeleteId) {
        deleteDeviceById(pendingDeleteId);
      }
      pendingDeleteId = null;
      closeModal(deleteModal);
    });
    deleteModal.addEventListener("click", (e) => {
      if (e.target === deleteModal) closeModal(deleteModal);
    });

    closeImportModal.addEventListener("click", () => closeModal(importModal));
    cancelImportBtn.addEventListener("click", () => closeModal(importModal));
    confirmImportBtn.addEventListener("click", confirmImport);
    importModal.addEventListener("click", (e) => {
      if (e.target === importModal) closeModal(importModal);
    });

    closeClearAllModal.addEventListener("click", () => closeModal(clearAllModal));
    cancelClearAllBtn.addEventListener("click", () => closeModal(clearAllModal));
    confirmClearAllBtn.addEventListener("click", confirmClearAllData);
    clearAllModal.addEventListener("click", (e) => {
      if (e.target === clearAllModal) closeModal(clearAllModal);
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeAllModals();
      }
    });

    renderDevices();
    updateDashboard();
  }

  init();
})();
