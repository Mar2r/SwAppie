import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function CategoriasScreen({ navigation }) {
  const categorias = [
    {
      id: 1,
      nombre: 'Ropa',
      emoji: '👕',
      descripcion: 'Intercambia prendas',
      pantalla: 'Ropa',
    },
    {
      id: 2,
      nombre: 'Libros',
      emoji: '📚',
      descripcion: 'Comparte lectura',
      pantalla: 'Libros',
    },
    {
      id: 3,
      nombre: 'Herramientas',
      emoji: '🔧',
      descripcion: 'Presta y pide prestado',
      pantalla: 'Herramientas',
    },
  ];

  const handleCategoriaPress = (categoria) => {
    console.log(`📦 Navegando a: ${categoria.nombre}`);
    navigation.navigate(categoria.pantalla);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Categorías</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {categorias.map((categoria) => (
          <TouchableOpacity
            key={categoria.id}
            style={styles.categoryCard}
            onPress={() => handleCategoriaPress(categoria)}
            activeOpacity={0.7}
          >
            <View style={styles.emojiContainer}>
              <Text style={styles.emoji}>{categoria.emoji}</Text>
            </View>

            <View style={styles.categoryInfo}>
              <Text style={styles.categoryName}>{categoria.nombre}</Text>
              <Text style={styles.categoryDescription}>
                {categoria.descripcion}
              </Text>
            </View>

            <Text style={styles.arrow}>→</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    paddingTop: 10,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 20,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9F9F9',
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    borderWidth: 2,
    borderColor: '#4ECDC4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emojiContainer: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  emoji: {
    fontSize: 40,
  },
  categoryInfo: {
    flex: 1,
  },
  categoryName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  categoryDescription: {
    fontSize: 13,
    color: '#666',
  },
  arrow: {
    fontSize: 24,
    color: '#999',
    marginLeft: 10,
  },
});