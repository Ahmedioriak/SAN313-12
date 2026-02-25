import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const db = new Database("accountant.db");
db.pragma('foreign_keys = ON');

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    photo TEXT,
    amount_paid REAL NOT NULL,
    payment_date TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    image TEXT,
    quantity INTEGER NOT NULL,
    purchase_price REAL NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL,
    quantity_sold INTEGER NOT NULL,
    selling_price REAL NOT NULL,
    sale_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES inventory(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    expense_date DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // --- API Routes ---

  // Members
  app.get("/api/members", (req, res) => {
    const members = db.prepare("SELECT * FROM members").all();
    res.json(members);
  });

  app.post("/api/members", (req, res) => {
    const { name, photo, amount_paid, payment_date } = req.body;
    const info = db.prepare("INSERT INTO members (name, photo, amount_paid, payment_date) VALUES (?, ?, ?, ?)").run(name, photo, amount_paid, payment_date);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/members/:id", (req, res) => {
    db.prepare("DELETE FROM members WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.patch("/api/members/:id", (req, res) => {
    const { amount_paid } = req.body;
    db.prepare("UPDATE members SET amount_paid = ? WHERE id = ?").run(amount_paid, req.params.id);
    res.json({ success: true });
  });

  // Inventory
  app.get("/api/inventory", (req, res) => {
    const items = db.prepare("SELECT * FROM inventory").all();
    res.json(items);
  });

  app.post("/api/inventory", (req, res) => {
    const { name, image, quantity, purchase_price } = req.body;
    const info = db.prepare("INSERT INTO inventory (name, image, quantity, purchase_price) VALUES (?, ?, ?, ?)").run(name, image, quantity, purchase_price);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/inventory/:id", (req, res) => {
    db.prepare("DELETE FROM inventory WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.patch("/api/inventory/:id", (req, res) => {
    const { name, quantity, purchase_price, image } = req.body;
    if (image !== undefined) {
      db.prepare("UPDATE inventory SET image = ? WHERE id = ?").run(image, req.params.id);
    } else {
      db.prepare("UPDATE inventory SET name = ?, quantity = ?, purchase_price = ? WHERE id = ?")
        .run(name, quantity, purchase_price, req.params.id);
    }
    res.json({ success: true });
  });

  // Sales
  app.get("/api/sales", (req, res) => {
    const sales = db.prepare(`
      SELECT sales.*, inventory.name as product_name, inventory.purchase_price 
      FROM sales 
      JOIN inventory ON sales.product_id = inventory.id
      ORDER BY sale_date DESC
    `).all();
    res.json(sales);
  });

  app.post("/api/sales", (req, res) => {
    const { product_id, quantity_sold, selling_price } = req.body;
    
    // Check stock
    const product = db.prepare("SELECT quantity FROM inventory WHERE id = ?").get(product_id) as any;
    if (!product || product.quantity < quantity_sold) {
      return res.status(400).json({ error: "Insufficient stock" });
    }

    const transaction = db.transaction(() => {
      db.prepare("INSERT INTO sales (product_id, quantity_sold, selling_price) VALUES (?, ?, ?)").run(product_id, quantity_sold, selling_price);
      db.prepare("UPDATE inventory SET quantity = quantity - ? WHERE id = ?").run(quantity_sold, product_id);
    });

    transaction();
    res.json({ success: true });
  });

  app.patch("/api/sales/:id", (req, res) => {
    const { quantity_sold, selling_price } = req.body;
    const saleId = req.params.id;

    const oldSale = db.prepare("SELECT * FROM sales WHERE id = ?").get(saleId) as any;
    if (!oldSale) return res.status(404).json({ error: "Sale not found" });

    const diff = quantity_sold - oldSale.quantity_sold;
    
    // Check stock if we are increasing the sold quantity
    if (diff > 0) {
      const product = db.prepare("SELECT quantity FROM inventory WHERE id = ?").get(oldSale.product_id) as any;
      if (product.quantity < diff) {
        return res.status(400).json({ error: "Insufficient stock" });
      }
    }

    const transaction = db.transaction(() => {
      db.prepare("UPDATE inventory SET quantity = quantity - ? WHERE id = ?").run(diff, oldSale.product_id);
      db.prepare("UPDATE sales SET quantity_sold = ?, selling_price = ? WHERE id = ?").run(quantity_sold, selling_price, saleId);
    });

    transaction();
    res.json({ success: true });
  });

  app.delete("/api/sales/:id", (req, res) => {
    const saleId = req.params.id;
    
    // Get sale details to restore inventory
    const sale = db.prepare("SELECT product_id, quantity_sold FROM sales WHERE id = ?").get(saleId) as any;
    
    if (sale) {
      const transaction = db.transaction(() => {
        db.prepare("UPDATE inventory SET quantity = quantity + ? WHERE id = ?").run(sale.quantity_sold, sale.product_id);
        db.prepare("DELETE FROM sales WHERE id = ?").run(saleId);
      });
      transaction();
    }
    
    res.json({ success: true });
  });

  // Expenses
  app.get("/api/expenses", (req, res) => {
    const expenses = db.prepare("SELECT * FROM expenses ORDER BY expense_date DESC").all();
    res.json(expenses);
  });

  app.post("/api/expenses", (req, res) => {
    const { description, amount } = req.body;
    const info = db.prepare("INSERT INTO expenses (description, amount) VALUES (?, ?)").run(description, amount);
    res.json({ id: info.lastInsertRowid });
  });

  app.delete("/api/expenses/:id", (req, res) => {
    db.prepare("DELETE FROM expenses WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  // Auth
  app.post("/api/login", (req, res) => {
    const { password } = req.body;
    // Hardcoded PIN as requested by user
    if (password === "38076052") {
      res.json({ success: true, token: "fake-jwt-token-for-demo" });
    } else {
      res.status(401).json({ error: "كلمة المرور غير صحيحة" });
    }
  });

  // Dashboard Stats
  app.get("/api/stats", (req, res) => {
    const totalCapital = db.prepare("SELECT SUM(amount_paid) as total FROM members").get() as any;
    const inventoryValue = db.prepare("SELECT SUM(quantity * purchase_price) as total FROM inventory").get() as any;
    const totalSales = db.prepare("SELECT SUM(quantity_sold * selling_price) as total FROM sales").get() as any;
    const totalCostOfGoodsSold = db.prepare(`
      SELECT SUM(sales.quantity_sold * inventory.purchase_price) as total 
      FROM sales 
      JOIN inventory ON sales.product_id = inventory.id
    `).get() as any;
    const totalExpenses = db.prepare("SELECT SUM(amount) as total FROM expenses").get() as any;

    const capital = totalCapital.total || 0;
    const invVal = inventoryValue.total || 0;
    const salesVal = totalSales.total || 0;
    const cogs = totalCostOfGoodsSold.total || 0;
    const expensesVal = totalExpenses.total || 0;
    
    // Bank Balance = Capital - invVal - cogs + salesVal - expensesVal
    const bankBalance = capital - invVal - cogs + salesVal - expensesVal;
    const totalProfit = salesVal - cogs;

    res.json({
      totalCapital: capital,
      bankBalance,
      inventoryValue: invVal,
      totalProfit,
      totalExpenses: expensesVal
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
