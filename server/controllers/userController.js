import mongoose from "mongoose";
import User from "../models/User.js";
import { hashPassword, sanitizeUser } from "../utils/auth.js";

const allowedRoles = ["owner", "admin"];

const buildUserPayload = (body) => {
  const payload = {};

  if (body.name !== undefined) {
    payload.name = body.name;
  }

  if (body.phone !== undefined) {
    payload.phone = body.phone;
  }

  if (body.role !== undefined) {
    payload.role = body.role;
  }

  if (body.password !== undefined) {
    payload.password = body.password;
  }

  return payload;
};

const validateUserPayload = (payload, { requireCoreFields = false } = {}) => {
  if (requireCoreFields && (!payload.name || !payload.phone || !payload.role || !payload.password)) {
    return "name, phone, role, and password are required";
  }

  if (payload.name !== undefined && (!String(payload.name).trim())) {
    return "name cannot be empty";
  }

  if (payload.phone !== undefined && (!String(payload.phone).trim())) {
    return "phone cannot be empty";
  }

  if (payload.role !== undefined && !allowedRoles.includes(payload.role)) {
    return `role must be one of: ${allowedRoles.join(", ")}`;
  }

  if (payload.password !== undefined && String(payload.password).length < 6) {
    return "password must be at least 6 characters long";
  }

  return null;
};

export const createUser = async (req, res) => {
  try {
    const payload = buildUserPayload(req.body);
    const validationError = validateUserPayload(payload, {
      requireCoreFields: true
    });

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const existingUser = await User.findOne({ phone: payload.phone });

    if (existingUser) {
      return res.status(409).json({
        error: "User with this phone already exists"
      });
    }

    payload.password = await hashPassword(payload.password);
    const user = await User.create(payload);
    res.status(201).json(sanitizeUser(user));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getUsers = async (req, res) => {
  try {
    const query = {};

    if (req.query.role !== undefined) {
      if (!allowedRoles.includes(req.query.role)) {
        return res.status(400).json({
          error: `role must be one of: ${allowedRoles.join(", ")}`
        });
      }

      query.role = req.query.role;
    }

    const users = await User.find(query).sort({ createdAt: -1 });
    res.json(users.map((user) => sanitizeUser(user)));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid user id" });
    }

    const user = await User.findById(id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(sanitizeUser(user));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid user id" });
    }

    const payload = buildUserPayload(req.body);
    const validationError = validateUserPayload(payload);

    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    if (payload.phone !== undefined) {
      const existingUser = await User.findOne({ phone: payload.phone });

      if (existingUser && String(existingUser._id) !== id) {
        return res.status(409).json({
          error: "User with this phone already exists"
        });
      }
    }

    if (payload.password !== undefined) {
      payload.password = await hashPassword(payload.password);
    }

    const user = await User.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true
    });

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(sanitizeUser(user));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: "Invalid user id" });
    }

    const user = await User.findByIdAndDelete(id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
