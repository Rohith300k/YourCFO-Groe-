import { useState, useRef } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT" | "POST";
    url: string;
    objectKey?: string;
    directUpload?: boolean;
  }>;
  onComplete?: (result: { successful: { uploadURL: string; objectKey?: string }[] }) => void;
  buttonClassName?: string;
  children: ReactNode;
}

export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760, // 10MB default
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    
    // Validate file size
    if (file.size > maxFileSize) {
      toast({
        title: "File too large",
        description: `File must be smaller than ${Math.round(maxFileSize / (1024 * 1024))}MB`,
        variant: "destructive",
      });
      return;
    }

    // Validate file type (images only)
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    
    try {
      console.log("Getting upload parameters...");
      const { method, url, objectKey, directUpload } = await onGetUploadParameters();
      console.log("Upload URL received:", url, "Direct upload:", directUpload);

      let uploadResponse;
      
      if (directUpload) {
        // Direct upload to backend using FormData
        const formData = new FormData();
        formData.append('photo', file);
        
        uploadResponse = await fetch(url, {
          method,
          body: formData,
        });
      } else {
        // Traditional presigned URL upload
        uploadResponse = await fetch(url, {
          method,
          body: file,
          headers: {
            'Content-Type': file.type,
          },
        });
      }

      if (uploadResponse.ok) {
        console.log("Upload successful");
        
        let responseData;
        if (directUpload) {
          responseData = await uploadResponse.json();
          console.log("Direct upload response:", responseData);
        }
        
        onComplete?.({
          successful: [{ 
            uploadURL: url, 
            objectKey: responseData?.objectKey || objectKey
          }]
        });
        toast({
          title: "Success",
          description: "Photo uploaded successfully!",
        });
      } else {
        const errorText = await uploadResponse.text();
        throw new Error(`Upload failed: ${uploadResponse.status} - ${errorText}`);
      }
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description: "Failed to upload photo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      // Reset the input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/*"
        style={{ display: 'none' }}
      />
      <Button 
        onClick={handleFileSelect}
        disabled={isUploading}
        className={buttonClassName}
      >
        {isUploading ? "Uploading..." : children}
      </Button>
    </div>
  );
}