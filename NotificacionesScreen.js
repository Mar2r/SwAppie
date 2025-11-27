import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth } from './config/auth';
import { obtenerNotificaciones, marcarComoLeida } from './config/notificaciones';
import { doc, getDoc, deleteDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from './config/firebaseConfig';
import { useFocusEffect } from '@react-navigation/native';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function NotificacionesScreen({ navigation }) {
  const [notificaciones, setNotificaciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      cargarNotificaciones();
    }, [])
  );

  const cargarNotificaciones = async () => {
    try {
      setCargando(true);
      const currentUser = auth.currentUser;

      if (!currentUser) {
        setCargando(false);
        return;
      }

      const notifs = await obtenerNotificaciones(currentUser.uid);
      setNotificaciones(notifs);
      setCargando(false);
    } catch (error) {
      console.error('Error al cargar notificaciones:', error);
      setCargando(false);
    }
  };

  const onRefresh = async () => {
    setRefrescando(true);
    await cargarNotificaciones();
    setRefrescando(false);
  };

  const handleBorrarTodas = () => {
    setMenuVisible(false);
    
    if (notificaciones.length === 0) {
      Alert.alert('Sin notificaciones', 'No hay notificaciones para eliminar');
      return;
    }

    Alert.alert(
      '🗑️ Borrar todas las notificaciones',
      '¿Estás seguro de eliminar TODAS tus notificaciones? Esta acción no se puede deshacer.',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar Todas',
          style: 'destructive',
          onPress: async () => {
            try {
              const currentUser = auth.currentUser;
              if (!currentUser) return;

              // Eliminar todas las notificaciones del usuario
              const notificacionesRef = collection(db, 'notificaciones');
              const q = query(notificacionesRef, where('usuarioId', '==', currentUser.uid));
              const querySnapshot = await getDocs(q);

              const deletePromises = querySnapshot.docs.map(documento => 
                deleteDoc(doc(db, 'notificaciones', documento.id))
              );

              await Promise.all(deletePromises);
              
              setNotificaciones([]);
              Alert.alert('✅ Listo', 'Todas las notificaciones han sido eliminadas');
            } catch (error) {
              console.error('Error al eliminar todas las notificaciones:', error);
              Alert.alert('Error', 'No se pudieron eliminar todas las notificaciones');
            }
          },
        },
      ]
    );
  };

  const handleEliminarNotificacion = (notificacion) => {
    Alert.alert(
      '🗑️ Eliminar notificación',
      '¿Estás seguro de eliminar esta notificación?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteDoc(doc(db, 'notificaciones', notificacion.id));
              setNotificaciones(notificaciones.filter(n => n.id !== notificacion.id));
              console.log('✅ Notificación eliminada');
            } catch (error) {
              console.error('Error al eliminar notificación:', error);
              Alert.alert('Error', 'No se pudo eliminar la notificación');
            }
          },
        },
      ]
    );
  };

  const handleNotificacionPress = async (notificacion) => {
    if (!notificacion.leida) {
      await marcarComoLeida(notificacion.id);
      await cargarNotificaciones();
    }

    if (notificacion.tipo === 'nueva_oferta') {
      navigation.navigate('DetalleOfertaTrueque', {
        truequeId: notificacion.truequeId,
        notificacionId: notificacion.id,
      });
    }

    if (notificacion.tipo === 'trueque_aceptado') {
      try {
        const truequeRef = doc(db, 'trueques', notificacion.truequeId);
        const truequeSnap = await getDoc(truequeRef);
        
        if (truequeSnap.exists()) {
          const truequeData = truequeSnap.data();
          navigation.navigate('DetallePublicacion', {
            publicacionId: truequeData.publicacionSolicitada,
          });
        }
      } catch (error) {
        console.error('Error al navegar:', error);
      }
    }
  };

  const renderRightActions = (notificacion) => {
    return (
      <TouchableOpacity
        style={styles.deleteButton}
        onPress={() => handleEliminarNotificacion(notificacion)}
      >
        <Ionicons name="trash" size={24} color="#fff" />
        <Text style={styles.deleteButtonText}>Eliminar</Text>
      </TouchableOpacity>
    );
  };

  const renderNotificacion = ({ item }) => {
    const esNuevaOferta = item.tipo === 'nueva_oferta';
    const esTruequeAceptado = item.tipo === 'trueque_aceptado';
    const esOfertaRechazada = item.tipo === 'oferta_rechazada';
    const esOfertaAceptadaPorMi = item.tipo === 'oferta_aceptada_por_mi';
    const esOfertaRechazadaPorMi = item.tipo === 'oferta_rechazada_por_mi';

    return (
      <Swipeable
        renderRightActions={() => renderRightActions(item)}
        overshootRight={false}
      >
        <TouchableOpacity
          style={[
            styles.notificacionCard,
            !item.leida && styles.notificacionNoLeida,
          ]}
          onPress={() => handleNotificacionPress(item)}
          activeOpacity={0.7}
        >
          <View style={styles.iconoContainer}>
            {esNuevaOferta && (
              <View style={[styles.icono, { backgroundColor: '#E8FFF9' }]}>
                <Ionicons name="swap-horizontal" size={24} color="#4ECDC4" />
              </View>
            )}
            {esTruequeAceptado && (
              <View style={[styles.icono, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
              </View>
            )}
            {esOfertaRechazada && (
              <View style={[styles.icono, { backgroundColor: '#FFEBEE' }]}>
                <Ionicons name="close-circle" size={24} color="#F44336" />
              </View>
            )}
            {esOfertaAceptadaPorMi && (
              <View style={[styles.icono, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="checkmark-done-circle" size={24} color="#4CAF50" />
              </View>
            )}
            {esOfertaRechazadaPorMi && (
              <View style={[styles.icono, { backgroundColor: '#F5F5F5' }]}>
                <Ionicons name="close-circle-outline" size={24} color="#999" />
              </View>
            )}
          </View>

          <View style={styles.contenidoContainer}>
            <Text style={styles.notificacionTitulo}>
              {esNuevaOferta && '📬 Nueva oferta de trueque'}
              {esTruequeAceptado && '✅ Trueque Aceptado'}
              {esOfertaRechazada && '❌ Oferta Rechazada'}
              {esOfertaAceptadaPorMi && '✅ Has aceptado esta oferta'}
              {esOfertaRechazadaPorMi && '❌ Has rechazado esta oferta'}
            </Text>
            
            <Text style={styles.notificacionMensaje}>{item.mensaje}</Text>
            
            <Text style={styles.notificacionFecha}>
              {new Date(item.fecha.toDate()).toLocaleDateString('es-ES', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </Text>

            {/* Botón "Ver Oferta" solo para nuevas ofertas */}
            {esNuevaOferta && (
              <TouchableOpacity
                style={styles.botonVerOferta}
                onPress={() => navigation.navigate('DetalleOfertaTrueque', {
                  truequeId: item.truequeId,
                  notificacionId: item.id,
                })}
              >
                <Ionicons name="eye" size={20} color="#fff" />
                <Text style={styles.botonVerOfertaTexto}>Ver Oferta</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Swipeable>
    );
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Notificaciones</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4ECDC4" />
          <Text style={styles.loadingText}>Cargando notificaciones...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Notificaciones</Text>
          <TouchableOpacity 
            style={styles.botonMenu}
            onPress={() => setMenuVisible(true)}
          >
            <Ionicons name="ellipsis-vertical" size={24} color="#333" />
          </TouchableOpacity>
        </View>

        {/* Modal de menú */}
        <Modal
          visible={menuVisible}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setMenuVisible(false)}
        >
          <TouchableOpacity 
            style={styles.modalOverlay}
            activeOpacity={1}
            onPress={() => setMenuVisible(false)}
          >
            <View style={styles.menuContainer}>
              <TouchableOpacity 
                style={styles.menuOption}
                onPress={handleBorrarTodas}
              >
                <Ionicons name="trash-outline" size={22} color="#F44336" />
                <Text style={styles.menuOptionText}>Eliminar todas</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Modal>

        {notificaciones.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🔔</Text>
            <Text style={styles.emptyText}>No tienes notificaciones</Text>
            <Text style={styles.emptySubtext}>
              Aquí aparecerán las ofertas de trueque y actualizaciones
            </Text>
          </View>
        ) : (
          <FlatList
            data={notificaciones}
            keyExtractor={(item) => item.id}
            renderItem={renderNotificacion}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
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
      </SafeAreaView>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 10,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
  },
  botonMenu: {
    position: 'absolute',
    right: 20,
    padding: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 60,
    paddingRight: 20,
  },
  menuContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 8,
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 5,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  menuOptionText: {
    fontSize: 16,
    color: '#F44336',
    fontWeight: '500',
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
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 80,
    marginBottom: 20,
    opacity: 0.3,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
    textAlign: 'center',
  },
  listContent: {
    padding: 20,
  },
  notificacionCard: {
    flexDirection: 'row',
    backgroundColor: '#F9F9F9',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  notificacionNoLeida: {
    backgroundColor: '#E8FFF9',
    borderColor: '#4ECDC4',
  },
  iconoContainer: {
    marginRight: 12,
  },
  icono: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contenidoContainer: {
    flex: 1,
  },
  notificacionTitulo: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 6,
  },
  notificacionMensaje: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 8,
  },
  notificacionFecha: {
    fontSize: 12,
    color: '#999',
    marginBottom: 10,
  },
  botonVerOferta: {
    flexDirection: 'row',
    backgroundColor: '#4ECDC4',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    gap: 8,
  },
  botonVerOfertaTexto: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  deleteButton: {
    backgroundColor: '#F44336',
    justifyContent: 'center',
    alignItems: 'center',
    width: 100,
    marginBottom: 12,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 4,
  },
});