import { Router } from "express";
import { getMembers,createMember,getMemberById,updateMember,deleteMember } from "../controllers/members.controller.js";


const router = Router()

router.get("/getMembers",getMembers)
router.post("/createMember",createMember)
router.get("/getMemberById/:id",getMemberById)
router.put("/updateMember/:id",updateMember)
router.delete("/deleteMember/:id",deleteMember)

export default router;