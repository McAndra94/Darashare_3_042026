import express from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { database } from "../config/database.js";

const router = express.Router();

// Helper : validates email format
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// Registration
router.post("/register", async (req, res) => {
	const { email, password } = req.body;

	// Check if fields are filled
	if (!email || !password) {
		return res.status(400).json({ error: "Email and password are required" });
	}

	const normalisedEmail = email.toLowerCase().trim();
	if (!isValidEmail(normalisedEmail)) {
		return res.status(400).json({ error: "Invalid email format" });
	}

	// Validation : Password (min 6 characters)
	if (password.length < 6) {
		return res
			.status(400)
			.json({ error: "Password must be at least 6 characters" });
	}

	try {
		const exists = await database.query("SELECT * FROM users WHERE email=$1", [
			normalisedEmail,
		]);
		if (exists.rows.length > 0) {
			return res.status(400).json({ error: "Email already used" });
		}

		const hashed = await bcrypt.hash(password, 10);

		await database.query(
			"INSERT INTO users (email, password) VALUES ($1, $2)",
			[normalisedEmail, hashed],
		);

		res.json({ message: "User created" });
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: "Server error during registration" });
	}
});

// Login
router.post("/login", async (req, res) => {
	const { email, password } = req.body;

	if (!email || !password) {
		return res.status(400).json({ error: "Email and password are required" });
	}

	const normalisedEmail = email.toLowerCase().trim();

	if (!isValidEmail(normalisedEmail)) {
		return res.status(400).json({ error: "Invalid email format" });
	}
	try {
		const result = await database.query("SELECT * FROM users WHERE email=$1", [
			normalisedEmail,
		]);
		const user = result.rows[0];

		if (!user)
			return res.status(400).json({ error: "User not found / Wrong email" });

		const cleanPassword = password.trim();
		const match = await bcrypt.compare(cleanPassword, user.password);
		if (!match) return res.status(400).json({ error: "Wrong password" });

		// Create a JWT token upon login
		const token = jwt.sign(
			{ id: user.id, email: user.email },
			process.env.JWT_SECRET,
			{ expiresIn: "1h" },
		);

		res.json({ token });
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: "Server error during login" });
	}
});

router.get("/me", authRequired, async (req, res) => {
	try {
		const result = await database.query(
			"SELECT id, email FROM users WHERE id=$1",
			[req.user.id],
		);

		if (result.rows.length === 0)
			return res.status(404).json({ error: "User not found" });

		res.json(result.rows[0]);
	} catch (err) {
		console.error(err);
		res.status(500).json({ error: "Server error fetching user profile" });
	}
});

// JWT middleware
export function authRequired(req, res, next) {
	const header = req.headers.authorization;
	if (!header) return res.status(404).json({ error: "Missing token" });

	const token = header.split(" ")[1];
	try {
		const decoded = jwt.verify(token, process.env.JWT_SECRET);
		req.user = decoded; // { id, email }
		next();
	} catch (err) {
		return res.status(401).json({ error: "Invalid token" });
	}
}

export default router;
