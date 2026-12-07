import jwt from "jsonwebtoken";

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  //Check that Authorization header exists and uses the Bearer scheme
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Missing or invalid Authorization header"
      }
    });
  }

  //Extract the token after "Bearer "
  const token = authHeader.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Missing token"
      }
    });
  }

  try {
    //Verify the token with JWT_SECRET
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    //Attach verified user info to req.user
    req.user = decoded;

    //Proceed to validation / controller
    next();
  } catch (error) {
    return res.status(401).json({
      error: {
        code: "UNAUTHORIZED",
        message: "Invalid or expired token"
      }
    });
  }
}