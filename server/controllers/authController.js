import User from "../models/User.js";
import {
  createPasswordResetToken,
  comparePassword,
  createAuthToken,
  hashPassword,
  sanitizeUser
} from "../utils/auth.js";

const allowedSignupRoles = ["owner"];

const validateSignupBody = ({ name, phone, role, password }) => {
  if (!name || !phone || !role || !password) {
    return "name, phone, role, and password are required";
  }

  if (!allowedSignupRoles.includes(role)) {
    return `signup is only available for: ${allowedSignupRoles.join(", ")}`;
  }

  if (String(password).length < 6) {
    return "password must be at least 6 characters long";
  }

  return null;
};

export const signup = async (req, res) => {
  try {
    const { name, phone, role, password } = req.body;
    const validationError = validateSignupBody({ name, phone, role, password });

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const existingUser = await User.findOne({ phone });

    if (existingUser) {
      return res.status(409).json({
        error: "User with this phone already exists"
      });
    }

    const user = await User.create({
      name,
      phone,
      role,
      password: await hashPassword(password)
    });

    const safeUser = sanitizeUser(user);

    res.status(201).json({
      token: createAuthToken(safeUser),
      user: safeUser
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return res.status(400).json({
        error: "phone and password are required"
      });
    }

    const user = await User.findOne({ phone }).select("+password");

    if (!user) {
      return res.status(401).json({
        error: "Invalid phone or password"
      });
    }

    const passwordMatches = await comparePassword(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({
        error: "Invalid phone or password"
      });
    }

    const safeUser = sanitizeUser(user);

    res.json({
      token: createAuthToken(safeUser),
      user: safeUser
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getCurrentUser = async (req, res) => {
  res.json({
    user: sanitizeUser(req.user)
  });
};

export const forgotPassword = async (req, res) => {
  try {
    const { phone } = req.body;

    if (!phone) {
      return res.status(400).json({
        error: "phone is required"
      });
    }

    const user = await User.findOne({ phone }).select("+resetPasswordToken +resetPasswordExpiresAt");

    // Keep response shape stable so callers don't learn whether a phone exists.
    if (!user) {
      return res.json({
        message: "If an account exists, a password reset token has been generated"
      });
    }

    if (user.role !== "owner") {
      return res.status(403).json({
        error: "Forgot password is currently available for owners only"
      });
    }

    const resetToken = createPasswordResetToken();
    const resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);

    await User.findByIdAndUpdate(
      user._id,
      {
        resetPasswordToken: resetToken,
        resetPasswordExpiresAt
      },
      {
        new: true,
        runValidators: false
      }
    );

    res.json({
      message: "Password reset token generated",
      resetToken
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const resetPassword = async (req, res) => {
  try {
    const { phone, resetToken, newPassword } = req.body;

    if (!phone || !resetToken || !newPassword) {
      return res.status(400).json({
        error: "phone, resetToken, and newPassword are required"
      });
    }

    if (String(newPassword).length < 6) {
      return res.status(400).json({
        error: "newPassword must be at least 6 characters long"
      });
    }

    const user = await User.findOne({ phone }).select(
      "+password +resetPasswordToken +resetPasswordExpiresAt"
    );

    if (!user || user.role !== "owner") {
      return res.status(400).json({
        error: "Invalid password reset request"
      });
    }

    if (
      !user.resetPasswordToken ||
      user.resetPasswordToken !== resetToken ||
      !user.resetPasswordExpiresAt ||
      new Date(user.resetPasswordExpiresAt).getTime() < Date.now()
    ) {
      return res.status(400).json({
        error: "Invalid or expired reset token"
      });
    }

    const updatedUser = await User.findByIdAndUpdate(
      user._id,
      {
        password: await hashPassword(newPassword),
        resetPasswordToken: null,
        resetPasswordExpiresAt: null
      },
      {
        new: true,
        runValidators: true
      }
    );

    const safeUser = sanitizeUser(updatedUser);

    res.json({
      message: "Password reset successfully",
      token: createAuthToken(safeUser),
      user: safeUser
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
