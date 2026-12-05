import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import toast from "react-hot-toast";
import axiosInstance from "../../helpers/axiosInstance";
const initialState = {
    allUsersCount: 0,
    subscribedCount: 0
}

export const getStatData = createAsyncThunk("stats/get", async(_, {rejectWithValue}) => {
    try{
        const response = axiosInstance.get("/admin/stat/users");
        toast.promise(response, {
            loading: "getting the stats...",
            success: (data) => {
                return data?.data?.message
            },
            error: "Failed to load data stats"
        });
        return (await response)?.data;
    }catch(e){
        toast.error(e?.response?.data?.message);
        return rejectWithValue(e?.response?.data);
    }
})

const statSlice = createSlice({
    name: "stat",
    initialState,
    reducers: {},
    extraReducers: (builder) => {
        builder.addCase(getStatData.fulfilled, (state, action) => {
            // console.log(action);
            state.allUsersCount = action?.payload?.allUsersCount;
            state.subscribedCount = action?.payload?.subscribedUsersCount;
        })
    }
})

export default statSlice.reducer;
export const {} = statSlice.actions;