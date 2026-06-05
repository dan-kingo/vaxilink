import { Router } from "express";
import {
  regionsController,
  zonesController,
  woredasController,
  kebelesController,
} from "../controller/locations.controller.js";

const router = Router();

router.get("/regions", regionsController);
router.get("/zones", zonesController);
router.get("/woredas", woredasController);
router.get("/kebeles", kebelesController);

export default router;
