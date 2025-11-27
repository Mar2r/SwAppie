import { db } from './firebaseConfig';
import { auth } from './auth';
import { collection, addDoc, doc, getDoc, updateDoc, query, where, getDocs, Timestamp } from 'firebase/firestore';

/**
 Crea una solicitud de trueque
 */
export async function crearSolicitudTrueque({ publicacionSolicitada, publicacionOfrecida }) {
  try {
    const currentUser = auth.currentUser;
    
    if (!currentUser) {
      throw new Error('Debes iniciar sesión para ofrecer un trueque');
    }

    // Obtiene info de ambas publicaciones para validar
    const pubSolicitadaRef = doc(db, 'publicaciones', publicacionSolicitada);
    const pubSolicitadaSnap = await getDoc(pubSolicitadaRef);
    
    if (!pubSolicitadaSnap.exists()) {
      throw new Error('La publicación solicitada no existe');
    }

    const pubOfrecidaRef = doc(db, 'publicaciones', publicacionOfrecida);
    const pubOfrecidaSnap = await getDoc(pubOfrecidaRef);
    
    if (!pubOfrecidaSnap.exists()) {
      throw new Error('Tu publicación no existe');
    }

    const datosPublicacionSolicitada = pubSolicitadaSnap.data();
    const usuarioReceptor = datosPublicacionSolicitada.usuarioId;

    // Validar que no sea tu propia publicación
    if (usuarioReceptor === currentUser.uid) {
      throw new Error('No puedes ofrecer trueque en tu propia publicación');
    }

    // Crea el trueque
    const truequeRef = await addDoc(collection(db, 'trueques'), {
      publicacionOfrecida,
      publicacionSolicitada,
      usuarioOferente: currentUser.uid,
      usuarioReceptor,
      estado: 'pendiente',
      fecha: Timestamp.now(),
    });

    console.log('✅ Solicitud de trueque creada:', truequeRef.id);
    return truequeRef.id;

  } catch (error) {
    console.error('❌ Error al crear solicitud de trueque:', error);
    throw error;
  }
}

/**
 Obtener trueques recibidos por un usuario
 */
export async function obtenerTruequesRecibidos(usuarioId) {
  try {
    const truequesRef = collection(db, 'trueques');
    const q = query(
      truequesRef,
      where('usuarioReceptor', '==', usuarioId)
    );
    
    const querySnapshot = await getDocs(q);
    const trueques = [];
    
    querySnapshot.forEach((doc) => {
      trueques.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    return trueques;
  } catch (error) {
    console.error('❌ Error al obtener trueques recibidos:', error);
    throw error;
  }
}

/**
 Obtiene trueques enviados por un usuario
 */
export async function obtenerTruequesEnviados(usuarioId) {
  try {
    const truequesRef = collection(db, 'trueques');
    const q = query(
      truequesRef,
      where('usuarioOferente', '==', usuarioId)
    );
    
    const querySnapshot = await getDocs(q);
    const trueques = [];
    
    querySnapshot.forEach((doc) => {
      trueques.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    return trueques;
  } catch (error) {
    console.error('❌ Error al obtener trueques enviados:', error);
    throw error;
  }
}

/**
  Acepta un trueque
 */
export async function aceptarTrueque(truequeId) {
  try {
    const truequeRef = doc(db, 'trueques', truequeId);
    await updateDoc(truequeRef, {
      estado: 'aceptado',
      fechaRespuesta: Timestamp.now(),
    });
    
    console.log('✅ Trueque aceptado:', truequeId);
  } catch (error) {
    console.error('❌ Error al aceptar trueque:', error);
    throw error;
  }
}

/**
  Rechazar un trueque
 */
export async function rechazarTrueque(truequeId) {
  try {
    const truequeRef = doc(db, 'trueques', truequeId);
    await updateDoc(truequeRef, {
      estado: 'rechazado',
      fechaRespuesta: Timestamp.now(),
    });
    
    console.log('✅ Trueque rechazado:', truequeId);
  } catch (error) {
    console.error('❌ Error al rechazar trueque:', error);
    throw error;
  }
}