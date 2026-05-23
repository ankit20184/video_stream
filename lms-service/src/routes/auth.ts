import { Router } from "express";
import { PrismaClient } from "../generated/prisma/client";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
const router = Router();
const prisma = new PrismaClient();

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
const JWT_SECERT = process.env.JWT_SECERE || "your_jwt_secert";

router.post("/google", async (req, res) => {
  const { token } = req.body;
  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return res.status(400).json({
        msg: "Invalid token",
      });
    }
    const { email, sub } = payload;

    const isAdmin = email === "ankitcry823@gmail.com";

    const user = prisma.user.upsert({
      where: { email },
      update: { role: isAdmin ? "ADMIN" : undefined },
      create: {
        email,
        role: isAdmin ? "ADIMN" : "USER",
      },
    });

    const appToken = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECERT,
      { expire: "24h" },
    );
    res.json({
      token: appToken,
      user,
    });
  } catch (error) {
    console.error("Auth Error:", error);
    res.status(401).json({ error: "Authentication failed" });
  }
});
export default router;
