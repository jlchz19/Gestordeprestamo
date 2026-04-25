import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Image, Dimensions, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import AlertasScreen from './AlertasScreen';

const { width } = Dimensions.get('window');

interface Cliente {
  id: string;
  nombre: string;
  apellido: string;
  cedula: string;
  telefono: string;
  direccion: string;
  pais: 'Venezuela' | 'Chile' | 'Otro';
  foto: string | null;
  fechaRegistro: string;
}

export default function ClientesScreen({ onBack, onNavigateTo }: { onBack: () => void; onNavigateTo?: (option: string) => void }) {
  const [clientes, setClientes] = useState<Cliente[]>([
    {
      id: '1',
      nombre: 'Juan',
      apellido: 'Pérez',
      cedula: '123456789',
      telefono: '809-555-1234',
      direccion: 'Calle Principal #123, Santo Domingo',
      pais: 'Venezuela',
      foto: null,
      fechaRegistro: '2024-01-15'
    },
    {
      id: '2', 
      nombre: 'María',
      apellido: 'González',
      cedula: '987654321',
      telefono: '809-555-5678',
      direccion: 'Avenida Duarte #456, Santiago',
      pais: 'Chile',
      foto: null,
      fechaRegistro: '2024-01-20'
    }
  ]);

  const [showForm, setShowForm] = useState(false);
  const [editingCliente, setEditingCliente] = useState<Cliente | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-width));
  const [formData, setFormData] = useState({
    nombre: '',
    apellido: '',
    cedula: '',
    telefono: '',
    direccion: '',
    pais: 'Venezuela' as 'Venezuela' | 'Chile' | 'Otro',
    foto: null as string | null
  });

  // Load clientes from AsyncStorage on mount
  useEffect(() => {
    const loadClientes = async () => {
      try {
        const jsonValue = await AsyncStorage.getItem('@clientes');
        if (jsonValue != null) {
          setClientes(JSON.parse(jsonValue));
        }
      } catch (error) {
        console.error('Error loading clientes:', error);
      }
    };
    loadClientes();
  }, []);

  // Save clientes to AsyncStorage whenever clientes change
  useEffect(() => {
    const saveClientes = async () => {
      try {
        await AsyncStorage.setItem('@clientes', JSON.stringify(clientes));
      } catch (error) {
        console.error('Error saving clientes:', error);
      }
    };

    saveClientes();
  }, [clientes]);

  const toggleMenu = () => {
    if (menuVisible) {
      Animated.timing(slideAnim, {
        toValue: -width,
        duration: 300,
        useNativeDriver: false,
      }).start(() => setMenuVisible(false));
    } else {
      setMenuVisible(true);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
      }).start();
    }
  };

  const handleMenuOption = (option: string) => {
    toggleMenu();
    if (option === 'dashboard') {
      onBack();
    } else if (option === 'prestamos') {
      if (onNavigateTo) {
        onNavigateTo('prestamos');
      }
    } else if (option === 'prestamosCompletados') {
      if (onNavigateTo) {
        onNavigateTo('prestamosCompletados');
      }
    } else if (option === 'alertas') {
      if (onNavigateTo) {
        onNavigateTo('alertas');
      }
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled) {
      const base64String = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setFormData({ ...formData, foto: base64String });
    }
  };

  const takePhoto = async () => {
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true,
    });

    if (!result.canceled) {
      const base64String = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setFormData({ ...formData, foto: base64String });
    }
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      apellido: '',
      cedula: '',
      telefono: '',
      direccion: '',
      pais: 'Venezuela',
      foto: null
    });
    setEditingCliente(null);
    setShowForm(false);
  };

  const handleSave = () => {
    if (!formData.nombre || !formData.apellido || !formData.cedula || !formData.telefono) {
      Alert.alert('Error', 'Por favor completa todos los campos obligatorios');
      return;
    }

    if (editingCliente) {
      // Editar cliente existente
      setClientes(clientes.map(cliente => 
        cliente.id === editingCliente.id 
          ? { ...cliente, ...formData, fechaRegistro: cliente.fechaRegistro }
          : cliente
      ));
    } else {
      // Agregar nuevo cliente
      const newCliente: Cliente = {
        id: Date.now().toString(),
        ...formData,
        fechaRegistro: new Date().toISOString().split('T')[0]
      };
      setClientes([...clientes, newCliente]);
    }

    resetForm();
  };

  const handleEdit = (cliente: Cliente) => {
    setEditingCliente(cliente);
    setFormData({
      nombre: cliente.nombre,
      apellido: cliente.apellido,
      cedula: cliente.cedula,
      telefono: cliente.telefono,
      direccion: cliente.direccion,
      pais: cliente.pais,
      foto: cliente.foto
    });
    setShowForm(true);
  };

  const handleDelete = (cliente: Cliente) => {
    Alert.alert(
      'Eliminar Cliente',
      `¿Está seguro que desea eliminar a ${cliente.nombre} ${cliente.apellido}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Eliminar', 
          style: 'destructive',
          onPress: () => {
            setClientes(clientes.filter(c => c.id !== cliente.id));
          }
        }
      ]
    );
  };

  const renderClienteCard = (cliente: Cliente) => (
    <View key={cliente.id} style={styles.clienteCard}>
      <View style={styles.clienteHeader}>
        <View style={styles.clienteFoto}>
          {cliente.foto ? (
            <Image source={{ uri: cliente.foto }} style={styles.fotoImage} />
          ) : (
            <View style={styles.fotoPlaceholder}>
              <Text style={styles.fotoPlaceholderText}>👤</Text>
            </View>
          )}
        </View>
        <View style={styles.clienteInfo}>
          <Text style={styles.clienteNombre}>{cliente.nombre} {cliente.apellido}</Text>
          <Text style={styles.clienteCedula}>Cédula: {cliente.cedula}</Text>
          <Text style={styles.clienteTelefono}> {cliente.telefono}</Text>
          <Text style={styles.clienteDireccion}> {cliente.direccion}</Text>
        </View>
      </View>
      <View style={styles.clienteActions}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.editButton]} 
          onPress={() => handleEdit(cliente)}
        >
          <Text style={styles.actionButtonText}>✏️</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.actionButton, styles.deleteButton]} 
          onPress={() => handleDelete(cliente)}
        >
          <Text style={styles.actionButtonText}>🗑️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (showForm) {
    return (
      <View style={styles.container}>
        {/* Menú Deslizante */}
        {menuVisible && (
          <TouchableOpacity 
            style={styles.overlay} 
            onPress={toggleMenu}
            activeOpacity={1}
          />
        )}
        <Animated.View 
          style={[
            styles.menuContainer, 
            { transform: [{ translateX: slideAnim }] }
          ]}
        >
          <View style={styles.menuHeader}>
            <Text style={styles.menuTitle}>📋 Menú</Text>
            <TouchableOpacity onPress={toggleMenu} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.menuItems}>
            <TouchableOpacity 
              style={styles.menuItem} 
              onPress={() => handleMenuOption('dashboard')}
            >
              <Text style={styles.menuItemIcon}>📊</Text>
              <Text style={styles.menuItemText}>Dashboard</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.menuItem} 
              onPress={() => handleMenuOption('prestamos')}
            >
              <Text style={styles.menuItemIcon}>💰</Text>
              <Text style={styles.menuItemText}>Préstamos</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.menuItem} 
              onPress={() => handleMenuOption('prestamosCompletados')}
            >
              <Text style={styles.menuItemIcon}>💰</Text>
              <Text style={styles.menuItemText}>Préstamos Completados</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.menuItem} 
              onPress={() => handleMenuOption('alertas')}
            >
              <Text style={styles.menuItemIcon}>💰</Text>
              <Text style={styles.menuItemText}>Alertas</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <View style={styles.header}>
          <TouchableOpacity onPress={toggleMenu} style={styles.menuButton}>
            <Text style={styles.menuIcon}>☰</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>
            {editingCliente ? 'Editar Cliente' : 'Nuevo Cliente'}
          </Text>
          <TouchableOpacity onPress={resetForm} style={styles.cancelButton}>
            <Text style={styles.cancelButtonText}>✕</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
          {/* Foto */}
          <View style={styles.fotoSection}>
            <Text style={styles.sectionTitle}>Foto del Cliente</Text>
            <View style={styles.fotoContainer}>
              {formData.foto ? (
                <Image source={{ uri: formData.foto }} style={styles.fotoPreview} />
              ) : (
                <View style={styles.fotoUploadPlaceholder}>
                  <Text style={styles.fotoUploadText}>📷 Sin foto</Text>
                </View>
              )}
            </View>
            <View style={styles.fotoButtons}>
              <TouchableOpacity style={styles.fotoButton} onPress={pickImage}>
                <Text style={styles.fotoButtonText}>📁 Galería</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.fotoButton} onPress={takePhoto}>
                <Text style={styles.fotoButtonText}>📸 Cámara</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Información Personal */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Información Personal</Text>
            <View style={styles.inputRow}>
              <View style={styles.inputHalf}>
                <Text style={styles.inputLabel}>Nombre *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.nombre}
                  onChangeText={(text) => setFormData({ ...formData, nombre: text })}
                  placeholder="Nombre"
                />
              </View>
              <View style={styles.inputHalf}>
                <Text style={styles.inputLabel}>Apellido *</Text>
                <TextInput
                  style={styles.input}
                  value={formData.apellido}
                  onChangeText={(text) => setFormData({ ...formData, apellido: text })}
                  placeholder="Apellido"
                />
              </View>
            </View>

            <Text style={styles.inputLabel}>Cédula *</Text>
            <TextInput
              style={styles.input}
              value={formData.cedula}
              onChangeText={(text) => setFormData({ ...formData, cedula: text })}
              placeholder="Número de cédula"
              keyboardType="numeric"
            />

            <Text style={styles.inputLabel}>Teléfono *</Text>
            <TextInput
              style={styles.input}
              value={formData.telefono}
              onChangeText={(text) => setFormData({ ...formData, telefono: text })}
              placeholder="Teléfono"
              keyboardType="phone-pad"
            />

            <Text style={styles.inputLabel}>Dirección</Text>
            <TextInput
              style={[styles.input, styles.inputMultiline]}
              value={formData.direccion}
              onChangeText={(text) => setFormData({ ...formData, direccion: text })}
              placeholder="Dirección completa"
              multiline
              numberOfLines={3}
            />

            <Text style={styles.inputLabel}>País</Text>
            <View style={styles.paisContainer}>
              <TouchableOpacity
                style={[styles.paisButton, formData.pais === 'Venezuela' && styles.paisButtonActive]}
                onPress={() => setFormData({ ...formData, pais: 'Venezuela' })}
              >
                <Text style={styles.paisButtonText}>🇻🇪 Venezuela</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.paisButton, formData.pais === 'Chile' && styles.paisButtonActive]}
                onPress={() => setFormData({ ...formData, pais: 'Chile' })}
              >
                <Text style={styles.paisButtonText}>🇨🇱 Chile</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.paisButton, formData.pais === 'Otro' && styles.paisButtonActive]}
                onPress={() => setFormData({ ...formData, pais: 'Otro' })}
              >
                <Text style={styles.paisButtonText}>🌍 Otro</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Botones */}
          <View style={styles.formActions}>
            <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
              <Text style={styles.saveButtonText}>
                {editingCliente ? 'Actualizar' : 'Guardar'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Menú Deslizante */}
      {menuVisible && (
        <TouchableOpacity 
          style={styles.overlay} 
          onPress={toggleMenu}
          activeOpacity={1}
        />
      )}
      <Animated.View 
        style={[
          styles.menuContainer, 
          { transform: [{ translateX: slideAnim }] }
        ]}
      >
        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>📋 Menú</Text>
          <TouchableOpacity onPress={toggleMenu} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.menuItems}>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => handleMenuOption('dashboard')}
          >
            <Text style={styles.menuItemIcon}>📊</Text>
            <Text style={styles.menuItemText}>Dashboard</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => handleMenuOption('prestamos')}
          >
            <Text style={styles.menuItemIcon}>💰</Text>
            <Text style={styles.menuItemText}>Préstamos</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => handleMenuOption('prestamosCompletados')}
          >
            <Text style={styles.menuItemIcon}>✅</Text>
            <Text style={styles.menuItemText}>Préstamos Completados</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => handleMenuOption('alertas')}
          >
            <Text style={styles.menuItemIcon}>🔔</Text>
            <Text style={styles.menuItemText}>Alertas</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <View style={styles.header}>
        <TouchableOpacity onPress={toggleMenu} style={styles.menuButton}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>👥 Clientes</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity onPress={onBack} style={styles.dashboardButton}>
            <Text style={styles.dashboardButtonText}>📊</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setShowForm(true)} style={styles.addButton}>
            <Text style={styles.addButtonText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{clientes.length}</Text>
            <Text style={styles.statLabel}>Total Clientes</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {clientes.filter(c => c.fechaRegistro === new Date().toISOString().split('T')[0]).length}
            </Text>
            <Text style={styles.statLabel}>Nuevos Hoy</Text>
          </View>
        </View>

        <View style={styles.clientesList}>
          <Text style={styles.listTitle}>Lista de Clientes</Text>
          {clientes.map(renderClienteCard)}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    backgroundColor: '#2a2a2a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dashboardButton: {
    backgroundColor: '#007AFF',
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  dashboardButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  backButton: {
    padding: 5,
  },
  backButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  cancelButton: {
    padding: 5,
  },
  cancelButtonText: {
    fontSize: 20,
    color: '#FF3B30',
    fontWeight: 'bold',
  },
  addButton: {
    backgroundColor: '#007AFF',
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#2a2a2a',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 5,
  },
  clientesList: {
    flex: 1,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
  },
  clienteCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  clienteHeader: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  clienteFoto: {
    marginRight: 15,
  },
  fotoImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  fotoPlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fotoPlaceholderText: {
    fontSize: 24,
    color: '#888',
  },
  clienteInfo: {
    flex: 1,
  },
  clienteNombre: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 2,
  },
  clienteCedula: {
    fontSize: 14,
    color: '#888',
    marginBottom: 2,
  },
  clienteTelefono: {
    fontSize: 14,
    color: '#888',
    marginBottom: 2,
  },
  clienteDireccion: {
    fontSize: 14,
    color: '#888',
  },
  clienteActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 10,
  },
  editButton: {
    backgroundColor: '#007AFF',
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
  },
  actionButtonText: {
    fontSize: 16,
  },
  // Form styles
  formContainer: {
    flex: 1,
    padding: 20,
  },
  fotoSection: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
  },
  section: {
    marginBottom: 30,
  },
  fotoContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  fotoPreview: {
    width: 150,
    height: 150,
    borderRadius: 75,
  },
  fotoUploadPlaceholder: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#555',
    borderStyle: 'dashed',
  },
  fotoUploadText: {
    fontSize: 16,
    color: '#888',
  },
  fotoButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  fotoButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  fotoButtonText: {
    color: '#fff',
    fontWeight: '500',
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  inputHalf: {
    width: '48%',
  },
  inputLabel: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 5,
  },
  input: {
    backgroundColor: '#333',
    borderRadius: 8,
    paddingHorizontal: 15,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 16,
    marginBottom: 15,
  },
  inputMultiline: {
    height: 80,
    textAlignVertical: 'top',
  },
  formActions: {
    marginTop: 30,
  },
  saveButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  // Estilos del menú hamburguesa
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1,
  },
  menuContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: width * 0.7,
    height: '100%',
    backgroundColor: '#2a2a2a',
    zIndex: 2,
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
  },
  menuHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  menuTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  menuItems: {
    flex: 1,
    paddingTop: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  menuItemIcon: {
    fontSize: 24,
    marginRight: 15,
  },
  menuItemText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
  },
  menuButton: {
    padding: 5,
  },
  menuIcon: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  // Estilos para selector de país
  paisContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  paisButton: {
    flex: 1,
    backgroundColor: '#333',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 2,
  },
  paisButtonActive: {
    backgroundColor: '#007AFF',
  },
  paisButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
});
