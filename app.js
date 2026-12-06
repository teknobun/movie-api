require("dotenv").config();

const express = require("express");
const morgan = require("morgan");
const pool = require("./db");
const app = express();

app.use(express.json());
app.use(morgan("dev"));

const ALLOWED_SORT_COLUMNS = {
  id: "id",
  year: "release_year",
  title: "title"
};

const ALLOWED_PATCH_FIELDS = {
  title: "title",
  director: "director",
  year: "release_year"
};

function parseMovieId(rawId) {
  if (!/^\d+$/.test(rawId)) {
    return null;
  }
  const parsed = Number(rawId);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function validateMovie(body, partial = false) {
  const errors = [];
  const maximumYear = new Date().getFullYear() + 5;

  if (!partial && body.title === undefined) {
    errors.push("title is required");
  }
  if (
    body.title !== undefined &&
    (typeof body.title !== "string" || body.title.trim().length === 0)
  ) {
    errors.push("title must be a non-empty string");
  }

  if (!partial && body.director === undefined) {
    errors.push("director is required");
  }
  if (
    body.director !== undefined &&
    (typeof body.director !== "string" || body.director.trim().length === 0)
  ) {
    errors.push("director must be a non-empty string");
  }

  if (!partial && body.year === undefined) {
    errors.push("year is required");
  }
  if (
    body.year !== undefined &&
    (
      !Number.isInteger(body.year) ||
      body.year < 1888 ||
      body.year > maximumYear
    )
  ) {
    errors.push("year must be a valid integer");
  }

  return errors;
}

// --- ROUTES ---

app.get("/health/database", async (req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT NOW() AS database_time"
    );

    res.json({
      status: "ok",
      databaseTime: result.rows[0].database_time
    });
  } catch (error) {
    next(error);
  }
});

// 5.1 GET all movies (with director/year filtering and allow-listed sortBy)
app.get("/movies", async (req, res, next) => {
  try {
    const { director, year, sortBy } = req.query;
    const conditions = [];
    const values = [];

    if (director !== undefined) {
      if (typeof director !== "string" || director.trim().length === 0) {
        return res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid query parameter",
            details: ["director must be a non-empty string"]
          }
        });
      }
      values.push(`%${director.trim()}%`);
      conditions.push(`director ILIKE $${values.length}`);
    }

    if (year !== undefined) {
      const parsedYear = Number(year);
      if (!Number.isInteger(parsedYear)) {
        return res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid query parameter",
            details: ["year must be a valid integer"]
          }
        });
      }
      values.push(parsedYear);
      conditions.push(`release_year = $${values.length}`);
    }

    let orderByClause = "ORDER BY id";
    if (sortBy !== undefined) {
      const sortColumn = ALLOWED_SORT_COLUMNS[sortBy];
      if (!sortColumn) {
        return res.status(400).json({
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid sortBy parameter",
            details: ["Supported sortBy values are 'id', 'year', and 'title'"]
          }
        });
      }
      orderByClause = `ORDER BY ${sortColumn}`;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const queryText = `
      SELECT
        id,
        title,
        director,
        release_year AS year
      FROM movies
      ${whereClause}
      ${orderByClause}
    `;

    const result = await pool.query(queryText, values);
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

// 5.2 GET single movie by ID
app.get("/movies/:id", async (req, res, next) => {
  try {
    const movieId = parseMovieId(req.params.id);
    if (!movieId) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid movie ID",
          details: ["id must be a positive integer"]
        }
      });
    }

    const result = await pool.query(
      `
        SELECT
          id,
          title,
          director,
          release_year AS year
        FROM movies
        WHERE id = $1
      `,
      [movieId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          code: "MOVIE_NOT_FOUND",
          message: "Movie not found"
        }
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// 5.3 POST new movie
app.post("/movies", async (req, res, next) => {
  try {
    const errors = validateMovie(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Movie data is invalid",
          details: errors
        }
      });
    }

    const { title, director, year } = req.body;
    const result = await pool.query(
      `
        INSERT INTO movies (
          title,
          director,
          release_year
        )
        VALUES ($1, $2, $3)
        RETURNING
          id,
          title,
          director,
          release_year AS year
      `,
      [title.trim(), director.trim(), year]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// 5.4 PUT replace movie
app.put("/movies/:id", async (req, res, next) => {
  try {
    const movieId = parseMovieId(req.params.id);
    if (!movieId) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid movie ID",
          details: ["id must be a positive integer"]
        }
      });
    }

    const errors = validateMovie(req.body, false);
    if (errors.length > 0) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Movie data is invalid",
          details: errors
        }
      });
    }

    const { title, director, year } = req.body;
    const result = await pool.query(
      `
        UPDATE movies
        SET
          title = $1,
          director = $2,
          release_year = $3
        WHERE id = $4
        RETURNING
          id,
          title,
          director,
          release_year AS year
      `,
      [title.trim(), director.trim(), year, movieId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          code: "MOVIE_NOT_FOUND",
          message: "Movie not found"
        }
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// 5.5 PATCH partial update movie
app.patch("/movies/:id", async (req, res, next) => {
  try {
    const movieId = parseMovieId(req.params.id);
    if (!movieId) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid movie ID",
          details: ["id must be a positive integer"]
        }
      });
    }

    const errors = validateMovie(req.body, true);
    if (errors.length > 0) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Movie data is invalid",
          details: errors
        }
      });
    }

    const setClauses = [];
    const values = [];

    for (const [bodyKey, dbColumn] of Object.entries(ALLOWED_PATCH_FIELDS)) {
      if (req.body[bodyKey] !== undefined) {
        const value = typeof req.body[bodyKey] === "string"
          ? req.body[bodyKey].trim()
          : req.body[bodyKey];
        values.push(value);
        setClauses.push(`${dbColumn} = $${values.length}`);
      }
    }

    if (setClauses.length === 0) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Request body must contain at least one updatable field",
          details: ["Provide at least one of: title, director, year"]
        }
      });
    }

    values.push(movieId);
    const queryText = `
      UPDATE movies
      SET ${setClauses.join(", ")}
      WHERE id = $${values.length}
      RETURNING
        id,
        title,
        director,
        release_year AS year
    `;

    const result = await pool.query(queryText, values);
    if (result.rows.length === 0) {
      return res.status(404).json({
        error: {
          code: "MOVIE_NOT_FOUND",
          message: "Movie not found"
        }
      });
    }

    res.json(result.rows[0]);
  } catch (error) {
    next(error);
  }
});

// 5.6 DELETE movie
app.delete("/movies/:id", async (req, res, next) => {
  try {
    const movieId = parseMovieId(req.params.id);
    if (!movieId) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid movie ID",
          details: ["id must be a positive integer"]
        }
      });
    }

    const result = await pool.query(
      `
        DELETE FROM movies
        WHERE id = $1
        RETURNING id
      `,
      [movieId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        error: {
          code: "MOVIE_NOT_FOUND",
          message: "Movie not found"
        }
      });
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

// Unknown route handling middleware
app.use((req, res) => {
  res.status(404).json({
    error: {
      code: "ROUTE_NOT_FOUND",
      message: "The requested route does not exist"
    }
  });
});

// 5.7 Centralized error handling middleware
app.use((err, req, res, next) => {
  console.error(err);

  res.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected server error occurred"
    }
  });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});