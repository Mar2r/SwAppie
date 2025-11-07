import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Modal,
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, getDocs, deleteDoc, doc, updateDoc, increment } from "firebase/firestore";
import { db } from "./config/firebaseConfig";
import { auth } from "./config/auth";
import { obtenerUrlOptimizada } from './config/cloudinary';
import { useFocusEffect } from '@react-navigation/native';

export default function MisPublicacionesScreen({ navigation }) {
  const [publicaciones, setPublicaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [publicacionSeleccionada, setPublicacionSeleccionada] = useState(null);
  
  // Estados para modales
  const [modalEliminarVisible, setModalEliminarVisible] = useState(false);
  const [modalCompletarVisible, setModalCompletarVisible] = useState(false);
  const [modalCargandoVisible, setModalCargandoVisible] = useState(false);
  const [modalExitoVisible, setModalExitoVisible] = useState(false);
  const [mensajeExito, setMensajeExito] = useState({ titulo: '', subtitulo: '' });

  useFocusEffect(
    React.useCallback(() => {
      cargarPublicaciones();
    }, [])
  );

  const cargarPublicaciones = async () => {
    try {
      setCargando(true);
      const user = auth.currentUser;
      
      if (!user) {
        setCargando(false);
        return;
      }

      const q = query(
        collection(db, "publicaciones"),
        where("usuarioId", "==", user.uid)
      );
      
      const querySnapshot = await getDocs(q);
      const userPosts = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      
      setPublicaciones(userPosts);
      setCargando(false);
    } catch (error) {
      console.error('Error al cargar publicaciones:', error);
      setCargando(false);
    }
  };

  const onRefresh = async () => {
    setRefrescando(true);
    await cargarPublicaciones();
    setRefrescando(false);
  };

  const mostrarMenu = (publicacion) => {
    setPublicacionSeleccionada(publicacion);
    setModalVisible(true);
  };

  const handleEditar = () => {
    setModalVisible(false);
    navigation.navigate('EditarPublicacion', {
      publicacion: publicacionSeleccionada,
    });
  };

  // NUEVO: Bloquear/Desbloquear publicación
  const handleCambiarEstado = async () => {
    setModalVisible(false);
    
    const nuevoEstado = publicacionSeleccionada.estado === 'en_negociacion' ? 'disponible' : 'en_negociacion';
    const textoEstado = nuevoEstado === 'en_negociacion' ? 'bloqueada' : 'desbloqueada';
    
    Alert.alert(
      nuevoEstado === 'en_negociacion' ? '🔒 Bloquear publicación' : '🔓 Desbloquear publicación',
      nuevoEstado === 'en_negociacion' 
        ? '¿Marcar como "En negociación"? Los demás usuarios no podrán ofrecer trueques.'
        : '¿Volver a hacer disponible esta publicación?',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: nuevoEstado === 'en_negociacion' ? 'Bloquear' : 'Desbloquear',
          onPress: async () => {
            setModalCargandoVisible(true);
            
            try {
              const publicacionRef = doc(db, 'publicaciones', publicacionSeleccionada.id);
              await updateDoc(publicacionRef, {
                estado: nuevoEstado
              });
              
              setModalCargandoVisible(false);
              setMensajeExito({
                titulo: nuevoEstado === 'en_negociacion' ? '🔒 Bloqueada' : '🔓 Desbloqueada',
                subtitulo: `Tu publicación ahora está ${textoEstado}`
              });
              setModalExitoVisible(true);
              
              await cargarPublicaciones();
            } catch (error) {
              console.error('Error al cambiar estado:', error);
              setModalCargandoVisible(false);
              Alert.alert('Error', 'No se pudo cambiar el estado');
            }
          }
        }
      ]
    );
  };

  const handleEliminar = () => {
    setModalVisible(false);
    setTimeout(() => {
      setModalEliminarVisible(true);
    }, 300);
  };

  const confirmarEliminar = async () => {
    setModalEliminarVisible(false);
    
    setTimeout(() => {
      setModalCargandoVisible(true);
    }, 100);
    
    try {
      await deleteDoc(doc(db, "publicaciones", publicacionSeleccionada.id));
      
      setModalCargandoVisible(false);
      
      setTimeout(() => {
        setMensajeExito({
          titulo: '🗑️ Eliminado',
          subtitulo: 'Tu publicación ha sido eliminada correctamente'
        });
        setModalExitoVisible(true);
      }, 100);
      
      await cargarPublicaciones();
    } catch (error) {
      console.error('Error al eliminar:', error);
      setModalCargandoVisible(false);
      Alert.alert('Error', 'No se pudo eliminar la publicación');
    }
  };

  const handleMarcarCompletado = () => {
    setModalVisible(false);
    setTimeout(() => {
      setModalCompletarVisible(true);
    }, 300);
  };

  const confirmarCompletado = async () => {
    setModalCompletarVisible(false);
    setModalCargandoVisible(true);
    
    try {
      const user = auth.currentUser;
      
      await deleteDoc(doc(db, "publicaciones", publicacionSeleccionada.id));
      
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        intercambios: increment(1)
      });
      
      setModalCargandoVisible(false);
      setMensajeExito({
        titulo: '🎉 ¡Excelente!',
        subtitulo: 'Intercambio registrado correctamente.\n+1 intercambio completado'
      });
      setModalExitoVisible(true);
      
      await cargarPublicaciones();
    } catch (error) {
      console.error('Error al marcar como completado:', error);
      setModalCargandoVisible(false);
      Alert.alert('Error', 'No se pudo completar la operación');
    }
  };

  const cerrarModalExito = () => {
    setModalExitoVisible(false);
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.cargandoContainer} edges={['top']}>
        <ActivityIndicator size="large" color="#4ECDC4" />
        <Text style={styles.cargandoText}>Cargando publicaciones...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Mis Publicaciones</Text>
        <View style={{ width: 24 }} />
      </View>

      {publicaciones.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyIcon}>📦</Text>
          <Text style={styles.emptyText}>No tienes publicaciones</Text>
          <Text style={styles.emptySubtext}>
            ¡Publica tu primer artículo para empezar a intercambiar!
          </Text>
          <TouchableOpacity
            style={styles.publicarButton}
            onPress={() => navigation.navigate('Main', { screen: 'Publicar' })}
          >
            <Ionicons name="add-circle" size={24} color="#fff" />
            <Text style={styles.publicarButtonText}>Publicar Artículo</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={publicaciones}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.publicacionCard}>
              <Image
                source={{
                  uri: item.imagen
                    ? obtenerUrlOptimizada(item.imagen, { width: 400, height: 300 })
                    : 'https://via.placeholder.com/300',
                }}
                style={styles.publicacionImagen}
              />
              
              {/* NUEVO: Badge de estado */}
              {item.estado === 'en_negociacion' && (
                <View style={styles.badgeNegociacion}>
                  <Ionicons name="lock-closed" size={14} color="#fff" />
                  <Text style={styles.badgeTexto}>En Negociación</Text>
                </View>
              )}
              
              <TouchableOpacity
                style={styles.menuButton}
                onPress={() => mostrarMenu(item)}
              >
                <Ionicons name="ellipsis-vertical" size={24} color="#333" />
              </TouchableOpacity>

              <View style={styles.publicacionInfo}>
                <View style={styles.categoriaChip}>
                  <Text style={styles.categoriaEmoji}>
                    {item.categoria === 'ropa' ? '👕' : 
                     item.categoria === 'libros' ? '📚' : '🔧'}
                  </Text>
                  <Text style={styles.categoriaTexto}>
                    {item.categoria.charAt(0).toUpperCase() + item.categoria.slice(1)}
                  </Text>
                </View>

                <Text style={styles.publicacionTitulo}>{item.titulo}</Text>
                <Text style={styles.publicacionDescripcion} numberOfLines={2}>
                  {item.descripcion}
                </Text>

                {item.fecha && (
                  <Text style={styles.publicacionFecha}>
                    Publicado el {new Date(item.fecha.toDate()).toLocaleDateString('es-ES')}
                  </Text>
                )}
              </View>
            </View>
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={onRefresh}
              colors={['#4ECDC4']}
              tintColor="#4ECDC4"
            />
          }
        />
      )}

      {/* MODAL DE MENÚ DE OPCIONES - ACTUALIZADO */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay} 
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {publicacionSeleccionada?.titulo || 'Opciones'}
            </Text>
            
            {/* NUEVO: Opción de bloquear/desbloquear */}
            <TouchableOpacity 
              style={styles.modalOption}
              onPress={handleCambiarEstado}
            >
              <Ionicons 
                name={publicacionSeleccionada?.estado === 'en_negociacion' ? "lock-open" : "lock-closed"} 
                size={24} 
                color="#FF9800" 
              />
              <Text style={styles.modalOptionText}>
                {publicacionSeleccionada?.estado === 'en_negociacion' 
                  ? '🔓 Desbloquear publicación' 
                  : '🔒 Marcar en negociación'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalOption}
              onPress={handleMarcarCompletado}
            >
              <Ionicons name="checkmark-circle" size={24} color="#4ECDC4" />
              <Text style={styles.modalOptionText}>✅ Marcar como completado</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalOption}
              onPress={handleEditar}
            >
              <Ionicons name="create" size={24} color="#4ECDC4" />
              <Text style={styles.modalOptionText}>✏️ Editar</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.modalOption, styles.modalOptionDelete]}
              onPress={handleEliminar}
            >
              <Ionicons name="trash" size={24} color="#FF4444" />
              <Text style={[styles.modalOptionText, styles.modalOptionTextDelete]}>
                🗑️ Eliminar
              </Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.modalOption, styles.modalOptionCancel]}
              onPress={() => setModalVisible(false)}
            >
              <Ionicons name="close-circle" size={24} color="#999" />
              <Text style={styles.modalOptionTextCancel}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* MODALES DE CONFIRMACIÓN (sin cambios) */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalEliminarVisible}
        onRequestClose={() => setModalEliminarVisible(false)}
      >
        <View style={styles.modalConfirmacionOverlay}>
          <View style={styles.modalConfirmacionContent}>
            <View style={styles.iconoAdvertencia}>
              <Ionicons name="warning" size={80} color="#FF9800" />
            </View>

            <Text style={styles.modalConfirmacionTitulo}>⚠️ Eliminar publicación</Text>
            <Text style={styles.modalConfirmacionSubtitulo}>
              ¿Estás seguro? Esta acción no se puede deshacer.
            </Text>

            <View style={styles.botonesConfirmacion}>
              <TouchableOpacity 
                style={styles.botonCancelar}
                onPress={() => setModalEliminarVisible(false)}
              >
                <Text style={styles.botonCancelarText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.botonEliminar}
                onPress={confirmarEliminar}
              >
                <Text style={styles.botonEliminarText}>Eliminar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalCompletarVisible}
        onRequestClose={() => setModalCompletarVisible(false)}
      >
        <View style={styles.modalConfirmacionOverlay}>
          <View style={styles.modalConfirmacionContent}>
            <View style={styles.iconoAdvertencia}>
              <Ionicons name="checkmark-circle" size={80} color="#4ECDC4" />
            </View>

            <Text style={styles.modalConfirmacionTitulo}>✅ Intercambio completado</Text>
            <Text style={styles.modalConfirmacionSubtitulo}>
              ¿Completaste el intercambio de este artículo?{'\n\n'}
              Esto eliminará la publicación y sumará +1 a tus intercambios realizados.
            </Text>

            <View style={styles.botonesConfirmacion}>
              <TouchableOpacity 
                style={styles.botonCancelar}
                onPress={() => setModalCompletarVisible(false)}
              >
                <Text style={styles.botonCancelarText}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.botonConfirmar}
                onPress={confirmarCompletado}
              >
                <Text style={styles.botonConfirmarText}>Confirmar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalCargandoVisible}
        onRequestClose={() => {}}
      >
        <View style={styles.modalCargandoOverlay}>
          <View style={styles.modalCargandoContent}>
            <Text style={styles.modalCargandoTitulo}>Procesando</Text>
            <Text style={styles.modalCargandoSubtitulo}>
              Por favor espera un momento...
            </Text>
            
            <View style={styles.iconoCargando}>
              <ActivityIndicator size="large" color="#4ECDC4" />
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalExitoVisible}
        onRequestClose={cerrarModalExito}
      >
        <TouchableOpacity 
          style={styles.modalExitoOverlay}
          activeOpacity={1}
          onPress={cerrarModalExito}
        >
          <View style={styles.modalExitoContent}>
            <View style={styles.iconoExito}>
              <Ionicons name="checkmark-circle" size={100} color="#4ECDC4" />
            </View>
            
            <Text style={styles.modalExitoTitulo}>{mensajeExito.titulo}</Text>
            <Text style={styles.modalExitoSubtitulo}>
              {mensajeExito.subtitulo}
            </Text>

            <TouchableOpacity 
              style={styles.modalExitoButton}
              onPress={cerrarModalExito}
            >
              <Text style={styles.modalExitoButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  cargandoContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  cargandoText: {
    marginTop: 10,
    color: "#4ECDC4",
    fontSize: 16,
  },
  container: {
    flex: 1,
    backgroundColor: "#fff",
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
  listContent: {
    padding: 20,
    paddingBottom: 40,
  },
  publicacionCard: {
    backgroundColor: '#F9F9F9',
    borderRadius: 15,
    marginBottom: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  publicacionImagen: {
    width: '100%',
    height: 200,
    backgroundColor: '#E0E0E0',
  },
  // NUEVO: Badge de estado
  badgeNegociacion: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 152, 0, 0.95)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  badgeTexto: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  menuButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 20,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 3,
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
    marginBottom: 8,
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
    marginBottom: 5,
  },
  publicacionDescripcion: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  publicacionFecha: {
    fontSize: 12,
    color: '#999',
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
  emptyText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 10,
  },
  emptySubtext: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 20,
    paddingBottom: 40,
    paddingHorizontal: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    padding: 18,
    marginBottom: 12,
  },
  modalOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginLeft: 15,
  },
  modalOptionDelete: {
    backgroundColor: '#FFF0F0',
  },
  modalOptionTextDelete: {
    color: '#FF4444',
  },
  modalOptionCancel: {
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  modalOptionTextCancel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#999',
    marginLeft: 15,
  },
  modalConfirmacionOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  modalConfirmacionContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 30,
    paddingHorizontal: 25,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  iconoAdvertencia: {
    marginBottom: 20,
  },
  modalConfirmacionTitulo: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalConfirmacionSubtitulo: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  botonesConfirmacion: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  botonCancelar: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  botonCancelarText: {
    color: '#666',
    fontSize: 16,
    fontWeight: 'bold',
  },
  botonEliminar: {
    flex: 1,
    backgroundColor: '#FF4444',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#FF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  botonEliminarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  botonConfirmar: {
    flex: 1,
    backgroundColor: '#4ECDC4',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#4ECDC4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  botonConfirmarText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalCargandoOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  modalCargandoContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 40,
    paddingHorizontal: 30,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  modalCargandoTitulo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  modalCargandoSubtitulo: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  iconoCargando: {
    marginTop: 20,
    marginBottom: 20,
  },
  modalExitoOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  modalExitoContent: {
    backgroundColor: '#fff',
    borderRadius: 20,
    paddingVertical: 40,
    paddingHorizontal: 30,
    alignItems: 'center',
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 10,
  },
  iconoExito: {
    marginBottom: 20,
  },
  modalExitoTitulo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  modalExitoSubtitulo: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  modalExitoButton: {
    backgroundColor: '#4ECDC4',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 60,
    shadowColor: '#4ECDC4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  modalExitoButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});