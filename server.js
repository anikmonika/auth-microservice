require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/authdb";
const JWT_SECRET = process.env.JWT_SECRET || "development-secret-change-me";

mongoose.connect(MONGO_URI)
  .then(() => console.log("MongoDB connected"))
  .catch((err) => { console.error("MongoDB connection failed:", err.message); process.exit(1); });

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, trim: true, minlength: 3 },
  password: { type: String, required: true }
}, { timestamps: true });
const User = mongoose.model("User", userSchema);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, "public")));

function authRequired(req, res, next) {
  const token = req.cookies.auth_token;
  if (!token) return res.status(401).json({ message: "Silakan login terlebih dahulu." });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.clearCookie("auth_token");
    return res.status(401).json({ message: "Sesi tidak valid. Silakan login kembali." });
  }
}

app.get("/api/health", (req, res) => res.json({ status: "ok", instance: process.env.INSTANCE_NAME || "app" }));

app.post("/api/register", async (req, res) => {
  try {
    const { username, password, confirmPassword } = req.body;
    if (!username || !password || !confirmPassword)
      return res.status(400).json({ message: "Semua field wajib diisi." });
    if (username.trim().length < 3)
      return res.status(400).json({ message: "Username minimal 3 karakter." });
    if (password.length < 6)
      return res.status(400).json({ message: "Password minimal 6 karakter." });
    if (password !== confirmPassword)
      return res.status(400).json({ message: "Konfirmasi password tidak cocok." });
    const existing = await User.findOne({ username: username.trim() });
    if (existing) return res.status(409).json({ message: "Username sudah digunakan." });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({ username: username.trim(), password: hashedPassword });
    const token = jwt.sign({ id: user._id.toString(), username: user.username }, JWT_SECRET, { expiresIn: "2h" });
    res.cookie("auth_token", token, { httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true", maxAge: 2 * 60 * 60 * 1000 });
    res.status(201).json({ message: "Registrasi berhasil.", username: user.username });
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: "Username sudah digunakan." });
    console.error(err);
    res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
});

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: "Username dan password wajib diisi." });
    const user = await User.findOne({ username: username.trim() });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: "Username atau password salah." });
    const token = jwt.sign({ id: user._id.toString(), username: user.username }, JWT_SECRET, { expiresIn: "2h" });
    res.cookie("auth_token", token, { httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true", maxAge: 2 * 60 * 60 * 1000 });
    res.json({ message: "Login berhasil.", username: user.username });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Terjadi kesalahan pada server." });
  }
});

app.get("/api/me", authRequired, (req, res) => res.json({ username: req.user.username }));
app.post("/api/logout", (req, res) => {
  res.clearCookie("auth_token", { httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true" });
  res.json({ message: "Logout berhasil." });
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));
app.listen(PORT, "0.0.0.0", () => console.log(`App listening on ${PORT}`));
