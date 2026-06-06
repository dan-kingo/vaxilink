import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  createVaccineRecordController,
  listVaccineRecordsController,
} from "../controller/child-vaccine-records.controller.js";

const router = Router({ mergeParams: true });

router.get("/", authenticate, listVaccineRecordsController);
router.post("/", authenticate, requireRole("hew", "admin"), createVaccineRecordController);

export default router;
