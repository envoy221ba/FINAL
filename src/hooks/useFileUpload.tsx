
import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export const useFileUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  // File size limit in bytes (100MB)
  const MAX_FILE_SIZE = 100 * 1024 * 1024;

  const uploadFile = async (file: File, notebookId: string, sourceId: string): Promise<string | null> => {
    try {
      setIsUploading(true);
      
      // Check file size before upload
      if (file.size > MAX_FILE_SIZE) {
        throw new Error(`File size (${Math.round(file.size / 1024 / 1024)}MB) exceeds the maximum limit of 100MB. Please use a smaller file.`);
      }
      
      // Get file extension
      const fileExtension = file.name.split('.').pop() || 'bin';
      
      // Create file path: sources/{notebook_id}/{source_id}.{extension}
      const filePath = `${notebookId}/${sourceId}.${fileExtension}`;
      
      console.log('Uploading file to:', filePath);
      
      // Upload file to Supabase storage
      const { data, error } = await supabase.storage
        .from('sources')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
          duplex: 'half'
        });

      if (error) {
        console.error('Upload error:', error);
        
        // Handle specific error cases
        if (error.message?.includes('exceeded the maximum allowed size') || 
            error.message?.includes('Payload too large') ||
            error.message?.includes('413')) {
          throw new Error(`File is too large. Maximum file size is 100MB. Your file is ${Math.round(file.size / 1024 / 1024)}MB.`);
        }
        
        throw error;
      }

      console.log('File uploaded successfully:', data);
      return filePath;
    } catch (error) {
      console.error('File upload failed:', error);
      toast({
        title: "Upload Error",
        description: error.message || `Failed to upload ${file.name}. Please try again.`,
        variant: "destructive",
      });
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const getFileUrl = (filePath: string): string => {
    const { data } = supabase.storage
      .from('sources')
      .getPublicUrl(filePath);
    
    return data.publicUrl;
  };

  return {
    uploadFile,
    getFileUrl,
    isUploading,
  };
};
