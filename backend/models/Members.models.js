import mongoose from "mongoose";

const membersSchema = new mongoose.Schema({
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true, 
    },
    joinDate: {
      type: Date,
      default: Date.now,
    },
    planMonths: {
      type: Number,
      default: 1,
    },
    nextDueDate: {
      type: Date,
      required: true,
      index: true,
    },
    balanceDue: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
},{
    timestamps: true
})

const Members = mongoose.model("Members",membersSchema)

export default Members;