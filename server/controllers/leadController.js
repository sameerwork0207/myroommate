import mongoose from "mongoose";
import Lead from "../models/Lead.js";
import Listing from "../models/Listing.js";

const allowedStatuses = ["New", "Contacted", "Visit Scheduled", "Converted", "Dropped"];

const buildLeadPayload = (body) => {
  const payload = {};

  if (body.name !== undefined) {
    payload.name = body.name;
  }

  if (body.phone !== undefined) {
    payload.phone = body.phone;
  }

  if (body.listingId !== undefined) {
    payload.listingId = body.listingId;
  }

  if (body.status !== undefined) {
    payload.status = body.status;
  }

  return payload;
};

const validateLeadPayload = async (payload, { requireCoreFields = false } = {}) => {
  if (requireCoreFields && (!payload.name || !payload.phone || !payload.listingId)) {
    return "name, phone, and listingId are required";
  }

  if (payload.name !== undefined && !String(payload.name).trim()) {
    return "name cannot be empty";
  }

  if (payload.phone !== undefined && !String(payload.phone).trim()) {
    return "phone cannot be empty";
  }

  if (
    payload.listingId !== undefined &&
    !mongoose.Types.ObjectId.isValid(payload.listingId)
  ) {
    return "Invalid listing id";
  }

  if (payload.status !== undefined && !allowedStatuses.includes(payload.status)) {
    return `status must be one of: ${allowedStatuses.join(", ")}`;
  }

  if (payload.listingId !== undefined) {
    const listing = await Listing.findById(payload.listingId).select("_id");

    if (!listing) {
      return "Listing not found";
    }
  }

  return null;
};

export const createLead = async (req, res) => {
  try {
    const payload = buildLeadPayload(req.body);
    const validationError = await validateLeadPayload(payload, {
      requireCoreFields: true
    });

    if (validationError) {
      const statusCode = validationError === "Listing not found" ? 404 : 400;
      return res.status(statusCode).json({ error: validationError });
    }

    const lead = await Lead.create(payload);

    const populatedLead = await lead.populate("listingId");
    res.status(201).json(populatedLead);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getLeads = async (req, res) => {
  try {
    const { status, listingId } = req.query;
    const query = {};

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          error: `status must be one of: ${allowedStatuses.join(", ")}`
        });
      }

      query.status = status;
    }

    if (listingId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(listingId)) {
        return res.status(400).json({
          error: "Invalid listing id"
        });
      }

      query.listingId = listingId;
    }

    const leads = await Lead.find(query)
      .populate("listingId")
      .sort({ createdAt: -1 });

    res.json(leads);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getLeadById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: "Invalid lead id"
      });
    }

    const lead = await Lead.findById(id).populate("listingId");

    if (!lead) {
      return res.status(404).json({
        error: "Lead not found"
      });
    }

    res.json(lead);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const updateLead = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: "Invalid lead id"
      });
    }

    const payload = buildLeadPayload(req.body);
    const validationError = await validateLeadPayload(payload);

    if (validationError) {
      const statusCode = validationError === "Listing not found" ? 404 : 400;
      return res.status(statusCode).json({ error: validationError });
    }

    const updatedLead = await Lead.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true
    }).populate("listingId");

    if (!updatedLead) {
      return res.status(404).json({
        error: "Lead not found"
      });
    }

    res.json(updatedLead);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteLead = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        error: "Invalid lead id"
      });
    }

    const deletedLead = await Lead.findByIdAndDelete(id);

    if (!deletedLead) {
      return res.status(404).json({
        error: "Lead not found"
      });
    }

    res.json({
      message: "Lead deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
