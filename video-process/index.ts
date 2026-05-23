import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import uploadRoute from "./routes/s3route";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use("/api", uploadRoute);

app.get("/health", (req, res) => {
  res.json({
    msg: "server is health",
  });
});

app.listen(port, () => {
  console.log(`server is running on ${port}`);
});
