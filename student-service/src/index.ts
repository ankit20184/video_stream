import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";
import Razorpay from "razorpay";
import crypto from "crypto";

dotenv.config();
const app = express();
const port = process.env.PORT || 5003;
const connectionString = `${process.env.DATABASE_URL}`;
const adapter = new PrismaPg({ connectionString });
const client = new PrismaClient({ adapter });

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({
    status: "Student service is health",
  });
});
app.post("/payments/create-order", async (req, res) => {
  const { courseId } = req.body;
  try {
    const course = await client.course.findUnique({
      where: { id: courseId as string },
    });
    if (!course) {
      return res.status(404).json({ error: "course not found" });
    }

    const ticket = {
      amount: Math.round(course.price * 100),
      currency: "INR",
      receipt: `recpt_${courseId.substring(0, 10)}_${req.user.id.substring(0, 10)}`,
    };
    const order = await razorpay.orders.create(ticket);
    res.json(order);
  } catch (error) {
    console.error("Razorpay order error", error);
    res.status(500).json({ payment: "Failed to create order" });
  }
});

app.post("/payments/verfiy-payments", async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    courseId,
  } = req.body;

  const key_secret = process.env.RAZORPAY_KEY_SECRET || "dummy_secret";

  const hmac = crypto
    .createHmac("sha256", key_secret)
    .update(razorpay_order_id + "|" + razorpay_payment_id)
    .digest("hex");

  if (hmac === razorpay_signature) {
    try {
      await client.user.update({
        where: {
          id: req.user.id,
        },
        data: {
          courses: {
            connect: {
              id: courseId as string,
            },
          },
        },
      });
      res.json({
        success: true,
        message: "payment verfied",
      });
    } catch (error) {
      console.error("Enrolment error", error);
      res.status(500).json({
        success: false,
        messahe: "payment failed",
      });
    }
  } else {
    res
      .status(400)
      .json({ success: false, message: "Invalid payment signature" });
  }
});
app.listen(port, () => {
  console.log(`Studen service running on ${port}`);
});
