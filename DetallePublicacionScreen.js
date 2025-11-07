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
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth } from './config/auth';
import { db } from './config/firebaseConfig';
import { doc, getDoc, query, collection, where, getDocs } from 'firebase/firestore';
import { obtenerUrlOptimizada } from './config/cloudinary';

export default function DetallePublicacionScreen({ route, navigation }) {
  const { publicacionId } = route.params;
  const [publicacion, setPublicacion] = useState(null);
  const [usuarioPublicador, setUsuarioPublicador] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [truequeAceptado, setTruequeAceptado] = useState(false);

  useEffect(() => {
    cargarDetalles();
  }, []);

  const cargarDetalles = async () => {
    try {
      setCargando(true);

      const publicacionRef = doc(db, 'publicaciones', publicacionId);
      const publicacionSnap = await getDoc(publicacionRef);

      if (!publicacionSnap.exists()) {
        Alert.alert('Error', 'Publicación no encontrada');
        navigation.goBack();
        return;
      }

      const datosPublicacion = {
        id: publicacionSnap.id,
        ...publicacionSnap.data(),
      };
      setPublicacion(datosPublicacion);

      console.log('📦 Publicación cargada:', datosPublicacion.titulo);
      console.log('📊 Estado:', datosPublicacion.estado); 

      if (datosPublicacion.usuarioId) {
        const usuarioRef = doc(db, 'users', datosPublicacion.usuarioId);
        const usuarioSnap = await getDoc(usuarioRef);
        
        if (usuarioSnap.exists()) {
          const datosUsuario = usuarioSnap.data();
          setUsuarioPublicador(datosUsuario);
        } else {
          setUsuarioPublicador({
            nombre: 'Usuario',
            apellido: 'Desconocido',
            telefono: '',
            fotoURL: '',
            intercambios: 0,
          });
        }
      }

      await verificarTruequeAceptado(datosPublicacion.id);
      setCargando(false);
    } catch (error) {
      console.error('❌ Error al cargar detalles:', error);
      Alert.alert('Error', 'No se pudo cargar la publicación');
      setCargando(false);
    }
  };

  const verificarTruequeAceptado = async (pubId) => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return;

      const truequesRef = collection(db, 'trueques');
      const q = query(
        truequesRef,
        where('usuarioOferente', '==', currentUser.uid),
        where('publicacionSolicitada', '==', pubId),
        where('estado', '==', 'aceptado')
      );

      const querySnapshot = await getDocs(q);
      
      if (!querySnapshot.empty) {
        setTruequeAceptado(true);
        console.log('✅ Hay trueque aceptado - WhatsApp habilitado');
      } else {
        setTruequeAceptado(false);
        console.log('⚠️ No hay trueque aceptado - WhatsApp deshabilitado');
      }
    } catch (error) {
      console.error('Error al verificar trueque:', error);
    }
  };

  const handleWhatsApp = () => {
    if (!truequeAceptado) {
      Alert.alert(
        'Trueque requerido',
        'Necesitas tener un trueque aceptado para contactar al usuario'
      );
      return;
    }

    if (!usuarioPublicador || !usuarioPublicador.telefono) {
      Alert.alert('Error', 'El usuario no tiene un número de teléfono registrado');
      return;
    }

    const telefono = usuarioPublicador.telefono.replace(/[^0-9]/g, '');
    const mensaje = `Hola! Me interesa tu publicación: ${publicacion.titulo}`;
    const url = `whatsapp://send?phone=503${telefono}&text=${encodeURIComponent(mensaje)}`;

    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(url);
        } else {
          Alert.alert('Error', 'WhatsApp no está instalado en este dispositivo');
        }
      })
      .catch((err) => {
        console.error('Error al abrir WhatsApp:', err);
        Alert.alert('Error', 'No se pudo abrir WhatsApp');
      });
  };

  const handleOfrecerTrueque = () => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      Alert.alert('Error', 'Debes iniciar sesión para ofrecer un trueque');
      return;
    }

    if (currentUser.uid === publicacion.usuarioId) {
      Alert.alert('Error', 'No puedes ofrecer trueque en tu propia publicación');
      return;
    }

    //Validar si está en negociación
    if (publicacion.estado === 'en_negociacion') {
      Alert.alert(
        'No disponible',
        'Este artículo está en negociación. El propietario no está aceptando nuevas ofertas en este momento.'
      );
      return;
    }

    navigation.navigate('SeleccionarArticulo', {
      publicacionSolicitada: publicacion.id,
      usuarioReceptor: publicacion.usuarioId,
      tituloPublicacion: publicacion.titulo,
    });
  };

  const esMiPublicacion = () => {
    const currentUser = auth.currentUser;
    return currentUser && publicacion && currentUser.uid === publicacion.usuarioId;
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.cargandoContainer} edges={['top']}>
        <ActivityIndicator size="large" color="#4ECDC4" />
        <Text style={styles.cargandoText}>Cargando publicación...</Text>
      </SafeAreaView>
    );
  }

  if (!publicacion) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>No se pudo cargar la publicación</Text>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backButtonText}>Volver</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  //Determina si los botones deben estar deshabilitados
  const enNegociacion = publicacion.estado === 'en_negociacion';
  const botonesDeshabilitados = enNegociacion && !esMiPublicacion();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Publicación</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Badge de estado que se ,uestra en la imagen*/}
        <View style={styles.imagenContainer}>
          <Image
            source={{
              uri: publicacion.imagen
                ? obtenerUrlOptimizada(publicacion.imagen, { width: 800, height: 600 })
                : 'https://via.placeholder.com/400',
            }}
            style={styles.imagenPrincipal}
            resizeMode="cover"
          />
          
          {enNegociacion && (
            <View style={styles.badgeNegociacionGrande}>
              <Ionicons name="lock-closed" size={16} color="#fff" />
              <Text style={styles.badgeTextoGrande}>En Negociación</Text>
            </View>
          )}
        </View>

        <View style={styles.usuarioContainer}>
          <Image
            source={{
              uri: usuarioPublicador?.fotoURL || 'https://via.placeholder.com/50',
            }}
            style={styles.usuarioFoto}
          />
          <View style={styles.usuarioInfo}>
            <Text style={styles.usuarioNombre}>
              {usuarioPublicador
                ? `${usuarioPublicador.nombre} ${usuarioPublicador.apellido}`
                : 'Usuario'}
            </Text>
            <Text style={styles.usuarioIntercambios}>
              {usuarioPublicador?.intercambios || 0} Intercambios
            </Text>
          </View>
        </View>

        <View style={styles.infoContainer}>
          <View style={styles.categoriaChip}>
            <Text style={styles.categoriaEmoji}>
              {publicacion.categoria === 'ropa'
                ? '👕'
                : publicacion.categoria === 'libros'
                ? '📚'
                : '🔧'}
            </Text>
            <Text style={styles.categoriaTexto}>
              {publicacion.categoria.charAt(0).toUpperCase() + publicacion.categoria.slice(1)}
            </Text>
          </View>
          
          <Text style={styles.titulo}>{publicacion.titulo}</Text>
          
          <Text style={styles.descripcionLabel}>Descripción:</Text>
          <Text style={styles.descripcion}>{publicacion.descripcion}</Text>

          {publicacion.fecha && (
            <Text style={styles.fecha}>
              Publicado el {new Date(publicacion.fecha.toDate()).toLocaleDateString('es-ES')}
            </Text>
          )}
        </View>

        {/* Botones de acción */}
        {!esMiPublicacion() && (
          <View style={styles.botonesContainer}>
            <TouchableOpacity
              style={[
                styles.botonWhatsApp,
                (!truequeAceptado || botonesDeshabilitados) && styles.botonWhatsAppDisabled,
              ]}
              onPress={handleWhatsApp}
              disabled={!truequeAceptado || botonesDeshabilitados}
            >
              <Ionicons
                name="logo-whatsapp"
                size={22}
                color={(truequeAceptado && !botonesDeshabilitados) ? '#fff' : '#999'}
              />
              <Text
                style={[
                  styles.botonWhatsAppText,
                  (!truequeAceptado || botonesDeshabilitados) && styles.botonWhatsAppTextDisabled,
                ]}
                numberOfLines={1}
              >
                WhatsApp
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.botonTrueque,
                botonesDeshabilitados && styles.botonTruequeDisabled,
              ]}
              onPress={handleOfrecerTrueque}
              disabled={botonesDeshabilitados}
            >
              <Ionicons 
                name="swap-horizontal" 
                size={24} 
                color={botonesDeshabilitados ? '#999' : '#fff'} 
              />
              <Text 
                style={[
                  styles.botonTruequeText,
                  botonesDeshabilitados && styles.botonTruequeTextDisabled,
                ]}
              >
                Ofrecer Trueque
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Mensaje cuando está en negociación */}
        {!esMiPublicacion() && botonesDeshabilitados && (
          <View style={styles.mensajeNegociacionContainer}>
            <Ionicons name="lock-closed-outline" size={18} color="#FF9800" />
            <Text style={styles.mensajeNegociacionTexto}>
              Este artículo está en negociación. No se aceptan nuevas ofertas temporalmente.
            </Text>
          </View>
        )}

        {/* Mensaje cuando está deshabilitado por trueque */}
        {!esMiPublicacion() && !truequeAceptado && !botonesDeshabilitados && (
          <View style={styles.mensajeRequiereContainer}>
            <Ionicons name="information-circle-outline" size={18} color="#666" />
            <Text style={styles.mensajeRequiereTexto}>
              Requiere trueque aceptado para contactar
            </Text>
          </View>
        )}

        {esMiPublicacion() && (
          <View style={styles.miPublicacionContainer}>
            <Ionicons name="information-circle" size={20} color="#666" />
            <Text style={styles.miPublicacionTexto}>Esta es tu publicación</Text>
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
  cargandoContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
  },
  cargandoText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  backButton: {
    backgroundColor: '#4ECDC4',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: 'bold',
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
  headerButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  headerPlaceholder: {
    width: 34,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  // 🆕 Contenedor de imagen con badge
  imagenContainer: {
    position: 'relative',
  },
  imagenPrincipal: {
    width: '100%',
    height: 300,
    backgroundColor: '#E0E0E0',
  },
  // 🆕 Badge grande para detalle
  badgeNegociacionGrande: {
    position: 'absolute',
    top: 15,
    left: 15,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 152, 0, 0.95)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
  },
  badgeTextoGrande: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  usuarioContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  usuarioFoto: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E0E0E0',
    marginRight: 15,
  },
  usuarioInfo: {
    flex: 1,
  },
  usuarioNombre: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  usuarioIntercambios: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  infoContainer: {
    padding: 20,
  },
  categoriaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8FFF9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginBottom: 15,
  },
  categoriaEmoji: {
    fontSize: 16,
    marginRight: 5,
  },
  categoriaTexto: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4ECDC4',
  },
  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  descripcionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    marginBottom: 5,
  },
  descripcion: {
    fontSize: 16,
    color: '#333',
    lineHeight: 24,
    marginBottom: 15,
  },
  fecha: {
    fontSize: 13,
    color: '#999',
    marginTop: 10,
  },
  botonesContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 10,
  },
  botonWhatsApp: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#25D366',
    paddingVertical: 15,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    gap: 6,
  },
  botonWhatsAppDisabled: {
    backgroundColor: '#E0E0E0',
    shadowOpacity: 0,
    elevation: 0,
  },
  botonWhatsAppText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  botonWhatsAppTextDisabled: {
    color: '#999',
  },
  botonTrueque: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#4ECDC4',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    gap: 8,
  },
  // 🆕 Estilos para botón deshabilitado
  botonTruequeDisabled: {
    backgroundColor: '#E0E0E0',
    shadowOpacity: 0,
    elevation: 0,
  },
  botonTruequeText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  botonTruequeTextDisabled: {
    color: '#999',
  },
  // 🆕 Mensaje de negociación
  mensajeNegociacionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginHorizontal: 20,
    marginTop: 10,
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: '#FFE0B2',
  },
  mensajeNegociacionTexto: {
    fontSize: 12,
    color: '#E65100',
    textAlign: 'center',
    flex: 1,
    fontWeight: '500',
  },
  mensajeRequiereContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    marginHorizontal: 20,
    marginTop: 10,
    backgroundColor: '#FFF9E6',
    borderRadius: 8,
    gap: 6,
  },
  mensajeRequiereTexto: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  miPublicacionContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    marginHorizontal: 20,
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    marginTop: 10,
  },
  miPublicacionTexto: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
});