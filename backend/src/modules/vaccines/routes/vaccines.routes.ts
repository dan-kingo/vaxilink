import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  createVaccineController,
  getVaccineController,
  listVaccinesController,
  updateVaccineController,
  deleteVaccineController,
} from "../controller/vaccines.controller.js";

const router = Router();

router.get("/", authenticate, listVaccinesController);
router.get("/:id", authenticate, getVaccineController);

router.post("/", authenticate, requireRole("admin"), createVaccineController);
router.put("/:id", authenticate, requireRole("admin"), updateVaccineController);
router.delete("/:id", authenticate, requireRole("admin"), deleteVaccineController);

export default router;
