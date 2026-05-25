import dotenv from "dotenv";
import pkg from "pg";
dotenv.config();
// dotenv.config({ path: "./.env" }); with argument { path: "./.env" }
const { Pool } = pkg;

export const database = new Pool({
	connectionString: process.env.DATABASE_URL,
});

// Catch unexpected errors on idle clients
database.on("error", (err) => {
	console.error("❌ Unexpected error on idle PostgreSQL client:", err);
	process.exit(-1);
});
