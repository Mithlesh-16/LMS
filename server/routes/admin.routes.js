import { Router } from "express";
import { authorizedRoles, isLoggedIn } from "../middlewares/auth.middleware.js";
import allUserStats from "../controller/admin.controller.js";
const router = Router();

router.route('/stat/users').get(
    isLoggedIn,
    authorizedRoles("ADMIN"),
    allUserStats
)

export default router;