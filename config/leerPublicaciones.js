import { db } from './firebaseConfig';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';

/**
 * Obtener publicaciones por categoría
  @param {string} categoria - 'ropa', 'libros', o 'herramientas'
  @returns {Promise<Array>} Array de publicaciones
 */
export async function obtenerPublicacionesPorCategoria(categoria) {
  try {
    console.log(`📚 Obteniendo publicaciones de: ${categoria}`);
    
    // Crea query para filtrar por categoría y ordena por fecha
    const publicacionesRef = collection(db, 'publicaciones');
    const q = query(
      publicacionesRef,
      where('categoria', '==', categoria),
      orderBy('fecha', 'desc')
    );
    
    // Ejecuta query
    const querySnapshot = await getDocs(q);
    
    // Convierte documentos a array
    const publicaciones = [];
    querySnapshot.forEach((doc) => {
      publicaciones.push({
        id: doc.id,
        ...doc.data(),
      });
    });
    
    console.log(`✅ Se encontraron ${publicaciones.length} publicaciones`);
    return publicaciones;
    
  } catch (error) {
    console.error('❌ Error al obtener publicaciones:', error);
    throw error;
  }
}

/**
  Obtener todas las publicaciones
  @returns {Promise<Array>} Array de todas las publicaciones
 */
export async function obtenerTodasLasPublicaciones() {
  try {
    console.log('📚 Obteniendo todas las publicaciones...');
    
    const publicacionesRef = collection(db, 'publicaciones');
    const q = query(publicacionesRef, orderBy('fecha', 'desc'));
    
    const querySnapshot = await getDocs(q);
    
    const publicaciones = [];
    querySnapshot.forEach((doc) => {
      publicaciones.push({
        id: doc.id,
        ...doc.data(),
      });
    });
    
    console.log(`✅ Total: ${publicaciones.length} publicaciones`);
    return publicaciones;
    
  } catch (error) {
    console.error('❌ Error al obtener publicaciones:', error);
    throw error;
  }
}