import express from "express";
import { protect } from "../middlewares/auth.middleware.js";
import { allowRoles } from "../middlewares/role.middleware.js";
import { upload } from "../middlewares/upload.middleware.js";

import {
  createUser,
  deleteUser,
  getUsers,
  updateProfile,        // 👈 NEW
  updateUserByAdmin,     // 👈 NEW
  uploadProfilePhoto
} from "../controllers/user.controller.js";

const router = express.Router();

// existing
router.post("/create-user", protect, createUser);
router.get("/get-users", protect, getUsers);
router.delete("/delete-user/:id", protect, allowRoles("IT_ADMIN"), deleteUser);

// ✅ 1. USER / ADMIN → update own profile
router.put("/update-profile", protect, updateProfile);

// ✅ 2. ADMIN → update any user
router.put(
  "/update-user/:id",
  protect,
  allowRoles("IT_ADMIN"),
  updateUserByAdmin
);

router.post(
  "/upload-photo",
  protect,
  upload.single("photo"),
  uploadProfilePhoto
);

export default router;