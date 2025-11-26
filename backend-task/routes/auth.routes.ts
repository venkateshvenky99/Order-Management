import { Router } from "express";
import { orgLogin } from "../controllers/auth.controller";

const router = Router();

router.post("/login", orgLogin);

export default router;
