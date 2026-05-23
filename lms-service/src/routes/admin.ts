import { Router } from "express";

const router = Router();

router.get("/course/:id", (req, res) => {
  const { id } = req.params;
  res.json({});
});
export default router;
