import Course from '../models/course.model.js'
import AppError from '../utils/error.util.js'
import fs from 'fs'
import cloudinary from 'cloudinary'

const getAllCourses = async(req, res, next) => {
    try{
        const courses = await Course.find({})
            .select("-lectures")
            .lean();

        console.log("Complete course:", courses);
        console.log("Keys:", Object.keys(courses));
        console.log("Lectures:", courses.lectures);

        res.status(200).json({
            success: true,
            message: "all courses that you have",
            lectures: courses
        })
    }
    catch(err){
        return next(new AppError(err.message, 500))
    }
}

const getLecturesByCourseId = async(req, res, next) => {
    try{
        const {id} = req.params;
        console.log("id: ", id);
        const course = await Course.findById(id);
        console.log("lectures: ", course.lectures)
        res.status(200).json({
            success: true,
            message: "Course lectures fetched Successfully",
            lectures: course.lectures
        })

    }catch(e){
        return next(new AppError(e.message, 500));
    }

}

const createCourse = async(req, res, next) => { 
    try{
        const {title, description, category, createdBy} = req.body;
        
        if(!title || !description || !category || !createdBy){
            return next(new AppError("All Fields are required", 400));
        }

        const course = await Course.create({
            title,
            description,
            category,
            createdBy,
            thumbnail: {
                public_id: "dummy",
                secure_url: "dummy"
            }
        });

        if(!course){
            return next(new AppError("Course could not be created !!", 500));
        }
        console.log("upto course Creation");
        try{
            console.log("inside try Block of file uploading");

                if(req.file){
                const result = await cloudinary.v2.uploader.upload(req.file.path, {
                    folder: 'lms',
                    height: 400,
                    width: 400,
                    crop: "fill",
                    gravity: "faces"
                })


                if(result){
                    course.thumbnail.public_id = result.public_id;
                    course.thumbnail.secure_url = result.secure_url;
                    console.log(result, "inside the result block");
                    //remove file from server
                    fs.rm(`../uploads/${req.file.path}`, (err) => {
                        console.log("Removed the files successfully");
                    });
                }

                await course.save();

                res.status(200).json({
                    success: true,
                    message: "Course created successfully!!",
                    course
                })

            }

        }catch(e){
            return next(new AppError(e.message, 500))

        }
    }
    catch(e){
        return next(new AppError(e.message, 500));
        
    }
}

const updateCourse = async(req, res, next) => {
    try{

        const {id} = req.params;
        const course = await Course.findByIdAndUpdate(
            id,
            {
                $set: req.body
            },
            {
                runValidators: true
            }
        );

        await course.save();

        if(!course){
            return next(new AppError('Course with given id does not Exist', 500));
        }
        res.status(200).json({
            success: true,
            message: 'Course Updated Successfully !!',
            course
        })
    }catch(e){
        return next(new AppError(e.message, 500));
    }
}

const removeCourseLecturesById = async(req, res, next) => {
    try{
        const {courseId, lectureId} = req.params;
        const course = await Course.findById(courseId);
        console.log("course in removeCourseLecturesById: ", course);

        if(!course){
            return next(new AppError("Course with given id does not exists ", 500));
        }

        const lecture = await Course?.lectures?.findById(lectureId);
        const lecture_idx = await course?.lectures?.findIndex((lec) => lec._id.toString() == lectureId);
        if(lecture_idx === -1) return next(new AppError("Course Lecture given lectureId does not exists", 500));

        //removing lecture
        const [removedLecture] = course.lectures.splice(lecture_idx, 1);
        if(removedLecture?.lecture?.public_id){
            await cloudinary.v2.uploader.destroy(removedLecture?.lecture?.public_id, {resource_type: "video"})
        }

        course.numberOfLectures = course.lectures.length;
        await course.save();

        res.status(200).json({
            success: true,
            message: "Lecture deleted Successfully",
            course: course,
            Lectures: course?.lectures
        })

    }catch(e){
        return next(new AppError(e.message, 500));
    }
}

const addLecturesToCourseById = async(req, res, next) => {
    try{
        const {title, description} = req.body;
    const {id} = req.params;

    if(!title || !description){
        return next(new AppError("All Fields are required", 400));
    }
    const course = await Course.findById(id);
    if(!course){
        return next(new AppError("Course with given id doesn't Exist in database", 500));
    }
    
    const lectureData = {
        title, 
        description,
        lecture: {}
    };
            console.log("inside try Block of file uploading");
        // Old Implementation
        // if(req.file){
        // const result = await cloudinary.v2.uploader.upload(req.file.path, {
        //     folder: 'lms',
        //     height: 400,
        //     width: 400,
        //     crop: "fill",
        //     gravity: "faces"
        // })


        // if(result){
        //     lectureData.lecture.public_id = result.public_id;
        //     lectureData.lecture.secure_url = result.secure_url;
        //     console.log(result, "inside the result block");
        //     //remove file from server
        //     fs.rm(`../uploads/${req.file.path}`, (err) => {
        //         console.log("Removed the files successfully");
        //     });
        // }


        // res.status(200).json({
        //     success: true,
        //     message: "Course created successfully!!",
        //     course
        // })

    // }

    if(req.file){
        try{
            const result = await cloudinary.v2.uploader.upload(req.file.path, {
                resource_type:"video",
                folder: "lms",
                height: 400,
                width: 400,
                crop: "fill",
            })
            if(result){
                lectureData.lecture.public_id = result.public_id;
                lectureData.lecture.secure_url = result.secure_url;
            }
        }finally{
            // fs.rm(`../uploads/${req.file.path}`, () => {
            //     // console.log("removed the files successfully");
            // })
            fs.rm(req.file.path, (err) => {
                if(err) console.log(err.message);
            })
        }
    }
    if(!req.file){
        return next(new AppError("lecture video is required!! ", 400));
    }
    course.lectures.push(lectureData);
    course.numberOfLectures = course.lectures.length;
    await course.save();

    res.status(200).json({
        success: true,
        message: "Lectures added to the course Successfully !!",
        course
    })}catch(e){
        return next(new AppError(e.message, 400));
    }

}

const removeCourseById = async(req, res, next) => {
    try{
        const {id} = req.params;
        const course = await Course.findByIdAndDelete(id);
        if(!course){
            return next(new AppError("course not found!!", 404));
        }
        
        res.status(200).json({
            success: true,
            message: "course deletion successfull",
        })
    }
    catch(e){
        return next(new AppError(e.message, 500));
    }
}

export {
    getAllCourses,
    getLecturesByCourseId,
    createCourse,
    updateCourse,
    removeCourseLecturesById,
    removeCourseById,
    addLecturesToCourseById
}