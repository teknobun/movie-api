import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { findUserByEmail, createUser } from "../models/userModel.js";

export async function registerUser(req, res, next) {
  try {
    const rawEmail = req.body?.email;
    const password = req.body?.password;

    if (!rawEmail || !password) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Email and password are required"
        }
      });
    }

    const email = String(rawEmail).trim().toLowerCase();

    const existingUser = await findUserByEmail(email);
    if (existingUser) {
      return res.status(409).json({
        error: {
          code: "CONFLICT",
          message: "A user with this email already exists"
        }
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await createUser({ email, passwordHash });

    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

export async function loginUser(req, res, next) {
  try {
    const rawEmail = req.body?.email;
    const password = req.body?.password;

    // 1. Validate required fields
    if (!rawEmail || !password) {
      return res.status(400).json({
        error: {
          code: "VALIDATION_ERROR",
          message: "Email and password are required"
        }
      });
    }

    const email = String(rawEmail).trim().toLowerCase();

    // 2. Find the user in PostgreSQL
    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Invalid email or password"
        }
      });
    }

    // 3. Compare provided password with stored password hash
    const passwordMatches = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatches) {
      return res.status(401).json({
        error: {
          code: "INVALID_CREDENTIALS",
          message: "Invalid email or password"
        }
      });
    }

    // 4. Create a signed JWT with non-sensitive user claims
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || "1h"
      }
    );

    // 5. Return the token to the client
    res.status(200).json({ token });
  } catch (error) {
    next(error);
  }
}