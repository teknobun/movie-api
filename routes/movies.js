import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import { requireRole } from "../middleware/authorize.js";
import validateMovieId from "../middleware/validateMovieId.js";
import validateMovie from "../middleware/validateMovie.js";
import {
  movieCreateSchema,
  movieUpdateSchema
} from "../validation/movieValidation.js";
import {
  listMovies,
  getMovie,
  addMovie,
  putMovie,
  updateMoviePartial,
  removeMovie
} from "../controllers/movieController.js";

const router = Router();

// Public routes
router.get("/", listMovies);
router.get("/:id", validateMovieId, getMovie);

// Logged-in user routes
router.post("/", authenticate, validateMovie(movieCreateSchema), addMovie);
router.put(
  "/:id",
  authenticate,
  validateMovieId,
  validateMovie(movieCreateSchema),
  putMovie
);
router.patch(
  "/:id",
  authenticate,
  validateMovieId,
  validateMovie(movieUpdateSchema),
  updateMoviePartial
);

// Admin-only route
router.delete(
  "/:id",
  authenticate,
  requireRole("admin"),
  validateMovieId,
  removeMovie
);

export default router;