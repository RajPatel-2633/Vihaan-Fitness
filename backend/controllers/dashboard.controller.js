import Members from "../models/Members.models.js";
import Payment from "../models/Payments.models.js";
import asyncHandler from "../utils/AsyncHandler.utils.js";
import ApiResponse from "../utils/ApiResponse.utils.js";


const getDashboard = asyncHandler(async(req,res)=>{
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const fiveDaysFromNow = new Date(now);
  fiveDaysFromNow.setDate(fiveDaysFromNow.getDate() + 5);
  fiveDaysFromNow.setHours(23, 59, 59, 999);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const [attentionMembers, activeCount, monthlyAgg] = await Promise.all([
    Members.find({
      status: "active",
      $or: [
        { nextDueDate: { $lte: fiveDaysFromNow } },
        { balanceDue: { $gt: 0 } },
      ],
    }).sort({ nextDueDate: 1 }),
    Members.countDocuments({ status: "active" }),
    Payment.aggregate([
      { $match: { paymentDate: { $gte: startOfMonth } } },
      { $group: { _id: null, totalCollected: { $sum: "$amountPaid" } } },
    ]),
  ]);

  const overdueMembers = attentionMembers.filter(
    (m) => new Date(m.nextDueDate) < startOfToday
  );
  const upcomingMembers = attentionMembers.filter(
    (m) => new Date(m.nextDueDate) >= startOfToday
  );
  const totalPendingBalance = attentionMembers.reduce(
    (sum, m) => sum + (m.balanceDue || 0),
    0
  );

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        stats: {
          activeMembers: activeCount,
          monthlyCollection: monthlyAgg[0]?.totalCollected || 0,
          overdueCount: overdueMembers.length,
          upcomingCount: upcomingMembers.length,
          totalPendingBalance,
        },
        attentionMembers,
      },
      "Dashboard data fetched"
    )
  );
});

export {getDashboard};