import axios from 'axios';

const axiosInstance = axios.create({
    baseURL: import.meta.env.DEV
    ? "http://localhost:5014/api/v1"
    : "/api/v1",
    withCredentials: true
});

export default axiosInstance;