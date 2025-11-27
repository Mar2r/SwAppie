import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth } from './config/auth';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from './config/firebaseConfig';
import { crearSolicitudTrueque } from './config/trueques';
import { crearNotificacion } from './config/notificaciones';
import { obtenerUrlOptimizada } from './config/cloudinary';

export default function SeleccionarArticuloScreen({ route, navigation }) {
  const { publicacionSolicitada, usuarioReceptor, tituloPublicacion } = route.params;
  
  const [misPublicaciones, setMisPublicaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [seleccionada, setSeleccionada] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    cargarMisPublicaciones();
  }, []);

  const cargarMisPublicaciones = async () => {
    try {
      setCargando(true);
      const currentUser = auth.currentUser;

      if (!currentUser) {
        Alert.alert('Error', 'Debes iniciar sesión');
        navigation.goBack();
        return;
      }

      // Busca publicaciones del usuario actual
      const publicacionesRef = collection(db, 'publicaciones');
      const q = query(
        publicacionesRef,
        where('usuarioId', '==', currentUser.uid)
      );

      const querySnapshot = await getDocs(q);
      const publicaciones = [];

      querySnapshot.forEach((doc) => {
        publicaciones.push({
          id: doc.id,
          ...doc.data(),
        });
      });

      setMisPublicaciones(publicaciones);
      setCargando(false);
    } catch (error) {
      console.error('Error al cargar publicaciones:', error);
      Alert.alert('Error', 'No se pudieron cargar tus publicaciones');
      setCargando(false);
    }
  };

  const handleSeleccionar = (publicacion) => {
    setSeleccionada(publicacion.id);
  };

  const handleEnviarSolicitud = async () => {
    if (!seleccionada) {
      Alert.alert('Atención', 'Selecciona un artículo para ofrecer');
      return;
    }

    try {
      setEnviando(true);

      // Crea solicitud de trueque
      const truequeId = await crearSolicitudTrueque({
        publicacionSolicitada,
        publicacionOfrecida: seleccionada,
      });

      // Obtener info de la publicación seleccionada
      const pubSeleccionada = misPublicaciones.find(p => p.id === seleccionada);

      // Obtener info del usuario actual
      const currentUser = auth.currentUser;
      const userDoc = await getDocs(query(collection(db, 'users'), where('__name__', '==', currentUser.uid)));
      let nombreUsuario = 'Un usuario';
      
      if (!userDoc.empty) {
        const userData = userDoc.docs[0].data();
        nombreUsuario = `${userData.nombre} ${userData.apellido}`;
      }

      // Crear notificación para el receptor
      await crearNotificacion({
        usuarioId: usuarioReceptor,
        tipo: 'nueva_oferta',
        truequeId,
        mensaje: `${nombreUsuario} quiere intercambiar su "${pubSeleccionada.titulo}" por tu "${tituloPublicacion}"`,
      });

      setEnviando(false);

      Alert.alert(
        '✅ ¡Solicitud enviada!',
        'El usuario recibirá una notificación con tu oferta',
        [
          {
            text: 'OK',
            onPress: () => navigation.navigate('Main'),
          },
        ]
      );
    } catch (error) {
      console.error('Error al enviar solicitud:', error);
      setEnviando(false);
      Alert.alert('Error', error.message || 'No se pudo enviar la solicitud');
    }
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4ECDC4" />
          <Text style={styles.loadingText}>Cargando tus publicaciones...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Si no tiene publicaciones
  if (misPublicaciones.length === 0) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Seleccionar Artículo</Text>
          <View style={{ width: 24 }} />
        </View>

        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={styles.emptyTitle}>
            Aún no tienes artículos para intercambiar
          </Text>
          <Text style={styles.emptySubtitle}>
            ¡Publica algo primero para poder ofrecer trueques!
          </Text>
          <TouchableOpacity
            style={styles.publicarButton}
            onPress={() => navigation.navigate('Main', { screen: 'Publicar' })}
          >
            <Ionicons name="add-circle" size={24} color="#fff" />
            <Text style={styles.publicarButtonText}>Publicar Artículo</Text>
          </TouchableOpacity>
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
        <Text style={styles.headerTitle}>Seleccionar Artículo</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Instrucciones */}
      <View style={styles.instruccionesContainer}>
        <Ionicons name="information-circle" size={20} color="#4ECDC4" />
        <Text style={styles.instruccionesText}>
          Selecciona qué artículo quieres ofrecer a cambio
        </Text>
      </View>

      {/* Lista de publicaciones */}
      <FlatList
        data={misPublicaciones}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.publicacionCard,
              seleccionada === item.id && styles.publicacionCardSelected,
            ]}
            onPress={() => handleSeleccionar(item)}
            activeOpacity={0.7}
          >
            <Image
              source={{
                uri: item.imagen
                  ? obtenerUrlOptimizada(item.imagen, { width: 100, height: 100 })
                  : 'https://via.placeholder.com/100',
              }}
              style={styles.publicacionImagen}
            />
            <View style={styles.publicacionInfo}>
              <Text style={styles.publicacionTitulo}>{item.titulo}</Text>
              <Text style={styles.publicacionCategoria}>
                {item.categoria === 'ropa' ? '👕' : item.categoria === 'libros' ? '📚' : '🔧'}{' '}
                {item.categoria.charAt(0).toUpperCase() + item.categoria.slice(1)}
              </Text>
            </View>
            {seleccionada === item.id && (
              <Ionicons name="checkmark-circle" size={28} color="#4ECDC4" />
            )}
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

      {/* Botón enviar */}
      <View style={styles.bottomContainer}>
        <TouchableOpacity
          style={[
            styles.enviarButton,
            !seleccionada && styles.enviarButtonDisabled,
          ]}
          onPress={handleEnviarSolicitud}
          disabled={!seleccionada || enviando}
        >
          {enviando ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <>
              <Ionicons name="swap-horizontal" size={24} color="#fff" />
              <Text style={styles.enviarButtonText}>Enviar Solicitud</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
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
  instruccionesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8FFF9',
    padding: 15,
    marginHorizontal: 20,
    marginTop: 15,
    borderRadius: 10,
  },
  instruccionesText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: '#333',
  },
  listContent: {
    padding: 20,
    paddingBottom: 100,
  },
  publicacionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  publicacionCardSelected: {
    borderColor: '#4ECDC4',
    backgroundColor: '#E8FFF9',
  },
  publicacionImagen: {
    width: 70,
    height: 70,
    borderRadius: 8,
    backgroundColor: '#E0E0E0',
  },
  publicacionInfo: {
    flex: 1,
    marginLeft: 12,
  },
  publicacionTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  publicacionCategoria: {
    fontSize: 13,
    color: '#666',
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#fff',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
  },
  enviarButton: {
    flexDirection: 'row',
    backgroundColor: '#4ECDC4',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4ECDC4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  enviarButtonDisabled: {
    backgroundColor: '#CCC',
    shadowOpacity: 0,
    elevation: 0,
  },
  enviarButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptySubtitle: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  publicarButton: {
    flexDirection: 'row',
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  publicarButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});