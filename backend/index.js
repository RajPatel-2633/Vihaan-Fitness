import "dotenv/config";
import path from "path";
import { fileURLToPath } from "url";
import express from 'express'
import cors from 'cors'
import db from './utils/db.utils.js'
import checkPin from './middleware/checkPin.middleware.js'
import memberRoutes from './routes/member.routes.js'
import paymentRoutes from './routes/payment.routes.js'
import dashboardRoutes from './routes/dashboard.routes.js'
import ApiResponse from './utils/ApiResponse.utils.js'
import { ApiError } from './utils/ApiError.utils.js'

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express()

const PORT = process.env.PORT ?? 8080

app.use(cors())
app.use(express.json())

app.get('/api/v1/health',(req,res)=>{
    res.status(200).json({ok:true});
})

app.post("/api/auth/verify", checkPin, (req, res) => {
  res.status(200).json(new ApiResponse(200, null, "PIN verified"));
});

app.use('/api/v1/members',checkPin,memberRoutes)
app.use('/api/v1/payments',checkPin,paymentRoutes)
app.use('/api/v1/dashboard',checkPin,dashboardRoutes)

app.use(express.static(path.join(__dirname, "dist")));

app.use((req, res, next) => {
  if (req.method === "GET" && req.path !== "/api" && !req.path.startsWith("/api/")) {
    return res.sendFile(path.join(__dirname, "dist", "index.html"));
  }
  next();
});

app.use((err,req,res,next)=>{
    if(err instanceof ApiError){
        return res.status(err.statusCode).json({
            statusCode:err.statusCode,
            success:false,
            message:err.message,
            errors:err.errors,
        });
    }
    console.error(err);
    return res.status(500).json({
        statusCode: 500,
        success:false,
        message: err.message || "Internal Server Error"
    })
})

await db();

app.listen(PORT,()=>{
    console.log(`Server is running on ${PORT}`)
})

