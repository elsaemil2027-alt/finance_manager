const fs = require("fs/promises");
const path = require("path");

const dataDir = path.join(__dirname, "../../data");
const dataPath = path.join(dataDir, "finance-data.json");

const seedData = {
  transactions: [
    {
      id: "tx-1",
      date: "2026-03-02",
      type: "income",
      category: "Salary",
      description: "Monthly salary",
      amount: 4200,
      recurring: true
    },
    {
      id: "tx-2",
      date: "2026-03-03",
      type: "expense",
      category: "Rent",
      description: "Apartment rent",
      amount: 1400,
      recurring: true
    },
    {
      id: "tx-3",
      date: "2026-03-04",
      type: "expense",
      category: "Groceries",
      description: "Weekly groceries",
      amount: 160,
      recurring: false
    },
    {
      id: "tx-4",
      date: "2026-03-05",
      type: "expense",
      category: "Transport",
      description: "Fuel and metro",
      amount: 90,
      recurring: false
    },
    {
      id: "tx-5",
      date: "2026-03-06",
      type: "income",
      category: "Freelance",
      description: "UI design gig",
      amount: 550,
      recurring: false
    }
  ],
  budgets: [
    { id: "bg-1", category: "Groceries", limit: 450 },
    { id: "bg-2", category: "Transport", limit: 200 },
    { id: "bg-3", category: "Entertainment", limit: 180 }
  ],
  goals: [
    {
      id: "gl-1",
      name: "Emergency Fund",
      target: 10000,
      current: 3200,
      dueDate: "2026-12-31"
    },
    {
      id: "gl-2",
      name: "Vacation",
      target: 3000,
      current: 900,
      dueDate: "2026-09-01"
    }
  ]
};

function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function money(value) {
  return Number(value || 0);
}

async function ensureDataFile() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(dataPath);
  } catch {
    await fs.writeFile(dataPath, JSON.stringify(seedData, null, 2), "utf-8");
  }
}

async function readData() {
  await ensureDataFile();
  const raw = await fs.readFile(dataPath, "utf-8");
  return JSON.parse(raw);
}

async function writeData(data) {
  await fs.writeFile(dataPath, JSON.stringify(data, null, 2), "utf-8");
}

function getMonthKey(dateString) {
  const d = new Date(dateString);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function buildMonthlyTrend(transactions, monthsBack = 6) {
  const points = [];
  const today = new Date();

  for (let i = monthsBack - 1; i >= 0; i -= 1) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    points.push({ key, income: 0, expense: 0, net: 0 });
  }

  const map = new Map(points.map((p) => [p.key, p]));
  for (const tx of transactions) {
    const key = getMonthKey(tx.date);
    if (!map.has(key)) continue;
    const point = map.get(key);
    if (tx.type === "income") point.income += tx.amount;
    if (tx.type === "expense") point.expense += tx.amount;
    point.net = point.income - point.expense;
  }

  return points;
}

function summarize(transactions) {
  return transactions.reduce(
    (acc, tx) => {
      if (tx.type === "income") acc.income += tx.amount;
      if (tx.type === "expense") acc.expense += tx.amount;
      return acc;
    },
    { income: 0, expense: 0 }
  );
}

function categoryTotals(transactions) {
  const map = {};
  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    map[tx.category] = (map[tx.category] || 0) + tx.amount;
  }
  return Object.entries(map)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);
}

function toCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(value || 0);
}

function toDisplayDate(value) {
  const d = new Date(value);
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

async function getDashboardData() {
  const data = await readData();
  const sortedTx = [...data.transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
  const totals = summarize(sortedTx);
  const balance = totals.income - totals.expense;
  const monthlyTrend = buildMonthlyTrend(sortedTx);
  const topCategories = categoryTotals(sortedTx).slice(0, 5);
  const recurringCount = sortedTx.filter((x) => x.recurring).length;

  const now = new Date();
  const month = now.getMonth();
  const year = now.getFullYear();
  const monthlyTx = sortedTx.filter((tx) => {
    const d = new Date(tx.date);
    return d.getMonth() === month && d.getFullYear() === year;
  });
  const monthlyTotals = summarize(monthlyTx);

  return {
    totals,
    monthlyTotals,
    balance,
    recurringCount,
    topCategories,
    recentTransactions: sortedTx.slice(0, 8),
    monthlyTrend,
    format: { currency: toCurrency, date: toDisplayDate }
  };
}

async function getTransactionsData() {
  const data = await readData();
  const transactions = [...data.transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
  return {
    transactions,
    format: { currency: toCurrency, date: toDisplayDate }
  };
}

async function addTransaction(input) {
  const data = await readData();
  data.transactions.push({
    id: uid("tx"),
    date: input.date || new Date().toISOString().slice(0, 10),
    type: input.type === "income" ? "income" : "expense",
    category: input.category || "Other",
    description: input.description || "Untitled transaction",
    amount: Math.max(0, money(input.amount)),
    recurring: Boolean(input.recurring)
  });
  await writeData(data);
}

async function deleteTransaction(id) {
  const data = await readData();
  data.transactions = data.transactions.filter((tx) => tx.id !== id);
  await writeData(data);
}

async function duplicateTransaction(id) {
  const data = await readData();
  const tx = data.transactions.find((item) => item.id === id);
  if (!tx) return;
  data.transactions.push({
    ...tx,
    id: uid("tx"),
    date: new Date().toISOString().slice(0, 10),
    description: `${tx.description} (copy)`
  });
  await writeData(data);
}

async function toggleRecurring(id) {
  const data = await readData();
  const tx = data.transactions.find((item) => item.id === id);
  if (!tx) return;
  tx.recurring = !tx.recurring;
  await writeData(data);
}

async function getBudgetsData() {
  const data = await readData();
  const expensesByCategory = categoryTotals(data.transactions);
  const spendMap = Object.fromEntries(expensesByCategory.map((x) => [x.category, x.total]));

  const rows = data.budgets.map((budget) => {
    const spent = spendMap[budget.category] || 0;
    const percent = budget.limit > 0 ? Math.min(100, (spent / budget.limit) * 100) : 0;
    return {
      ...budget,
      spent,
      remaining: budget.limit - spent,
      percent
    };
  });

  return {
    budgets: rows,
    format: { currency: toCurrency }
  };
}

async function upsertBudget(input) {
  const data = await readData();
  const existing = data.budgets.find(
    (b) => b.category.toLowerCase() === String(input.category || "").toLowerCase()
  );
  if (existing) {
    existing.limit = Math.max(0, money(input.limit));
  } else {
    data.budgets.push({
      id: uid("bg"),
      category: input.category || "Other",
      limit: Math.max(0, money(input.limit))
    });
  }
  await writeData(data);
}

async function deleteBudget(id) {
  const data = await readData();
  data.budgets = data.budgets.filter((b) => b.id !== id);
  await writeData(data);
}

async function getGoalsData() {
  const data = await readData();
  const goals = data.goals.map((goal) => {
    const progress = goal.target > 0 ? Math.min(100, (goal.current / goal.target) * 100) : 0;
    return { ...goal, progress };
  });
  return {
    goals,
    format: { currency: toCurrency, date: toDisplayDate }
  };
}

async function addGoal(input) {
  const data = await readData();
  data.goals.push({
    id: uid("gl"),
    name: input.name || "New Goal",
    target: Math.max(0, money(input.target)),
    current: Math.max(0, money(input.current)),
    dueDate: input.dueDate || new Date().toISOString().slice(0, 10)
  });
  await writeData(data);
}

async function contributeToGoal(id, amount) {
  const data = await readData();
  const goal = data.goals.find((g) => g.id === id);
  if (!goal) return;
  goal.current += Math.max(0, money(amount));
  await writeData(data);
}

async function deleteGoal(id) {
  const data = await readData();
  data.goals = data.goals.filter((goal) => goal.id !== id);
  await writeData(data);
}

async function getInsightsData() {
  const data = await readData();
  const totals = summarize(data.transactions);
  const balance = totals.income - totals.expense;
  const trend = buildMonthlyTrend(data.transactions, 12);
  const avgNet = trend.length ? trend.reduce((a, b) => a + b.net, 0) / trend.length : 0;
  const projectedYearlySavings = avgNet * 12;
  const spendingByCategory = categoryTotals(data.transactions);
  const topExpenseCategory = spendingByCategory[0] || { category: "N/A", total: 0 };
  const savingsRate = totals.income > 0 ? (balance / totals.income) * 100 : 0;

  return {
    totals,
    balance,
    avgNet,
    projectedYearlySavings,
    savingsRate,
    topExpenseCategory,
    trend,
    spendingByCategory,
    format: { currency: toCurrency }
  };
}

async function getRawData() {
  return readData();
}

async function resetToSeed() {
  await ensureDataFile();
  await writeData(seedData);
}

module.exports = {
  getDashboardData,
  getTransactionsData,
  addTransaction,
  deleteTransaction,
  duplicateTransaction,
  toggleRecurring,
  getBudgetsData,
  upsertBudget,
  deleteBudget,
  getGoalsData,
  addGoal,
  contributeToGoal,
  deleteGoal,
  getInsightsData,
  getRawData,
  resetToSeed
};
