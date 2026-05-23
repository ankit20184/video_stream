import { Router } from "express";
import { S3Client, type PutObjectCommandInput } from "@aws-sdk/client-s3";
import multer from "multer";
import { Upload } from "@aws-sdk/lib-storage";

const router = Router();

const s3 = new S3Client({
  region: process.env.REGION,
  credentials: {
    accessKeyId: process.env.KEYID!,
    secretAccessKey: process.env.SECRET!,
  },
});

const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 1024 * 1024 * 500,
  },
});

router.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        msg: "file is not avialibale",
      });
    }
    const file = req.file;
    const fileName = `${Date.now()}--${file.originalname}`;

    const params: PutObjectCommandInput = {
      Bucket: process.env.BUCKET_NAME,
      Key: fileName,
      Body: file.buffer,
      ContentType: file.mimetype,
    };

    const parellupload = new Upload({
      client: s3,
      params,
    });

    await parellupload.done();

    const fileUrl = `https://${process.env.S3_BUCKET_NAME}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;
    return res.json({
      status: true,
      message: "file upload",
      fileUrl,
    });
  } catch (error) {
    console.error(error);
    res.status(400).json({
      message: "failed",
    });
  }
});

export default router;
