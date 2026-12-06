export default function validateMovie(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Movie data is invalid",
          details: error.details.map((d) => d.message)
        }
      });
    }

    req.validatedBody = value;
    next();
  };
}