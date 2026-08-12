import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import CryptoJS from "crypto-js";

export const uploadImage = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ 
    fileBase64: z.string(),
    fileName: z.string().optional() 
  }).parse(data))
  .handler(async ({ data }) => {
    const cloudName = process.env['CLOUDINARY_CLOUD_NAME'] || 'emrf5w2p';
    const apiKey = process.env['CLOUDINARY_API_KEY'] || '528158477698423';
    const apiSecret = process.env['CLOUDINARY_API_SECRET'] || '6-YjUnSot6meGmMCdz21xSGbflE';

    const timestamp = Math.round(new Date().getTime() / 1000);
    const signature = CryptoJS.SHA1(`timestamp=${timestamp}${apiSecret}`).toString();
    
    const formData = new FormData();
    formData.append("file", data.fileBase64);
    formData.append("timestamp", timestamp.toString());
    formData.append("api_key", apiKey);
    formData.append("signature", signature);
    
    try {
      const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
        method: "POST",
        body: formData,
      });
      
      const result = await response.json();
      
      if (result.error) {
        console.error("Cloudinary error response:", result.error);
        throw new Error(result.error.message || "Failed to upload image to Cloudinary");
      }
      
      return result.secure_url;
    } catch (error) {
      console.error("Cloudinary upload error:", error);
      throw error;
    }
  });
