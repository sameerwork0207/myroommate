import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";

const defaultJwtExpiry = "7d";

export const getJwtSecret = () => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing in environment variables");
  }

  return process.env.JWT_SECRET;
};

export const hashPassword = async (password) => bcrypt.hash(password, 10);

export const comparePassword = async (password, hashedPassword) =>
  bcrypt.compare(password, hashedPassword);

export const createAuthToken = (user) =>
  jwt.sign(
    {
      sub: user._id,
      role: user.role
    },
    getJwtSecret(),
    { expiresIn: defaultJwtExpiry }
  );

export const sanitizeUser = (user) => {
  if (!user) {
    return null;
  }

  const plainUser =
    typeof user.toObject === "function" ? user.toObject() : { ...user };

  delete plainUser.password;
  delete plainUser.resetPasswordToken;
  delete plainUser.resetPasswordExpiresAt;
  return plainUser;
};

export const createPasswordResetToken = () => crypto.randomBytes(32).toString("hex");
