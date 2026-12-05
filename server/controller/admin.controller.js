import user from "../models/user.model.js";
import AppError from "../utils/error.util.js";
async function allUserStats(req, res, next){
    try{
        const [allUsersCount, subscribedUsersCount] = await Promise.all(
            [
                user.countDocuments(),
                user.countDocuments({
                    "subscription.status":"active"
                })
            ])
        res.status(200).json({
            success: true,
            message: "User Statistics fetched successfully!!",
            allUsersCount,
            subscribedUsersCount,
        })
    }catch(e){
        return next(new AppError(e.message, 500));
    }
}

export default allUserStats;