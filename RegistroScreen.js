import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { registerUser } from "./config/auth.js";

export default function RegistroScreen({ navigation }) {
  const [nombre, setNombre] = useState("");
  const [apellido, setApellido] = useState("");
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [mostrarConfirmPassword, setMostrarConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Función para manejar el cambio en el campo teléfono
  const handleTelefonoChange = (text) => {
    // Solo permite números y máximo 8 dígitos
    const numericText = text.replace(/[^0-9]/g, '');
    if (numericText.length <= 8) {
      setTelefono(numericText);
    }
  };

  // Validación de email
  const validarEmail = (email) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };

  // Validación de contraseña
  const validarPassword = (password) => {
    const errores = [];

    if (password.length < 8) {
      errores.push("• Mínimo 8 caracteres");
    }
    if (!/[A-Z]/.test(password)) {
      errores.push("• Al menos una mayúscula");
    }
    if (!/[a-z]/.test(password)) {
      errores.push("• Al menos una minúscula");
    }
    if (!/[0-9]/.test(password)) {
      errores.push("• Al menos un número");
    }

    return errores;
  };

  const handleRegister = async () => {
    // Validar campos vacíos
    if (!nombre || !apellido || !telefono || !email || !password || !confirmPassword) {
      Alert.alert("Error", "Por favor completa todos los campos");
      return;
    }

    // Validar teléfono
    if (telefono.length !== 8) {
      Alert.alert("Error", "El teléfono debe tener exactamente 8 dígitos");
      return;
    }

    // Validar formato de email
    if (!validarEmail(email)) {
      Alert.alert("Error", "Por favor ingresa un correo electrónico válido");
      return;
    }

    // Validar contraseña
    const erroresPassword = validarPassword(password);
    if (erroresPassword.length > 0) {
      Alert.alert(
        "Contraseña inválida",
        "La contraseña debe cumplir:\n\n" + erroresPassword.join("\n")
      );
      return;
    }

    // Validar que las contraseñas coincidan
    if (password !== confirmPassword) {
      Alert.alert("Error", "Las contraseñas no coinciden");
      return;
    }

    setLoading(true);

    try {
      //  La validación del teléfono ahora se hace en auth.js
      await registerUser(email, password, { nombre, apellido, telefono }); 
      
      setLoading(false);
      
      Alert.alert("✅ Usuario registrado", `Bienvenido ${nombre}!`, [
        { text: "OK", onPress: () => navigation.replace('Main') }
      ]);
    } catch (error) {
      setLoading(false);
      
      // Mensajes de error personalizados
      let mensajeError = "Error al registrar usuario";
      
      if (error.code === 'auth/email-already-in-use') {
        mensajeError = "Este correo ya está registrado. Si eliminaste tu cuenta recientemente, espera unos minutos antes de volver a intentarlo.";
      } else if (error.code === 'firestore/telefono-en-uso') {
        mensajeError = "Este número de teléfono ya está registrado. Si eliminaste tu cuenta recientemente, espera unos minutos antes de volver a intentarlo.";
      } else if (error.code === 'auth/invalid-email') {
        mensajeError = "Correo electrónico inválido";
      } else if (error.code === 'auth/network-request-failed') {
        mensajeError = "Error de conexión. Verifica tu internet";
      } else if (error.code === 'auth/weak-password') {
        mensajeError = "La contraseña es muy débil";
      }
      
      console.log('Error completo:', error);
      Alert.alert("Error", mensajeError);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.iconContainer}>
            <View style={styles.iconCircle}>
              <Text style={styles.iconText}>📦</Text>
            </View>
          </View>

          <Text style={styles.title}>Crear Cuenta</Text>
          <Text style={styles.subtitle}>Únete a SwAppie🐝</Text>

          <View style={styles.form}>
            <TextInput
              placeholder="Nombre"
              value={nombre}
              onChangeText={setNombre}
              style={styles.input}
              placeholderTextColor="#999"
              editable={!loading}
            />

            <TextInput
              placeholder="Apellido"
              value={apellido}
              onChangeText={setApellido}
              style={styles.input}
              placeholderTextColor="#999"
              editable={!loading}
            />

            <TextInput
              placeholder="Teléfono (8 dígitos)"
              value={telefono}
              onChangeText={handleTelefonoChange}
              style={styles.input}
              keyboardType="phone-pad"
              placeholderTextColor="#999"
              maxLength={8}
              editable={!loading}
            />

            <TextInput
              placeholder="Correo electrónico"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor="#999"
              editable={!loading}
            />

            {/* Campo Contraseña con ojito */}
            <View style={styles.passwordContainer}>
              <TextInput
                placeholder="Contraseña"
                value={password}
                onChangeText={setPassword}
                style={styles.passwordInput}
                secureTextEntry={!mostrarPassword}
                placeholderTextColor="#999"
                editable={!loading}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setMostrarPassword(!mostrarPassword)}
                disabled={loading}
              >
                <Ionicons
                  name={mostrarPassword ? "eye-off" : "eye"}
                  size={24}
                  color="#999"
                />
              </TouchableOpacity>
            </View>

            {/* Campo Confirmar Contraseña con ojito */}
            <View style={styles.passwordContainer}>
              <TextInput
                placeholder="Confirmar Contraseña"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                style={styles.passwordInput}
                secureTextEntry={!mostrarConfirmPassword}
                placeholderTextColor="#999"
                editable={!loading}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setMostrarConfirmPassword(!mostrarConfirmPassword)}
                disabled={loading}
              >
                <Ionicons
                  name={mostrarConfirmPassword ? "eye-off" : "eye"}
                  size={24}
                  color="#999"
                />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity 
            style={[styles.registerButton, loading && styles.registerButtonDisabled]} 
            onPress={handleRegister}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.registerButtonText}>Registrarse</Text>
            )}
          </TouchableOpacity>

          <View style={styles.loginContainer}>
            <Text style={styles.loginText}>¿Ya tienes cuenta? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginLink}>Inicia sesión</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 30,
    paddingTop: 20,
    paddingBottom: 20,
  },
  iconContainer: {
    alignItems: "center",
    marginBottom: 20,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#4ECDC4",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  iconText: {
    fontSize: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
    color: "#333",
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    textAlign: "center",
    color: "#666",
    marginBottom: 30,
  },
  form: {
    width: "100%",
    marginBottom: 20,
  },
  input: {
    backgroundColor: "#F5F5F5",
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    fontSize: 16,
    color: "#333",
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 10,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  passwordInput: {
    flex: 1,
    padding: 15,
    fontSize: 16,
    color: "#333",
  },
  eyeIcon: {
    padding: 15,
  },
  registerButton: {
    backgroundColor: "#4ECDC4",
    borderRadius: 10,
    padding: 16,
    alignItems: "center",
    marginTop: 10,
    shadowColor: "#4ECDC4",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  registerButtonDisabled: {
    backgroundColor: "#ccc",
    shadowOpacity: 0,
  },
  registerButtonText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  loginContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginTop: 20,
  },
  loginText: {
    fontSize: 14,
    color: "#666",
  },
  loginLink: {
    fontSize: 14,
    color: "#4ECDC4",
    fontWeight: "bold",
  },
});