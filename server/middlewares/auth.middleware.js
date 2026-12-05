import user from "../models/user.model.js";
import AppError from "../utils/error.util.js";
import jwt from 'jsonwebtoken'
const isLoggedIn = async function(req, res, next){
    try{
        const {user_info} = req.cookies;
        // console.log("isLoggedIn check");
        if(!user_info){
            return next(new AppError("unAuthenticated User, Please Login Again", 401));
        }

        const userDetails = jwt.verify(user_info, process.env.JWT_SECRET);

        req.user = userDetails;
        next();
    }catch(e){
        return next(
            new AppError("Invalid or Expired Session!!", 401)
        )
    }
}

const authorizedRoles = (...roles) => async(req, res, next) =>{
    const currentUserRoles = req.user.role;
    // console.log("currentUserRole: ", currentUserRoles);
    if(!roles.includes(currentUserRoles)){
        return next(new AppError("you don't have permission to access this Route !!", 403));
    }

    next();
}

const authorizedSubscriber = async(req, res, next) => {
    const updatedUser = await user.findById(req.user.id);
    // console.log("updatedUser: ", updatedUser);
    if(updatedUser.role != "ADMIN" && updatedUser.subscription.status != "active"){
        return next(
            new AppError("Please Subscribe to access this course !!", 400)
        )
    }
    next();
}

export {
    isLoggedIn,
    authorizedRoles,
    authorizedSubscriber
}