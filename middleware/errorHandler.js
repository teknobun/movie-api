export default function errorHandler(err, req, res, next) {
  console.error(err);

  const statusCode = err.statusCode || 500;
  const code = err.code || "INTERNAL_SERVER_ERROR";
  const message =
    statusCode === 500 ? "An unexpected error occurred" : err.message;

  res.status(statusCode).json({
    error: {
      code,
      message
    }
  });
}