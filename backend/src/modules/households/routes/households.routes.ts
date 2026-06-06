import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  createHouseholdController,
  getHouseholdController,
  listHouseholdsController,
  updateHouseholdController,
  deleteHouseholdController,
} from "../controller/households.controller.js";

const router = Router();

router.post("/", authenticate, createHouseholdController);
router.get("/", authenticate, listHouseholdsController);
router.get("/:id", authenticate, getHouseholdController);
router.put("/:id", authenticate, updateHouseholdController);
router.delete("/:id", authenticate, deleteHouseholdController);

export default router;
