import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Dimensions } from 'react-native';
import ClientesScreen from './ClientesScreen';
import PrestamosCompletadosScreen from './PrestamosCompletadosScreen';
import AlertasScreen from './AlertasScreen';
import { Cliente, Prestamo, Pago } from '../types';

const { width } = Dimensions.get('window');

export default function DashboardScreen({ onLogout }: { onLogout: () => void }) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-width));
  const [currentScreen, setCurrentScreen] = useState('dashboard');
  
  // Estado global para clientes y préstamos
  const [clientes, setClientes] = useState<Cliente[]>([
    {
      id: '1',
      nombre: 'Juan',
      apellido: 'Pérez',
      cedula: '12345678',
      telefono: '04141234567',
      direccion: 'Calle Principal #123',
      pais: 'Venezuela',
      foto: null,
      fechaRegistro: '2024-01-01'
    }
  ]);

  const [prestamos, setPrestamos] = useState<Prestamo[]>([
    {
      id: '1',
      clienteId: '1',
      clienteNombre: 'Juan Pérez',
      clientePais: 'Venezuela',
      moneda: 'USD',
      monto: 1000,
      tasaInteres: 10,
      cuotas: 10,
      fechaInicio: '2024-01-15',
      fechaFin: '2024-10-15',
      montoTotal: 1100,
      cuotaMensual: 100,
      saldoPendiente: 700,
      pagos: [
        { id: '1', fecha: '2024-01-15', monto: 100, tipo: 'cuota', balance: 900, cuotaNumero: 1, fechaPago: '2024-01-15', comprobante: 'transferencia-001', formaPago: 'transferencia', banco: 'Banco Venezuela', captureUrl: '' },
        { id: '2', fecha: '2024-02-15', monto: 100, tipo: 'cuota', balance: 800, cuotaNumero: 2, fechaPago: '2024-02-15', comprobante: 'efectivo-confirmado', formaPago: 'efectivo', captureUrl: '' },
        { id: '3', fecha: '2024-03-15', monto: 100, tipo: 'cuota', balance: 700, cuotaNumero: 3, fechaPago: '2024-03-15', comprobante: 'transferencia-002', formaPago: 'transferencia', banco: 'Banco Provincial', captureUrl: '' }
      ],
      estado: 'activo',
      tipoPago: 'cuota',
      diaPago: 15,
      fechaPagoUnico: null
    },
    {
      id: '2',
      clienteId: '2',
      clienteNombre: 'María González',
      clientePais: 'Chile',
      moneda: 'CLP',
      monto: 500,
      tasaInteres: 5,
      cuotas: 1,
      fechaInicio: '2024-02-01',
      fechaFin: '2024-02-01',
      montoTotal: 525,
      cuotaMensual: 0,
      saldoPendiente: 0,
      pagos: [
        { id: '3', fecha: '2024-02-01', monto: 525, tipo: 'cuota', balance: 0, cuotaNumero: 1, fechaPago: '2024-02-01', comprobante: 'transferencia-003', formaPago: 'transferencia', banco: 'Banco de Chile', captureUrl: '' }
      ],
      estado: 'completado',
      tipoPago: 'unico',
      diaPago: 0,
      fechaPagoUnico: '2024-02-01'
    }
  ]);

  // Función para calcular la próxima fecha de pago
  const calcularProximaFechaPago = (prestamo: Prestamo): string => {
    if (prestamo.tipoPago === 'unico') {
      if (prestamo.fechaPagoUnico && new Date(prestamo.fechaPagoUnico) > new Date()) {
        return prestamo.fechaPagoUnico;
      }
      return 'Pagado';
    } else {
      // Para pagos en cuotas
      const pagosConfirmados = prestamo.pagos.filter(p => p.comprobante);
      const ultimaCuotaPagada = pagosConfirmados.length > 0 ? Math.max(...pagosConfirmados.map(p => p.cuotaNumero)) : 0;
      const proximaCuota = ultimaCuotaPagada + 1;

      if (proximaCuota > prestamo.cuotas) {
        return 'Completado';
      }

      const fechaInicio = new Date(prestamo.fechaInicio);
      const diaPago = prestamo.diaPago || 15;

      // Calcular la fecha de la próxima cuota
      let proximaFecha = new Date(fechaInicio.getFullYear(), fechaInicio.getMonth() + proximaCuota - 1, diaPago);

      // Si la fecha ya pasó, calcular la próxima fecha futura
      const hoy = new Date();
      hoy.setHours(0, 0, 0, 0);

      while (proximaFecha <= hoy) {
        proximaFecha.setMonth(proximaFecha.getMonth() + 1);
      }

      return proximaFecha.toISOString().split('T')[0];
    }
  };

  // Obtener préstamos activos con próxima fecha de pago
  const prestamosActivos = prestamos
    .filter(p => p.estado === 'activo')
    .map(p => ({
      ...p,
      proximaFechaPago: calcularProximaFechaPago(p)
    }));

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
    if (option === 'clientes') {
      setCurrentScreen('clientes');
    } else if (option === 'prestamos') {
      setCurrentScreen('prestamos');
    } else if (option === 'prestamosCompletados') {
      setCurrentScreen('prestamosCompletados');
    } else if (option === 'alertas') {
      setCurrentScreen('alertas');
    }
  };

  const handleBack = () => {
    setCurrentScreen('dashboard');
  };

  // Mostrar pantalla de Clientes
  if (currentScreen === 'clientes') {
    return <ClientesScreen onBack={handleBack} onNavigateTo={handleMenuOption} />;
  }

  // Mostrar pantalla de Préstamos
  if (currentScreen === 'prestamos') {
    // TODO: Create PrestamosScreen component
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={toggleMenu} style={styles.menuButton}>
            <Text style={styles.menuIcon}>Menu</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Préstamos</Text>
          <TouchableOpacity onPress={handleBack} style={styles.logoutButton}>
            <Text style={styles.logoutButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.content}>
          <Text style={styles.sectionTitle}>Préstamos Screen</Text>
          <Text style={styles.statLabel}>Esta pantalla está en desarrollo</Text>
        </View>
      </View>
    );
  }

  // Mostrar pantalla de Préstamos Completados
  if (currentScreen === 'prestamosCompletados') {
    return <PrestamosCompletadosScreen onBack={handleBack} onNavigateTo={handleMenuOption} prestamos={prestamos} setPrestamos={setPrestamos} />;
  }

  // Mostrar pantalla de Alertas
  if (currentScreen === 'alertas') {
    return <AlertasScreen onBack={handleBack} onNavigateTo={handleMenuOption} prestamos={prestamos} clientes={clientes} />;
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
            onPress={() => handleMenuOption('clientes')}
          >
            <Text style={styles.menuItemIcon}>👥</Text>
            <Text style={styles.menuItemText}>Clientes</Text>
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

      {/* Header con Hamburguesa */}
      <View style={styles.header}>
        <TouchableOpacity onPress={toggleMenu} style={styles.menuButton}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>📊 Dashboard</Text>
        <TouchableOpacity onPress={onLogout} style={styles.logoutButton}>
          <Text style={styles.logoutButtonText}>🚪 Salir</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Estadísticas Principales */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{clientes.length}</Text>
            <Text style={styles.statLabel}>Clientes Activos</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{prestamosActivos.length}</Text>
            <Text style={styles.statLabel}>Préstamos Activos</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              ${(() => {
                try {
                  const totalHoy = prestamos.reduce((sum, p) => {
                    if (!p || !p.pagos) return sum;
                    const pagosHoy = p.pagos.filter(pago => {
                      if (!pago || !pago.fecha) return false;
                      const pagoDate = new Date(pago.fecha).toDateString();
                      const today = new Date().toDateString();
                      return pagoDate === today && pago.comprobante;
                    });
                    return sum + pagosHoy.reduce((pagosSum, pago) => pagosSum + (pago.monto || 0), 0);
                  }, 0);
                  const result = (totalHoy / 1000).toFixed(1);
                  return result || '0.0';
                } catch (error) {
                  console.error('Error calculating today payments:', error);
                  return '0.0';
                }
              })()}K
            </Text>
            <Text style={styles.statLabel}>Cobrado Hoy</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              {prestamos.reduce((sum, p) => {
                const pagosPendientes = p.pagos.filter(pago => !pago.comprobante);
                return sum + pagosPendientes.length;
              }, 0)}
            </Text>
            <Text style={styles.statLabel}>Pagos Pendientes</Text>
          </View>
        </View>

        {/* Acciones Rápidas */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚡ Acciones Rápidas</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionCard}>
              <Text style={styles.actionIcon}>👤</Text>
              <Text style={styles.actionText}>Nuevo Cliente</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <Text style={styles.actionIcon}>💰</Text>
              <Text style={styles.actionText}>Nuevo Préstamo</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <Text style={styles.actionIcon}>💳</Text>
              <Text style={styles.actionText}>Registrar Pago</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.actionCard}>
              <Text style={styles.actionIcon}>📈</Text>
              <Text style={styles.actionText}>Ver Reportes</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Actividad Reciente */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📋 Actividad Reciente</Text>
          <View style={styles.activityList}>
            <View style={styles.activityItem}>
              <View style={styles.activityIcon}>
                <Text style={styles.iconText}>💰</Text>
              </View>
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>Pago recibido</Text>
                <Text style={styles.activitySubtitle}>Juan Pérez - $500</Text>
              </View>
              <Text style={styles.activityTime}>Hace 5 min</Text>
            </View>
            <View style={styles.activityItem}>
              <View style={styles.activityIcon}>
                <Text style={styles.iconText}>👤</Text>
              </View>
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>Nuevo cliente</Text>
                <Text style={styles.activitySubtitle}>María González agregada</Text>
              </View>
              <Text style={styles.activityTime}>Hace 1 hora</Text>
            </View>
            <View style={styles.activityItem}>
              <View style={styles.activityIcon}>
                <Text style={styles.iconText}>📄</Text>
              </View>
              <View style={styles.activityContent}>
                <Text style={styles.activityTitle}>Préstamo aprobado</Text>
                <Text style={styles.activitySubtitle}>Carlos Rodríguez - $2,000</Text>
              </View>
              <Text style={styles.activityTime}>Hace 2 horas</Text>
            </View>
          </View>
        </View>

        {/* Préstamos Activos */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💰 Préstamos Activos</Text>
          <View style={styles.loansList}>
            {prestamosActivos.length > 0 ? (
              prestamosActivos.map((prestamo, index) => (
                <View key={prestamo.id} style={styles.loanItem}>
                  <View style={styles.loanInfo}>
                    <Text style={styles.loanClient}>{prestamo.clienteNombre}</Text>
                    <Text style={styles.loanAmount}>{prestamo.moneda} {prestamo.saldoPendiente.toLocaleString()}</Text>
                  </View>
                  <View style={styles.loanPayment}>
                    <Text style={styles.loanNextDate}>
                      {prestamo.proximaFechaPago === 'Pagado' || prestamo.proximaFechaPago === 'Completado'
                        ? prestamo.proximaFechaPago
                        : new Date(prestamo.proximaFechaPago).toLocaleDateString('es-ES')
                      }
                    </Text>
                    <Text style={styles.loanBalance}>Próximo pago</Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.noLoansText}>No hay préstamos activos</Text>
            )}
          </View>
        </View>

        {/* Próximos Cobros */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📅 Próximos Cobros</Text>
          <View style={styles.paymentsList}>
            <View style={styles.paymentItem}>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentClient}>Ana Martínez</Text>
                <Text style={styles.paymentAmount}>$350</Text>
              </View>
              <View style={styles.paymentDate}>
                <Text style={styles.paymentDay}>Hoy</Text>
                <Text style={styles.paymentTime}>3:00 PM</Text>
              </View>
            </View>
            <View style={styles.paymentItem}>
              <View style={styles.paymentInfo}>
                <Text style={styles.paymentClient}>Luis Torres</Text>
                <Text style={styles.paymentAmount}>$200</Text>
              </View>
              <View style={styles.paymentDate}>
                <Text style={styles.paymentDay}>Mañana</Text>
                <Text style={styles.paymentTime}>10:00 AM</Text>
              </View>
            </View>
          </View>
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
  menuButton: {
    padding: 5,
  },
  menuIcon: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  logoutButton: {
    backgroundColor: '#FF3B30',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6,
  },
  logoutButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  statCard: {
    width: '48%',
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    width: '48%',
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIcon: {
    fontSize: 32,
    marginBottom: 10,
  },
  actionText: {
    fontSize: 14,
    color: '#fff',
    textAlign: 'center',
    fontWeight: '500',
  },
  activityList: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 15,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
    marginBottom: 2,
  },
  activitySubtitle: {
    fontSize: 14,
    color: '#888',
  },
  activityTime: {
    fontSize: 12,
    color: '#666',
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 15,
  },
  iconText: {
    fontSize: 16,
  },
  paymentsList: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 15,
  },
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  paymentInfo: {
    flex: 1,
  },
  paymentClient: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
    marginBottom: 2,
  },
  paymentAmount: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  paymentDate: {
    alignItems: 'flex-end',
  },
  paymentDay: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
    marginBottom: 2,
  },
  paymentTime: {
    fontSize: 12,
    color: '#888',
  },
  loansList: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 15,
  },
  loanItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  loanInfo: {
    flex: 1,
  },
  loanClient: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
    marginBottom: 2,
  },
  loanAmount: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  loanPayment: {
    alignItems: 'flex-end',
  },
  loanNextDate: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
    marginBottom: 2,
  },
  loanBalance: {
    fontSize: 12,
    color: '#888',
  },
  noLoansText: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    paddingVertical: 20,
  },
});
