import mongoose from "mongoose";
import Members from "../models/Members.models.js";
import Payment from "../models/Payments.models.js";
import asyncHandler from "../utils/AsyncHandler.utils.js";
import ApiResponse from "../utils/ApiResponse.utils.js";
import { BadRequestError,NotFoundError } from "../utils/ApiError.utils.js";

const addMonths = (baseDate, months) => {
  const date = new Date(baseDate);
  const targetMonth = date.getMonth() + Number(months);
  date.setMonth(targetMonth);
  if (date.getMonth() !== ((targetMonth % 12) + 12) % 12) {
    date.setDate(0);
  }
  return date;
};


const getRecentPayments = asyncHandler(async(req,res)=>{
    const payments = await Payment.find()
    .populate("memberId", "name phone")
    .sort({ paymentDate: -1, createdAt: -1 })
    .limit(50);

  return res.status(200).json(new ApiResponse(200, payments, "Recent payments fetched"));
});

const recordPayment = asyncHandler(async(req,res)=>{
    const {memberId,totalFee,amountPaid,paymentMode = "Cash",paymentDate,planMonths,isRenewal = true,notes = ""} = req.body;

    if (!mongoose.isValidObjectId(memberId)) {
    throw new BadRequestError("Valid memberId is required");
  }

  const paid = Number(amountPaid);
  if (amountPaid === undefined || Number.isNaN(paid) || paid < 0) {
    throw new BadRequestError("Valid amountPaid is required");
  }

  const member = await Members.findById(memberId);
  if (!member) {
    throw new NotFoundError("Member not found");
  }

  const payDate = paymentDate ? new Date(paymentDate) : new Date();
  let payment;

  if (isRenewal) {
    const fee = Number(totalFee);
    if (totalFee === undefined || Number.isNaN(fee) || fee < 0) {
      throw new BadRequestError("Valid totalFee is required for renewal");
    }

    const months = Number(planMonths) || member.planMonths || 1;
    const cycleBalance = Math.max(0, fee - paid);

    const baseDate =
      member.nextDueDate && new Date(member.nextDueDate) > payDate
        ? new Date(member.nextDueDate)
        : payDate;
    const newDueDate = addMonths(baseDate, months);

    payment = await Payment.create({
      memberId: member._id,
      totalFee: fee,
      amountPaid: paid,
      balanceRemaining: cycleBalance,
      paymentMode,
      paymentDate: payDate,
      periodStart: baseDate,
      periodEnd: newDueDate,
      notes: notes.trim(),
    });

    member.planMonths = months;
    member.nextDueDate = newDueDate;
    member.balanceDue = (member.balanceDue || 0) + cycleBalance;
    member.status = "active";
    await member.save();
  } else {
    const previousBalance = member.balanceDue || 0;
    const updatedBalance = Math.max(0, previousBalance - paid);

    payment = await Payment.create({
      memberId: member._id,
      totalFee: previousBalance,
      amountPaid: paid,
      balanceRemaining: updatedBalance,
      paymentMode,
      paymentDate: payDate,
      notes: notes.trim() || "Pending balance payment",
    });

    member.balanceDue = updatedBalance;
    await member.save();
  }

  return res.status(201).json(new ApiResponse(201, { payment, member }, "Payment recorded successfully"));
});

export {getRecentPayments,recordPayment,};