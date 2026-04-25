import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Dimensions, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Prestamo } from '../types';

const { width, height } = Dimensions.get('window');

export default function AlertasScreen({ 
  onBack, 
  onNavigateTo, 
  prestamos: prestamosProp, 
  clientes 
}: { 
  onBack: () => void; 
  onNavigateTo?: (option: string) => void;
  prestamos?: Prestamo[];
  clientes?: any[];
}) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-width));
  const [filtroActivo, setFiltroActivo] = useState('todos');

  // Usar datos de las props o valores por defecto
  const prestamos = prestamosProp || [];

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
    } else if (option === 'clientes') {
      if (onNavigateTo) {
        onNavigateTo('clientes');
      }
    } else if (option === 'prestamos') {
      if (onNavigateTo) {
        onNavigateTo('prestamos');
      }
    } else if (option === 'prestamosCompletados') {
      if (onNavigateTo) {
        onNavigateTo('prestamosCompletados');
      }
    }
  };

  // Calcular alertas y notificaciones
  const alertasData = useMemo(() => {
    const hoy = new Date();
    const alertas: any[] = [];

    prestamos.forEach(prestamo => {
      if (prestamo.estado === 'activo') {
        // Verificar pagos atrasados
        const pagosAtrasados = prestamo.pagos.filter(pago => {
          if (!pago.comprobante) {
            const fechaPago = new Date(pago.fecha);
            const diasAtraso = Math.floor((hoy.getTime() - fechaPago.getTime()) / (1000 * 60 * 60 * 24));
            return diasAtraso > 0;
          }
          return false;
        });

        pagosAtrasados.forEach(pago => {
          const fechaPago = new Date(pago.fecha);
          const diasAtraso = Math.floor((hoy.getTime() - fechaPago.getTime()) / (1000 * 60 * 60 * 24));
          
          alertas.push({
            id: `${prestamo.id}-${pago.id}`,
            tipo: 'pago_atrasado',
            titulo: `Pago Atrasado - ${prestamo.clienteNombre}`,
            descripcion: `Cuota #${pago.cuotaNumero} vencida hace ${diasAtraso} días`,
            cliente: prestamo.clienteNombre,
            monto: pago.monto,
            fechaVencimiento: pago.fecha,
            diasAtraso,
            prestamoId: prestamo.id,
            severidad: diasAtraso > 30 ? 'alta' : diasAtraso > 15 ? 'media' : 'baja',
            fecha: hoy.toISOString().split('T')[0]
          });
        });

        // Verificar próximos pagos (7 días)
        const proximosPagos = prestamo.pagos.filter(pago => {
          if (!pago.comprobante) {
            const fechaPago = new Date(pago.fecha);
            const diasParaPago = Math.floor((fechaPago.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
            return diasParaPago >= 0 && diasParaPago <= 7;
          }
          return false;
        });

        proximosPagos.forEach(pago => {
          const fechaPago = new Date(pago.fecha);
          const diasParaPago = Math.floor((fechaPago.getTime() - hoy.getTime()) / (1000 * 60 * 60 * 24));
          
          alertas.push({
            id: `${prestamo.id}-${pago.id}-prox`,
            tipo: 'pago_proximo',
            titulo: `Próximo Pago - ${prestamo.clienteNombre}`,
            descripcion: `Cuota #${pago.cuotaNumero} vence en ${diasParaPago === 0 ? 'hoy' : `${diasParaPago} días`}`,
            cliente: prestamo.clienteNombre,
            monto: pago.monto,
            fechaVencimiento: pago.fecha,
            diasParaPago,
            prestamoId: prestamo.id,
            severidad: 'info',
            fecha: hoy.toISOString().split('T')[0]
          });
        });
      }
    });

    // Ordenar por severidad y fecha
    return (alertas as any[]).sort((a: any, b: any) => {
      const severidadOrder: { [key: string]: number } = { 'alta': 3, 'media': 2, 'baja': 1, 'info': 0 };
      const aSeverity = severidadOrder[a.severidad] || 0;
      const bSeverity = severidadOrder[b.severidad] || 0;
      if (aSeverity !== bSeverity) {
        return bSeverity - aSeverity;
      }
      return new Date(b.fecha).getTime() - new Date(a.fecha).getTime();
    });
  }, [prestamos]);

  // Filtrar alertas por tipo
  const alertasFiltradas = useMemo(() => {
    if (filtroActivo === 'todos') {
      return alertasData;
    } else if (filtroActivo === 'atrasados') {
      return alertasData.filter(alerta => alerta.tipo === 'pago_atrasado');
    } else if (filtroActivo === 'proximos') {
      return alertasData.filter(alerta => alerta.tipo === 'pago_proximo');
    }
    return alertasData;
  }, [alertasData, filtroActivo]);

  const getSeverityColor = (severidad: string) => {
    switch (severidad) {
      case 'alta': return '#FF3B30';
      case 'media': return '#FF9500';
      case 'baja': return '#FFCC00';
      case 'info': return '#007AFF';
      default: return '#888';
    }
  };

  const getSeverityIcon = (severidad: string) => {
    switch (severidad) {
      case 'alta': return '🔴';
      case 'media': return '🟠';
      case 'baja': return '🟡';
      case 'info': return '🔵';
      default: return '⚪';
    }
  };

  const getTipoIcon = (tipo: string) => {
    switch (tipo) {
      case 'pago_atrasado': return '⚠️';
      case 'pago_proximo': return '📅';
      default: return '📢';
    }
  };

  const handleAlertaPress = (alerta: any) => {
    if (alerta.tipo === 'pago_atrasado') {
      Alert.alert(
        'Contactar Cliente',
        `¿Deseas contactar a ${alerta.cliente} sobre su pago atrasado de $${alerta.monto.toFixed(2)}?`,
        [
          { text: 'Cancelar', style: 'cancel' },
          { 
            text: 'Llamar', 
            onPress: () => {
              console.log(`Llamando a ${alerta.cliente}...`);
              // Aquí podrías integrar con la API de llamadas
            }
          }
        ]
      );
    }
  };

  const renderAlertaCard = (alerta: any) => (
    <TouchableOpacity 
      style={styles.alertaCard} 
      onPress={() => handleAlertaPress(alerta)}
    >
      <LinearGradient
        colors={alerta.tipo === 'pago_atrasado' ? 
          ['#FF3B30', '#FF6B35'] : 
          ['#007AFF', '#0051D5']
        }
        style={styles.cardGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.alertaHeader}>
          <View style={styles.alertaIconContainer}>
            <Text style={styles.alertaIcon}>
              {getTipoIcon(alerta.tipo)}
            </Text>
          </View>
          <View style={styles.severityContainer}>
            <Text style={styles.severityIcon}>
              {getSeverityIcon(alerta.severidad)}
            </Text>
            <Text style={styles.severityText}>
              {alerta.severidad.toUpperCase()}
            </Text>
          </View>
        </View>
        
        <View style={styles.alertaContent}>
          <Text style={styles.alertaTitulo}>{alerta.titulo}</Text>
          <Text style={styles.alertaDescripcion}>{alerta.descripcion}</Text>
          
          <View style={styles.alertaDetails}>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Cliente:</Text>
              <Text style={styles.detailValue}>{alerta.cliente}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Monto:</Text>
              <Text style={styles.detailValue}>${alerta.monto.toFixed(2)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Vencimiento:</Text>
              <Text style={styles.detailValue}>{alerta.fechaVencimiento}</Text>
            </View>
            {alerta.diasAtraso && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Atraso:</Text>
                <Text style={[styles.detailValue, { color: getSeverityColor(alerta.severidad) }]}>
                  {alerta.diasAtraso} días
                </Text>
              </View>
            )}
            {alerta.diasParaPago !== undefined && (
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Para pago:</Text>
                <Text style={[styles.detailValue, { color: '#007AFF' }]}>
                  {alerta.diasParaPago === 0 ? 'Hoy' : `${alerta.diasParaPago} días`}
                </Text>
              </View>
            )}
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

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
            <Text style={styles.menuItemIcon}>🏠</Text>
            <Text style={styles.menuItemText}>Dashboard</Text>
          </TouchableOpacity>
          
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
            style={[styles.menuItem, styles.menuItemActive]}
            onPress={() => toggleMenu()}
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
        <Text style={styles.headerTitle}>🔔 Alertas y Notificaciones</Text>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
      </View>

      {/* Filtros */}
      <View style={styles.filtrosContainer}>
        <TouchableOpacity 
          style={[styles.filtroButton, filtroActivo === 'todos' && styles.filtroActive]}
          onPress={() => setFiltroActivo('todos')}
        >
          <Text style={styles.filtroText}>Todos ({alertasData.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.filtroButton, filtroActivo === 'atrasados' && styles.filtroActive]}
          onPress={() => setFiltroActivo('atrasados')}
        >
          <Text style={styles.filtroText}>Atrasados ({alertasData.filter(a => a.tipo === 'pago_atrasado').length})</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.filtroButton, filtroActivo === 'proximos' && styles.filtroActive]}
          onPress={() => setFiltroActivo('proximos')}
        >
          <Text style={styles.filtroText}>Próximos ({alertasData.filter(a => a.tipo === 'pago_proximo').length})</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.alertasList}>
          {alertasFiltradas.map(renderAlertaCard)}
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
  menuItemActive: {
    backgroundColor: 'rgba(0, 122, 255, 0.1)',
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
    textAlign: 'center',
  },
  backButton: {
    padding: 5,
  },
  backButtonText: {
    fontSize: 24,
    color: '#fff',
    fontWeight: 'bold',
  },
  filtrosContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: '#2a2a2a',
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  filtroButton: {
    flex: 1,
    backgroundColor: '#333',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  filtroActive: {
    backgroundColor: '#007AFF',
  },
  filtroText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  alertasList: {
    flex: 1,
  },
  alertaCard: {
    marginBottom: 15,
    borderRadius: 12,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  cardGradient: {
    padding: 20,
  },
  alertaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  alertaIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertaIcon: {
    fontSize: 20,
  },
  severityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  severityIcon: {
    fontSize: 16,
    marginRight: 5,
  },
  severityText: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#fff',
  },
  alertaContent: {
    flex: 1,
  },
  alertaTitulo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  alertaDescripcion: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 15,
  },
  alertaDetails: {
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderRadius: 8,
    padding: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
  },
});
