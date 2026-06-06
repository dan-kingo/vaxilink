import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import { syncController } from "../controller/sync.controller.js";

const router = Router();

router.post("/", authenticate, syncController);

export default router;
