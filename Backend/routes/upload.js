import express from "express";
import multer from "multer";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import path from "path";
import fs from "fs";
import { authRequired } from "./auth.js";
import { fileURLToPath } from "url";
import { database } from "../config/database.js";

const router = express.Router();

// File path
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, "../uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
	fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Forbidden file extensions filter
const fileFilter = (req, file, cb) => {
	const forbiddenExtensions = [".exe", ".bat", ".cmd", ".sh"];
	const ext = path.extname(file.originalname).toLowerCase();

	if (forbiddenExtensions.includes(ext)) {
		return cb(new Error("Forbidden file extension"), false);
	}
	cb(null, true);
};

// Storage configuration
const storage = multer.diskStorage({
	destination: (req, file, cb) => {
		cb(null, UPLOADS_DIR);
	},
	filename: (_, file, cb) => {
		cb(null, Date.now() + "-" + file.originalname);
	},
});

const upload = multer({
	storage,
	fileFilter,
	limits: { fileSize: 1024 * 1024 * 1024 }, // = 1GB (max file size)
});

// Auth middleware (for uploading, history & deleting)
function auth(req, res, next) {
	const header = req.headers.authorization;

	// No token in header = guest
	if (!header || !header.startsWith("Bearer ")) {
		req.user = null;
		return next();
	}

	// Token in header = verify which user
	try {
		const token = header.split(" ")[1];
		req.user = jwt.verify(token, process.env.JWT_SECRET); // Assigns { id, email }
		next();
	} catch {
		res.status(401).json({ error: "Invalid or expired token" });
	}
}

// Upload a file
router.post("/", auth, (req, res) => {
	upload.single("file")(req, res, async (err) => {
		if (err) return res.status(400).json({ error: err.message });
		if (!req.file) return res.status(400).json({ error: "No file uploaded" });

		const file = req.file;
		let { password, expiresDays, tags } = req.body;

		// Validation : Password (min 6 characters)
		let hashedPassword = null;
		if (password) {
			if (password.length < 6) {
				// Delete stranded file if validation fails
				if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
				return res
					.status(400)
					.json({ error: "Password must be at least 6 characters" });
			}
			hashedPassword = await bcrypt.hash(password, 10);
		}

		// Validation : File expiration (default & max 7 days)
		let days = parseInt(expiresDays) || 7;
		if (days > 7 || days < 1) days = 7;

		const expiresAt = new Date();
		expiresAt.setDate(expiresAt.getDate() + days);

		// Validation : Tags
		let tagsArray = [];
		if (tags) {
			// Only authenticated users can add tags
			if (!req.user) {
				if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
				return res
					.status(403)
					.json({ error: "Anonymous users cannot add tags to files" });
			}

			// Standardise into an array
			const rawTags = Array.isArray(tags) ? tags : [tags];

			const processedTags = rawTags
				.map((t) => t.trim())
				.filter((t) => t.length > 0);

			// Check if any tag > 30-character limit
			const hasOverlongTag = processedTags.some((t) => t.length > 30);
			if (hasOverlongTag) {
				if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
				return res
					.status(400)
					.json({ error: "Tags must be 30 characters or less" });
			}

			// Prevent duplicates
			tagsArray = [...new Set(processedTags)];
		}

		// Unique download token
		const downloadToken = crypto.randomBytes(16).toString("hex");

		try {
			const result = await database.query(
				`INSERT INTO files (filename, original_name, size, user_id, download_token, expires_at, password, tags)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
				RETURNING id, original_name, download_token, expires_at, tags`,
				[
					file.filename,
					file.originalname,
					file.size,
					req.user ? req.user.id : null,
					downloadToken,
					expiresAt,
					hashedPassword,
					tagsArray,
				],
			);

			res.json(result.rows[0]);
		} catch (databaseErr) {
			// Delete file if saving to database fails
			if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
			console.error(databaseErr);
			res.status(500).json({ error: "Database save error" });
		}
	});
});

// Metadata preview before download
router.get("/preview/:token", async (req, res) => {
	const { token } = req.params;

	try {
		// Find the file and check it hasn't expired yet
		const result = await database.query(
			"SELECT original_name, size, expires_at, password, tags FROM files WHERE download_token=$1 AND expires_at > NOW()",
			[token],
		);

		if (result.rows.length === 0) {
			return res
				.status(404)
				.json({ error: "This download link is invalid or has expired" });
		}

		const file = result.rows[0];

		const ext = path.extname(file.original_name).toLowerCase();
		res.json({
			original_name: file.original_name,
			size: file.size,
			expires_at: file.expires_at,
			tags: file.tags,
			file_type: ext || "unknown",
			is_password_protected: file.password ? true : false,
		});
	} catch (databaseErr) {
		console.error(databaseErr);
		res.status(500).json({ error: "Server error retrieving file metadata" });
	}
});

// Download a file
router.get("/download/:token", async (req, res) => {
	const { token } = req.params;
	const filePassword = req.headers["x-file-password"];

	try {
		const result = await database.query(
			"SELECT * FROM files WHERE download_token=$1 AND expires_at > NOW()",
			[token],
		);

		if (result.rows.length === 0) {
			return res.status(404).json({ error: "File not found or expired" });
		}

		const file = result.rows[0];

		// File password verification
		if (file.password) {
			if (!filePassword) {
				return res.status(401).json({ error: "File password required" });
			}

			const isMatch = await bcrypt.compare(filePassword, file.password);
			if (!isMatch) {
				return res.status(403).json({ error: "Invalid file password" });
			}
		}

		const filePath = path.join(UPLOADS_DIR, file.filename);
		res.download(filePath, file.original_name);
	} catch (databaseErr) {
		console.error(databaseErr);
		res.status(500).json({ error: "Server error during download" });
	}
});

// Delete a file
router.delete("/:id", authRequired, async (req, res) => {
	const fileId = req.params.id;

	try {
		const fileCheck = await database.query(
			"SELECT id, filename FROM files WHERE id=$1 AND user_id=$2",
			[fileId, req.user.id],
		);

		if (fileCheck.rows.length === 0) {
			return res.status(404).json({ error: "File not found or unauthorised" });
		}

		const targetFile = fileCheck.rows[0];
		const filePath = path.join(UPLOADS_DIR, targetFile.filename);

		try {
			if (fs.existsSync(filePath)) {
				fs.unlinkSync(filePath);
			}
		} catch (err) {
			console.error("Physical file deletion error:", err);
		}

		await database.query("DELETE FROM files WHERE id=$1", [fileId]);
		res.status(204).send();
	} catch (databaseErr) {
		console.error(databaseErr);
		res.status(500).json({ error: "Server error during deletion" });
	}
});

// History
router.get("/history", authRequired, async (req, res) => {
	try {
		const result = await database.query(
			// Filter out expired links
			`SELECT id, filename, original_name, size, uploaded_at, expires_at
             FROM files 
             WHERE user_id = $1
             ORDER BY uploaded_at DESC`,
			[req.user.id],
		);
		const history = result.rows.map((file) => {
			const isExpired = new Date(file.expires_at) < new Date();
			return {
				...file,
				status: isExpired ? "Expiré" : "Valide",
			};
		});
		res.json(history);
	} catch (databaseErr) {
		console.error(databaseErr);
		res.status(500).json({ error: "Server error fetching history" });
	}
});

// Hourly clean-up routine for expired files
setInterval(async () => {
	console.log("Running automatic cleanup routine...");
	try {
		const expiredFiles = await database.query(
			"SELECT filename FROM files WHERE expires_at < NOW()",
		);

		if (expiredFiles.rows.length === 0) {
			return;
		}

		// If return > 0 : Loop through rows and delete files
		for (const file of expiredFiles.rows) {
			const filePath = path.join(UPLOADS_DIR, file.filename);
			try {
				if (fs.existsSync(filePath)) {
					fs.unlinkSync(filePath);
					console.log(`Deleted expired file: ${file.filename}`);
				}
			} catch (fsErr) {
				console.error(`Error deleting file ${file.filename}:`, fsErr);
			}
		}

		// Delete the metadata records
		await database.query("DELETE FROM files WHERE expires_at < NOW()");
		console.log(
			`Successfully cleared ${expiredFiles.rows.length} expired records.`,
		);
	} catch (cleanUpErr) {
		console.error("Error during automatic cleanup loop:", cleanUpErr);
	}
}, 3600000); // 1h loop timing (1 hour = 3600000 milliseconds)

export default router;
