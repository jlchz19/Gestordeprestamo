import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  CLIENTES: '@clientes',
  PRESTAMOS: '@prestamos',
};

export const storage = {
  // Guardar clientes
  async saveClientes(clientes: any[]) {
    try {
      const jsonValue = JSON.stringify(clientes);
      await AsyncStorage.setItem(STORAGE_KEYS.CLIENTES, jsonValue);
      console.log('✅ Clientes guardados:', clientes.length);
    } catch (error) {
      console.error('❌ Error guardando clientes:', error);
    }
  },

  // Cargar clientes
  async loadClientes(): Promise<any[]> {
    try {
      const jsonValue = await AsyncStorage.getItem(STORAGE_KEYS.CLIENTES);
      if (jsonValue != null) {
        const clientes = JSON.parse(jsonValue);
        console.log('✅ Clientes cargados:', clientes.length);
        return clientes;
      }
      return [];
    } catch (error) {
      console.error('❌ Error cargando clientes:', error);
      return [];
    }
  },

  // Guardar préstamos
  async savePrestamos(prestamos: any[]) {
    try {
      const jsonValue = JSON.stringify(prestamos);
      await AsyncStorage.setItem(STORAGE_KEYS.PRESTAMOS, jsonValue);
      console.log('✅ Préstamos guardados:', prestamos.length);
    } catch (error) {
      console.error('❌ Error guardando préstamos:', error);
    }
  },

  // Cargar préstamos
  async loadPrestamos(): Promise<any[]> {
    try {
      const jsonValue = await AsyncStorage.getItem(STORAGE_KEYS.PRESTAMOS);
      if (jsonValue != null) {
        const prestamos = JSON.parse(jsonValue);
        console.log('✅ Préstamos cargados:', prestamos.length);
        return prestamos;
      }
      return [];
    } catch (error) {
      console.error('❌ Error cargando préstamos:', error);
      return [];
    }
  },

  // Limpiar todo (para pruebas)
  async clearAll() {
    try {
      await AsyncStorage.clear();
      console.log('🧹 Storage limpiado');
    } catch (error) {
      console.error('❌ Error limpiando storage:', error);
    }
  }
};
