const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' })); // Base64 avatar rasmlari uchun sig'im

// SQLite Ma'lumotlar bazasini ulash
const db = new sqlite3.Database('./database.sqlite', (err) => {
  if (err) {
    console.error('Baza bilan ulanishda xatolik:', err.message);
  } else {
    console.log('SQLite ma\'lumotlar bazasiga ulandi.');
  }
});

// Jadval (Table) yaratish
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    dob TEXT,
    level TEXT,
    avatar TEXT,
    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// --- API ENDPOINTLAR ---

// 1. Yangi foydalanuvchini ro'yxatdan o'tkazish yoki yangilash
app.post('/api/users/register', (req, res) => {
  const { name, dob, level, avatar } = req.body;

  if (!name) {
    return res.status(400).json({ success: false, message: "Ism kiritilishi shart!" });
  }

  // Oldin bu ismdagi foydalanuvchi bor-yo'qligini tekshirish
  db.get('SELECT * FROM users WHERE LOWER(name) = LOWER(?)', [name], (err, user) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }

    if (user) {
      // Mavjud foydalanuvchini yangilash
      const updateQuery = `UPDATE users SET dob = ?, level = ?, avatar = ? WHERE id = ?`;
      db.run(updateQuery, [dob, level, avatar, user.id], function (err) {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.json({ success: true, message: "Foydalanuvchi ma'lumotlari yangilandi", userId: user.id });
      });
    } else {
      // Yangi foydalanuvchi qo'shish
      const insertQuery = `INSERT INTO users (name, dob, level, avatar) VALUES (?, ?, ?, ?)`;
      db.run(insertQuery, [name, dob, level, avatar], function (err) {
        if (err) return res.status(500).json({ success: false, error: err.message });
        res.json({ success: true, message: "Foydalanuvchi saqlandi", userId: this.lastID });
      });
    }
  });
});

// 2. Barcha foydalanuvchilarni olish (Admin Panel uchun)
app.get('/api/users', (req, res) => {
  db.all('SELECT id, name, dob, level, avatar, createdAt FROM users ORDER BY id DESC', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ success: false, error: err.message });
    }
    res.json({ success: true, total: rows.length, users: rows });
  });
});

// Serverni ishga tushirish
app.listen(PORT, () => {
  console.log(`Server http://localhost:${PORT} manzilida ishlamoqda`);
});