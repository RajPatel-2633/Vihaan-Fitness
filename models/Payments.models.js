import mongoose from "mongoose";

const paymentSchema = new mongoose.Schema({
    memberId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Members',
      required: true,
      index: true,
    },
    totalFee: {
      type: Number,
      required: true,
      min: 0,
    },
    amountPaid: {
      type: Number,
      required: true,
      min: 0,
    },
    balanceRemaining: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMode: {
      type: String,
      enum: ['Cash', 'UPI', 'Card', 'Other'],
      default: 'Cash',
    },
    paymentDate: {
      type: Date,
      default: Date.now,
    },
    periodStart: {
      type: Date,
    },
    periodEnd: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
},{
    timestamps:true
})

const Payment = mongoose.model('Payment',paymentSchema)

export default Payment