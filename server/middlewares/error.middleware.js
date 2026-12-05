const errorMiddleware = (err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.message = err.message || "Something went wrong !!"
    res.status(err.statusCode || 500).json(
        {
            success: false,
            message:
                process.env.NODE_ENV === "production" &&
                (err.statusCode || 500) >= 500
                    ? "Internal server error"
                    : err.message || "Something went wrong",
    
            ...(process.env.NODE_ENV !== "production" && {
            stack: err.stack,
            })
        }
    )}

export default errorMiddleware;