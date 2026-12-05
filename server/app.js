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
const app = express();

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

//routes of 3 modules
app.all('*', (req, res) => {
    res.status(404).send("404! Page not found.");
})

app.use(errorMiddleware);

export default app;