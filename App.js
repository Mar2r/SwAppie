import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from 'react-native-safe-area-context';
import MainNavigator from "./MainNavigator";

// Pantallas de autenticación
import LoginScreen from "./LoginScreen";
import RegistroScreen from "./RegistroScreen";
import RecuperarPasswordScreen from "./RecuperarPasswordScreen"; 

// Pantallas principales y de perfil
import PerfilScreen from "./PerfilScreen";
import EditarPerfilScreen from "./EditarPerfilScreen";
import EliminarCuentaScreen from './EliminarCuentaScreen';

// Pantallas de categorías 
import LibrosScreen from "./LibrosScreen";
import RopaScreen from "./RopaScreen";
import HerramientasScreen from "./HerramientasScreen";

// Pantalla de detalle
import DetallePublicacionScreen from "./DetallePublicacionScreen";

// Pantalla de detalle de oferta
import DetalleOfertaTruequeScreen from "./DetalleOfertaTruequeScreen";

// Pantalla de selección de artículo
import SeleccionarArticuloScreen from "./SeleccionarArticuloScreen";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          initialRouteName="Login"
          screenOptions={{ headerShown: false }}
        >
          {/* Pantallas de autenticación */}
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Registro" component={RegistroScreen} />
          <Stack.Screen name="RecuperarPassword" component={RecuperarPasswordScreen} /> 

          {/* Pantalla principal con Bottom Tabs */}
          <Stack.Screen name="Main" component={MainNavigator} />

          {/* Pantallas de perfil */}
          <Stack.Screen name="Perfil" component={PerfilScreen} />
          <Stack.Screen name="EditarPerfil" component={EditarPerfilScreen} />
          <Stack.Screen  name="EliminarCuentaScreen"  component={EliminarCuentaScreen} options={{ headerShown: false }}/>
          
          {/* Pantallas de categorías */}
          <Stack.Screen name="Libros" component={LibrosScreen} />
          <Stack.Screen name="Ropa" component={RopaScreen} />
          <Stack.Screen name="Herramientas" component={HerramientasScreen} />
          
          {/* Pantalla de detalle */}
          <Stack.Screen name="DetallePublicacion" component={DetallePublicacionScreen} />
          
          {/* Pantalla de selección de artículo */}
          <Stack.Screen name="SeleccionarArticulo" component={SeleccionarArticuloScreen} />

          {/* Pantalla de detalle de oferta */}
          <Stack.Screen name="DetalleOfertaTrueque" component={DetalleOfertaTruequeScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}