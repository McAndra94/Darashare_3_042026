const FileModel = require("../models/File");
const bcrypt = require("bcrypt");

exports.uploadFile = async (req, res) => {
	try {
		if (!req.file) {
			return res.status(400).json({ error: "No file uploaded" });
		}

		const { duration, password } = req.body;

		/* Calculate expiration date based on duration choice */
		const fileDuration = parseInt(duration) || 7;
		const expiresAt = new Date();
		expiresAt.setDate(expiresAt.getDate() + fileDuration);

		let hashedPassword = null;
		if (password && password.trim() !== "") {
			const salt = await bcrypt.genSalt(10);
			hashedPassword = await bcrypt.hash(password, salt);
		}

		const newFile = await FileModel.create({
			filename: req.file.filename,
			originalName: req.file.originalname,
			fileSize: req.file.size,
			expiresAt: expiresAt,
			password: hashedPassword,
			userId: req.user ? req.user.id : null,
		});

		res.status(201).json({
			message: "File uploaded successfully",
			downloadUrl: `http://localhost:3000/download/${newFile.id}`,
		});
	} catch (error) {
		res.status(500).json({ error: "Server error during upload processing" });
	}
};
