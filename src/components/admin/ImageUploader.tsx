import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ImagePlus, X, Loader2 } from "lucide-react";
import { uploadImage } from "@/lib/cloudinary";
import { useServerFn } from "@tanstack/react-start";

interface ImageUploaderProps {
  images: string[];
  onChange: (images: string[]) => void;
  maxImages?: number;
}

export function ImageUploader({ images, onChange, maxImages = 6 }: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const uploadFn = useServerFn(uploadImage);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const newImages = [...images];
      for (let i = 0; i < files.length; i++) {
        if (newImages.length >= maxImages) break;
        
        const file = files[i];
        if (!file) continue;
        
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        
        const base64 = await base64Promise;
        const url = await uploadFn({ data: { fileBase64: base64, fileName: file.name } });
        newImages.push(url);
      }
      onChange(newImages);
    } catch (error) {
      console.error("Error uploading image:", error);
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const removeImage = (index: number) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    onChange(newImages);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((url, index) => (
          <div key={url + index} className="group relative aspect-square overflow-hidden rounded-lg border border-border">
            <img src={url} alt="Preview" className="h-full w-full object-cover" />
            <button
              onClick={() => removeImage(index)}
              className="absolute right-1 top-1 rounded-full bg-destructive p-1 text-white opacity-0 transition-opacity group-hover:opacity-100"
            >
              <X className="size-3" />
            </button>
          </div>
        ))}
        {images.length < maxImages && (
          <label className="flex aspect-square cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 transition-colors hover:bg-muted/50">
            {isUploading ? (
              <Loader2 className="size-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <ImagePlus className="size-6 text-muted-foreground" />
                <span className="mt-1 text-xs text-muted-foreground">Adicionar</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={handleFileChange}
              disabled={isUploading}
            />
          </label>
        )}
      </div>
      <p className="text-[10px] text-muted-foreground">
        Máximo de {maxImages} fotos. Use imagens de alta qualidade para melhor alcance.
      </p>
    </div>
  );
}
