import express from "express";
import {
  createLead,
  deleteLead,
  getLeadById,
  getLeads,
  updateLead
} from "../controllers/leadController.js";
import { requireAuth, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", createLead);
router.get("/", requireAuth, requireRole("admin"), getLeads);
router.get("/:id", requireAuth, requireRole("admin"), getLeadById);
router.patch("/:id", requireAuth, requireRole("admin"), updateLead);
router.delete("/:id", requireAuth, requireRole("admin"), deleteLead);

export default router;
