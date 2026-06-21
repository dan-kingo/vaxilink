import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";

import {
  adminCreateUserController,
  changePasswordController,
  forgotPasswordController,
  loginController,
  logoutController,
  refreshController,
  registerController,
  resetPasswordController,
} from "../controller/auth.controller.js";

const authRouter = Router();

authRouter.post("/register", registerController);
authRouter.post("/admin/users", authenticate, requireRole("admin"), adminCreateUserController);
authRouter.post("/login", loginController);
authRouter.post("/refresh", refreshController);
authRouter.post("/logout", logoutController);
authRouter.post("/forgot-password", forgotPasswordController);
authRouter.post("/reset-password", resetPasswordController);

authRouter.post("/change-password", authenticate, changePasswordController);

export default authRouter;
