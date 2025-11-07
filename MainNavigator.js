import React from "react";
import { View, Platform } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import HomeScreen from "./HomeScreen";
import CategoriasScreen from "./CategoriasScreen";
import PublicarScreen from "./PublicarScreen";
import PerfilScreen from "./PerfilScreen";
import EditarPerfilScreen from "./EditarPerfilScreen";
import MisPublicacionesScreen from "./MisPublicacionesScreen";
import NotificacionesScreen from "./NotificacionesScreen";
import EditarPublicacionScreen from "./EditarPublicacionScreen";

const Tab = createBottomTabNavigator();
const PerfilStack = createNativeStackNavigator();

function PerfilStackScreen() {
  return (
    <PerfilStack.Navigator screenOptions={{ headerShown: false }}>
      <PerfilStack.Screen name="PerfilScreen" component={PerfilScreen} />
      <PerfilStack.Screen name="EditarPerfilScreen" component={EditarPerfilScreen} />
      <PerfilStack.Screen name="MisPublicacionesScreen" component={MisPublicacionesScreen} />
      <PerfilStack.Screen name="EditarPublicacion" component={EditarPublicacionScreen} />
    </PerfilStack.Navigator>
  );
}

export default function MainNavigator() {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#4ECDC4",
        tabBarInactiveTintColor: "#999",
        tabBarStyle: {
          height: 60 + insets.bottom,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
          paddingTop: 10,
          borderTopWidth: 1,
          borderTopColor: "#E0E0E0",
          backgroundColor: '#fff',
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: "600",
          marginBottom: Platform.OS === 'ios' ? 0 : 5,
        },
      }}
    >
      <Tab.Screen 
        name="Inicio" 
        component={HomeScreen} 
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons 
              name={focused ? "home" : "home-outline"} 
              size={size} 
              color={color} 
            />
          )
        }} 
      />
      
      <Tab.Screen 
        name="Categorías" 
        component={CategoriasScreen} 
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons 
              name={focused ? "apps" : "apps-outline"} 
              size={size} 
              color={color} 
            />
          )
        }} 
      />
      
      <Tab.Screen 
        name="Publicar" 
        component={PublicarScreen} 
        options={{
          tabBarIcon: ({ focused }) => (
            <View 
              style={{ 
                width: 56, 
                height: 56, 
                borderRadius: 28, 
                backgroundColor: "#4ECDC4", 
                justifyContent: "center", 
                alignItems: "center", 
                marginBottom: Platform.OS === 'ios' ? 20 : 25,
                shadowColor: "#4ECDC4", 
                shadowOffset: { width: 0, height: 4 }, 
                shadowOpacity: 0.3, 
                shadowRadius: 5, 
                elevation: 5 
              }}
            >
              <Ionicons name="add" size={32} color="white" />
            </View>
          ),
          tabBarLabel: () => null
        }} 
      />
      
      <Tab.Screen 
        name="Perfil" 
        component={PerfilStackScreen} 
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons 
              name={focused ? "person" : "person-outline"} 
              size={size} 
              color={color} 
            />
          )
        }} 
      />
      
      <Tab.Screen 
        name="Notif." 
        component={NotificacionesScreen}
        options={{
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons 
              name={focused ? "notifications" : "notifications-outline"} 
              size={size} 
              color={color} 
            />
          )
        }} 
      />
    </Tab.Navigator>
  );
}