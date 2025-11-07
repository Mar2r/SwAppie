import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { auth } from './config/auth';
import { db } from './config/firebaseConfig';
import { 
  deleteUser, 
  EmailAuthProvider, 
  reauthenticateWithCredential 
} from 'firebase/auth';
import { 
  doc, 
  deleteDoc, 
  collection, 
  query, 
  where, 
  getDocs 
} from 'firebase/firestore';

export default function EliminarCuentaScreen({ navigation }) {
  const [password, setPassword] = useState('');
  const [mostrarPassword, setMostrarPassword] = useState(false); // Estado para mostrar/ocultar contraseña
  const [confirmacion, setConfirmacion] = useState(false);
  const [eliminando, setEliminando] = useState(false);

  const eliminarPublicaciones = async (userId) => {
    try {
      const publicacionesRef = collection(db, 'publicaciones');
      const q = query(publicacionesRef, where('usuarioId', '==', userId));
      const querySnapshot = await getDocs(q);

      const deletePromises = querySnapshot.docs.map(documento => 
        deleteDoc(doc(db, 'publicaciones', documento.id))
      );

      await Promise.all(deletePromises);
      console.log('✅ Publicaciones eliminadas');
    } catch (error) {
      console.error('Error al eliminar publicaciones:', error);
    }
  };

  const eliminarNotificaciones = async (userId) => {
    try {
      const notificacionesRef = collection(db, 'notificaciones');
      const q = query(notificacionesRef, where('usuarioId', '==', userId));
      const querySnapshot = await getDocs(q);

      const deletePromises = querySnapshot.docs.map(documento => 
        deleteDoc(doc(db, 'notificaciones', documento.id))
      );

      await Promise.all(deletePromises);
      console.log('✅ Notificaciones eliminadas');
    } catch (error) {
      console.error('Error al eliminar notificaciones:', error);
    }
  };

  const eliminarTrueques = async (userId) => {
    try {
      const truequesRef = collection(db, 'trueques');
      
      // Eliminar trueques donde es solicitante
      const q1 = query(truequesRef, where('solicitanteId', '==', userId));
      const querySnapshot1 = await getDocs(q1);
      
      // Eliminar trueques donde es propietario
      const q2 = query(truequesRef, where('propietarioId', '==', userId));
      const querySnapshot2 = await getDocs(q2);

      const deletePromises = [
        ...querySnapshot1.docs.map(documento => deleteDoc(doc(db, 'trueques', documento.id))),
        ...querySnapshot2.docs.map(documento => deleteDoc(doc(db, 'trueques', documento.id)))
      ];

      await Promise.all(deletePromises);
      console.log('✅ Trueques eliminados');
    } catch (error) {
      console.error('Error al eliminar trueques:', error);
    }
  };

  const handleEliminarCuenta = async () => {
    if (!password) {
      Alert.alert('Error', 'Por favor ingresa tu contraseña para confirmar');
      return;
    }

    if (!confirmacion) {
      Alert.alert('Error', 'Debes confirmar que entiendes que esta acción es irreversible');
      return;
    }

    Alert.alert(
      '⚠️ ÚLTIMA ADVERTENCIA',
      '¿Estás COMPLETAMENTE seguro de eliminar tu cuenta? Esta acción NO se puede deshacer y perderás:\n\n• Todas tus publicaciones\n• Tus intercambios\n• Tu historial\n• Todas tus notificaciones\n\n¿Deseas continuar?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Sí, eliminar mi cuenta',
          style: 'destructive',
          onPress: async () => {
            setEliminando(true);
            try {
              const user = auth.currentUser;

              if (!user) {
                Alert.alert('Error', 'No hay usuario autenticado');
                setEliminando(false);
                return;
              }

              // Reautenticar usuario con contraseña
              const credential = EmailAuthProvider.credential(
                user.email,
                password
              );

              await reauthenticateWithCredential(user, credential);


              await eliminarPublicaciones(user.uid);


              await eliminarNotificaciones(user.uid);


              await eliminarTrueques(user.uid);

              // Elimina el documento de la coleccion users en Firestore
              await deleteDoc(doc(db, 'users', user.uid));

              // Elimina la cuenta de autenticación
              await deleteUser(user);

              Alert.alert(
                '✅ Cuenta eliminada',
                'Tu cuenta ha sido eliminada exitosamente. Esperamos verte pronto.',
                [
                  {
                    text: 'OK',
                    onPress: () => navigation.replace('Login'),
                  },
                ]
              );
            } catch (error) {
              console.error('Error al eliminar cuenta:', error);
              setEliminando(false);

              if (error.code === 'auth/wrong-password') {
                Alert.alert('Error', 'La contraseña es incorrecta');
              } else if (error.code === 'auth/too-many-requests') {
                Alert.alert('Error', 'Demasiados intentos. Intenta más tarde');
              } else {
                Alert.alert('Error', 'No se pudo eliminar la cuenta: ' + error.message);
              }
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Eliminar Cuenta</Text>
          <View style={{ width: 24 }} />
        </View>

        {/* Ícono de advertencia */}
        <View style={styles.warningIconContainer}>
          <Ionicons name="warning" size={80} color="#F44336" />
        </View>

        {/* Título principal */}
        <Text style={styles.title}>¿Estás seguro?</Text>
        <Text style={styles.subtitle}>Esta acción es permanente e irreversible</Text>

        {/* Lista de advertencias */}
        <View style={styles.advertenciasContainer}>
          <Text style={styles.advertenciasTitle}>Al eliminar tu cuenta perderás:</Text>
          
          <View style={styles.advertenciaItem}>
            <Ionicons name="close-circle" size={24} color="#F44336" />
            <Text style={styles.advertenciaText}>Todas tus publicaciones</Text>
          </View>

          <View style={styles.advertenciaItem}>
            <Ionicons name="close-circle" size={24} color="#F44336" />
            <Text style={styles.advertenciaText}>Tu historial de intercambios</Text>
          </View>

          <View style={styles.advertenciaItem}>
            <Ionicons name="close-circle" size={24} color="#F44336" />
            <Text style={styles.advertenciaText}>Todas tus notificaciones</Text>
          </View>

          <View style={styles.advertenciaItem}>
            <Ionicons name="close-circle" size={24} color="#F44336" />
            <Text style={styles.advertenciaText}>Ofertas de trueque pendientes</Text>
          </View>

          <View style={styles.advertenciaItem}>
            <Ionicons name="close-circle" size={24} color="#F44336" />
            <Text style={styles.advertenciaText}>Acceso a tu cuenta (no podrás recuperarla)</Text>
          </View>
        </View>

        {/*Campo de contraseña con el eyeIcon/ ojito */}
        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Confirma tu contraseña</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              placeholder="Ingresa tu contraseña"
              value={password}
              onChangeText={setPassword}
              style={styles.passwordInput}
              secureTextEntry={!mostrarPassword}
              placeholderTextColor="#999"
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setMostrarPassword(!mostrarPassword)}
            >
              <Ionicons
                name={mostrarPassword ? "eye-off" : "eye"}
                size={24}
                color="#999"
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Checkbox de confirmación */}
        <TouchableOpacity 
          style={styles.checkboxContainer}
          onPress={() => setConfirmacion(!confirmacion)}
        >
          <View style={[styles.checkbox, confirmacion && styles.checkboxChecked]}>
            {confirmacion && <Ionicons name="checkmark" size={20} color="#fff" />}
          </View>
          <Text style={styles.checkboxText}>
            Entiendo que esta acción es irreversible y acepto perder todos mis datos
          </Text>
        </TouchableOpacity>

        {/* Botones */}
        <TouchableOpacity 
          style={[styles.deleteButton, eliminando && styles.deleteButtonDisabled]}
          onPress={handleEliminarCuenta}
          disabled={eliminando}
        >
          {eliminando ? (
            <>
              <ActivityIndicator size="small" color="#fff" />
              <Text style={styles.deleteButtonText}>Eliminando cuenta...</Text>
            </>
          ) : (
            <>
              <Ionicons name="trash" size={20} color="#fff" />
              <Text style={styles.deleteButtonText}>Eliminar mi cuenta</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.cancelButton}
          onPress={() => navigation.goBack()}
          disabled={eliminando}
        >
          <Text style={styles.cancelButtonText}>Cancelar</Text>
        </TouchableOpacity>

        <Text style={styles.footerText}>
          Si cambias de opinión, simplemente sal de esta pantalla
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    marginBottom: 20,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  warningIconContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: '#F44336',
    textAlign: 'center',
    marginBottom: 30,
    fontWeight: '600',
  },
  advertenciasContainer: {
    backgroundColor: '#FFF3F3',
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#FFD6D6',
  },
  advertenciasTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  advertenciaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  advertenciaText: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  // estilos para el input con ojito
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F5F5',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  passwordInput: {
    flex: 1,
    padding: 15,
    fontSize: 16,
    color: '#333',
  },
  eyeIcon: {
    padding: 15,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 30,
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#CCC',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#F44336',
    borderColor: '#F44336',
  },
  checkboxText: {
    flex: 1,
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  deleteButton: {
    flexDirection: 'row',
    backgroundColor: '#F44336',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
    gap: 10,
  },
  deleteButtonDisabled: {
    backgroundColor: '#FFCDD2',
  },
  deleteButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cancelButton: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E0E0E0',
    marginBottom: 20,
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
  },
  footerText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});