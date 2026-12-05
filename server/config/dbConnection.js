import mongoose from 'mongoose';
mongoose.strictQuery = false;


const connectToDB = async()=> {
    try{
        const mongoURL = process.env.MONGO_URI;
        // console.log(process.env.MONGO_URI)
        const connection = await mongoose.connect(mongoURL);
        if(connection){
            console.log('Connection to DB Successful !!');
        }
    }
    catch(err){
        console.log('error connecting to DB', err);
        process.exit(1);
    }
}

export default connectToDB;