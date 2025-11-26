import { Router } from "express";
import auth from "../middleware/auth";
import * as orderController from "../controllers/order.controller";

const router = Router();

if (
  !orderController ||
  typeof orderController.createOrder !== "function" ||
  typeof orderController.listOrders !== "function"
) {
  console.error(
    "Order controller missing expected exports. Found:",
    Object.keys(orderController || {})
  );
}

if (typeof auth !== "function") {
  console.error("Auth middleware is not a function. typeof auth =", typeof auth);
}

// Routes
router.post("/", orderController.createOrder);
router.get("/", auth, orderController.listOrders);
router.get("/monthly-amount-sum", auth, orderController.getMonthlyAmountSum);
router.get("/monthly-sums", auth, orderController.getMonthlyAmount);
router.post("/bulk-insert", auth, orderController.bulkInsertOrders); 

export default router;
