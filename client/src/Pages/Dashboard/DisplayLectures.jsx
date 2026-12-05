import { useEffect, useState } from "react";
import HomeLayout from "../../Layouts/HomeLayout";
import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { deleteCourseLecture, getCourseLectures } from "../../Redux/Slices/LectureSlice";

function DisplayLectures(){
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const {state} = useLocation();
    const [curr_video, setCurr_video] = useState(0);
    const lectures = useSelector((state) => state.lecture.Lectures);
    const role = useSelector((state) => state?.auth?.role);
    // console.log("role: ", role);
    // console.log("state: ", state);
    // console.log("lectures: ", lectures);

    async function onLectureDelete(courseId, lectureId){
        // console.log("courseId: ", courseId, " lectureId: ", lectureId);
        await dispatch(deleteCourseLecture({courseId: courseId, lectureId: lectureId}));
        await dispatch(getCourseLectures(courseId));
    }

    useEffect(() => {
        // console.log(state);
        if(!state) navigate('/courses');
        dispatch(getCourseLectures(state?._id))
    }, [state?._id, navigate, dispatch]);

    return (
        <HomeLayout>
            <div className="flex flex-col gap-10 items-center justify-center min-h-[90vh] py-10 text-white mx-[5%]">
                <div className="text-center text-2xl font-semibold text-yellow-500">
                    Course Name: {state?.title}
                </div>
                { <div className="flex justify-center gap-10 w-full">
                    {/* left section for playing videos and displaying course details for admin */}
                    <div className="space-y-5 w-[28rem] p-2 rounded-lg shadow-[0_0_10px_black]">
                        <video src={lectures && lectures[curr_video]?.lecture?.secure_url}  
                            className="object-fill rounded-tl-lg rounded-tr-lg w-full"
                            controls 
                            disablePictureInPicture 
                            muted 
                            controlsList="nodownload">
                        </video>
                        <div>
                            <h1>
                                <span className="text-yellow-500 ">
                                    {lectures && lectures[curr_video]?.title}
                                </span>
                            </h1>
                            <p>
                                <span className="text-yellow-500 line-clamp-4">
                                    Description: {" "}
                                </span>
                                {lectures && lectures[curr_video]?.description}
                            </p>
                        </div>
                    </div>

                    {/* right section for displaying lectures */}
                    <ul className="w-[28rem] p-2 rounded-lg shadow[0_0_10px_black]">
                        <li>
                            <p>Lectures List</p>
                            {role === "ADMIN" && (
                                <button 
                                onClick={() => navigate("/course/addlecture", {state: {...state}})}
                                className="btn btn-primary px-2 py-1 rounded-md font-semibold text-sm">
                                    Add New Lecture
                                </button>
                            )}
                        </li>
                        {lectures && lectures.map((lecture, idx) => {
                            return (
                                <li key={lecture._id} className="space-y-2">
                                    <p className="cursor-pointer" onClick={() => setCurr_video(idx)}>
                                        <span>
                                            {" "} Lecture No - {idx+1}: {" "}
                                        </span>
                                        {lecture?.title}
                                        {/* This is the lectures: {lectures} */}
                                        {/* This is the title: {lecture?.title} */}
                                        {/* this is the lecture id: {lectures[idx]._id}; */}
                                    </p>
                                    {role === "ADMIN" && (
                                        <button onClick={() => onLectureDelete(state?._id, lecture?._id)} className="btn btn-accent px-2 py-1 rounded-md font-semibold">
                                            Delete Lecture
                                        </button>
                                    )}
                                </li>
                            )
                        })}
                    </ul>
                </div>}
            </div>
        </HomeLayout>
    )
}

export default DisplayLectures;