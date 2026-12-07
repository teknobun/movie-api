import "dotenv/config";
import express from "express";
import morgan from "morgan";
import pool from "./config/db.js";
import moviesRouter from "./routes/movies.js";
import authRoutes from "./routes/auth.js";
import notFoundHandler from "./middleware/notFoundHandler.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();
const PORT = Number(process.env.PORT) || 3001;

app.use(express.json());
app.use(morgan("dev"));

app.get("/health/database", async (req, res, next) => {
  try {
    const result = await pool.query("SELECT NOW() AS database_time");
    res.json({
      status: "ok",
      databaseTime: result.rows[0].database_time
    });
  } catch (error) {
    next(error);
  }
});

app.use("/movies", moviesRouter);
app.use("/auth", authRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});