import AppError from "../utils/error.util.js";
import {razorpay} from '../server.js'
import Payment from "../models/payment.model.js";
import crypto from 'crypto'
import User from "../models/user.model.js";

export const getRazorpayApiKey = async(req, res, next) => {
    res.status(200).json({
        success: true,
        message: "Razorpay Api key ",
        key: process.env.RAZORPAY_KEY_ID
    })
}

export const buySubscription = async(req, res, next) => {
    try{
        const {id} = req.user;
        const user = await User.findById(id);

        if(!user){
            return next(
                new AppError('Unauthorised, please Login')
            )
        }

        if(user.role === 'ADMIN'){
            return next(
                new AppError(
                    'Admin cannot purchase a subscription', 400
                )
            )
        }

        // const subscription = await razorpay.subscriptions.create({
        //     plan_id: process.env.RAZORPAY_PLAN_ID,
        //     customer_notify: 1
        // });

        const subscription = await razorpay.subscriptions.
        create({
            plan_id: process.env.RAZORPAY_PLAN_ID,
            total_count: 12,
            quantity: 1,
            customer_notify: true
        });

        user.subscription.id = subscription.id;
        user.subscription.status = subscription.status;

        await user.save();
        res.status(200).json({
            success: true,
            message: 'Subscribed Successfully',
            subscription_id: subscription.id
        })
    }
    catch(e){
        return next(
            new AppError(e.message, 400)
        )
    }
}

export const verifySubscription = async(req, res, next) => {
    try{
        const {id} = req.user;
        const {razorpay_payment_id, razorpay_signature, razorpay_subscription_id} = req.body;

        const user = await User.findById(id);
        if(!user){
            return next(
                new AppError('Unauthorized, please Login')
            )
        }

        const subscription = user.subscription.id;
        // {
        //     id: "sub_456",
        //     plan_id: "plan_123",
        //     status: "active",
        //     total_count: 12,
        //     paid_count: 3,
        //     remaining_count: 9
        // }

        if(user.subscription.id != razorpay_subscription_id){
            return next(
                new AppError("Invalid subscription_id", 400)
            )
        }

        const generated_signature = crypto
            .createHmac('sha256', process.env.RAZORPAY_SECRET)
            .update(`${razorpay_payment_id}|${subscription}`)
            .digest('hex');

        if(generated_signature !== razorpay_signature){
            return next(
                new AppError("payment not verified, please try again", 500)
            )
        }
        
        const payment = await razorpay.payments.fetch(
            razorpay_payment_id
        )

        if(payment.status !== "captured"){
            return next(
                new AppError("Payments has not been captured Yet!", 409)
            );
        }

        const razorpaySub = await razorpay.subscriptions.fetch(subscription);

        if(
            razorpaySub.status !== "active" ||
            razorpaySub.paid_count < 1 || 
            razorpaySub.plan_id != process.env.RAZORPAY_PLAN_ID
        ){
            return next(
                new AppError("Paid Subscription is not active yet", 409)
            )
        }

        if(!payment.invoice_id){
            return next(
                new AppError("Subscription invoice not confirmed Yet!", 409)
            )
        }

        const invoice = await razorpay.invoices.fetch(payment.invoice_id);
        
        if(
            invoice.subscription_id !== subscription ||
            invoice.payment_id !== razorpay_payment_id ||
            invoice.status !== "paid" ||
            invoice.amount_due !== 0 ||
            invoice.amount_paid !== payment.amount
        ){
            return next(
                new AppError("Subscription payment could not be confirmed", 400)
            )
        }

        user.subscription.status = razorpaySub.status;
        await user.save();
        
        await Payment.updateOne(
            {razorpay_payment_id},
            {
                $setOnInsert: {
                    razorpay_payment_id,
                    razorpay_signature,
                    razorpay_subscription_id
                }
            },
            {
                upsert: true,
                runValidators: true
            }
        )

        res.status(200).json({
            success: true,
            message: "payment verified successfully",
            user: user
        })

    }
    catch(e){
        return next(
            new AppError("Error while verifying Subscription!!", 400)
        )
    }
}

export const cancelSubscription = async(req, res, next) => {
    try{
        const {id} = req.user;
        const user = await User.findById(id);
        if(!user){
            return next(
                new AppError('Unauthorised, please login')
            )
        }

        if(user.role === 'ADMIN'){
            return next(
                new AppError(
                    'Admin cannot cancel a subscription', 400
                )
            )
        }
        if(user.subscription?.status === "cancelled"){
            return next(
                new AppError(
                    'Already Cancelled the subscription', 400
                )
            )
        }
        const subscriptionId = user.subscription.id;
        const subscription = await razorpay.subscriptions.cancel(
            subscriptionId
        )
        // console.log("subscription: ", subscription);
        user.subscription.status = subscription.status;
        await user.save();

        res.status(200).json({
            success:true,
            message:"subscription Cancelled Successfully!!"
        })
 
    }
    catch(e){
        return next(
            new AppError('Error during Cancellation Occured!!', 400)
        )
    }

}

export const allPayments = async(req, res, next) => {
    try{

        const items = [];
        let skip = 0;

        //IST offset in seconds
        const offset = 19800;

        const year = new Date(
            Date.now() + offset*1000
        ).getUTCFullYear();

        //Fetch payments created during the current year
        const from = Date.UTC(year, 0, 1)/1000 - offset;
        const to = Math.floor(Date.now()/1000);
        
        //Fetching all pages
        while(true){
            const data = await razorpay.payments.all({
                count: 100,
                skip,
                from,
                to
            })
            items.push(...data.items);
            if(data.items.length < 100) break;
            skip += 100;
        }

        const finalMonths = [
            "Jan", "Feb", "Mar", "Apr",
            "May", "Jun", "Jul", "Aug",
            "Sep", "Oct", "Nov", "Dec"
        ];
        const monthlySalesRecord = Array(12).fill(0);
        const monthlyRevenueRecord = Array(12).fill(0);
        
        for(const pay of items){
            //count only currently captured INR payments
            if(pay.status !== "captured" || 
                pay.currency !== "INR"
            ) continue;
            const date = new Date(
                (pay.created_at + offset) * 1000
            );

            if(date.getUTCFullYear() !== year) continue;
            const month = date.getUTCMonth();
            monthlySalesRecord[month]++;
            monthlyRevenueRecord[month] += pay.amount;
        }

        res.status(200).json({
            success: true,
            message: "All Payments fetched Successfully",
            allPayments: {
                count: items.length,
                items: items.map(pay => ({
                    id: pay.id,
                    amount: pay.amount,
                    currency: pay.currency,
                    status: pay.status,
                    created_at: pay.created_at
                }))
            },
            finalMonths,
            monthlySalesRecord,

            //converting paise into rupees
            monthlyRevenueRecord: monthlyRevenueRecord.map(
                amount => amount/100
            )
        });
    }
    catch(e){
        return next(
            new AppError("Error during Fetching all Payments!!", 400)
        )
    }
}