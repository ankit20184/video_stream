import express, { Router } from "express";
import dotenv from "dotenv";
import cors from "cors";
import jwt from "jsonwebtoken";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();

dotenv.config();

const port = process.env.GATEWAY_PORT || 5004;

app.use(express.json());
app.use(cors());

const aunthicatJwt = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;

  if (authHeader) {
    const token = authHeader.split(" ")[1];
    jwt.verify(
      token,
      process.env.JWT_SECERT || "secert",
      (err: any, user: any) => {
        if (err) {
          return res.sendStatus(403);
        }
        req.user = user;
        next();
      },
    );
  } else {
    next();
  }
};

const ROUTES = [
  {
    url: "/api/v1/lms",
    auth: false,
    proxy: {
      target: process.env.LMS_SERVICE_URL || "http://localhost:5002",
      changeOrigin: true,
      pathRewrite: {
        ["^/api/v1/lms"]: "",
      },
    },
  },
  {
    url: "/api/v1/student",
    auth: false,
    proxy: {
      target: process.env.STUDENT_SERVICE_URL || "http://localhost:5003",
      changeOrigin: true,
      pathRewrite: {
        ["^/api/v1/student"]: "",
      },
    },
  },
];

ROUTES.forEach((route) => {
  if (route.auth) {
    app.use(route.url, aunthicatJwt, createProxyMiddleware(route.proxy as any));
  } else {
    app.use(route.url, createProxyMiddleware(route.proxy as any));
  }
});

app.get("/health", (req, res) => {
  res.json({
    msg: "OK",
  });
});
app.listen(port, () => {
  console.log(`API GATEWAY running on port ${port}`);
});
