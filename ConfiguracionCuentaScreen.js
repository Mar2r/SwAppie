import React, { useState } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  Text,
  StyleSheet,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth } from "./config/auth";
import { 
  updateEmail, 
  updatePassword, 
  EmailAuthProvider, 
  reauthenticateWithCredential 
} from "firebase/auth";

export default function ConfiguracionCuentaScreen({ navigation }) {
  const user = auth.currentUser;

  // Estados para cambiar email
  const [nuevoEmail, setNuevoEmail] = useState("");
  const [passwordEmail, setPasswordEmail] = useState("");

  // Estados para cambiar contraseña
  const [passwordActual, setPasswordActual] = useState("");
  const [nuevaPassword, setNuevaPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");

  // Estados de modales
  const [modalCargandoVisible, setModalCargandoVisible] = useState(false);
  const [modalExitoVisible, setModalExitoVisible] = useState(false);
  const [modalErrorVisible, setModalErrorVisible] = useState(false);
  const [mensajeExito, setMensajeExito] = useState("");
  const [mensajeError, setMensajeError] = useState("");

  // Estados para mostrar/ocultar contraseñas
  const [mostrarPasswordEmail, setMostrarPasswordEmail] = useState(false);
  const [mostrarPasswordActual, setMostrarPasswordActual] = useState(false);
  const [mostrarNuevaPassword, setMostrarNuevaPassword] = useState(false);
  const [mostrarConfirmarPassword, setMostrarConfirmarPassword] = useState(false);

  // Función de re-autenticación
  const reautenticarUsuario = async (password) => {
    const credential = EmailAuthProvider.credential(user.email, password);
    await reauthenticateWithCredential(user, credential);
  };

  // Mostrar modal de error
  const mostrarError = (mensaje) => {
    setMensajeError(mensaje);
    setModalErrorVisible(true);
  };

  // Cambiar Email
  const handleCambiarEmail = async () => {
    if (!nuevoEmail || !passwordEmail) {
      mostrarError("Completa todos los campos");
      return;
    }

    // Validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(nuevoEmail)) {
      mostrarError("Ingresa un correo electrónico válido");
      return;
    }

    if (nuevoEmail === user.email) {
      mostrarError("El nuevo correo es igual al actual");
      return;
    }

    try {
      setModalCargandoVisible(true);

      // Re-autenticar antes de cambiar email
      await reautenticarUsuario(passwordEmail);

      // Cambiar email
      await updateEmail(user, nuevoEmail);

      setModalCargandoVisible(false);
      setMensajeExito("Tu correo electrónico ha sido actualizado correctamente");
      setModalExitoVisible(true);

      // Limpiar campos
      setNuevoEmail("");
      setPasswordEmail("");
    } catch (error) {
      setModalCargandoVisible(false);
      
      let mensaje = "Ocurrió un error al cambiar el correo";
      if (error.code === "auth/wrong-password") {
        mensaje = "La contraseña es incorrecta";
      } else if (error.code === "auth/email-already-in-use") {
        mensaje = "Este correo ya está en uso";
      } else if (error.code === "auth/invalid-email") {
        mensaje = "El correo electrónico no es válido";
      } else if (error.code === "auth/requires-recent-login") {
        mensaje = "Por seguridad, vuelve a iniciar sesión e intenta de nuevo";
      } else if (error.code === "auth/invalid-credential") {
        mensaje = "La contraseña es incorrecta";
      }

      mostrarError(mensaje);
    }
  };

  // Cambiar Contraseña
  const handleCambiarPassword = async () => {
    if (!passwordActual || !nuevaPassword || !confirmarPassword) {
      mostrarError("Completa todos los campos");
      return;
    }

    if (nuevaPassword.length < 8) {
      mostrarError("La nueva contraseña debe tener al menos 8 caracteres");
      return;
    }

    if (nuevaPassword !== confirmarPassword) {
      mostrarError("Las contraseñas no coinciden");
      return;
    }

    if (passwordActual === nuevaPassword) {
      mostrarError("La nueva contraseña debe ser diferente a la actual");
      return;
    }

    try {
      setModalCargandoVisible(true);

      // Re-autenticar antes de cambiar contraseña
      await reautenticarUsuario(passwordActual);

      // Cambiar contraseña
      await updatePassword(user, nuevaPassword);

      setModalCargandoVisible(false);
      setMensajeExito("Tu contraseña ha sido actualizada correctamente");
      setModalExitoVisible(true);

      // Limpiar campos
      setPasswordActual("");
      setNuevaPassword("");
      setConfirmarPassword("");
    } catch (error) {
      setModalCargandoVisible(false);

      let mensaje = "Ocurrió un error al cambiar la contraseña";
      if (error.code === "auth/wrong-password") {
        mensaje = "La contraseña actual es incorrecta";
      } else if (error.code === "auth/weak-password") {
        mensaje = "La contraseña es muy débil";
      } else if (error.code === "auth/requires-recent-login") {
        mensaje = "Por seguridad, vuelve a iniciar sesión e intenta de nuevo";
      } else if (error.code === "auth/invalid-credential") {
        mensaje = "La contraseña actual es incorrecta";
      }

      mostrarError(mensaje);
    }
  };

  // Cerrar modal de éxito y regresar a EditarPerfil
  const handleExito = () => {
    setModalExitoVisible(false);
    navigation.goBack(); // Regresa a EditarPerfilScreen
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        
        {/* SECCIÓN: CAMBIAR EMAIL */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="mail-outline" size={24} color="#4ECDC4" />
            <Text style={styles.sectionTitle}>Cambiar Correo Electrónico</Text>
          </View>
          
          <Text style={styles.emailActual}>
            Email actual: <Text style={styles.emailActualBold}>{user?.email}</Text>
          </Text>

          <TextInput
            placeholder="Nuevo correo electrónico"
            value={nuevoEmail}
            onChangeText={setNuevoEmail}
            style={styles.input}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholderTextColor="#999"
          />

          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="Contraseña actual"
              value={passwordEmail}
              onChangeText={setPasswordEmail}
              style={styles.inputPassword}
              secureTextEntry={!mostrarPasswordEmail}
              placeholderTextColor="#999"
            />
            <TouchableOpacity 
              style={styles.eyeIcon}
              onPress={() => setMostrarPasswordEmail(!mostrarPasswordEmail)}
            >
              <Ionicons 
                name={mostrarPasswordEmail ? "eye-off-outline" : "eye-outline"} 
                size={22} 
                color="#999" 
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.button} onPress={handleCambiarEmail}>
            <Ionicons name="mail" size={20} color="#fff" style={styles.buttonIcon} />
            <Text style={styles.buttonText}>Cambiar Email</Text>
          </TouchableOpacity>
        </View>

        {/* SEPARADOR */}
        <View style={styles.separator} />

        {/* SECCIÓN: CAMBIAR CONTRASEÑA */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="lock-closed-outline" size={24} color="#4ECDC4" />
            <Text style={styles.sectionTitle}>Cambiar Contraseña</Text>
          </View>

          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="Contraseña actual"
              value={passwordActual}
              onChangeText={setPasswordActual}
              style={styles.inputPassword}
              secureTextEntry={!mostrarPasswordActual}
              placeholderTextColor="#999"
            />
            <TouchableOpacity 
              style={styles.eyeIcon}
              onPress={() => setMostrarPasswordActual(!mostrarPasswordActual)}
            >
              <Ionicons 
                name={mostrarPasswordActual ? "eye-off-outline" : "eye-outline"} 
                size={22} 
                color="#999" 
              />
            </TouchableOpacity>
          </View>

          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="Nueva contraseña (mín. 8 caracteres)"
              value={nuevaPassword}
              onChangeText={setNuevaPassword}
              style={styles.inputPassword}
              secureTextEntry={!mostrarNuevaPassword}
              placeholderTextColor="#999"
            />
            <TouchableOpacity 
              style={styles.eyeIcon}
              onPress={() => setMostrarNuevaPassword(!mostrarNuevaPassword)}
            >
              <Ionicons 
                name={mostrarNuevaPassword ? "eye-off-outline" : "eye-outline"} 
                size={22} 
                color="#999" 
              />
            </TouchableOpacity>
          </View>

          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="Confirmar nueva contraseña"
              value={confirmarPassword}
              onChangeText={setConfirmarPassword}
              style={styles.inputPassword}
              secureTextEntry={!mostrarConfirmarPassword}
              placeholderTextColor="#999"
            />
            <TouchableOpacity 
              style={styles.eyeIcon}
              onPress={() => setMostrarConfirmarPassword(!mostrarConfirmarPassword)}
            >
              <Ionicons 
                name={mostrarConfirmarPassword ? "eye-off-outline" : "eye-outline"} 
                size={22} 
                color="#999" 
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.button} onPress={handleCambiarPassword}>
            <Ionicons name="lock-closed" size={20} color="#fff" style={styles.buttonIcon} />
            <Text style={styles.buttonText}>Cambiar Contraseña</Text>
          </TouchableOpacity>
        </View>

      </ScrollView>

      {/* MODAL CARGANDO */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalCargandoVisible}
        onRequestClose={() => {}}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalCargandoTitulo}>
              Procesando cambios...
            </Text>
            
            <View style={styles.iconoCargando}>
              <ActivityIndicator size="large" color="#4ECDC4" />
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL ÉXITO */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalExitoVisible}
        onRequestClose={() => setModalExitoVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalExitoTitulo}>¡Cambio exitoso!</Text>
            <Text style={styles.modalExitoSubtitulo}>
              {mensajeExito}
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

      {/* MODAL ERROR */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={modalErrorVisible}
        onRequestClose={() => setModalErrorVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalErrorTitulo}>Error</Text>
            <Text style={styles.modalErrorSubtitulo}>
              {mensajeError}
            </Text>
            
            <View style={styles.iconoError}>
              <Ionicons name="close-circle" size={100} color="#FF6B6B" />
            </View>

            <TouchableOpacity 
              style={styles.modalErrorButton}
              onPress={() => setModalErrorVisible(false)}
            >
              <Text style={styles.modalErrorButtonText}>Entendido</Text>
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
    backgroundColor: "#fff",
  },
  scrollContent: {
    flexGrow: 1,
    padding: 25,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginLeft: 10,
  },
  emailActual: {
    fontSize: 14,
    color: "#666",
    marginBottom: 15,
  },
  emailActualBold: {
    fontWeight: "bold",
    color: "#333",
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
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    backgroundColor: "#F5F5F5",
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  inputPassword: {
    flex: 1,
    padding: 15,
    fontSize: 16,
  },
  eyeIcon: {
    padding: 10,
    paddingRight: 15,
  },
  button: {
    flexDirection: "row",
    backgroundColor: "#4ECDC4",
    padding: 16,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 10,
    width: '100%',
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  separator: {
    height: 1,
    backgroundColor: "#E0E0E0",
    marginVertical: 30,
  },
  // MODALES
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
  // MODAL ERROR
  iconoError: {
    marginTop: 20,
    marginBottom: 30,
  },
  modalErrorTitulo: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  modalErrorSubtitulo: {
    fontSize: 15,
    color: '#666',
    textAlign: 'center',
    lineHeight: 22,
  },
  modalErrorButton: {
    backgroundColor: '#FF6B6B',
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 60,
    shadowColor: '#FF6B6B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  modalErrorButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});