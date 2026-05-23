import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import cors from "cors";
dotenv.config();

const app = express();
const port = process.env.PORT || 5002;

app.use(
  cors({
    origin: [process.env.frontend || "http:localhost:3000"],
    credentials: true,
  }),
);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(cookieParser());

app.get("/health", (req, res) => {
  res.json({
    msg: "lms-service is health",
  });
});
app.listen(port, () => {
  console.log(`API Gateway service running on port ${port}`);
});
