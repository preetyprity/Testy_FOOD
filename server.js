const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bcrypt = require("bcrypt");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));


// ✅ MySQL Connection
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'pritomprity',
  database: 'food_db',
  port: 3306
});

db.connect((err) => {
  if (err) {
    console.log("❌ Database connection failed:", err);
  } else {
    console.log("✅ Connected to MySQL");
  }
});


// ✅ Test Route
app.get('/', (req, res) => {
  res.send("👨‍💻 Server is running 🔥");
});


// ✅ PLACE ORDER API (VAT FIXED VERSION)
app.post('/place-order', (req, res) => {
  console.log("🎯 POST /place-order called!");
  console.log("📌 Body:", req.body);

  const { items, payment_method } = req.body;

  if (!items || items.length === 0) {
    return res.status(400).send("⚠️ Cart empty or no items!");
  }

  if (!payment_method) {
    return res.status(400).send("⚠️ Payment method required!");
  }

  // 🔹 Calculate total safely
  let total = 0;

  items.forEach(item => {
    const price = Number(item.price) || 0;
    const quantity = Number(item.quantity) || 1;
    total += price * quantity;
  });

  // 🔹 VAT Calculation (5%)
  const vatRate = 0.05;

  const vatAmount = Number((total * vatRate).toFixed(2));
  const totalWithVat = Number((total + vatAmount).toFixed(2));

  console.log("Subtotal:", total);
  console.log("VAT (5%):", vatAmount);
  console.log("Total With VAT:", totalWithVat);

  // 🔹 Insert Order
  const query = `
    INSERT INTO orders (items, payment_method, total_amount)
    VALUES (?, ?, ?)
  `;

  db.query(
    query,
    [JSON.stringify(items), payment_method, totalWithVat],
    (err, result) => {
      if (err) {
        console.log("❌ Database Insert Error:", err);
        return res.status(500).send("Database error");
      }

      console.log("✅ Order saved with ID:", result.insertId);

      res.json({
        message: "🎉 Order saved successfully!",
        subtotal: total,
        vat: vatAmount,
        total: totalWithVat
      });
    }
  );
});


// ✅ Signup API
app.post("/signup", async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ error: "All fields required" });

  db.query("SELECT * FROM users WHERE email = ?", [email], async (err, results) => {
    if (err) return res.status(500).json({ error: "DB error" });

    if (results.length > 0)
      return res.status(400).json({ error: "Email already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);

    db.query(
      "INSERT INTO users (name,email,password) VALUES (?,?,?)",
      [name, email, hashedPassword],
      (err) => {
        if (err) return res.status(500).json({ error: "DB insert error" });

        return res.json({ message: "Signup successful" });
      }
    );
  });
});


// ✅ Login API
app.post("/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ error: "Email and password required" });

  const sql = "SELECT * FROM users WHERE email = ?";

  db.query(sql, [email], async (err, results) => {
    if (err) return res.status(500).json({ error: "Database error" });

    if (results.length === 0)
      return res.status(401).json({ error: "User not found" });

    const user = results[0];

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch)
      return res.status(401).json({ error: "Password wrong" });

    return res.json({
      message: "Login successful",
      user: { id: user.id, name: user.name, email: user.email }
    });
  });
});






// ✅ Save Message API
app.post("/save-message", (req, res) => {
  const { full_name, email, subject, message } = req.body;

  if (!full_name || !email || !subject || !message) {
    return res.status(400).json({ message: "All fields required" });
  }

  const sql = `
    INSERT INTO messages (full_name, email, subject, message)
    VALUES (?, ?, ?, ?)
  `;

  db.query(sql, [full_name, email, subject, message], (err) => {
    if (err) {
      console.log("DB Error:", err);
      return res.status(500).json({ message: "Database error" });
    }

    res.json({ message: "Message saved successfully!" });
  });
});






// ✅ Start Server
app.listen(5000, () => {
  console.log("🚀 Server running on http://localhost:5000");
});