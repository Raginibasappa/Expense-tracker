let expenses = [];
let editingId = null;

// Load expenses from localStorage on page load
window.addEventListener("DOMContentLoaded", () => {
  loadExpenses();
  setDefaultDate();
  updateDashboard();
  renderExpenses();
});

function setDefaultDate() {
  const today = new Date().toISOString().split("T")[0];
  document.getElementById("expenseDate").value = today;
}

function loadExpenses() {
  const stored = localStorage.getItem("expenses");
  if (stored) {
    expenses = JSON.parse(stored);
  }
}

function saveToLocalStorage() {
  localStorage.setItem("expenses", JSON.stringify(expenses));
}

function openAddModal() {
  editingId = null;
  document.getElementById("modalTitle").textContent = "Add Expense";
  document.getElementById("expenseForm").reset();
  setDefaultDate();
  document.getElementById("expenseModal").classList.add("active");
}

function openEditModal(id) {
  editingId = id;
  const expense = expenses.find((e) => e.id === id);
  if (!expense) return;

  document.getElementById("modalTitle").textContent = "Edit Expense";
  document.getElementById("expenseTitle").value = expense.title;
  document.getElementById("expenseAmount").value = expense.amount;
  document.getElementById("expenseCategory").value = expense.category;
  document.getElementById("expenseDate").value = expense.date;
  document.getElementById("expenseNotes").value = expense.notes || "";
  document.getElementById("expenseModal").classList.add("active");
}

function closeModal() {
  document.getElementById("expenseModal").classList.remove("active");
  document.getElementById("expenseForm").reset();
  editingId = null;
}

function saveExpense(event) {
  event.preventDefault();

  const expense = {
    id: editingId || Date.now(),
    title: document.getElementById("expenseTitle").value,
    amount: parseFloat(document.getElementById("expenseAmount").value),
    category: document.getElementById("expenseCategory").value,
    date: document.getElementById("expenseDate").value,
    notes: document.getElementById("expenseNotes").value,
  };

  if (editingId) {
    const index = expenses.findIndex((e) => e.id === editingId);
    expenses[index] = expense;
  } else {
    expenses.push(expense);
  }

  saveToLocalStorage();
  closeModal();
  updateDashboard();
  renderExpenses();
}

function deleteExpense(id) {
  if (confirm("Are you sure you want to delete this expense?")) {
    expenses = expenses.filter((e) => e.id !== id);
    saveToLocalStorage();
    updateDashboard();
    renderExpenses();
  }
}

function updateDashboard() {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthTotal = expenses
    .filter((e) => e.date.startsWith(currentMonth))
    .reduce((sum, e) => sum + e.amount, 0);

  document.getElementById("totalExpenses").textContent = `₹${total.toFixed(2)}`;
  document.getElementById("monthExpenses").textContent =
    `₹${monthTotal.toFixed(2)}`;
  document.getElementById("totalTransactions").textContent = expenses.length;

  // Calculate highest category
  const categoryTotals = {};
  expenses.forEach((e) => {
    categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
  });

  const highestCategory = Object.keys(categoryTotals).reduce(
    (a, b) => (categoryTotals[a] > categoryTotals[b] ? a : b),
    "",
  );

  if (highestCategory) {
    document.getElementById("highestCategory").textContent =
      `₹${categoryTotals[highestCategory].toFixed(2)}`;
    document.getElementById("highestCategoryName").textContent =
      highestCategory;
  } else {
    document.getElementById("highestCategory").textContent = "-";
    document.getElementById("highestCategoryName").textContent = "";
  }
}

function applyFilters() {
  const search = document.getElementById("searchInput").value.toLowerCase();
  const month = document.getElementById("monthFilter").value;
  const category = document.getElementById("categoryFilter").value;
  const sortBy = document.getElementById("sortBy").value;

  let filtered = [...expenses];

  // Apply search filter
  if (search) {
    filtered = filtered.filter(
      (e) =>
        e.title.toLowerCase().includes(search) ||
        (e.notes && e.notes.toLowerCase().includes(search)),
    );
  }

  // Apply month filter
  if (month) {
    filtered = filtered.filter((e) => e.date.startsWith(month));
  }

  // Apply category filter
  if (category) {
    filtered = filtered.filter((e) => e.category === category);
  }

  // Apply sorting
  filtered.sort((a, b) => {
    switch (sortBy) {
      case "date-desc":
        return new Date(b.date) - new Date(a.date);
      case "date-asc":
        return new Date(a.date) - new Date(b.date);
      case "amount-desc":
        return b.amount - a.amount;
      case "amount-asc":
        return a.amount - b.amount;
      default:
        return 0;
    }
  });

  renderExpenses(filtered);
}

function renderExpenses(expensesToRender = expenses) {
  const listContainer = document.getElementById("expenseList");

  if (expensesToRender.length === 0) {
    listContainer.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-state-icon">📊</div>
                        <h3>No expenses found</h3>
                        <p>Try adjusting your filters or add a new expense</p>
                    </div>
                `;
    return;
  }

  // Sort by date (newest first) by default
  const sorted = [...expensesToRender].sort(
    (a, b) => new Date(b.date) - new Date(a.date),
  );

  listContainer.innerHTML = sorted
    .map(
      (expense) => `
                <div class="expense-item">
                    <div>
                        <div class="expense-title">${expense.title}</div>
                        ${expense.notes ? `<div class="expense-notes">${expense.notes}</div>` : ""}
                    </div>
                    <div class="expense-amount">₹${expense.amount.toFixed(2)}</div>
                    <div>
                        <span class="expense-category category-${expense.category.toLowerCase()}">${expense.category}</span>
                    </div>
                    <div class="expense-date">${formatDate(expense.date)}</div>
                    <div class="expense-actions">
                        <button class="btn-icon btn-edit" onclick="openEditModal(${expense.id})" title="Edit">✏️</button>
                        <button class="btn-icon btn-delete" onclick="deleteExpense(${expense.id})" title="Delete">🗑️</button>
                    </div>
                </div>
            `,
    )
    .join("");
}

function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function exportToCSV() {
  if (expenses.length === 0) {
    alert("No expenses to export!");
    return;
  }

  const headers = ["Title", "Amount", "Category", "Date", "Notes"];
  const rows = expenses.map((e) => [
    e.title,
    e.amount,
    e.category,
    e.date,
    e.notes || "",
  ]);

  let csv = headers.join(",") + "\n";
  rows.forEach((row) => {
    csv += row.map((field) => `"${field}"`).join(",") + "\n";
  });

  const blob = new Blob([csv], { type: "text/csv" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `expenses_${new Date().toISOString().split("T")[0]}.csv`;
  a.click();
  window.URL.revokeObjectURL(url);
}

// Close modal when clicking outside
document.getElementById("expenseModal").addEventListener("click", (e) => {
  if (e.target.id === "expenseModal") {
    closeModal();
  }
});
