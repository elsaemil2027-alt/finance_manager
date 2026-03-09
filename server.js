const express = require("express");
const path = require("path");
const financeService = require("./src/services/financeService");

const app = express();
const DEFAULT_PORT = Number(process.env.PORT) || 8000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function sanitizeNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

app.get("/", async (req, res) => {
  const data = await financeService.getDashboardData();
  res.render("pages/dashboard", {
    page: "dashboard",
    title: "Dashboard",
    data
  });
});

app.get("/transactions", async (req, res) => {
  const data = await financeService.getTransactionsData();
  res.render("pages/transactions", {
    page: "transactions",
    title: "Transactions",
    data
  });
});

app.post("/transactions/add", async (req, res) => {
  await financeService.addTransaction({
    date: req.body.date,
    type: req.body.type,
    category: req.body.category,
    description: req.body.description,
    amount: sanitizeNumber(req.body.amount),
    recurring: req.body.recurring === "on"
  });
  res.redirect("/transactions");
});

app.post("/transactions/:id/delete", async (req, res) => {
  await financeService.deleteTransaction(req.params.id);
  res.redirect("/transactions");
});

app.post("/transactions/:id/duplicate", async (req, res) => {
  await financeService.duplicateTransaction(req.params.id);
  res.redirect("/transactions");
});

app.post("/transactions/:id/toggle-recurring", async (req, res) => {
  await financeService.toggleRecurring(req.params.id);
  res.redirect("/transactions");
});

app.get("/budgets", async (req, res) => {
  const data = await financeService.getBudgetsData();
  res.render("pages/budgets", {
    page: "budgets",
    title: "Budgets",
    data
  });
});

app.post("/budgets/add", async (req, res) => {
  await financeService.upsertBudget({
    category: req.body.category,
    limit: sanitizeNumber(req.body.limit)
  });
  res.redirect("/budgets");
});

app.post("/budgets/:id/delete", async (req, res) => {
  await financeService.deleteBudget(req.params.id);
  res.redirect("/budgets");
});

app.get("/goals", async (req, res) => {
  const data = await financeService.getGoalsData();
  res.render("pages/goals", {
    page: "goals",
    title: "Goals",
    data
  });
});

app.post("/goals/add", async (req, res) => {
  await financeService.addGoal({
    name: req.body.name,
    target: sanitizeNumber(req.body.target),
    current: sanitizeNumber(req.body.current),
    dueDate: req.body.dueDate
  });
  res.redirect("/goals");
});

app.post("/goals/:id/contribute", async (req, res) => {
  await financeService.contributeToGoal(req.params.id, sanitizeNumber(req.body.amount));
  res.redirect("/goals");
});

app.post("/goals/:id/delete", async (req, res) => {
  await financeService.deleteGoal(req.params.id);
  res.redirect("/goals");
});

app.get("/insights", async (req, res) => {
  const data = await financeService.getInsightsData();
  res.render("pages/insights", {
    page: "insights",
    title: "Insights",
    data
  });
});

app.get("/api/export", async (req, res) => {
  const data = await financeService.getRawData();
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Content-Disposition", "attachment; filename=finance-export.json");
  res.send(JSON.stringify(data, null, 2));
});

app.post("/api/seed", async (_req, res) => {
  await financeService.resetToSeed();
  res.redirect("/");
});

function startServer(startPort) {
  const server = app.listen(startPort, () => {
    console.log(`Personal Finance Tracker running on http://localhost:${startPort}`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      const nextPort = startPort + 1;
      console.warn(`Port ${startPort} is already in use. Trying ${nextPort}...`);
      setTimeout(() => startServer(nextPort), 150);
      return;
    }
    console.error("Server failed to start:", err);
    process.exit(1);
  });
}

startServer(DEFAULT_PORT);
