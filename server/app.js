import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import userRoutes from './routes/user.routes.js';
import courseRoutes from './routes/course.routes.js';
import adminRoutes from './routes/admin.routes.js'
import payRoutes from './routes/payment.routes.js';
import errorMiddleware from './middlewares/error.middleware.js';
import miscellaneousRoutes from './routes/miscellaneous.routes.js';
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();

const __dirname = path.dirname(
    fileURLToPath(import.meta.url)
);

app.use(express.json());
app.use(cors({
    origin: "http://localhost:5173",
    credentials : true
}));

app.use(cookieParser());
app.use(morgan('dev'));
app.use(express.urlencoded({extended: true}));

//users
app.use('/api/v1/users', userRoutes);

//courses
app.use('/api/v1/courses', courseRoutes);
app.use('/api/v1/payments', payRoutes);

//contact
app.use('/api/v1', miscellaneousRoutes);

//admin
app.use('/api/v1/admin', adminRoutes);

//Health check endpoint
app.get("/api/v1/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "LMS API is running(Health Check)"
    });
});

// Catch invalid API routes
app.use('/api', (req, res) => {
    res.status(404).json({
        success: false,
        message: "API endpoint not found"
    });
});

//Serve React in production from the same express backend i.e no need to have two port
if(process.env.NODE_ENV === "production"){
    const distPath = path.join(
        __dirname,
        "../client/dist"
    );

    app.use(express.static(distPath));

    app.get("*", (req, res) => {
        res.sendFile(
            path.join(distPath, "index.html")
        );
    });
}

// Handle remaining unmatched Requests
app.use((req, res) => {
    res.status(404).send("Page not Found!!");
});

app.use(errorMiddleware);

export default app;