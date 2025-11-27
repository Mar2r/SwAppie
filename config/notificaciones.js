import { db } from './firebaseConfig';
import { collection, addDoc, query, where, getDocs, doc, updateDoc, orderBy, Timestamp } from 'firebase/firestore';

/**
 Crea una notificación
 */
export async function crearNotificacion({ usuarioId, tipo, truequeId, mensaje }) {
  try {
    const notificacionRef = await addDoc(collection(db, 'notificaciones'), {
      usuarioId,
      tipo,
      truequeId,
      mensaje,
      leida: false,
      fecha: Timestamp.now(),
    });

    console.log('✅ Notificación creada:', notificacionRef.id);
    return notificacionRef.id;
  } catch (error) {
    console.error('❌ Error al crear notificación:', error);
    throw error;
  }
}

/**
  Obtener notificaciones de un usuario
 */
export async function obtenerNotificaciones(usuarioId) {
  try {
    const notificacionesRef = collection(db, 'notificaciones');
    const q = query(
      notificacionesRef,
      where('usuarioId', '==', usuarioId),
      orderBy('fecha', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const notificaciones = [];
    
    querySnapshot.forEach((doc) => {
      notificaciones.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    return notificaciones;
  } catch (error) {
    console.error('❌ Error al obtener notificaciones:', error);
    throw error;
  }
}

/**
  Marcar una notificación como leída
 */
export async function marcarComoLeida(notificacionId) {
  try {
    const notificacionRef = doc(db, 'notificaciones', notificacionId);
    await updateDoc(notificacionRef, {
      leida: true,
    });
    
    console.log('✅ Notificación marcada como leída:', notificacionId);
  } catch (error) {
    console.error('❌ Error al marcar notificación como leída:', error);
    throw error;
  }
}

/**
 Cuenta notificaciones no leídas
 */
export async function contarNotificacionesNoLeidas(usuarioId) {
  try {
    const notificacionesRef = collection(db, 'notificaciones');
    const q = query(
      notificacionesRef,
      where('usuarioId', '==', usuarioId),
      where('leida', '==', false)
    );
    
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  } catch (error) {
    console.error('❌ Error al contar notificaciones no leídas:', error);
    return 0;
  }
}

/**
  Actualizar una notificación existente
 */
export async function actualizarNotificacion(notificacionId, cambios) {
  try {
    const notificacionRef = doc(db, 'notificaciones', notificacionId);
    await updateDoc(notificacionRef, cambios);
    
    console.log('✅ Notificación actualizada:', notificacionId);
  } catch (error) {
    console.error('❌ Error al actualizar notificación:', error);
    throw error;
  }
}