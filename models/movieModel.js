import pool from "../config/db.js";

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

export async function getAllMovies({ director, year, sortBy } = {}) {
  const conditions = [];
  const values = [];

  if (director !== undefined) {
    if (typeof director !== "string" || director.trim().length === 0) {
      const err = new Error("Invalid query parameter");
      err.statusCode = 400;
      err.code = "VALIDATION_ERROR";
      throw err;
    }
    values.push(`%${director.trim()}%`);
    conditions.push(`director ILIKE $${values.length}`);
  }

  if (year !== undefined) {
    const parsedYear = Number(year);
    if (!Number.isInteger(parsedYear)) {
      const err = new Error("Invalid query parameter");
      err.statusCode = 400;
      err.code = "VALIDATION_ERROR";
      throw err;
    }
    values.push(parsedYear);
    conditions.push(`release_year = $${values.length}`);
  }

  let orderByClause = "ORDER BY id";
  if (sortBy !== undefined) {
    const sortColumn = ALLOWED_SORT_COLUMNS[sortBy];
    if (!sortColumn) {
      const err = new Error("Invalid sortBy parameter");
      err.statusCode = 400;
      err.code = "VALIDATION_ERROR";
      throw err;
    }
    orderByClause = `ORDER BY ${sortColumn}`;
  }

  const whereClause =
    conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await pool.query(
    `
      SELECT
        id,
        title,
        director,
        release_year AS year
      FROM movies
      ${whereClause}
      ${orderByClause}
    `,
    values
  );

  return result.rows;
}

export async function getMovieById(id) {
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
    [id]
  );

  return result.rows[0] || null;
}

export async function createMovie({ title, director, year }) {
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
    [title, director, year]
  );

  return result.rows[0];
}

export async function replaceMovie(id, { title, director, year }) {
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
    [title, director, year, id]
  );

  return result.rows[0] || null;
}

export async function patchMovie(id, updates) {
  const setClauses = [];
  const values = [];

  for (const [bodyKey, dbColumn] of Object.entries(ALLOWED_PATCH_FIELDS)) {
    if (updates[bodyKey] !== undefined) {
      values.push(updates[bodyKey]);
      setClauses.push(`${dbColumn} = $${values.length}`);
    }
  }

  if (setClauses.length === 0) {
    return null;
  }

  values.push(id);
  const result = await pool.query(
    `
      UPDATE movies
      SET ${setClauses.join(", ")}
      WHERE id = $${values.length}
      RETURNING
        id,
        title,
        director,
        release_year AS year
    `,
    values
  );

  return result.rows[0] || null;
}

export async function deleteMovie(id) {
  const result = await pool.query(
    `
      DELETE FROM movies
      WHERE id = $1
      RETURNING id
    `,
    [id]
  );

  return result.rowCount > 0;
}