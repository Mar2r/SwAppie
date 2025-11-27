import React, { useState, useEffect } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  Image,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from "expo-image-picker";
import { auth } from "./config/auth";
import { db } from "./config/firebaseConfig";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { subirImagenACloudinary, obtenerUrlOptimizada } from "./config/cloudinary";

export default function EditarPerfilScreen({ navigation }) {
  const user = auth.currentUser;

  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [telefono, setTelefono] = useState("");
  const [fotoURL, setFotoURL] = useState("");
  const [cargando, setCargando] = useState(true);
  const [modalCargandoVisible, setModalCargandoVisible] = useState(false); // Modal cargando
  const [modalExitoVisible, setModalExitoVisible] = useState(false); //Modal éxito

  useEffect(() => {
    if (user) {
      const ref = doc(db, "users", user.uid);
      getDoc(ref).then((docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          setNombre(data.nombre || "");
          setApellido(data.apellido || "");
          setTelefono(data.telefono || "");
          setFotoURL(data.fotoURL || "");
        }
        setCargando(false);
      });
    }
  }, []);

  // Función para manejar el cambio en el campo teléfono
  const handleTelefonoChange = (text) => {
    // Solo permite números y máximo 8 dígitos
    const numericText = text.replace(/[^0-9]/g, '');
    if (numericText.length <= 8) {
      setTelefono(numericText);
    }
  };

  const handleSeleccionarFoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.7,
    });

    if (!result.canceled) setFotoURL(result.assets[0].uri);
  };

  const handleGuardar = async () => {
    if (!nombre || !apellido || !telefono) {
      Alert.alert("Error", "Completa todos los campos");
      return;
    }

    if (telefono.length !== 8) {
      Alert.alert("Error", "El teléfono debe tener exactamente 8 dígitos");
      return;
    }

    try {
      setModalCargandoVisible(true); //Mostrar modal de cargando

      let urlFinal = fotoURL;
      if (fotoURL && !fotoURL.startsWith("https://")) {
        urlFinal = await subirImagenACloudinary(fotoURL);
      }

      const ref = doc(db, "users", user.uid);
      await updateDoc(ref, { nombre, apellido, telefono, fotoURL: urlFinal });

      setModalCargandoVisible(false); //Ocultar modal de cargando
      setModalExitoVisible(true); //Mostrar modal de éxito
    } catch (error) {
      setModalCargandoVisible(false); //Ocultar modal si hay error
      Alert.alert("❌ Error", error.message);
    }
  };

  // 🆕 Función para cerrar modal de éxito y volver
  const handleExito = () => {
    setModalExitoVisible(false);
    navigation.goBack();
  };

  if (cargando) {
    return (
      <SafeAreaView style={styles.cargandoContainer} edges={['top']}>
        <ActivityIndicator size="large" color="#4ECDC4" />
        <Text style={styles.cargandoText}>Cargando perfil...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity onPress={handleSeleccionarFoto}>
          <Image
            source={{
              uri: fotoURL
                ? obtenerUrlOptimizada(fotoURL, { width: 300, height: 300 })
                : "https://via.placeholder.com/150",
            }}
            style={styles.foto}
          />
          <Text style={styles.cambiarFoto}>Cambiar foto</Text>
        </TouchableOpacity>

        <TextInput
          placeholder="Nombre"
          value={nombre}
          onChangeText={setNombre}
          style={styles.input}
          placeholderTextColor="#999"
        />
        <TextInput
          placeholder="Apellido"
          value={apellido}
          onChangeText={setApellido}
          style={styles.input}
          placeholderTextColor="#999"
        />
        <TextInput
          placeholder="Teléfono (8 dígitos)"
          value={telefono}
          onChangeText={handleTelefonoChange}
          style={styles.input}
          keyboardType="phone-pad"
          maxLength={8}
          placeholderTextColor="#999"
        />

        <TouchableOpacity style={styles.saveButton} onPress={handleGuardar}>
          <Text style={styles.saveText}>Guardar Cambios</Text>
        </TouchableOpacity>

        {/* 🆕 BOTÓN DE CONFIGURACIÓN DE CUENTA */}
        <TouchableOpacity 
          style={styles.securityButton} 
          onPress={() => navigation.navigate('ConfiguracionCuenta')}
        >
          <Ionicons name="shield-checkmark" size={20} color="#FF6B6B" style={styles.buttonIcon} />
          <Text style={styles.securityButtonText}>Configuración de Cuenta</Text>
          <Ionicons name="chevron-forward" size={20} color="#FF6B6B" />
        </TouchableOpacity>
      </ScrollView>

      {/* modal cargando */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalCargandoVisible}
        onRequestClose={() => {}}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalCargandoTitulo}>
              Actualizando tu perfil...
            </Text>
            
            <View style={styles.iconoCargando}>
              <ActivityIndicator size="large" color="#4ECDC4" />
            </View>
          </View>
        </View>
      </Modal>

      {/* modal de exito */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalExitoVisible}
        onRequestClose={() => setModalExitoVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalExitoTitulo}>¡Perfil actualizado!</Text>
            <Text style={styles.modalExitoSubtitulo}>
              Tus datos han sido guardados correctamente
            </Text>
            
            <View style={styles.iconoExito}>
              <Ionicons name="checkmark-circle" size={100} color="#4ECDC4" />
            </View>

            <TouchableOpacity 
              style={styles.modalExitoButton}
              onPress={handleExito}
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
  scrollContent: {
    flexGrow: 1,
    padding: 25,
    alignItems: "center",
  },
  foto: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 10,
    backgroundColor: "#ccc",
  },
  cambiarFoto: {
    textAlign: "center",
    color: "#4ECDC4",
    fontWeight: "bold",
    marginBottom: 20,
  },
  input: {
    width: "100%",
    backgroundColor: "#F5F5F5",
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    fontSize: 16,
  },
  saveButton: {
    flexDirection: "row",
    backgroundColor: "#4ECDC4",
    padding: 16,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    width: '100%',
  },
  saveText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  // 🆕 BOTÓN DE SEGURIDAD
  securityButton: {
    flexDirection: "row",
    backgroundColor: "#FFF5F5",
    padding: 16,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
    width: '100%',
    borderWidth: 2,
    borderColor: "#FF6B6B",
  },
  buttonIcon: {
    marginRight: 8,
  },
  securityButtonText: {
    color: "#FF6B6B",
    fontSize: 16,
    fontWeight: "bold",
    flex: 1,
  },
  // ESTILOS DE MODALES
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  modalContent: {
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
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 22,
  },
  iconoCargando: {
    marginTop: 20,
    marginBottom: 20,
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