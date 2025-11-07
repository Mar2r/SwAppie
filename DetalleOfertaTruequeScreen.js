import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { db } from './config/firebaseConfig';
import { auth } from './config/auth';
import { doc, getDoc } from 'firebase/firestore';
import { obtenerUrlOptimizada } from './config/cloudinary';
import { aceptarTrueque, rechazarTrueque } from './config/trueques';
import { crearNotificacion, marcarComoLeida, actualizarNotificacion } from './config/notificaciones';

export default function DetalleOfertaTruequeScreen({ route, navigation }) {
  const { truequeId, notificacionId } = route.params;
  
  const [cargando, setCargando] = useState(true);
  const [procesando, setProcesando] = useState(false);
  const [trueque, setTrueque] = useState(null);
  const [publicacionOfrecida, setPublicacionOfrecida] = useState(null);
  const [publicacionSolicitada, setPublicacionSolicitada] = useState(null);
  const [usuarioOferente, setUsuarioOferente] = useState(null);

  useEffect(() => {
    cargarDetalles();
  }, []);

  const cargarDetalles = async () => {
    try {
      setCargando(true);

      // Carga los datos del trueque
      const truequeRef = doc(db, 'trueques', truequeId);
      const truequeSnap = await getDoc(truequeRef);

      if (!truequeSnap.exists()) {
        Alert.alert('Error', 'Trueque no encontrado');
        navigation.goBack();
        return;
      }

      const truequeData = truequeSnap.data();
      setTrueque(truequeData);

      // Carga publicación que se está ofreciendo
      const pubOfrecidaRef = doc(db, 'publicaciones', truequeData.publicacionOfrecida);
      const pubOfrecidaSnap = await getDoc(pubOfrecidaRef);
      if (pubOfrecidaSnap.exists()) {
        setPublicacionOfrecida({ id: pubOfrecidaSnap.id, ...pubOfrecidaSnap.data() });
      }

      // Cargar publicación
      const pubSolicitadaRef = doc(db, 'publicaciones', truequeData.publicacionSolicitada);
      const pubSolicitadaSnap = await getDoc(pubSolicitadaRef);
      if (pubSolicitadaSnap.exists()) {
        setPublicacionSolicitada({ id: pubSolicitadaSnap.id, ...pubSolicitadaSnap.data() });
      }

      // Carga los datos del usuario oferente
      const usuarioRef = doc(db, 'users', truequeData.usuarioOferente);
      const usuarioSnap = await getDoc(usuarioRef);
      if (usuarioSnap.exists()) {
        setUsuarioOferente(usuarioSnap.data());
      }

      setCargando(false);
    } catch (error) {
      console.error('Error al cargar detalles:', error);
      Alert.alert('Error', 'No se pudo cargar la información');
      setCargando(false);
    }
  };

const handleAceptar = async () => {
  try {
    setProcesando(true);

    // Aceptar el trueque
    await aceptarTrueque(truequeId);

    // Obtiene nombre del usuario receptor
    const currentUser = auth.currentUser;
    const userRef = doc(db, 'users', currentUser.uid);
    const userSnap = await getDoc(userRef);
    let nombreReceptor = 'Un usuario';
    
    if (userSnap.exists()) {
      const userData = userSnap.data();
      nombreReceptor = `${userData.nombre} ${userData.apellido}`;
    }

    // Crea notificación para el oferente
    await crearNotificacion({
      usuarioId: trueque.usuarioOferente,
      tipo: 'trueque_aceptado',
      truequeId: truequeId,
      mensaje: `${nombreReceptor} aceptó tu oferta. Publicación: "${publicacionSolicitada?.titulo}"`,
    });

    // Actualizar la notificación original la del receptor
    if (notificacionId) {
      await actualizarNotificacion(notificacionId, {
        tipo: 'oferta_aceptada_por_mi',
        mensaje: `Has aceptado esta oferta - ${usuarioOferente?.nombre || 'Usuario'} ${usuarioOferente?.apellido || ''} - "${publicacionOfrecida?.titulo}"`,
        leida: true,
      });
    }

    setProcesando(false);

    Alert.alert(
      '✅ Trueque aceptado',
      'El usuario recibirá una notificación y podrán contactarse por WhatsApp',
      [
        {
          text: 'OK',
          onPress: () => navigation.navigate('Main', { screen: 'Notif.' }),
        },
      ]
    );
  } catch (error) {
    console.error('Error al aceptar:', error);
    Alert.alert('Error', 'No se pudo aceptar el trueque');
    setProcesando(false);
  }
};

const handleRechazar = () => {
  Alert.alert(
    'Rechazar oferta',
    '¿Estás seguro de rechazar esta oferta?',
    [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Rechazar',
        style: 'destructive',
        onPress: async () => {
          try {
            setProcesando(true);

            // Rechazar el trueque
            await rechazarTrueque(truequeId);

            // Obtener nombre del usuario actual receptor
            const currentUser = auth.currentUser;
            const userRef = doc(db, 'users', currentUser.uid);
            const userSnap = await getDoc(userRef);
            let nombreReceptor = 'Un usuario';
            
            if (userSnap.exists()) {
              const userData = userSnap.data();
              nombreReceptor = `${userData.nombre} ${userData.apellido}`;
            }

            // Crear notificación para el oferente
            await crearNotificacion({
              usuarioId: trueque.usuarioOferente,
              tipo: 'oferta_rechazada',
              truequeId: truequeId,
              mensaje: `${nombreReceptor} rechazó tu oferta. Publicación: "${publicacionSolicitada?.titulo}"`,
            });

            // Actualizar la notificación original la del receptor
            if (notificacionId) {
              await actualizarNotificacion(notificacionId, {
                tipo: 'oferta_rechazada_por_mi',
                mensaje: `Has rechazado esta oferta - ${usuarioOferente?.nombre || 'Usuario'} ${usuarioOferente?.apellido || ''} - "${publicacionOfrecida?.titulo}"`,
                leida: true,
              });
            }

            setProcesando(false);

            Alert.alert(
              'Oferta rechazada',
              'El usuario recibirá una notificación',
              [
                {
                  text: 'OK',
                  onPress: () => navigation.navigate('Main', { screen: 'Notif.' }),
                },
              ]
            );
          } catch (error) {
            console.error('Error al rechazar:', error);
            Alert.alert('Error', 'No se pudo rechazar el trueque');
            setProcesando(false);
          }
        },
      },
    ]
  );
};

  if (cargando) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4ECDC4" />
          <Text style={styles.loadingText}>Cargando oferta...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Oferta de Trueque</Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Info del usuario que ofrece */}
        <View style={styles.usuarioSection}>
          <Image
            source={{ uri: usuarioOferente?.fotoURL || 'https://via.placeholder.com/60' }}
            style={styles.usuarioFoto}
          />
          <View>
            <Text style={styles.usuarioNombre}>
              {usuarioOferente ? `${usuarioOferente.nombre} ${usuarioOferente.apellido}` : 'Usuario'}
            </Text>
            <Text style={styles.usuarioSubtitulo}>Te ofrece este artículo:</Text>
          </View>
        </View>

        {/* Publicación ofrecida */}
        {publicacionOfrecida && (
          <View style={styles.publicacionCard}>
            <Text style={styles.cardTitle}>📦 Te ofrece:</Text>
            <Image
              source={{
                uri: publicacionOfrecida.imagen
                  ? obtenerUrlOptimizada(publicacionOfrecida.imagen, { width: 600, height: 400 })
                  : 'https://via.placeholder.com/300',
              }}
              style={styles.publicacionImagen}
            />
            <View style={styles.publicacionInfo}>
              <View style={styles.categoriaChip}>
                <Text style={styles.categoriaEmoji}>
                  {publicacionOfrecida.categoria === 'ropa' ? '👕' : 
                   publicacionOfrecida.categoria === 'libros' ? '📚' : '🔧'}
                </Text>
                <Text style={styles.categoriaTexto}>
                  {publicacionOfrecida.categoria.charAt(0).toUpperCase() + 
                   publicacionOfrecida.categoria.slice(1)}
                </Text>
              </View>
              <Text style={styles.publicacionTitulo}>{publicacionOfrecida.titulo}</Text>
              <Text style={styles.publicacionDescripcion}>{publicacionOfrecida.descripcion}</Text>
            </View>
          </View>
        )}

        {/* Flecha de intercambio */}
        <View style={styles.intercambioIcono}>
          <Ionicons name="swap-vertical" size={40} color="#4ECDC4" />
        </View>

        {/* Tu publicación */}
        {publicacionSolicitada && (
          <View style={styles.publicacionCard}>
            <Text style={styles.cardTitle}>🎁 A cambio de tu:</Text>
            <Image
              source={{
                uri: publicacionSolicitada.imagen
                  ? obtenerUrlOptimizada(publicacionSolicitada.imagen, { width: 600, height: 400 })
                  : 'https://via.placeholder.com/300',
              }}
              style={styles.publicacionImagen}
            />
            <View style={styles.publicacionInfo}>
              <View style={styles.categoriaChip}>
                <Text style={styles.categoriaEmoji}>
                  {publicacionSolicitada.categoria === 'ropa' ? '👕' : 
                   publicacionSolicitada.categoria === 'libros' ? '📚' : '🔧'}
                </Text>
                <Text style={styles.categoriaTexto}>
                  {publicacionSolicitada.categoria.charAt(0).toUpperCase() + 
                   publicacionSolicitada.categoria.slice(1)}
                </Text>
              </View>
              <Text style={styles.publicacionTitulo}>{publicacionSolicitada.titulo}</Text>
              <Text style={styles.publicacionDescripcion}>{publicacionSolicitada.descripcion}</Text>
            </View>
          </View>
        )}

        {/* Botones de acción */}
        {trueque?.estado === 'pendiente' && (
          <View style={styles.botonesContainer}>
            <TouchableOpacity
              style={styles.botonRechazar}
              onPress={handleRechazar}
              disabled={procesando}
            >
              {procesando ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="close-circle" size={24} color="#fff" />
                  <Text style={styles.botonTexto}>Rechazar</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botonAceptar}
              onPress={handleAceptar}
              disabled={procesando}
            >
              {procesando ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={24} color="#fff" />
                  <Text style={styles.botonTexto}>Aceptar Trueque</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  usuarioSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
  },
  usuarioFoto: {
    width: 60,
    height: 60,
    borderRadius: 30,
    marginRight: 15,
    backgroundColor: '#E0E0E0',
  },
  usuarioNombre: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  usuarioSubtitulo: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  publicacionCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 15,
    overflow: 'hidden',
    marginBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    padding: 15,
    paddingBottom: 10,
  },
  publicacionImagen: {
    width: '100%',
    height: 200,
    backgroundColor: '#E0E0E0',
  },
  publicacionInfo: {
    padding: 15,
  },
  categoriaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8FFF9',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    alignSelf: 'flex-start',
    marginBottom: 10,
  },
  categoriaEmoji: {
    fontSize: 14,
    marginRight: 4,
  },
  categoriaTexto: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4ECDC4',
  },
  publicacionTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  publicacionDescripcion: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  intercambioIcono: {
    alignItems: 'center',
    marginVertical: 15,
  },
  botonesContainer: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 10,
  },
  botonRechazar: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#F44336',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonAceptar: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#4CAF50',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botonTexto: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});