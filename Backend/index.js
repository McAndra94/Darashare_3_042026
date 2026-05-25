import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.js";
import uploadRoutes from "./routes/upload.js";
import dotenv from "dotenv";
dotenv.config({ path: "./.env" });

const app = express();
app.use(cors());
app.use(express.json()); // For reading req.body
app.use("/uploads", express.static("uploads"));

// API endpoints
app.use("/api/auth", authRoutes);
app.use("/api/upload", uploadRoutes);

app.get("/ping", (req, res) => {
	res.json({ message: "pong" });
});

app.listen(3000, () => {
	console.log("Backend running on http://localhost:3000");
});
