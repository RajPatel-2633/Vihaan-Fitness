import mongoose from 'mongoose';
import Members from '../models/Members.models.js';
import Payment from '../models/Payments.models.js';
import asyncHandler from '../utils/Asynchandler.utils.js';
import ApiResponse from '../utils/ApiResponse.utils.js';
import { BadRequestError,NotFoundError } from '../utils/ApiError.utils.js';


const addMonths = (baseDate,months)=>{
    const date = new Date(baseDate);
    const targetMonth = date.getMonth() + Number(months);
    date.setMonth(targetMonth);
    if(date.getMonth() !== ((targetMonth % 12) + 12) % 12){
        date.setDate(0);
    }
    return date;
}

const getMembers = asyncHandler(async(req,res)=>{
    const {search,status} = req.query;
    const filter = {}
    if (status && ['active','inactive'].includes(status)){
        filter.status = status;
    }

    if (search && search.trim()) {
    const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { name: { $regex: escaped, $options: "i" } },
      { phone: { $regex: escaped, $options: "i" } },
        ];
    }

    const members = await Members.find(filter).sort({ nextDueDate: 1, name: 1 });

    return res.status(200).json(
        new ApiResponse(200, members, "Members fetched successfully"));
});

const createMember = asyncHandler(async(req,res)=>{
    const {name,phone,joinDate,planMonths = 1,nextDueDate,
    totalFee,amountPaid = 0,paymentMode = "Cash",notes = ""} = req.body;

    if (!name?.trim() || !phone?.trim()) {
    throw new BadRequestError("Name and phone number are required");
  }

    const start = joinDate ? new Date(joinDate) : new Date();
    const months = Number(planMonths) || 1;
    const due = nextDueDate ? new Date(nextDueDate) : addMonths(start, months);

    const hasInitialFee = totalFee !== undefined && totalFee !== "";
    const fee = hasInitialFee ? Math.max(0, Number(totalFee)) : 0;
    const paid = hasInitialFee ? Math.max(0, Number(amountPaid) || 0) : 0;
    const balanceDue = Math.max(0, fee - paid);

    const member = await Members.create({
    name: name.trim(),
    phone: phone.trim(),
    joinDate: start,
    planMonths: months,
    nextDueDate: due,
    balanceDue,
    notes: notes.trim(),
  });

  if (hasInitialFee && fee > 0) {
    await Payment.create({
      memberId: member._id,
      totalFee: fee,
      amountPaid: paid,
      balanceRemaining: balanceDue,
      paymentMode,
      paymentDate: start,
      periodStart: start,
      periodEnd: due,
      notes: "Initial registration fee",
    });
  }

  return res.status(201).json(new ApiResponse(201, member, "Member created successfully"));
});

const getMemberById = asyncHandler(async(req,res)=>{
    const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new BadRequestError("Invalid member ID");
  }

  const [member, payments] = await Promise.all([
    Members.findById(id),
    Payment.find({ memberId: id }).sort({ paymentDate: -1, createdAt: -1 }),
  ]);

  if (!member) {
    throw new NotFoundError("Member not found");
  }

  return res.status(200).json(new ApiResponse(200, { member, payments }, "Member details fetched"));
});


const updateMember = asyncHandler(async(req,res)=>{
    const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new BadRequestError("Invalid member ID");
  }

  const allowedFields = [
    "name",
    "phone",
    "planMonths",
    "nextDueDate",
    "balanceDue",
    "status",
    "notes",
  ];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  const member = await Members.findByIdAndUpdate(id, updates, {
    new: true,
    runValidators: true,
  });

  if (!member) {
    throw new NotFoundError("Member not found");
  }

  return res.status(200).json(new ApiResponse(200, member, "Member updated successfully"));
});

const deleteMember = asyncHandler(async(req,res)=>{
    const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new BadRequestError("Invalid member ID");
  }

  const member = await Members.findByIdAndDelete(id);
  if (!member) {
    throw new NotFoundError("Member not found");
  }

  await Payment.deleteMany({ memberId: id });

  return res.status(200).json(new ApiResponse(200, null, "Member and payment history deleted"));
})






export {getMembers,createMember,getMemberById,updateMember,deleteMember};