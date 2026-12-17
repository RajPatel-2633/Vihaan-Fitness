import { UnauthorizedError } from "../utils/ApiError.utils.js";

const checkPin = (req,res,next)=>{
    const clientPin = req.headers["x-app-pin"];
    const serverPin = process.env.APP_PIN;

    if (!serverPin || clientPin !== serverPin) {
        throw new UnauthorizedError("Invalid or Missing Pin");
    }
    next();
}

export default checkPin;