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
  ActivityIndicator,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from './config/firebaseConfig';
import { subirImagenACloudinary, obtenerUrlOptimizada } from './config/cloudinary';

export default function EditarPublicacionScreen({ route, navigation }) {
  const { publicacion } = route.params;

  const [titulo, setTitulo] = useState(publicacion.titulo);
  const [descripcion, setDescripcion] = useState(publicacion.descripcion);
  const [categoria, setCategoria] = useState(publicacion.categoria);
  const [imagen, setImagen] = useState(publicacion.imagen);
  const [imagenCambiada, setImagenCambiada] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [mensajeModal, setMensajeModal] = useState('');

  const categorias = [
    { id: 'ropa', nombre: 'Ropa', emoji: '👕' },
    { id: 'libros', nombre: 'Libros', emoji: '📚' },
    { id: 'herramientas', nombre: 'Herramientas', emoji: '🔧' },
  ];

  const solicitarPermisoGaleria = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos acceso a tus fotos');
      return false;
    }
    return true;
  };

  const solicitarPermisoCamara = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permiso denegado', 'Necesitamos acceso a la cámara');
      return false;
    }
    return true;
  };

  const tomarFoto = async () => {
    const tienePermiso = await solicitarPermisoCamara();
    if (!tienePermiso) return;

    try {
      const resultado = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!resultado.canceled) {
        setImagen(resultado.assets[0].uri);
        setImagenCambiada(true);
      }
    } catch (error) {
      console.error('Error al tomar foto:', error);
      Alert.alert('Error', 'No se pudo tomar la foto');
    }
  };

  const seleccionarImagen = async () => {
    const tienePermiso = await solicitarPermisoGaleria();
    if (!tienePermiso) return;

    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
      });

      if (!resultado.canceled) {
        setImagen(resultado.assets[0].uri);
        setImagenCambiada(true);
      }
    } catch (error) {
      console.error('Error al seleccionar imagen:', error);
      Alert.alert('Error', 'No se pudo seleccionar la imagen');
    }
  };

  const mostrarOpcionesImagen = () => {
    Alert.alert(
      'Cambiar Foto',
      'Elige una opción',
      [
        { text: '📷 Tomar Foto', onPress: tomarFoto },
        { text: '🖼️ Galería', onPress: seleccionarImagen },
        { text: 'Cancelar', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const handleGuardar = async () => {
    if (!titulo.trim()) {
      Alert.alert('Error', 'Escribe un título');
      return;
    }
    if (!descripcion.trim()) {
      Alert.alert('Error', 'Escribe una descripción');
      return;
    }
    if (!categoria) {
      Alert.alert('Error', 'Selecciona una categoría');
      return;
    }

    try {
      setGuardando(true);
      setModalVisible(true);
      setMensajeModal('Actualizando...');

      let urlImagen = imagen;

      if (imagenCambiada && imagen && !imagen.startsWith('https://')) {
        urlImagen = await subirImagenACloudinary(imagen);
      }

      const publicacionRef = doc(db, 'publicaciones', publicacion.id);
      await updateDoc(publicacionRef, {
        titulo,
        descripcion,
        categoria,
        imagen: urlImagen,
      });

      setGuardando(false);
      setMensajeModal('✅ Actualizado\nTu publicación ha sido actualizada correctamente');

      setTimeout(() => {
        setModalVisible(false);
        navigation.goBack();
      }, 2000);
    } catch (error) {
      console.error('Error al actualizar:', error);
      setGuardando(false);
      setModalVisible(false);
      Alert.alert('Error', 'No se pudo actualizar la publicación');
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* MODAL */}
        <Modal
          transparent={true}
          visible={modalVisible}
          animationType="fade"
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              {guardando ? (
                <>
                  <ActivityIndicator size="large" color="#4ECDC4" />
                  <Text style={styles.modalText}>{mensajeModal}</Text>
                </>
              ) : (
                <>
                  <Ionicons name="checkmark-circle" size={60} color="#4ECDC4" />
                  <Text style={styles.modalText}>{mensajeModal}</Text>
                </>
              )}
            </View>
          </View>
        </Modal>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={28} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Editar Publicación</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Imagen */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Foto del artículo</Text>
            <TouchableOpacity
              style={styles.imagenContainer}
              onPress={mostrarOpcionesImagen}
            >
              <Image
                source={{
                  uri: imagen
                    ? obtenerUrlOptimizada(imagen, { width: 600, height: 400 })
                    : 'https://via.placeholder.com/300',
                }}
                style={styles.imagenPreview}
              />
              <View style={styles.cambiarImagenOverlay}>
                <Ionicons name="camera" size={30} color="#fff" />
                <Text style={styles.cambiarImagenTexto}>Cambiar foto</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Categoría */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Categoría</Text>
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

          {/* Título */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Título</Text>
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
            <Text style={styles.sectionTitle}>Descripción</Text>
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

          {/* Botón guardar */}
          <TouchableOpacity
            style={[styles.guardarButton, guardando && styles.guardarButtonDisabled]}
            onPress={handleGuardar}
            disabled={guardando}
          >
            <Ionicons name="checkmark-circle" size={24} color="#fff" />
            <Text style={styles.guardarButtonText}>Guardar Cambios</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
  scrollContent: {
    paddingBottom: 30,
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
  imagenContainer: {
    position: 'relative',
    borderRadius: 15,
    overflow: 'hidden',
  },
  imagenPreview: {
    width: '100%',
    height: 250,
    backgroundColor: '#E0E0E0',
  },
  cambiarImagenOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingVertical: 12,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
  },
  cambiarImagenTexto: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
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
  guardarButton: {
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
  guardarButtonDisabled: {
    backgroundColor: '#CCC',
    shadowOpacity: 0,
    elevation: 0,
  },
  guardarButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    width: 260,
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 10,
  },
  modalText: {
    fontSize: 16,
    textAlign: 'center',
    color: '#333',
    marginTop: 15,
    fontWeight: '600',
  },
});
