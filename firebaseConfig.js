// Configuración de Firebase para sincronización en la nube
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, query, where, onSnapshot, updateDoc, deleteDoc } from 'firebase/firestore';

// Configuración de Firebase (debes reemplazar con tu propia configuración)
const firebaseConfig = {
  apiKey: "AIzaSyDemoKeyForTestingOnly",
  authDomain: "gestor-cobros-demo.firebaseapp.com",
  projectId: "gestor-cobros-demo",
  storageBucket: "gestor-cobros-demo.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef123456"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Servicios de Firebase para clientes
const clientesService = {
  // Guardar cliente en Firestore
  async guardarCliente(clienteData) {
    try {
      const clienteRef = doc(db, 'clientes', clienteData.id);
      await setDoc(clienteRef, {
        ...clienteData,
        timestamp: new Date().toISOString(),
        dispositivo: 'mobile_app'
      });
      console.log('Cliente guardado en Firebase:', clienteData.id);
      return true;
    } catch (error) {
      console.error('Error guardando cliente en Firebase:', error);
      return false;
    }
  },

  // Obtener todos los clientes
  async obtenerClientes() {
    try {
      const clientesRef = collection(db, 'clientes');
      const querySnapshot = await getDocs(clientesRef);
      const clientes = [];
      querySnapshot.forEach((doc) => {
        clientes.push({ id: doc.id, ...doc.data() });
      });
      console.log('Clientes obtenidos de Firebase:', clientes.length);
      return clientes;
    } catch (error) {
      console.error('Error obteniendo clientes de Firebase:', error);
      return [];
    }
  },

  // Escuchar cambios en tiempo real
  escucharClientes(callback) {
    const clientesRef = collection(db, 'clientes');
    const unsubscribe = onSnapshot(clientesRef, (querySnapshot) => {
      const clientes = [];
      querySnapshot.forEach((doc) => {
        clientes.push({ id: doc.id, ...doc.data() });
      });
      console.log('Clientes actualizados en tiempo real:', clientes.length);
      callback(clientes);
    });
    return unsubscribe;
  },

  // Actualizar cliente
  async actualizarCliente(clienteId, datosActualizados) {
    try {
      const clienteRef = doc(db, 'clientes', clienteId);
      await updateDoc(clienteRef, {
        ...datosActualizados,
        actualizado: new Date().toISOString()
      });
      return true;
    } catch (error) {
      console.error('Error actualizando cliente:', error);
      return false;
    }
  },

  // Eliminar cliente
  async eliminarCliente(clienteId) {
    try {
      const clienteRef = doc(db, 'clientes', clienteId);
      await deleteDoc(clienteRef);
      return true;
    } catch (error) {
      console.error('Error eliminando cliente:', error);
      return false;
    }
  }
};

// Servicios de Firebase para préstamos
const prestamosService = {
  // Guardar préstamo
  async guardarPrestamo(prestamoData) {
    try {
      const prestamoRef = doc(db, 'prestamos', prestamoData.id);
      await setDoc(prestamoRef, {
        ...prestamoData,
        timestamp: new Date().toISOString(),
        dispositivo: 'mobile_app'
      });
      return true;
    } catch (error) {
      console.error('Error guardando préstamo:', error);
      return false;
    }
  },

  // Obtener todos los préstamos
  async obtenerPrestamos() {
    try {
      const prestamosRef = collection(db, 'prestamos');
      const querySnapshot = await getDocs(prestamosRef);
      const prestamos = [];
      querySnapshot.forEach((doc) => {
        prestamos.push({ id: doc.id, ...doc.data() });
      });
      return prestamos;
    } catch (error) {
      console.error('Error obteniendo préstamos:', error);
      return [];
    }
  },

  // Escuchar cambios en préstamos
  escucharPrestamos(callback) {
    const prestamosRef = collection(db, 'prestamos');
    const unsubscribe = onSnapshot(prestamosRef, (querySnapshot) => {
      const prestamos = [];
      querySnapshot.forEach((doc) => {
        prestamos.push({ id: doc.id, ...doc.data() });
      });
      callback(prestamos);
    });
    return unsubscribe;
  }
};

export { db, clientesService, prestamosService };
