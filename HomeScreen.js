import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { obtenerTodasLasPublicaciones } from './config/leerPublicaciones';
import { obtenerUrlOptimizada } from './config/cloudinary';
import { db } from './config/firebaseConfig';
import { doc, getDoc } from 'firebase/firestore';

export default function HomeScreen({ navigation }) {
  const [publicaciones, setPublicaciones] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [usuariosData, setUsuariosData] = useState({});

  const cargarPublicaciones = async () => {
    try {
      console.log('🔄 Cargando publicaciones en Home...');
      const todasLasPublicaciones = await obtenerTodasLasPublicaciones();
      setPublicaciones(todasLasPublicaciones);
      console.log(`✅ ${todasLasPublicaciones.length} publicaciones cargadas`);

      await cargarDatosUsuarios(todasLasPublicaciones);
    } catch (error) {
      console.error('❌ Error cargando publicaciones:', error);
    }
  };

  const cargarDatosUsuarios = async (publicaciones) => {
    try {
      const usuariosMap = {};
      
      const usuariosUnicos = [...new Set(publicaciones.map(pub => pub.usuarioId))];
      
      for (const usuarioId of usuariosUnicos) {
        if (usuarioId) {
          try {
            const usuarioRef = doc(db, 'users', usuarioId);
            const usuarioSnap = await getDoc(usuarioRef);
            
            if (usuarioSnap.exists()) {
              usuariosMap[usuarioId] = usuarioSnap.data();
              console.log(`✅ Usuario cargado: ${usuarioSnap.data().nombre}`);
            } else {
              usuariosMap[usuarioId] = {
                nombre: 'Usuario',
                apellido: '',
                fotoURL: '',
                intercambios: 0
              };
            }
          } catch (error) {
            console.error(`Error cargando usuario ${usuarioId}:`, error);
            usuariosMap[usuarioId] = {
              nombre: 'Usuario',
              apellido: '',
              fotoURL: '',
              intercambios: 0
            };
          }
        }
      }
      
      setUsuariosData(usuariosMap);
      console.log('📊 Datos de usuarios cargados:', Object.keys(usuariosMap).length);
    } catch (error) {
      console.error('Error cargando datos de usuarios:', error);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      cargarPublicaciones();
    }, [])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await cargarPublicaciones();
    setRefreshing(false);
  };

  const obtenerEmoji = (categoria) => {
    const emojis = {
      ropa: '👕',
      libros: '📚',
      herramientas: '🔧',
    };
    return emojis[categoria] || '📦';
  };

  //navegar al detalle de la publicación
  const handlePublicacionPress = (publicacion) => {
    console.log(`📦 Navegando al detalle de: ${publicacion.titulo}`);
    navigation.navigate('DetallePublicacion', { 
      publicacionId: publicacion.id 
    });
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar backgroundColor="#4ECDC4" barStyle="dark-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.logoIcon}>🐝</Text>
          <Text style={styles.appName}>SwAppie</Text>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            colors={['#4ECDC4']}
            tintColor="#4ECDC4"
          />
        }
      >
        {/* Publicaciones recientes */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Publicaciones Recientes</Text>
            <Text style={styles.sectionCount}>
              {publicaciones.length} {publicaciones.length === 1 ? 'publicación' : 'publicaciones'}
            </Text>
          </View>

          {publicaciones.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIllustration}>
                <Text style={styles.emptyBee}>🐝</Text>
                <Text style={styles.emptyIcon}>📭</Text>
              </View>
              <Text style={styles.emptyText}>No hay publicaciones aún</Text>
              <Text style={styles.emptySubtext}>
                ¡Sé el primero en publicar algo para empezar a intercambiar!
              </Text>
            </View>
          ) : (
            publicaciones.map((publicacion) => {
              const usuario = usuariosData[publicacion.usuarioId] || {
                nombre: 'Usuario',
                apellido: '',
                fotoURL: '',
                intercambios: 0
              };
              const nombreCompleto = `${usuario.nombre} ${usuario.apellido}`.trim() || 'Usuario';

              return (
                <TouchableOpacity
                  key={publicacion.id}
                  style={styles.postCard}
                  onPress={() => handlePublicacionPress(publicacion)}
                  activeOpacity={0.8}
                >
                  {/* Header de la publicación */}
                  <View style={styles.postHeader}>
                    <View style={styles.userInfo}>
                      <Image
                        source={{ 
                          uri: usuario.fotoURL 
                            ? obtenerUrlOptimizada(usuario.fotoURL, { width: 100, height: 100 })
                            : 'https://via.placeholder.com/100?text=👤'
                        }}
                        style={styles.userAvatar}
                      />
                      <View style={styles.userDetails}>
                        <Text style={styles.userName}>{nombreCompleto}</Text>
                        <Text style={styles.userIntercambios}>
                          {usuario.intercambios || 0} intercambios
                        </Text>
                      </View>
                    </View>
                  </View>
                  
                  {/* Contenido de la publicación */}
                  <View style={styles.postContent}>
                    <View style={styles.productImage}>
                      {publicacion.imagen ? (
                        <Image
                          source={{ 
                            uri: obtenerUrlOptimizada(publicacion.imagen, { 
                              width: 300, 
                              height: 200 
                            }) 
                          }}
                          style={styles.productImage}
                        />
                      ) : (
                        <View style={styles.imagePlaceholder}>
                          <Text style={styles.productIcon}>
                            {obtenerEmoji(publicacion.categoria)}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.postDetails}>
                      <Text style={styles.postTitle}>{publicacion.titulo}</Text>
                      <Text style={styles.postDescription} numberOfLines={2}>
                        {publicacion.descripcion}
                      </Text>
                      <View style={styles.ratingContainer}>
                        <View style={styles.estadoContainer}>
                          <View style={[
                            styles.estadoDot,
                            publicacion.estado === 'disponible' && styles.estadoDotDisponible,
                            publicacion.estado === 'en_negociacion' && styles.estadoDotNegociacion
                          ]} />
                          <Text style={styles.estadoTexto}>
                            {publicacion.estado === 'disponible' ? 'Disponible' : 'En negociación'}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </View>

                  {/* Accion intercambiar */}
                  <View style={styles.postActions}>
                   {/* <TouchableOpacity style={styles.swapButton}>
                      <Ionicons name="swap-horizontal" size={16} color="#333" />
                      <Text style={styles.swapText}>Intercambiar</Text>¨
                    </TouchableOpacity> */}
                  </View>
                </TouchableOpacity> 
              );
            })
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#4ECDC4',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoIcon: {
    fontSize: 28,
    marginRight: 10,
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    marginBottom: 25,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingHorizontal: 20,
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  sectionCount: {
    fontSize: 14,
    color: '#666',
    backgroundColor: '#E8FFF9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  postCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 15,
    padding: 15,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#E8FFF9',
  },
  postHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  userAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: '#E0E0E0',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  userIntercambios: {
    fontSize: 11,
    color: '#666',
  },
  postContent: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#E8FFF9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    overflow: 'hidden',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8FFF9',
  },
  productIcon: {
    fontSize: 30,
  },
  postDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  postTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  postDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 18,
    marginBottom: 8,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  estadoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  estadoDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  estadoDotDisponible: {
    backgroundColor: '#4CAF50',
  },
  estadoDotNegociacion: {
    backgroundColor: '#FF9800',
  },
  estadoTexto: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  postActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  swapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  swapText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginLeft: 6,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 40,
    paddingHorizontal: 20,
  },
  emptyIllustration: {
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyBee: {
    fontSize: 60,
    marginBottom: -30,
    zIndex: 2,
  },
  emptyIcon: {
    fontSize: 100,
    opacity: 0.7,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
});