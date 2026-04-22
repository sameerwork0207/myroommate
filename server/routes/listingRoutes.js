import express from "express";
import {
  createListing,
  deleteListing,
  getListingById,
  getListings,
  updateListing
} from "../controllers/listingController.js";
import {
  requireAuth,
  requireListingManager,
  requireRole
} from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/", getListings);
router.get("/:id", getListingById);
router.post("/", requireAuth, requireRole("owner", "admin"), createListing);
router.patch(
  "/:id",
  requireAuth,
  requireRole("owner", "admin"),
  requireListingManager,
  updateListing
);
router.delete(
  "/:id",
  requireAuth,
  requireRole("owner", "admin"),
  requireListingManager,
  deleteListing
);

export default router;
