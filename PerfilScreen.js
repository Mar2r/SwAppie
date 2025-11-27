import React, { useState } from "react";
import { View, Text, Image, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView, Modal } from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { db } from "./config/firebaseConfig";
import { auth, logoutUser } from "./config/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from "expo-image-picker";
import { subirImagenACloudinary } from "./config/cloudinary";

export default function PerfilScreen({ navigation }) {
  const [userData, setUserData] = useState({
    nombre: "", apellido: "", correo: "", telefono: "", fotoURL: "", intercambios: 0
  });
  const [cargando, setCargando] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [cambiandoFoto, setCambiandoFoto] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      const cargarDatos = async () => {
        setCargando(true);
        const user = auth.currentUser;
        if (user) {
          const ref = doc(db, "users", user.uid);
          const snapshot = await getDoc(ref);
          if (snapshot.exists()) {
            const data = snapshot.data();
            setUserData({
              nombre: data.nombre || "",
              apellido: data.apellido || "",
              correo: user.email || "",
              telefono: data.telefono || "",
              fotoURL: data.fotoURL || "",
              intercambios: data.intercambios || 0
            });
          }
        }
        setCargando(false);
      };
      
      cargarDatos();
    }, [])
  );

  const handleSeleccionarFoto = async (opcion) => {
    setModalVisible(false);
    setCambiandoFoto(true);

    try {
      let result;
      
      if (opcion === 'galeria') {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7,
        });
      } else if (opcion === 'camara') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permiso denegado', 'Necesitamos acceso a la cámara');
          setCambiandoFoto(false);
          return;
        }
        
        result = await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.7,
        });
      }

      if (!result.canceled) {
        const localUri = result.assets[0].uri;
        
        // Subir a Cloudinary
        const urlFinal = await subirImagenACloudinary(localUri);
        
        // Actualizar en Firebase
        const user = auth.currentUser;
        if (user) {
          const ref = doc(db, "users", user.uid);
          await updateDoc(ref, { fotoURL: urlFinal });
          
          setUserData(prev => ({ ...prev, fotoURL: urlFinal }));
          Alert.alert('✅ Foto actualizada', 'Tu foto de perfil ha sido cambiada');
        }
      }
    } catch (error) {
      console.error('Error al cambiar foto:', error);
      Alert.alert('Error', 'No se pudo cambiar la foto de perfil');
    } finally {
      setCambiandoFoto(false);
    }
  };

  const handleCerrarSesion = () => {
    Alert.alert(
      "Cerrar sesión",
      "¿Estás seguro que deseas cerrar sesión?",
      [
        { text: "Cancelar", style: "cancel" },
        { text: "Cerrar sesión", style: "destructive", onPress: () => logoutUser().then(() => navigation.replace("Login")) }
      ]
    );
  };

  if (cargando) return (
    <SafeAreaView style={styles.cargandoContainer} edges={['top']}>
      <ActivityIndicator size="large" color="#4ECDC4" />
      <Text style={{ marginTop: 10, color: "#4ECDC4" }}>Cargando perfil...</Text>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.fotoContainer}>
          <TouchableOpacity onPress={() => setModalVisible(true)}>
            <Image 
              source={{ uri: userData.fotoURL || "https://via.placeholder.com/150" }} 
              style={styles.foto} 
            />
            <View style={styles.camaraIcono}>
              <Ionicons name="camera" size={20} color="#fff" />
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.nombre}>{userData.nombre} {userData.apellido}</Text>
        <Text style={styles.correo}>{userData.correo}</Text>
        {userData.telefono ? <Text style={styles.telefono}>{userData.telefono}</Text> : null}
        <Text style={styles.intercambios}>Intercambios realizados: {userData.intercambios}</Text>

        <TouchableOpacity style={styles.editButton} onPress={() => navigation.navigate("EditarPerfilScreen")}>
          <Ionicons name="pencil" size={20} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.editText}>Editar Perfil</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.postsButton} onPress={() => navigation.navigate("MisPublicacionesScreen")}>
          <Ionicons name="list" size={20} color="#fff" style={{ marginRight: 8 }} />
          <Text style={styles.postsText}>Mis Publicaciones</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.logoutButton} onPress={handleCerrarSesion}>
          <Ionicons name="log-out-outline" size={20} color="#4ECDC4" style={{ marginRight: 8 }} />
          <Text style={styles.logoutText}>Cerrar Sesión</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.deleteAccountButton} onPress={() => navigation.navigate("EliminarCuentaScreen")}>
          <Text style={styles.deleteAccountEmoji}>🗑️</Text>
          <Text style={styles.deleteAccountText}>Eliminar Cuenta</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Modal para ver y cambiar foto */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity 
            style={styles.closeModalButton}
            onPress={() => setModalVisible(false)}
          >
            <Ionicons name="close" size={30} color="#fff" />
          </TouchableOpacity>

          <View style={styles.modalContent}>
            <Image 
              source={{ uri: userData.fotoURL || "https://via.placeholder.com/150" }} 
              style={styles.fotoGrande} 
              resizeMode="contain"
            />

            <View style={styles.opcionesContainer}>
              <TouchableOpacity 
                style={styles.opcionBoton}
                onPress={() => handleSeleccionarFoto('galeria')}
                disabled={cambiandoFoto}
              >
                <Ionicons name="images" size={24} color="#4ECDC4" />
                <Text style={styles.opcionTexto}>Galería</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.opcionBoton}
                onPress={() => handleSeleccionarFoto('camara')}
                disabled={cambiandoFoto}
              >
                <Ionicons name="camera" size={24} color="#4ECDC4" />
                <Text style={styles.opcionTexto}>Cámara</Text>
              </TouchableOpacity>
            </View>

            {cambiandoFoto && (
              <View style={styles.cargandoFoto}>
                <ActivityIndicator size="small" color="#4ECDC4" />
                <Text style={styles.cargandoTexto}>Actualizando foto...</Text>
              </View>
            )}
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
    backgroundColor: "#fff"
  },
  container: {
    flex: 1, 
    backgroundColor: "#fff"
  },
  scrollContent: { 
    padding: 25, 
    alignItems: "center", 
    paddingBottom: 40 
  },
  fotoContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  foto: { 
    width: 120, 
    height: 120, 
    borderRadius: 60, 
    backgroundColor: "#ccc" 
  },
  camaraIcono: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#4ECDC4',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  nombre: { 
    fontSize: 22, 
    fontWeight: "bold", 
    color: "#333" 
  },
  correo: { 
    fontSize: 16, 
    color: "#666", 
    marginBottom: 5
  },
  telefono: { 
    fontSize: 16, 
    color: "#666", 
    marginBottom: 5 
  },
  intercambios: { 
    fontSize: 16, 
    color: "#666", 
    marginBottom: 20 
  },
  editButton: { 
    flexDirection: "row", 
    backgroundColor: "#4ECDC4", 
    padding: 12, 
    borderRadius: 10, 
    alignItems: "center", 
    marginBottom: 15, 
    width: '100%', 
    justifyContent: 'center' 
  },
  editText: { 
    color: "#fff", 
    fontWeight: "bold", 
    fontSize: 16 
  },
  postsButton: { 
    flexDirection: "row", 
    backgroundColor: "#4ECDC4", 
    padding: 12, 
    borderRadius: 10, 
    alignItems: "center", 
    marginBottom: 15, 
    width: '100%', 
    justifyContent: 'center' 
  },
  postsText: { 
    color: "#fff", 
    fontWeight: "bold", 
    fontSize: 16 
  },
  logoutButton: { 
    flexDirection: "row", 
    borderWidth: 1, 
    borderColor: "#4ECDC4", 
    padding: 12, 
    borderRadius: 10,
    alignItems: "center", 
    width: '100%', 
    justifyContent: 'center' 
  },
  logoutText: {
    color: "#4ECDC4", 
    fontWeight: "bold", 
    fontSize: 16 
  },
  deleteAccountButton: {
    flexDirection: "row", 
    borderWidth: 1, 
    borderColor: "#F44336", 
    padding: 12, 
    borderRadius: 10,
    alignItems: "center", 
    width: '100%', 
    justifyContent: 'center',
    marginTop: 10,
  },
  deleteAccountText: {
    color: "#F44336", 
    fontWeight: "bold", 
    fontSize: 16 
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeModalButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  modalContent: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  fotoGrande: {
    width: 300,
    height: 300,
    borderRadius: 150,
    marginBottom: 30,
  },
  opcionesContainer: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 20,
  },
  opcionBoton: {
    backgroundColor: '#fff',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 12,
    alignItems: 'center',
    minWidth: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  opcionTexto: {
    color: '#4ECDC4',
    fontWeight: 'bold',
    fontSize: 16,
    marginTop: 8,
  },
  cargandoFoto: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 10,
  },
  cargandoTexto: {
    color: '#4ECDC4',
    fontSize: 14,
    fontWeight: '600',
  },
});