require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { dbMovies, dbDirectors } = require('./database');
const authenticateToken = require('./middleware/authMiddleware'); // tambahkan ini
const app = express();
const port = process.env.PORT || 3100;
app.use(cors());
app.use(express.json());
const JWT_SECRET = process.env.JWT_SECRET;

app.get('/directors', (req, res) => {
    const sql = "SELECT * FROM directors ORDER BY id ASC";
    dbDirectors.all(sql, [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.get('/directors/:id', (req, res) => {
    const sql = "SELECT * FROM directors WHERE id = ?";
    const id = Number(req.params.id);
    dbDirectors.get(sql, [id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (row) res.json(row);
        else res.status(404).json({ error: 'Sutradara tidak ditemukan' });
    });
});

app.post('/directors', (req, res) => {
    const { name, birthYear } = req.body;
    if (!name || !birthYear)
        return res.status(400).json({ error: 'name dan birthYear wajib diisi' });

    const sql = 'INSERT INTO directors (name, birthYear) VALUES (?, ?)';
    dbDirectors.run(sql, [name, birthYear], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, name, birthYear });
    });
});

app.put('/directors/:id', (req, res) => {
    const { name, birthYear } = req.body;
    const id = Number(req.params.id);
    if (!name || !birthYear)
        return res.status(400).json({ error: 'name dan birthYear wajib diisi' });

    const sql = 'UPDATE directors SET name = ?, birthYear = ? WHERE id = ?';
    dbDirectors.run(sql, [name, birthYear, id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0)
            return res.status(404).json({ error: 'Sutradara tidak ditemukan' });
        res.json({ id, name, birthYear });
    });
});

app.delete('/directors/:id', (req, res) => {
    const sql = 'DELETE FROM directors WHERE id = ?';
    const id = Number(req.params.id);
    dbDirectors.run(sql, id, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0)
            return res.status(404).json({ error: 'Sutradara tidak ditemukan' });
        res.status(204).send();
    });
});

// === AUTH: Register & Login ===

// Register
app.post('/auth/register', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password || password.length < 6) {
        return res.status(400).json({ error: 'Username dan password (min 6 char) harus diisi' });
    }

    const lower = username.toLowerCase();
    bcrypt.hash(password, 10, (err, hashedPassword) => {
        if (err) {
            console.error("Error hashing:", err);
            return res.status(500).json({ error: 'Gagal memproses pendaftaran' });
        }

        const sql = 'INSERT INTO users (username, password) VALUES (?, ?)';
        const params = [lower, hashedPassword];
        dbDirectors.run(sql, params, function(err) {
            if (err) {
                if (err.message && err.message.includes('UNIQUE')) {
                    return res.status(409).json({ error: 'Username sudah digunakan' });
                }
                console.error("Error inserting user:", err);
                return res.status(500).json({ error: 'Gagal menyimpan pengguna' });
            }
            res.status(201).json({ message: 'Registrasi berhasil', userId: this.lastID });
        });
    });
});

// Login
app.post('/auth/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) {
        return res.status(400).json({ error: 'Username dan password harus diisi' });
    }

    const sql = "SELECT * FROM users WHERE username = ?";
    dbDirectors.get(sql, [username.toLowerCase()], (err, user) => {
        if (err || !user) {
            return res.status(401).json({ error: 'Kredensial tidak valid' });
        }

        bcrypt.compare(password, user.password, (err, isMatch) => {
            if (err || !isMatch) {
                return res.status(401).json({ error: 'Kredensial tidak valid' });
            }

            const payload = { user: { id: user.id, username: user.username } };
            jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' }, (err, token) => {
                if (err) {
                    console.error("Error signing token:", err);
                    return res.status(500).json({ error: 'Gagal membuat token' });
                }
                res.json({ message: 'Login berhasil', token });
            });
        });
    });
});

// === CRUD untuk Movies dengan autentikasi ===
app.post('/movies', authenticateToken, (req, res) => {
    const { title, director, year } = req.body;
    if (!title || !director || !year)
        return res.status(400).json({ error: 'title, director, dan year wajib diisi' });

    const sql = 'INSERT INTO movies (title, director, year) VALUES (?, ?, ?)';
    dbMovies.run(sql, [title, director, year], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.status(201).json({ id: this.lastID, title, director, year });
    });
});

// PUT (ubah movie) - butuh token
app.put('/movies/:id', authenticateToken, (req, res) => {
    const { title, director, year } = req.body;
    const id = Number(req.params.id);
    if (!title || !director || !year)
        return res.status(400).json({ error: 'title, director, dan year wajib diisi' });

    const sql = 'UPDATE movies SET title = ?, director = ?, year = ? WHERE id = ?';
    dbMovies.run(sql, [title, director, year, id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0)
            return res.status(404).json({ error: 'Film tidak ditemukan' });
        res.json({ id, title, director, year });
    });
});

// DELETE (hapus movie) - butuh token
app.delete('/movies/:id', authenticateToken, (req, res) => {
    const sql = 'DELETE FROM movies WHERE id = ?';
    const id = Number(req.params.id);
    dbMovies.run(sql, id, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        if (this.changes === 0)
            return res.status(404).json({ error: 'Film tidak ditemukan' });
        res.status(204).send();
    });
});

app.listen(port, () => {
    console.log(`Server berjalan di http://localhost:${port}`);
});