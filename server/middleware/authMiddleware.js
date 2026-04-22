import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Listing from "../models/Listing.js";
import { getJwtSecret, sanitizeUser } from "../utils/auth.js";

export const requireAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Authorization token required"
      });
    }

    const token = authHeader.split(" ")[1];
    const payload = jwt.verify(token, getJwtSecret());
    const user = await User.findById(payload.sub);

    if (!user) {
      return res.status(401).json({
        error: "User not found for token"
      });
    }

    req.user = sanitizeUser(user);
    next();
  } catch (error) {
    return res.status(401).json({
      error: "Invalid or expired token"
    });
  }
};

export const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      error: "Authentication required"
    });
  }

  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      error: `Access restricted to: ${allowedRoles.join(", ")}`
    });
  }

  next();
};

export const requireListingManager = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        error: "Authentication required"
      });
    }

    if (req.user.role === "admin") {
      return next();
    }

    const listing = await Listing.findById(req.params.id);

    if (!listing) {
      return res.status(404).json({
        error: "Listing not found"
      });
    }

    if (String(listing.ownerId) !== String(req.user._id)) {
      return res.status(403).json({
        error: "You can only manage your own listings"
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};
