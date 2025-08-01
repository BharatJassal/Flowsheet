import { supabase } from './supabaseClient';

const BUCKET = 'pdfs';

export const uploadPdf = async (file, userId) => {
  const filePath = `${userId}/${Date.now()}_${file.name}`;

  
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file);

  if (uploadError) throw uploadError;

  const { error: dbError } = await supabase
    .from('pdfs')
    .insert([{ user_id: userId, file_path: filePath }]);

  if (dbError) throw dbError;

  return filePath;
};

export const listPdfs = async (userId) => {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .list(`${userId}`, { limit: 100 });

  if (error) throw error;

  return data;
};

export const getSignedUrl = async (filePath) => {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(filePath, 60 * 60);

  if (error) throw error;

  return data.signedUrl;
};

export const deletePdf = async (filePath) => {
  const { error } = await supabase.storage.from(BUCKET).remove([filePath]);

  if (error) throw error;
};
