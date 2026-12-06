import {
  getAllMovies,
  getMovieById,
  createMovie,
  replaceMovie,
  patchMovie,
  deleteMovie
} from "../models/movieModel.js";

export async function listMovies(req, res, next) {
  try {
    const movies = await getAllMovies(req.query);
    res.status(200).json(movies);
  } catch (error) {
    next(error);
  }
}

export async function getMovie(req, res, next) {
  try {
    const movie = await getMovieById(req.movieId);
    if (!movie) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: `Movie with id ${req.movieId} not found`
        }
      });
    }
    res.status(200).json(movie);
  } catch (error) {
    next(error);
  }
}

export async function addMovie(req, res, next) {
  try {
    const created = await createMovie(req.validatedBody);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

export async function putMovie(req, res, next) {
  try {
    const updated = await replaceMovie(req.movieId, req.validatedBody);
    if (!updated) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: `Movie with id ${req.movieId} not found`
        }
      });
    }
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

export async function updateMoviePartial(req, res, next) {
  try {
    const updated = await patchMovie(req.movieId, req.validatedBody);
    if (!updated) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: `Movie with id ${req.movieId} not found`
        }
      });
    }
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

export async function removeMovie(req, res, next) {
  try {
    const deleted = await deleteMovie(req.movieId);
    if (!deleted) {
      return res.status(404).json({
        error: {
          code: "NOT_FOUND",
          message: `Movie with id ${req.movieId} not found`
        }
      });
    }
    res.status(204).send();
  } catch (error) {
    next(error);
  }
}