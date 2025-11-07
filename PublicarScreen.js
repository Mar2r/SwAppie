import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { crearPublicacion } from './config/publicaciones.js';

export default function PublicarScreen({ navigation }) {
  const [categoria, setCategoria] = useState('');
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [imagen, setImagen] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalExitoVisible, setModalExitoVisible] = useState(false);
  const [modalCargandoVisible, setModalCargandoVisible] = useState(false);

  const categorias = [
    { id: 'ropa', nombre: 'Ropa', emoji: '👕' },
    { id: 'libros', nombre: 'Libros', emoji: '📚' },
    { id: 'herramientas', nombre: 'Herramientas', emoji: '🔧' },
  ];

  const solicitarPermisoCamara = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos acceso a la cámara para tomar fotos');
      return false;
    }
    return true;
  };

  const solicitarPermisoGaleria = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos acceso a tus fotos para seleccionar imágenes');
      return false;
    }
    return true;
  };

  const tomarFoto = async () => {
    setModalVisible(false);
    const tienePermiso = await solicitarPermisoCamara();
    if (!tienePermiso) return;

    try {
      const resultado = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!resultado.canceled) {
        setImagen(resultado.assets[0].uri);
        console.log('📷 Foto tomada:', resultado.assets[0].uri);
      }
    } catch (error) {
      console.error('Error al tomar foto:', error);
      Alert.alert('Error', 'No se pudo tomar la foto');
    }
  };

  const seleccionarImagen = async () => {
    setModalVisible(false);
    const tienePermiso = await solicitarPermisoGaleria();
    if (!tienePermiso) return;

    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!resultado.canceled) {
        setImagen(resultado.assets[0].uri);
        console.log('🖼️ Imagen seleccionada:', resultado.assets[0].uri);
      }
    } catch (error) {
      console.error('Error al seleccionar imagen:', error);
      Alert.alert('Error', 'No se pudo seleccionar la imagen');
    }
  };

  const mostrarOpcionesImagen = () => {
    setModalVisible(true);
  };

const handleExitoPublicacion = () => {
  setModalExitoVisible(false);
  
  const categoriaPublicada = categoria;
  
  // Limpia el formulario
  setCategoria('');
  setTitulo('');
  setDescripcion('');
  setImagen(null);
  
  // Mapea el ID de categoría al nombre de la pantalla
  const mapaCategorias = {
    'ropa': 'Ropa',
    'libros': 'Libros',
    'herramientas': 'Herramientas',
  };
  
  const pantalla = mapaCategorias[categoriaPublicada];
  
  // Navega a la categoría donde se publicó
  if (pantalla) {
    console.log(`✅ Redirigiendo a categoría: ${pantalla}`);
    
    // Primero va a Categorías
    navigation.navigate('Main', { 
      screen: 'Categorías',
    });
    
    // Después de medio segundo, navega a la categoría específica
    setTimeout(() => {
      navigation.navigate(pantalla);
    }, 500);
  } else {
    console.log('⚠️ Categoría no encontrada, volviendo a Inicio');
    navigation.navigate('Main', { screen: 'Inicio' });
  }
};

  const eliminarImagen = () => {
    setImagen(null);
  };

  const handlePublicar = async () => {
    if (!categoria) {
      Alert.alert('Error', 'Selecciona una categoría');
      return;
    }

    if (!titulo.trim()) {
      Alert.alert('Error', 'Escribe un título');
      return;
    }

    if (!descripcion.trim()) {
      Alert.alert('Error', 'Escribe una descripción');
      return;
    }

    if (!imagen) {
      Alert.alert('Error', 'Agrega una foto de tu artículo');
      return;
    }

    try {
      console.log('🚀 Iniciando proceso de publicación...');
      setModalCargandoVisible(true);
      
      const publicacionId = await crearPublicacion({
        categoria,
        titulo,
        descripcion,
        imagen,
      });
      
      console.log('✅ Publicación creada exitosamente. ID:', publicacionId);
      
      setModalCargandoVisible(false);
      setModalExitoVisible(true);
      
    } catch (error) {
      console.error('❌ Error al publicar:', error);
      
      setModalCargandoVisible(false);
      
      let mensajeError = 'No se pudo crear la publicación. Intenta de nuevo.';
      
      if (error.message.includes('internet') || error.message.includes('network')) {
        mensajeError = 'No tienes conexión a internet. Verifica tu conexión y vuelve a intentar.';
      } else if (error.message.includes('session') || error.message.includes('sesión')) {
        mensajeError = 'Tu sesión expiró. Cierra sesión y vuelve a entrar.';
      }
      
      Alert.alert('Error', mensajeError);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
           <TouchableOpacity onPress={() => navigation.navigate('Main', { screen: 'Inicio' })}>
           <Ionicons name="close" size={28} color="#333" />
           </TouchableOpacity>
            <Text style={styles.headerTitle}>Nueva Publicación</Text>
            <View style={{ width: 28 }} />
          </View>

          {/* Selección de categoría */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Categoría *</Text>
            <View style={styles.categoriasContainer}>
              {categorias.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.categoriaButton,
                    categoria === cat.id && styles.categoriaButtonSelected,
                  ]}
                  onPress={() => setCategoria(cat.id)}
                >
                  <Text style={styles.categoriaEmoji}>{cat.emoji}</Text>
                  <Text
                    style={[
                      styles.categoriaNombre,
                      categoria === cat.id && styles.categoriaNombreSelected,
                    ]}
                  >
                    {cat.nombre}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Sección de imagen */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Foto del artículo *</Text>
            {imagen ? (
              <View style={styles.imagenPreviewContainer}>
                <Image source={{ uri: imagen }} style={styles.imagenPreview} />
                <TouchableOpacity
                  style={styles.eliminarImagenButton}
                  onPress={eliminarImagen}
                >
                  <Ionicons name="close-circle" size={32} color="#FF4444" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.imagenPlaceholder}
                onPress={mostrarOpcionesImagen}
              >
                <Ionicons name="camera" size={50} color="#999" />
                <Text style={styles.imagenPlaceholderText}>Agregar Foto</Text>
                <Text style={styles.imagenPlaceholderSubtext}>
                  Toca para tomar foto o seleccionar de galería
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Título */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Título *</Text>
            <TextInput
              placeholder="Ej: Chaqueta de cuero talla M"
              value={titulo}
              onChangeText={setTitulo}
              style={styles.input}
              placeholderTextColor="#999"
              maxLength={50}
            />
            <Text style={styles.caracteresRestantes}>
              {titulo.length}/50 caracteres
            </Text>
          </View>

          {/* Descripción */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Descripción *</Text>
            <TextInput
              placeholder="Describe el estado, marca, color, etc."
              value={descripcion}
              onChangeText={setDescripcion}
              style={[styles.input, styles.inputMultiline]}
              placeholderTextColor="#999"
              multiline
              numberOfLines={4}
              maxLength={200}
            />
            <Text style={styles.caracteresRestantes}>
              {descripcion.length}/200 caracteres
            </Text>
          </View>

          {/* Botón publicar */}
          <TouchableOpacity style={styles.publicarButton} onPress={handlePublicar}>
            <Ionicons name="checkmark-circle" size={24} color="#fff" />
            <Text style={styles.publicarButtonText}>Publicar</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* MODAL PARA SELECCIONAR IMAGEN */}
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
            <Text style={styles.modalTitle}>Agregar Foto</Text>
            
            <TouchableOpacity 
              style={styles.modalOption}
              onPress={tomarFoto}
            >
              <Ionicons name="camera" size={24} color="#4ECDC4" />
              <Text style={styles.modalOptionText}>📷 Cámara</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.modalOption}
              onPress={seleccionarImagen}
            >
              <Ionicons name="images" size={24} color="#4ECDC4" />
              <Text style={styles.modalOptionText}>🖼️ Galería</Text>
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

      {/* MODAL DE CARGANDO */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalCargandoVisible}
        onRequestClose={() => {}}
      >
        <View style={styles.modalCargandoOverlay}>
          <View style={styles.modalCargandoContent}>
            <Text style={styles.modalCargandoTitulo}>Subiendo</Text>
            <Text style={styles.modalCargandoSubtitulo}>
              Por favor espera, estamos subiendo tu publicación...
            </Text>
            
            <View style={styles.iconoCargando}>
              <ActivityIndicator size="large" color="#4ECDC4" />
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL DE ÉXITO */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalExitoVisible}
        onRequestClose={() => setModalExitoVisible(false)}
      >
        <View style={styles.modalExitoOverlay}>
          <View style={styles.modalExitoContent}>
            <Text style={styles.modalExitoTitulo}>¡Publicado!</Text>
            <Text style={styles.modalExitoSubtitulo}>
              Tu artículo ya está disponible para intercambio
            </Text>
            
            <View style={styles.iconoExito}>
              <Ionicons name="checkmark-circle" size={100} color="#4ECDC4" />
            </View>

            <TouchableOpacity 
              style={styles.modalExitoButton}
              onPress={handleExitoPublicacion}
            >
              <Text style={styles.modalExitoButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 25,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  categoriasContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  categoriaButton: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 12,
    paddingVertical: 15,
    marginHorizontal: 5,
    borderWidth: 2,
    borderColor: '#E0E0E0',
  },
  categoriaButtonSelected: {
    backgroundColor: '#E8FFF9',
    borderColor: '#4ECDC4',
  },
  categoriaEmoji: {
    fontSize: 30,
    marginBottom: 5,
  },
  categoriaNombre: {
    fontSize: 13,
    color: '#666',
    fontWeight: '600',
  },
  categoriaNombreSelected: {
    color: '#4ECDC4',
    fontWeight: 'bold',
  },
  imagenPlaceholder: {
    backgroundColor: '#F5F5F5',
    borderRadius: 15,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E0E0E0',
    borderStyle: 'dashed',
  },
  imagenPlaceholderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginTop: 10,
  },
  imagenPlaceholderSubtext: {
    fontSize: 12,
    color: '#999',
    marginTop: 5,
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  imagenPreviewContainer: {
    position: 'relative',
    borderRadius: 15,
    overflow: 'hidden',
  },
  imagenPreview: {
    width: '100%',
    height: 350,
    borderRadius: 15,
    resizeMode: 'cover',
  },
  eliminarImagenButton: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'white',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  input: {
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    padding: 15,
    fontSize: 15,
    color: '#333',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  inputMultiline: {
    height: 100,
    textAlignVertical: 'top',
  },
  caracteresRestantes: {
    fontSize: 12,
    color: '#999',
    textAlign: 'right',
    marginTop: 5,
  },
  publicarButton: {
    backgroundColor: '#4ECDC4',
    borderRadius: 12,
    padding: 18,
    marginHorizontal: 20,
    marginTop: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4ECDC4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  publicarButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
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
    marginTop: 20,
    marginBottom: 30,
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