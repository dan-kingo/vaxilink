import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import { uploadCsv } from "../../../middlewares/upload.js";
import {
  createClinicController,
  getClinicController,
  listClinicsController,
  nearbyClinicsController,
  updateClinicController,
  deleteClinicController,
  uploadClinicsCsvController,
} from "../controller/clinics.controller.js";

const router = Router();

router.get("/nearby", authenticate, nearbyClinicsController);
router.get("/", authenticate, listClinicsController);
router.get("/:id", authenticate, getClinicController);

router.post("/", authenticate, requireRole("admin"), createClinicController);
router.put("/:id", authenticate, requireRole("admin"), updateClinicController);
router.delete("/:id", authenticate, requireRole("admin"), deleteClinicController);

router.post("/upload-csv", authenticate, requireRole("admin"), uploadCsv, uploadClinicsCsvController);

export default router;
