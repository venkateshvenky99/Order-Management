import { Router } from "express";
import * as ctrl from "../controllers/user.controller";

const router = Router();

router.post("/", ctrl.createUser);
router.get("/", ctrl.listUsers);

export default router;
