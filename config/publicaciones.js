import { Platform } from 'react-native';
import { subirImagenACloudinary } from './cloudinary.js';
import { db } from './firebaseConfig'; 
import { auth } from './auth';
import { collection, addDoc, Timestamp } from 'firebase/firestore';

export async function crearPublicacion({ categoria, titulo, descripcion, imagen }) {
  try {
    const currentUser = auth.currentUser;
    
    if (!currentUser) {
      throw new Error('Debes iniciar sesión para publicar');
    }

    console.log('🚀 Subiendo imagen a Cloudinary...');
    const urlImagen = await subirImagenACloudinary(imagen);

    console.log('📝 Guardando datos en Firestore...');
    console.log('👤 Usuario actual:', currentUser.uid);
    
    const docRef = await addDoc(collection(db, 'publicaciones'), {
      categoria,
      titulo,
      descripcion,
      imagen: urlImagen,
      usuarioId: currentUser.uid,
      fecha: Timestamp.now(),
      estado: 'disponible', // lo mantiene como estado por defecto
    });

    console.log('✅ Publicación creada con ID:', docRef.id);
    return docRef.id;

  } catch (error) {
    console.error('❌ Error al crear publicación:', error);
    throw error;
  }
}