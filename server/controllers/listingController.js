import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import Listing from "../models/Listing.js";
import User from "../models/User.js";
import { getJwtSecret } from "../utils/auth.js";

const allowedListingStatuses = ["pending", "approved", "rejected"];

const sanitizeStringArray = (value) => {
  if (!Array.isArray(value)) {
    return undefined;
  }

  return value
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
};

const getAuthorizedUser = async (req) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  try {
    const token = authHeader.split(" ")[1];
    const payload = jwt.verify(token, getJwtSecret());
    return await User.findById(payload.sub);
  } catch {
    return null;
  }
};

const buildListingPayload = (body) => {
  const payload = {};

  if (body.title !== undefined) {
    payload.title = body.title;
  }

  if (body.rent !== undefined) {
    payload.rent = body.rent;
  }

  if (body.location !== undefined) {
    payload.location = body.location;
  }

  const amenities = sanitizeStringArray(body.amenities);
  if (amenities !== undefined) {
    payload.amenities = amenities;
  }

  const images = sanitizeStringArray(body.images);
  if (images !== undefined) {
    payload.images = images;
  }

  if (body.status !== undefined) {
    payload.status = body.status;
  }

  if (body.ownerId !== undefined) {
    payload.ownerId = body.ownerId;
  }

  return payload;
};

const validateListingPayload = (payload, { requireCoreFields = false } = {}) => {
  if (requireCoreFields) {
    if (!payload.title || payload.rent === undefined || !payload.location) {
      return "title, rent, and location are required";
    }
  }

  if (payload.rent !== undefined) {
    const parsedRent = Number(payload.rent);

    if (!Number.isFinite(parsedRent) || parsedRent < 0) {
      return "rent must be a non-negative number";
    }

    payload.rent = parsedRent;
  }

  if (payload.status !== undefined && !allowedListingStatuses.includes(payload.status)) {
    return `status must be one of: ${allowedListingStatuses.join(", ")}`;
  }

  if (
    payload.ownerId !== undefined &&
    payload.ownerId !== null &&
    !mongoose.Types.ObjectId.isValid(payload.ownerId)
  ) {
    return "Invalid owner id";
  }

  return null;
};

export const createListing = async (req, res) => {
  try {
    const payload = buildListingPayload(req.body);
    const ownerId = req.user?.role === "owner" ? req.user._id : payload.ownerId;

    payload.ownerId = ownerId;
    if (req.user?.role === "owner") {
      payload.status = "pending";
    }

    const validationError = validateListingPayload(payload, {
      requireCoreFields: true
    });

    if (validationError) {
      return res.status(400).json({
        error: validationError
      });
    }

    payload.amenities = payload.amenities || [];
    payload.images = payload.images || [];

    const listing = await Listing.create(payload);

    res.status(201).json(listing);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getListings = async (req, res) => {
  try {
    const { status, ownerId, minRent, maxRent, search } = req.query;
    const authorizedUser = await getAuthorizedUser(req);
    const query = {
      status: "approved"
    };

    if (status !== undefined) {
      if (!allowedListingStatuses.includes(status)) {
        return res.status(400).json({
          error: `status must be one of: ${allowedListingStatuses.join(", ")}`
        });
      }

      query.status = status;
    }

    if (ownerId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(ownerId)) {
        return res.status(400).json({
          error: "Invalid owner id"
        });
      }

      if (!authorizedUser) {
        return res.status(401).json({
          error: "Authentication required to view owner listings"
        });
      }

      if (authorizedUser.role !== "admin" && String(authorizedUser._id) !== String(ownerId)) {
        return res.status(403).json({
          error: "You can only view your own listings"
        });
      }

      query.ownerId = ownerId;
      delete query.status;
    }

    if (ownerId === undefined && status === undefined && authorizedUser?.role === "admin") {
      delete query.status;
    }

    if (minRent !== undefined || maxRent !== undefined) {
      const rentQuery = {};

      if (minRent !== undefined) {
        const parsedMinRent = Number(minRent);
        if (!Number.isFinite(parsedMinRent) || parsedMinRent < 0) {
          return res.status(400).json({
            error: "minRent must be a non-negative number"
          });
        }

        rentQuery.$gte = parsedMinRent;
      }

      if (maxRent !== undefined) {
        const parsedMaxRent = Number(maxRent);
        if (!Number.isFinite(parsedMaxRent) || parsedMaxRent < 0) {
          return res.status(400).json({
            error: "maxRent must be a non-negative number"
          });
        }

        rentQuery.$lte = parsedMaxRent;
      }

      if (
        rentQuery.$gte !== undefined &&
        rentQuery.$lte !== undefined &&
        rentQuery.$gte > rentQuery.$lte
      ) {
        return res.status(400).json({
          error: "minRent cannot be greater than maxRent"
        });
      }

      query.rent = rentQuery;
    }

    if (typeof search === "string" && search.trim()) {
      const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { location: { $regex: safeSearch, $options: "i" } },
        { amenities: { $regex: safeSearch, $options: "i" } }
      ];
    }

    const listings = await Listing.find(query).sort({ createdAt: -1 });
    res.json(listings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getListingById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: "Invalid listing id"
      });
    }

    const listing = await Listing.findById(id);

    if (!listing) {
      return res.status(404).json({
        error: "Listing not found"
      });
    }

    if (listing.status !== "approved") {
      const user = await getAuthorizedUser(req);

      if (!user) {
        return res.status(404).json({
          error: "Listing not found"
        });
      }

      if (user.role !== "admin" && String(listing.ownerId) !== String(user._id)) {
        return res.status(404).json({
          error: "Listing not found"
        });
      }

      return res.json(listing);
    }

    res.json(listing);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateListing = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: "Invalid listing id"
      });
    }

    const payload = buildListingPayload(req.body);
    const validationError = validateListingPayload(payload);

    if (validationError) {
      return res.status(400).json({
        error: validationError
      });
    }

    const updatedListing = await Listing.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true
    });

    if (!updatedListing) {
      return res.status(404).json({
        error: "Listing not found"
      });
    }

    res.json(updatedListing);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteListing = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: "Invalid listing id"
      });
    }

    const deletedListing = await Listing.findByIdAndDelete(id);

    if (!deletedListing) {
      return res.status(404).json({
        error: "Listing not found"
      });
    }

    res.json({
      message: "Listing deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
