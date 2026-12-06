import { Router } from "express";
import validateMovieId from "../middleware/validateMovieId.js";
import validateMovie from "../middleware/validateMovie.js";
import {
  createOrReplaceMovieSchema,
  patchMovieSchema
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

router.get("/", listMovies);
router.get("/:id", validateMovieId, getMovie);
router.post("/", validateMovie(createOrReplaceMovieSchema), addMovie);
router.put(
  "/:id",
  validateMovieId,
  validateMovie(createOrReplaceMovieSchema),
  putMovie
);
router.patch(
  "/:id",
  validateMovieId,
  validateMovie(patchMovieSchema),
  updateMoviePartial
);
router.delete("/:id", validateMovieId, removeMovie);

export default router;