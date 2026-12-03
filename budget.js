document.addEventListener("DOMContentLoaded", () => {
  const budgetForm = document.getElementById("budget-form");
  const expenseForm = document.getElementById("expense-form");
  const budgetInput = document.getElementById("total-budget");
  const expenseName = document.getElementById("expense-name");
  const expenseAmount = document.getElementById("expense-amount");
  const expenseList = document.getElementById("expense-list");
  const summary = document.getElementById("budget-summary");
  const emptyState = document.getElementById("budget-empty");
  const formatMoney = amount => Number(amount).toLocaleString("en-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const saved = JSON.parse(localStorage.getItem("budgetPlanner") || "null");
  let totalBudget = saved && Number.isFinite(Number(saved.totalBudget)) ? Number(saved.totalBudget) : 0;
  let expenses = saved && Array.isArray(saved.expenses) ? saved.expenses.filter(item => item && typeof item.name === "string" && Number.isFinite(Number(item.amount))) : [];

  document.getElementById("today-date").textContent = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date());

  function updateExpenseList() {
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
    budgetForm.hidden = hasBudget;
    document.getElementById("edit-budget").hidden = !hasBudget;
    summary.hidden = !hasBudget;
    expenseForm.hidden = !hasBudget;
    emptyState.hidden = expenses.length > 0;
    expenseList.hidden = expenses.length === 0;
    document.getElementById("expense-count").textContent = String(expenses.length);
    document.getElementById("budget-value").textContent = formatMoney(totalBudget);
    document.getElementById("total-expenses").textContent = formatMoney(total);
    document.getElementById("remaining-budget").textContent = formatMoney(remaining);
    const usedPercent = totalBudget ? Math.min((total / totalBudget) * 100, 100) : 0;
    document.getElementById("budget-progress").style.width = `${usedPercent}%`;
    const status = document.getElementById("budget-status");
    status.textContent = !expenses.length ? "You’re all set. Add your first expense." : remaining < 0 ? `You’re ৳${formatMoney(Math.abs(remaining))} over your budget.` : `${Math.round(usedPercent)}% of your budget used · ৳${formatMoney(remaining)} left.`;
    document.querySelector(".remaining-value").style.color = remaining < 0 ? "#cf6c70" : "";
    localStorage.setItem("budgetPlanner", JSON.stringify({ totalBudget, expenses }));
  }

  budgetForm.addEventListener("submit", event => {
    event.preventDefault();
    const value = Number(budgetInput.value);
    if (Number.isFinite(value) && value > 0) {
      totalBudget = value;
      updateExpenseList();
    }
  });

  document.getElementById("edit-budget").addEventListener("click", () => {
    budgetInput.value = String(totalBudget);
    budgetForm.hidden = false;
    document.getElementById("edit-budget").hidden = true;
    budgetInput.focus();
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

  updateExpenseList();
});
