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

    
})