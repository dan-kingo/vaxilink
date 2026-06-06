import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  createHouseholdController,
  getHouseholdController,
  listHouseholdsController,
  updateHouseholdController,
  deleteHouseholdController,
} from "../controller/households.controller.js";

const router = Router();

router.post("/", authenticate, requireRole("hew", "admin"), createHouseholdController);
router.get("/", authenticate, requireRole("hew", "admin"), listHouseholdsController);
router.get("/:id", authenticate, requireRole("hew", "admin"), getHouseholdController);
router.put("/:id", authenticate, requireRole("hew", "admin"), updateHouseholdController);
router.delete("/:id", authenticate, requireRole("hew", "admin"), deleteHouseholdController);

export default router;
