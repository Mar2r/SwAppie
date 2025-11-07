import { 
  getAuth, 
  initializeAuth, 
  getReactNativePersistence, 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut 
} from "firebase/auth";
import { doc, setDoc, Timestamp, collection, query, where, getDocs } from "firebase/firestore";
import { db } from "./firebaseConfig";
import ReactNativeAsyncStorage from "@react-native-async-storage/async-storage";
import app from "./firebaseConfig";

// Evita inicializar Auth más de una vez
let auth;
if (!global._firebaseAuthInitialized) {
  auth = initializeAuth(app, {
    persistence: getReactNativePersistence(ReactNativeAsyncStorage)
  });
  global._firebaseAuthInitialized = true;
} else {
  auth = getAuth(app);
}

//para verificar si el teléfono ya existe (requiere autenticación)
async function verificarTelefonoExistente(telefono, uidActual) {
  try {
    const usuariosRef = collection(db, "users");
    const q = query(usuariosRef, where("telefono", "==", telefono));
    const querySnapshot = await getDocs(q);
    
    // Verificar si existe un documento con ese teléfono que NO sea el usuario actual
    const existeOtroUsuario = querySnapshot.docs.some(doc => doc.id !== uidActual);
    return existeOtroUsuario;
  } catch (error) {
    console.log("❌ Error al verificar teléfono:", error);

    return false;
  }
}

// eliminar usuario de Auth si algo falla
async function eliminarUsuarioAuth(user) {
  try {
    if (user) {
      await user.delete();
      console.log("🗑️ Usuario eliminado de Authentication");
    }
  } catch (error) {
    console.log("⚠️ Error al eliminar usuario de Auth:", error.message);
  }
}

// Registrar usuario Verifica teléfono DESPUÉS de crear en Auth
export async function registerUser(email, password, datosAdicionales = {}) {
  let userCreated = null;
  
  try {
    // ✅ PASO 1: Crear usuario en Authentication
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    userCreated = userCredential.user;
    
    console.log("✅ Usuario creado en Auth:", userCreated.email);
    
    // ✅ PASO 2: Verificar que el teléfono no exista (ahora con autenticación)
    if (datosAdicionales.telefono) {
      const telefonoExiste = await verificarTelefonoExistente(
        datosAdicionales.telefono, 
        userCreated.uid
      );
      
      if (telefonoExiste) {
        // Si el teléfono ya existe, eliminar el usuario recién creado
        await eliminarUsuarioAuth(userCreated);
        
        const error = new Error("Este número de teléfono ya está registrado");
        error.code = "firestore/telefono-en-uso";
        throw error;
      }
    }
    
    // ✅ PASO 3: Guardar datos del usuario en Firestore
    await setDoc(doc(db, "users", userCreated.uid), {
      nombre: datosAdicionales.nombre || "",
      apellido: datosAdicionales.apellido || "",
      telefono: datosAdicionales.telefono || "",
      correo: email,
      fotoURL: "",
      intercambios: 0,
      fechaRegistro: Timestamp.now(),
    });
    
    console.log("✅ Datos guardados en Firestore");
    return userCreated;
    
  } catch (error) {
    console.log("❌ Error en registro:", error.message);
    
    // 🔥 Si ya se creó el usuario en Auth pero falló después, eliminarlo
    if (userCreated && error.code !== 'auth/email-already-in-use') {
      console.log("🗑️ Limpiando usuario de Auth...");
      await eliminarUsuarioAuth(userCreated);
    }
    
    throw error;
  }
}

// Iniciar sesión
export async function loginUser(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    console.log("✅ Sesión iniciada:", userCredential.user.email);
    return userCredential.user;
  } catch (error) {
    console.log("❌ Error al iniciar sesión:", error.message);
    throw error;
  }
}

// Cerrar sesión
export async function logoutUser() {
  try {
    await signOut(auth);
    console.log("👋 Sesión cerrada correctamente");
  } catch (error) {
    console.log("❌ Error al cerrar sesión:", error.message);
  }
}

export { auth };