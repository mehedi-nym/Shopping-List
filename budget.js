document.addEventListener("DOMContentLoaded", () => {
  const budgetForm = document.getElementById("budget-form");
  const expenseForm = document.getElementById("expense-form");
  const budgetInput = document.getElementById("total-budget");
  const expenseName = document.getElementById("expense-name");
  const expenseAmount = document.getElementById("expense-amount");
  const expenseList = document.getElementById("expense-list");
  const summary = document.getElementById("budget-summary");
  const emptyState = document.getElementById("budget-empty");
  const printButton = document.getElementById("print-budget");
  const formatMoney = amount => Number(amount).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  let store = null;
  try {
    store = JSON.parse(localStorage.getItem("budgetPlansV1") || "null");
  } catch {
    store = null;
  }
  if (!store || !Array.isArray(store.plans) || !store.plans.length) {
    let legacy = null;
    try {
      legacy = JSON.parse(localStorage.getItem("budgetPlanner") || "null");
    } catch {
      legacy = null;
    }
    store = {
      activeId: "default",
      plans: [{
        id: "default",
        name: "My budget",
        totalBudget: Number.isFinite(Number(legacy?.totalBudget)) ? Number(legacy.totalBudget) : 0,
        expenses: Array.isArray(legacy?.expenses) ? legacy.expenses : []
      }]
    };
  }
  if (!store.plans.some(plan => plan.id === store.activeId)) store.activeId = store.plans[0].id;
  const activePlan = () => store.plans.find(plan => plan.id === store.activeId);
  let totalBudget;
  let expenses;
  function loadPlan() {
    const plan = activePlan();
    totalBudget = Number.isFinite(Number(plan.totalBudget)) ? Number(plan.totalBudget) : 0;
    expenses = Array.isArray(plan.expenses) ? plan.expenses.filter(item => item && typeof item.name === "string" && Number.isFinite(Number(item.amount))) : [];
    budgetForm.reset();
    expenseForm.reset();
  }
  const budgetSelect = document.getElementById("budget-select");
  loadPlan();

  const todayLabel = document.getElementById("today-date");
  if (todayLabel) todayLabel.textContent = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date());

  function updateExpenseList() {
    const plan = activePlan();
    plan.totalBudget = totalBudget;
    plan.expenses = expenses;
    budgetSelect.replaceChildren(...store.plans.map(item => new Option(item.name, item.id)));
    budgetSelect.value = store.activeId;
    document.getElementById("active-budget-name").textContent = plan.name;
    document.getElementById("print-budget-name").textContent = plan.name;
    expenseList.replaceChildren();
    const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
    const remaining = totalBudget - total;
    expenses.forEach((item, index) => {
      const li = document.createElement("li");
      const name = document.createElement("span");
      name.className = "expense-name-text";
      name.textContent = item.name;
      const amount = document.createElement("span");
      amount.className = "expense-amount-text";
      amount.textContent = `৳${formatMoney(item.amount)}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "delete-btn";
      remove.dataset.index = String(index);
      remove.setAttribute("aria-label", `Remove ${item.name}`);
      remove.textContent = "×";
      li.append(name, amount, remove);
      expenseList.append(li);
    });

    const hasBudget = totalBudget > 0;
    document.getElementById("budget-actions").hidden = !hasBudget;
    budgetForm.hidden = hasBudget;
    document.getElementById("budget-management").hidden = false;
    document.getElementById("clear-budget").disabled = expenses.length === 0;
    summary.hidden = !hasBudget;
    expenseForm.hidden = !hasBudget;
    emptyState.hidden = expenses.length > 0;
    expenseList.hidden = expenses.length === 0;
    document.getElementById("expense-count").textContent = String(expenses.length);
    document.getElementById("budget-print-count").textContent = `${expenses.length} ${expenses.length === 1 ? "expense" : "expenses"}`;
    document.getElementById("budget-value").textContent = formatMoney(totalBudget);
    document.getElementById("total-expenses").textContent = formatMoney(total);
    document.getElementById("remaining-budget").textContent = formatMoney(remaining);
    const usedPercent = totalBudget ? Math.min((total / totalBudget) * 100, 100) : 0;
    document.getElementById("budget-progress").style.width = `${usedPercent}%`;
    const status = document.getElementById("budget-status");
    status.textContent = !expenses.length ? "You’re all set. Add your first expense." : remaining < 0 ? `You’re ৳${formatMoney(Math.abs(remaining))} over your budget.` : `${Math.round(usedPercent)}% of your budget used · ৳${formatMoney(remaining)} left.`;
    document.querySelector(".remaining-value").style.color = remaining < 0 ? "#cf6c70" : "";
    try {
      localStorage.setItem("budgetPlansV1", JSON.stringify(store));
    } catch {
      document.querySelector(".saved-label").textContent = "STORAGE UNAVAILABLE";
    }
  }

  budgetSelect.addEventListener("change", () => {
    store.activeId = budgetSelect.value;
    loadPlan();
    updateExpenseList();
  });
  const dialog = document.getElementById("budget-dialog");
  const newForm = document.getElementById("new-budget-form");
  const newName = document.getElementById("new-budget-name");
  document.getElementById("new-budget").addEventListener("click", () => {
    newForm.reset();
    newName.setCustomValidity("");
    dialog.showModal();
    newName.focus();
  });
  dialog.querySelectorAll(".dialog-close, .dialog-cancel").forEach(button => {
    button.addEventListener("click", () => dialog.close());
  });
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
  newName.addEventListener("input", () => newName.setCustomValidity(""));
  newForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = newName.value.trim();
    if (!name) {
      newName.setCustomValidity("Enter a budget name.");
      newName.reportValidity();
      return;
    }
    const id = globalThis.crypto?.randomUUID?.() || String(Date.now()) + Math.random().toString(36).slice(2);
    store.plans.push({ id, name, totalBudget: 0, expenses: [] });
    store.activeId = id;
    loadPlan();
    updateExpenseList();
    dialog.close();
    budgetInput.focus();
  });

  budgetForm.addEventListener("submit", event => {
    event.preventDefault();
    const value = Number(budgetInput.value);
    if (Number.isFinite(value) && value > 0) {
      totalBudget = value;
      updateExpenseList();
    }
  });

  const actionDialog = document.getElementById("budget-action-dialog");
  const actionForm = document.getElementById("budget-action-form");
  const editFields = document.getElementById("budget-edit-fields");
  const editName = document.getElementById("edit-budget-name");
  const editAmount = document.getElementById("edit-budget-amount");
  let action = null;
  function openAction(kind) {
    action = kind;
    const plan = activePlan();
    const editing = kind === "edit";
    editFields.hidden = !editing;
    editName.disabled = !editing;
    editAmount.disabled = !editing;
    editName.setCustomValidity("");
    if (editing) {
      editName.value = plan.name;
      editAmount.value = totalBudget || "";
    }
    const copy = {
      edit: ["Edit budget", "Update the name or spending limit for this budget.", "Save changes →"],
      clear: ["Clear expenses?", "Remove all expenses from this budget. The budget name and limit will stay.", "Clear expenses"],
      delete: ["Delete budget?", "Permanently remove this budget and all its expenses from this browser.", "Delete budget"]
    }[kind];
    document.getElementById("budget-action-title").textContent = copy[0];
    document.getElementById("budget-action-description").textContent = copy[1];
    const submit = document.getElementById("budget-action-submit");
    submit.textContent = copy[2];
    submit.classList.toggle("dialog-danger", !editing);
    actionDialog.showModal();
    if (editing) editName.focus();
    else actionDialog.querySelector(".dialog-cancel").focus();
  }
  document.getElementById("edit-budget").addEventListener("click", () => openAction("edit"));
  document.getElementById("clear-budget").addEventListener("click", () => openAction("clear"));
  document.getElementById("delete-budget").addEventListener("click", () => openAction("delete"));
  actionDialog.querySelectorAll(".dialog-close, .dialog-cancel").forEach(button => {
    button.addEventListener("click", () => actionDialog.close());
  });
  editName.addEventListener("input", () => editName.setCustomValidity(""));
  actionForm.addEventListener("submit", event => {
    event.preventDefault();
    if (action === "edit") {
      const name = editName.value.trim();
      const amount = Number(editAmount.value);
      if (!name) {
        editName.setCustomValidity("Enter a budget name.");
        editName.reportValidity();
        return;
      }
      if (!Number.isFinite(amount) || amount <= 0) return;
      activePlan().name = name;
      totalBudget = amount;
    } else if (action === "clear") {
      expenses = [];
    } else if (action === "delete") {
      store.plans = store.plans.filter(plan => plan.id !== store.activeId);
      if (!store.plans.length) store.plans.push({ id: "default", name: "My budget", totalBudget: 0, expenses: [] });
      store.activeId = store.plans[0].id;
      loadPlan();
    } else return;
    updateExpenseList();
    actionDialog.close();
    budgetSelect.nextElementSibling?.querySelector("button")?.focus();
  });

  expenseForm.addEventListener("submit", event => {
    event.preventDefault();
    const name = expenseName.value.trim();
    const amount = Number(expenseAmount.value);
    if (!name || !Number.isFinite(amount) || amount <= 0) return;
    expenses.push({ name, amount });
    expenseForm.reset();
    updateExpenseList();
    expenseName.focus();
  });

  expenseList.addEventListener("click", event => {
    const button = event.target.closest(".delete-btn");
    if (!button) return;
    expenses.splice(Number(button.dataset.index), 1);
    updateExpenseList();
  });

  printButton.addEventListener("click", () => {
    document.getElementById("budget-created-date").textContent = `Created ${new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date())}`;
    window.print();
  });

  updateExpenseList();
});
