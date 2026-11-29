const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const prisma = require("../lib/prisma");

const router = express.Router();

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Create a new account
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, email, password]
 *             properties:
 *               username:
 *                 type: string
 *                 example: sergiu
 *               email:
 *                 type: string
 *                 example: sergiu@example.com
 *               password:
 *                 type: string
 *                 example: secret123
 *     responses:
 *       201:
 *         description: Account created
 *       400:
 *         description: Invalid data
 *       409:
 *         description: Username or email already used
 */
router.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body || {};

    if (typeof username !== "string" || username.trim().length < 3) {
      return res.status(400).json({ error: "Username must have at least 3 characters" });
    }
    if (typeof email !== "string" || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: "Enter a valid email" });
    }
    if (typeof password !== "string" || password.length < 6) {
      return res.status(400).json({ error: "Password must have at least 6 characters" });
    }

    const normalizedUsername = username.trim();
    const normalizedEmail = email.trim();
    const existing = await prisma.user.findFirst({
      where: { OR: [{ username: normalizedUsername }, { email: normalizedEmail }] },
    });
    if (existing) {
      return res.status(409).json({ error: "Username or email is already used" });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { username: normalizedUsername, email: normalizedEmail, passwordHash },
    });

    res.status(201).json({
      message: "Account created",
      user: { id: user.id, username: user.username, email: user.email, role: user.role },
    });
  } catch (error) {
    if (error && error.code === "P2002") {
      return res.status(409).json({ error: "Username or email is already used" });
    }
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Log in with username or email and password
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [identifier, password]
 *             properties:
 *               identifier:
 *                 type: string
 *                 description: Username or email
 *                 example: sergiu
 *               password:
 *                 type: string
 *                 example: secret123
 *     responses:
 *       200:
 *         description: Logged in, returns a token
 *       401:
 *         description: Wrong username/email or password
 */
router.post("/login", async (req, res) => {
  try {
    const { identifier, password } = req.body || {};

    if (
      typeof identifier !== "string" ||
      !identifier.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({ error: "Enter your username/email and password" });
    }
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured");
      return res.status(500).json({ error: "Server error" });
    }

    const normalizedIdentifier = identifier.trim();
    const user = await prisma.user.findFirst({
      where: { OR: [{ username: normalizedIdentifier }, { email: normalizedIdentifier }] },
    });

    const passwordOk = user && (await bcrypt.compare(password, user.passwordHash));
    if (!passwordOk) {
      return res.status(401).json({ error: "Wrong username/email or password" });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: { id: user.id, username: user.username, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
