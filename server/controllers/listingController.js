import mongoose from "mongoose";
import Listing from "../models/Listing.js";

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
    const query = {};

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

      query.ownerId = ownerId;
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
        { location: { $regex: safeSearch, $options: "i" } }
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
