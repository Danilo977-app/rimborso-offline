const DB_NAME = "rimborso_offline";
const DB_VERSION = 1;

async function openDb() {
  return idb.openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      const store = db.createObjectStore("expenses", { keyPath: "id" });
      store.createIndex("by_month", "month"); // "YYYY-MM"
      store.createIndex("by_date", "date");   // "YYYY-MM-DD"
    }
  });
}

function uuid() {
  return crypto.randomUUID();
}

async function saveExpense(expense) {
  const db = await openDb();
  await db.put("expenses", expense);
}

async function getExpensesByMonth(month) {
  const db = await openDb();
  return db.getAllFromIndex("expenses", "by_month", month);
}

async function deleteExpense(id) {
  const db = await openDb();
  await db.delete("expenses", id);
}
