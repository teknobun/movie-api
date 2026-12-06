import { movieIdSchema } from "../validation/movieValidation.js";

export default function validateMovieId(req, res, next) {
  const { error, value } = movieIdSchema.validate(
    { id: Number(req.params.id) },
    { abortEarly: false, convert: true }
  );

  if (error) {
    return res.status(400).json({
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid movie ID",
        details: error.details.map((d) => d.message)
      }
    });
  }

  req.movieId = value.id;
  next();
}