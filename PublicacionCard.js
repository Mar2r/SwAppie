import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { obtenerUrlOptimizada } from './config/cloudinary';

export default function PublicacionCard({ publicacion, onPress, navigation }) {
  const handlePress = () => {
    if (navigation) {
      navigation.navigate('DetallePublicacion', { 
        publicacionId: publicacion.id 
      });
    } else if (onPress) {
      onPress(publicacion);
    }
  };

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      {/* Mostrar imagen si existe */}
      {publicacion.imagen ? (
        <View style={styles.imageContainer}>
          <Image
            source={{ 
              uri: obtenerUrlOptimizada(publicacion.imagen, { 
                width: 400, 
                height: 300 
              }) 
            }}
            style={styles.image}
            resizeMode="cover"
          />
          
          {/* 🆕 Badge de estado "En negociación" */}
          {publicacion.estado === 'en_negociacion' && (
            <View style={styles.badgeNegociacion}>
              <Ionicons name="lock-closed" size={12} color="#fff" />
              <Text style={styles.badgeTexto}>En Negociación</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.imagePlaceholder}>
          <Text style={styles.imagePlaceholderText}>📷</Text>
        </View>
      )}

      {/* Info de la publicación */}
      <View style={styles.info}>
        <Text style={styles.title}>{publicacion.titulo}</Text>
        <Text style={styles.description} numberOfLines={2}>
          {publicacion.descripcion}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#F9F9F9',
    borderRadius: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  imageContainer: {
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 200,
  },
  // 🆕 Badge de estado
  badgeNegociacion: {
    position: 'absolute',
    top: 10,
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 152, 0, 0.95)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
    gap: 5,
  },
  badgeTexto: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
  },
  imagePlaceholder: {
    width: '100%',
    height: 200,
    backgroundColor: '#E0E0E0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholderText: {
    fontSize: 50,
    opacity: 0.3,
  },
  info: {
    padding: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  description: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
});