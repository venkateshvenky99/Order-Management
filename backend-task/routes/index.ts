import { Router, Request, Response } from "express";
import Organization from "../models/Organization";
import Product from "../models/Product";

import authRoutes from "./auth.routes";
import orderRoutes from "./order.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/orders", orderRoutes);

router.get("/orgs", async (req: Request, res: Response) => {
  try {
    const orgs = await Organization.find().select("orgname orgid").lean();
    return res.json(orgs);
  } catch (err) {
    console.error("/api/orgs error", err);
    return res.status(500).json({ message: "Failed to fetch orgs" });
  }
});

router.get("/products", async (req: Request, res: Response) => {
  try {
    const products = await Product.find().select("productname").lean();
    return res.json(products);
  } catch (err) {
    console.error("/api/products error", err);
    return res.status(500).json({ message: "Failed to fetch products" });
  }
});

export default router;
