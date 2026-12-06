const STORAGE_KEY = "industrial-machinepark-v1";
const sampleMachines = [
  { type: "CoffeMachine", status: true },
  { type: "IceMachine", status: true },
  { type: "BakingMachine", status: true },
  { type: "IcecreamMachine", status: true },
  { type: "ButterMachine", status: false },
  { type: "Genio 30 Industrial Roaster", status: false },
  { type: "Genio 15 Commercial Roaster", status: true },
  { type: "Neuhaus Neotec RFB Batch", status: false },
  { type: "Machine Castle K-120 Coffee", status: false }
];

const list = document.querySelector("#machine-list");
const filterInput = document.querySelector("#filter-input");
const form = document.querySelector("#add-form");
const formMessage = document.querySelector("#form-message");
const warning = document.querySelector("#storage-warning");
const emptyState = document.querySelector("#empty-state");
let machines = loadMachines();
let lastUpdated = new Date();

function createMachine(type, status, updated = new Date().toISOString()) {
  return { id: crypto.randomUUID(), type, status: Boolean(status), updated };
}

function loadMachines() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === null) return sampleMachines.map((machine) => createMachine(machine.type, machine.status));
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.some((machine) =>
      typeof machine.id !== "string" || typeof machine.type !== "string" ||
      typeof machine.status !== "boolean" || typeof machine.updated !== "string")) {
      throw new Error("Saved machine data has an unexpected format.");
    }
    return parsed;
  } catch (error) {
    warning.hidden = false;
    warning.textContent = `Could not load saved demo data (${error.message}). Showing the sample machines instead.`;
    return sampleMachines.map((machine) => createMachine(machine.type, machine.status));
  }
}

function saveMachines() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(machines));
    warning.hidden = true;
    lastUpdated = new Date();
  } catch (error) {
    warning.hidden = false;
    warning.textContent = `Could not save changes in this browser (${error.message}). Changes will be lost when you leave this page.`;
  }
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function render() {
  const query = filterInput.value.trim().toLocaleLowerCase();
  const visibleMachines = machines.filter((machine) => machine.type.toLocaleLowerCase().includes(query));
  list.replaceChildren();

  for (const machine of visibleMachines) {
    const item = document.createElement("li");
    item.className = "machine-row";
    item.dataset.status = machine.status ? "online" : "offline";

    const info = document.createElement("div");
    info.className = "machine-info";
    const name = document.createElement("span");
    name.className = "machine-name";
    name.textContent = machine.type;
    const id = document.createElement("span");
    id.className = "machine-id";
    id.textContent = `ID ${machine.id.slice(0, 8).toUpperCase()}`;
    info.append(name, id);

    const updated = document.createElement("time");
    updated.className = "machine-updated";
    updated.dateTime = machine.updated;
    updated.textContent = `Updated ${formatDate(machine.updated)}`;

    const statusLabel = document.createElement("label");
    statusLabel.className = "status-control";
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = machine.status;
    checkbox.setAttribute("aria-label", `Set ${machine.type} ${machine.status ? "offline" : "online"}`);
    checkbox.addEventListener("change", () => {
      machine.status = checkbox.checked;
      machine.updated = new Date().toISOString();
      saveMachines();
      render();
    });
    const toggle = document.createElement("span");
    toggle.className = "switch";
    toggle.setAttribute("aria-hidden", "true");
    const statusText = document.createElement("span");
    statusText.textContent = machine.status ? "Online" : "Offline";
    statusLabel.append(checkbox, toggle, statusText);

    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Remove ${machine.type}`);
    remove.addEventListener("click", () => {
      machines = machines.filter((candidate) => candidate.id !== machine.id);
      saveMachines();
      render();
    });

    item.append(info, updated, statusLabel, remove);
    list.append(item);
  }

  const onlineCount = machines.filter((machine) => machine.status).length;
  document.querySelector("#total-count").textContent = String(machines.length);
  document.querySelector("#online-count").textContent = String(onlineCount);
  document.querySelector("#offline-count").textContent = String(machines.length - onlineCount);
  document.querySelector("#last-updated").textContent = formatDate(lastUpdated);
  emptyState.hidden = visibleMachines.length > 0;
}

filterInput.addEventListener("input", render);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const typeInput = document.querySelector("#machine-type");
  const type = typeInput.value.trim();
  if (type.length < 3 || type.length > 20) {
    formMessage.textContent = "Machine type must be between 3 and 20 characters.";
    formMessage.classList.add("error");
    typeInput.focus();
    return;
  }

  machines.push(createMachine(type, document.querySelector("#initial-status").checked));
  saveMachines();
  form.reset();
  formMessage.textContent = `${type} added to the machinepark.`;
  formMessage.classList.remove("error");
  render();
  typeInput.focus();
});

render();
