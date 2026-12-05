import {Router} from 'express';
const router = Router();

import{getAllCourses, getLecturesByCourseId, createCourse, updateCourse, removeCourseLecturesById, addLecturesToCourseById, removeCourseById} from '../controller/course.controller.js'
import { authorizedRoles, authorizedSubscriber, isLoggedIn } from '../middlewares/auth.middleware.js';
import upload from '../middlewares/multer.middleware.js'

// Define course-related routes here
router.route('/')
    .get(getAllCourses)
    .post(
        isLoggedIn, 
        authorizedRoles('ADMIN'),
        upload.single('thumbnail'), createCourse
    );
    

router.route("/:id")
    .get(isLoggedIn, 
        authorizedSubscriber,
        getLecturesByCourseId)
    .put(isLoggedIn,
        authorizedRoles('ADMIN'),
        updateCourse)
    .post(
        isLoggedIn,
        authorizedRoles('ADMIN'),
        upload.single('lecture'),
        addLecturesToCourseById
    )
    .delete(
        isLoggedIn,
        authorizedRoles("ADMIN"),
        removeCourseById
    )

router.route("/:courseId/:lectureId")
    .delete(
        isLoggedIn,
        authorizedRoles("ADMIN"),
        removeCourseLecturesById
    )
// router.post("", );


export default router;