import { S3Client } from "@aws-sdk/client-s3";

export const handler = async (event: any) => {
  console.log("video process trigged");
  try {
    const record = event.Recored[0];
    const bucket = record.bucket.name;
    const key = decodeURIComponent(record.s3.object.key.replace(/\+/g, " "));

    console.log(`Processing file from bucket: ${bucket}, key: ${key}`);

    const videoId = key.split("/").pop()?.split(".")[0];
    if (!videoId) throw new Error("Could not extract videoId from key");

    // 1.5 Fetch S3 Metadata for Video Name
    const { HeadObjectCommand } = await import("@aws-sdk/client-s3");
    const s3 = new (await import("@aws-sdk/client-s3")).S3Client({
      region: process.env.AWS_REGION,
    });
    const metadataResponse = await s3.send(
      new HeadObjectCommand({ Bucket: bucket, Key: key }),
    );
    const videoName = metadataResponse.Metadata?.name || "Processed Video";
    console.log(`Video name from metadata: ${videoName}`);

    // 2. Process Video (Transcode + Generate Unique Keys)
    const result = await processVideo(key, videoId);

    console.log("Processing complete. Updating DB...", result);

    // 3. Update Main API with Keys
    let apiBase = process.env.API_URL;
    if (!apiBase) throw new Error("API_URL environment variable is not set");
    if (!apiBase.includes("/api/v1/lms")) {
      apiBase = `${apiBase.replace(/\/$/, "")}/api/v1/lms`;
    }

    const apiResponse = await fetch(`${apiBase}/admin/videos/complete`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.ADMIN_SERVICE_TOKEN}`,
      },
      body: JSON.stringify({
        videoId: videoId,
        name: videoName,
        videoUrl: result.playlistUrl,
        encryptionKey: result.key, // Unique Hex Key
        iv: result.iv, // Unique Hex VI
        qualities: ["1080p", "480p"],
      }),
    });

    if (!apiResponse.ok) {
      throw new Error(`API Update failed: ${apiResponse.statusText}`);
    }

    return {
      statusCode: 200,
      body: JSON.stringify({ message: "Processing successful", result }),
    };
  } catch (error: any) {
    console.error("Handler Error:", error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        message: "Error processing video",
        error: error.message,
      }),
    };
  }
};
