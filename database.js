require('dotenv').config();
const sqlite3 = require('sqlite3').verbose();
const DB_SOURCE = process.env.DB_SOURCE || "movies.db";

// Membuat koneksi ke database SQLite tunggal
const db = new sqlite3.Database(DB_SOURCE, (err) => {
  if (err) {
    console.error("Error saat koneksi ke database:", err.message);
    throw err;
  }
  console.log(`Berhasil terhubung ke database: ${DB_SOURCE}`);

  // Membuat tabel users (untuk autentikasi)
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL
  )`, (err) => {
    if (err) console.error("Gagal membuat tabel users:", err.message);
  });

  // Membuat tabel movies
  db.run(`CREATE TABLE IF NOT EXISTS movies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    director TEXT NOT NULL,
    year INTEGER NOT NULL
  )`, (err) => {
    if (!err) {
      console.log("Tabel 'movies' siap digunakan.");
      const insert = 'INSERT INTO movies (title, director, year) VALUES (?,?,?)';
      db.run(insert, ["The Lord of the Rings", "Peter Jackson", 2001]);
      db.run(insert, ["The Avengers", "Joss Whedon", 2012]);
    }
  });

  // Membuat tabel directors
  db.run(`CREATE TABLE IF NOT EXISTS directors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    birthYear INTEGER NOT NULL
  )`, (err) => {
    if (!err) {
      console.log("Tabel 'directors' siap digunakan.");
      const insert = 'INSERT INTO directors (name, birthYear) VALUES (?,?)';
      db.run(insert, ["Rizky Bintang Putra", 2006]);
      db.run(insert, ["Mima Hayatun Nikma", 1981]);
      db.run(insert, ["Ferry Prayitno", 1981]);
    }
  });
});

// Ekspor dua variabel supaya tetap sama dengan di server.js
module.exports = {
  dbMovies: db,
  dbDirectors: db
};
