import { Platform } from 'react-native';

const CLOUDINARY_CONFIG = {
  cloudName: 'dqvrvavx9',
  uploadPreset: 'SwAppie_fotos',
  apiKey: '321435775397298',
};

export async function subirImagenACloudinary(uri) {
  try {
    const formData = new FormData();
    let fileUri = uri;
    if (Platform.OS === 'ios') {
      fileUri = fileUri.replace('file://', '');
    }

    formData.append('file', { 
      uri: fileUri, 
      type: 'image/jpeg', 
      name: `foto_${Date.now()}.jpg` 
    });
    formData.append('upload_preset', CLOUDINARY_CONFIG.uploadPreset);
    formData.append('folder', 'publicaciones');

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CONFIG.cloudName}/image/upload`;
    const response = await fetch(cloudinaryUrl, { 
      method: 'POST', 
      body: formData 
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error?.message || "Error al subir a Cloudinary");
    }

    console.log('✅ Imagen subida a Cloudinary:', data.secure_url);
    return data.secure_url;
    
  } catch (error) {
    console.error("❌ Error al subir imagen a Cloudinary:", error);
    throw new Error("No se pudo subir la imagen");
  }
}

export function obtenerUrlOptimizada(url, options = {}) {
  const { width = 800, height = 600, quality = 'auto' } = options;
  if (!url || !url.includes('cloudinary.com')) return url;
  
  const urlParts = url.split('/upload/');
  if (urlParts.length < 2) return url;
  
  const transformacion = `w_${width},h_${height},c_limit,q_${quality}`;
  return `${urlParts[0]}/upload/${transformacion}/${urlParts[1]}`;
}

export default CLOUDINARY_CONFIG;