import { Router } from "express";
import { getRecentPayments,recordPayment } from "../controllers/payment.controller.js";

const router = Router();

router.get("/getPayments",getRecentPayments)
router.post("/recordPayment",recordPayment)

export default router;