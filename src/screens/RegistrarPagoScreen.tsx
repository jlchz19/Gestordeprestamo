import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Animated, Dimensions, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

const { width } = Dimensions.get('window');

interface Pago {
  id: string;
  fecha: string;
  monto: number;
  tipo: 'cuota' | 'adicional';
  balance: number;
  cuotaNumero: number;
  fechaPago: string;
  comprobante: string | null;
  formaPago: 'transferencia' | 'efectivo';
  banco?: string;
  captureUrl?: string;
}

interface Prestamo {
  id: string;
  clienteId: string;
  clienteNombre: string;
  clientePais: 'Venezuela' | 'Chile' | 'Otro';
  moneda: 'USD' | 'VES' | 'CLP' | 'EUR';
  monto: number;
  tasaInteres: number;
  cuotas: number;
  fechaInicio: string;
  fechaFin: string;
  montoTotal: number;
  cuotaMensual: number;
  saldoPendiente: number;
  pagos: Pago[];
  estado: 'activo' | 'completado' | 'atrasado';
  tipoPago: 'cuota' | 'unico';
  diaPago: number;
  fechaPagoUnico: string | null;
}

interface Props {
  prestamo: Prestamo;
  onBack: () => void;
  onPagoRegistrado: (pago: Pago) => void;
}

export default function RegistrarPagoScreen({ prestamo, onBack, onPagoRegistrado }: Props) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-width));
  const [pagoData, setPagoData] = useState({
    monto: '',
    tipo: 'cuota' as 'cuota' | 'adicional',
    comprobante: null as string | null,
    formaPago: 'transferencia' as 'transferencia' | 'efectivo',
    banco: '',
    captureUrl: null as string | null,
    cuotaSeleccionada: null as Pago | null,
    pagandoTodo: false
  });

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
    if (option === 'prestamos') {
      onBack();
    } else if (option === 'dashboard') {
      // Volver al dashboard (necesitaría 2 niveles de navegación)
      onBack(); // Por ahora vuelve a préstamos
    } else if (option === 'clientes') {
      // Navegar a clientes
      console.log('Navegar a clientes desde RegistrarPago');
      // TODO: Implementar navegación a clientes
    } else if (option === 'alertas') {
      // Navegar a alertas
      console.log('Navegar a alertas desde RegistrarPago');
      // TODO: Implementar navegación a alertas
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setPagoData({ ...pagoData, captureUrl: result.assets[0].uri });
    }
  };

  const pickCapture = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled) {
      setPagoData({ ...pagoData, captureUrl: result.assets[0].uri });
    }
  };

  const seleccionarCuota = (cuota: Pago) => {
    setPagoData({ 
      ...pagoData, 
      cuotaSeleccionada: cuota,
      monto: cuota.monto.toString()
    });
  };

  const pagarTodo = () => {
    const cuotasPendientes = prestamo.pagos.filter(p => !p.comprobante);
    const montoTotal = cuotasPendientes.reduce((sum, cuota) => sum + cuota.monto, 0);
    setPagoData({ 
      ...pagoData, 
      cuotaSeleccionada: null,
      monto: montoTotal.toString(),
      pagandoTodo: true
    });
  };

  const getMonedaSymbol = (moneda: 'USD' | 'VES' | 'CLP' | 'EUR') => {
    switch (moneda) {
      case 'USD':
        return '$';
      case 'VES':
        return 'Bs.';
      case 'CLP':
        return '$';
      case 'EUR':
        return '€';
      default:
        return '$';
    }
  };

  const generarComprobante = (pago: Pago, prestamo: Prestamo) => {
    const fechaActual = new Date().toLocaleString('es-ES', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    return `
╔══════════════════════════════════════════════════════════════════════════════════╗
║                          📄 COMPROBANTE DE PAGO 📄                          ║
╠══════════════════════════════════════════════════════════════════════════════════╣
║                                                                      ║
║  📅 FECHA: ${fechaActual}                                           ║
║  🔢 CÓDIGO: ${pago.id.toUpperCase()}                                  ║
║                                                                      ║
║  👤 CLIENTE: ${prestamo.clienteNombre}                                ║
║  🌍 PAÍS: ${prestamo.clientePais}                                        ║
║  💰 MONEDA: ${prestamo.moneda}                                             ║
║                                                                      ║
║  💳 INFORMACIÓN DEL PAGO:                                            ║
║  ──────────────────────────────────────────────────────────────────────── ║
║  📋 Cuota N°: ${pago.cuotaNumero}                                          ║
║  📅 Fecha Pago: ${pago.fechaPago}                                           ║
║  💰 Monto: ${getMonedaSymbol(prestamo.moneda)}${pago.monto.toFixed(2)}        ║
║  🏦 Forma Pago: ${pago.formaPago === 'transferencia' ? 'Transferencia' : 'Efectivo'}    ║
║  ${pago.formaPago === 'transferencia' ? `🏦 Banco: ${pago.banco || 'N/A'}` : ''}           ║
║  📋 Tipo: ${pago.tipo === 'cuota' ? 'Cuota Mensual' : 'Pago Adicional'}          ║
║                                                                      ║
║  📊 RESUMEN DEL PRÉSTAMO:                                           ║
║  ──────────────────────────────────────────────────────────────────────── ║
║  💰 Monto Total: ${getMonedaSymbol(prestamo.moneda)}${prestamo.montoTotal.toFixed(2)}    ║
║  📋 Cuotas Totales: ${prestamo.cuotas}                                           ║
║  📅 Fecha Inicio: ${prestamo.fechaInicio}                                        ║
║  📅 Fecha Fin: ${prestamo.fechaFin}                                            ║
║  💸 Saldo Pendiente: ${getMonedaSymbol(prestamo.moneda)}${pago.balance.toFixed(2)}     ║
║                                                                      ║
║  ✅ ESTADO: PAGO REGISTRADO EXITOSAMENTE                               ║
║                                                                      ║
║  📞 Para cualquier duda, contactar al administrador del sistema                  ║
║                                                                      ║
╚══════════════════════════════════════════════════════════════════════════════════╝
  `.trim();
  };

  const handleRegistrarPago = () => {
    if (!pagoData.monto) {
      Alert.alert('Error', 'Por favor ingresa el monto del pago');
      return;
    }

    const montoPago = parseFloat(pagoData.monto);
    
    if (montoPago <= 0) {
      Alert.alert('Error', 'El monto debe ser mayor a 0');
      return;
    }

    // Validaciones según forma de pago
    if (pagoData.formaPago === 'transferencia') {
      if (!pagoData.banco) {
        Alert.alert('Error', 'Por favor ingresa el nombre del banco');
        return;
      }
      if (!pagoData.captureUrl) {
        Alert.alert('Error', 'Por favor adjunta el capture del comprobante');
        return;
      }
    } else if (pagoData.formaPago === 'efectivo') {
      // Para efectivo no se requiere comprobante
      // Solo confirmación del pago
    }

    const nuevoBalance = prestamo.saldoPendiente - montoPago;
    const siguienteCuota = prestamo.pagos.length + 1;

    // Crear el pago con todos los datos
    const nuevoPago: Pago = {
      id: Date.now().toString(),
      fecha: new Date().toISOString().split('T')[0],
      monto: montoPago,
      tipo: pagoData.tipo,
      balance: nuevoBalance,
      cuotaNumero: pagoData.cuotaSeleccionada ? pagoData.cuotaSeleccionada.cuotaNumero : siguienteCuota,
      fechaPago: new Date().toISOString().split('T')[0],
      comprobante: pagoData.formaPago === 'efectivo' ? 'efectivo-confirmado' : (pagoData.captureUrl || ''),
      formaPago: pagoData.formaPago,
      banco: pagoData.formaPago === 'transferencia' ? (pagoData.banco || '') : undefined,
      captureUrl: pagoData.formaPago === 'transferencia' ? (pagoData.captureUrl || '') : undefined
    };

    // Generar comprobante
    const comprobanteTexto = generarComprobante(nuevoPago, prestamo);
    
    // Mostrar comprobante
    Alert.alert(
      '✅ Pago Registrado Exitosamente',
      comprobanteTexto,
      [
        { text: 'OK', onPress: () => {
          onPagoRegistrado(nuevoPago);
          Alert.alert('Éxito', `Pago de ${getMonedaSymbol(prestamo.moneda)}${montoPago.toFixed(2)} registrado correctamente`);
          onBack();
        }}
      ]
    );
  };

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
          styles.sideMenu, 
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
        <Text style={styles.headerTitle}>💳 Registrar Pago</Text>
        <TouchableOpacity onPress={onBack} style={styles.cancelButton}>
          <Text style={styles.cancelButtonText}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.prestamoInfo}>
          <Text style={styles.infoTitle}>Información del Préstamo</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Cliente:</Text>
            <Text style={styles.infoValue}>{prestamo.clienteNombre}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Monto Total:</Text>
            <Text style={styles.infoValue}>{getMonedaSymbol(prestamo.moneda)}{prestamo.montoTotal?.toFixed(2) || '0.00'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Cuota Mensual:</Text>
            <Text style={styles.infoValue}>{getMonedaSymbol(prestamo.moneda)}{prestamo.cuotaMensual?.toFixed(2) || '0.00'}</Text>
          </View>
          <View style={[styles.infoRow, styles.saldoRow]}>
            <Text style={styles.infoLabel}>Saldo Pendiente:</Text>
            <Text style={styles.saldoValue}>{getMonedaSymbol(prestamo.moneda)}{prestamo.saldoPendiente?.toFixed(2) || '0.00'}</Text>
          </View>
        </View>

        <View style={styles.form}>
          <Text style={styles.sectionTitle}>Seleccionar Cuota a Pagar</Text>
          
          {/* Lista de cuotas pendientes */}
          <ScrollView style={styles.cuotasList} showsVerticalScrollIndicator={false}>
            {prestamo.pagos
              .filter(cuota => !cuota.comprobante)
              .map((cuota, index) => (
                <TouchableOpacity
                  key={cuota.id}
                  style={[
                    styles.cuotaCard,
                    pagoData.cuotaSeleccionada?.id === cuota.id && styles.cuotaCardSelected
                  ]}
                  onPress={() => seleccionarCuota(cuota)}
                >
                  <View style={styles.cuotaHeader}>
                    <Text style={styles.cuotaNumero}>Cuota #{cuota.cuotaNumero}</Text>
                    <Text style={styles.cuotaFecha}>{cuota.fechaPago}</Text>
                  </View>
                  <View style={styles.cuotaMontoContainer}>
                    <Text style={styles.cuotaMonto}>
                      {getMonedaSymbol(prestamo.moneda)}{cuota.monto?.toFixed(2) || '0.00'}
                    </Text>
                    <Text style={styles.cuotaEstado}>Pendiente</Text>
                  </View>
                </TouchableOpacity>
              ))}
          </ScrollView>

          {/* Botón de Pagar Todo */}
          {prestamo.pagos.filter(c => !c.comprobante).length > 1 && (
            <TouchableOpacity style={styles.pagarTodoButton} onPress={pagarTodo}>
              <Text style={styles.pagarTodoText}>
                💰 Pagar Todo ({prestamo.pagos.filter(c => !c.comprobante).length} cuotas)
              </Text>
            </TouchableOpacity>
          )}

          {/* Formulario de pago */}
          {(pagoData.cuotaSeleccionada || pagoData.pagandoTodo) && (
            <View style={styles.formularioPago}>
              <Text style={styles.inputLabel}>Forma de Pago *</Text>
              <View style={styles.formaPagoContainer}>
                <TouchableOpacity
                  style={[styles.formaPagoButton, pagoData.formaPago === 'transferencia' && styles.formaPagoActive]}
                  onPress={() => setPagoData({ ...pagoData, formaPago: 'transferencia' })}
                >
                  <Text style={styles.formaPagoText}>🏦 Transferencia</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.formaPagoButton, pagoData.formaPago === 'efectivo' && styles.formaPagoActive]}
                  onPress={() => setPagoData({ ...pagoData, formaPago: 'efectivo' })}
                >
                  <Text style={styles.formaPagoText}>💵 Efectivo</Text>
                </TouchableOpacity>
              </View>

              {pagoData.formaPago === 'transferencia' && (
                <View>
                  <Text style={styles.inputLabel}>Banco *</Text>
                  <TextInput
                    style={styles.input}
                    value={pagoData.banco}
                    onChangeText={(text) => setPagoData({ ...pagoData, banco: text })}
                    placeholder="Ej: Banco Provincial, Banesco, etc."
                  />

                  <Text style={styles.inputLabel}>Capture del Comprobante *</Text>
                  <TouchableOpacity style={styles.captureButton} onPress={pickCapture}>
                    {pagoData.captureUrl ? (
                      <Image source={{ uri: pagoData.captureUrl }} style={styles.captureImage} />
                    ) : (
                      <View style={styles.capturePlaceholder}>
                        <Text style={styles.capturePlaceholderText}>📷 Adjuntar Capture</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>
              )}

              <Text style={styles.inputLabel}>
                {pagoData.pagandoTodo ? 'Monto Total a Pagar *' : 'Monto a Pagar *'}
              </Text>
              <TextInput
                style={styles.input}
                value={pagoData.monto}
                onChangeText={(text) => setPagoData({ ...pagoData, monto: text })}
                placeholder="0.00"
                keyboardType="numeric"
                editable={!pagoData.pagandoTodo}
              />

              {pagoData.formaPago === 'efectivo' && (
                <View>
                  <Text style={styles.inputLabel}>Confirmación de Pago en Efectivo</Text>
                  <View style={styles.efectivoConfirmacion}>
                    <Text style={styles.efectivoIcon}>💵</Text>
                    <Text style={styles.efectivoTexto}>
                      Al seleccionar "Registrar Pago", confirmas que has recibido el monto en efectivo
                    </Text>
                  </View>
                </View>
              )}

              <TouchableOpacity style={styles.saveButton} onPress={handleRegistrarPago}>
                <Text style={styles.saveButtonText}>Registrar Pago</Text>
              </TouchableOpacity>
            </View>
          )}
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
  content: {
    flex: 1,
    padding: 20,
    paddingBottom: 100, // Espacio extra para evitar que el botón quede cubierto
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
  cancelButton: {
    padding: 5,
  },
  cancelButtonText: {
    fontSize: 20,
    color: '#FF3B30',
    fontWeight: 'bold',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  prestamoInfo: {
    backgroundColor: '#2a2a2a',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoLabel: {
    fontSize: 14,
    color: '#888',
  },
  infoValue: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
  },
  saldoRow: {
    borderTopWidth: 1,
    borderTopColor: '#333',
    paddingTop: 10,
    marginTop: 5,
  },
  saldoValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  form: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 20,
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
  tipoPagoContainer: {
    flexDirection: 'row',
    marginBottom: 15,
  },
  tipoPagoButton: {
    flex: 1,
    backgroundColor: '#333',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 5,
  },
  tipoPagoActive: {
    backgroundColor: '#007AFF',
  },
  tipoPagoText: {
    color: '#fff',
    fontWeight: '500',
  },
  sugerenciaContainer: {
    backgroundColor: '#333',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  sugerenciaInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sugerenciaLabel: {
    fontSize: 14,
    color: '#888',
  },
  sugerenciaMonto: {
    fontSize: 16,
    color: '#007AFF',
    fontWeight: 'bold',
  },
  usarSugerenciaButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 5,
  },
  usarSugerenciaText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  resumenContainer: {
    backgroundColor: '#333',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
  },
  resumenTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  resumenRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  resumenLabel: {
    fontSize: 14,
    color: '#888',
  },
  resumenValue: {
    fontSize: 14,
    color: '#fff',
    fontWeight: '500',
  },
  completoBadge: {
    backgroundColor: 'rgba(52, 199, 89, 0.2)',
    padding: 8,
    borderRadius: 6,
    alignItems: 'center',
    marginTop: 10,
  },
  completoText: {
    color: '#34C759',
    fontWeight: 'bold',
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
  sideMenu: {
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
  // Estilos para comprobante
  comprobanteButton: {
    backgroundColor: '#333',
    borderRadius: 8,
    height: 120,
    marginBottom: 10,
    overflow: 'hidden',
  },
  comprobanteImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  comprobantePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  comprobantePlaceholderText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
  },
  removerComprobanteButton: {
    backgroundColor: '#FF3B30',
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    marginBottom: 15,
  },
  removerComprobanteText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  // Estilos para cuotas
  cuotasList: {
    maxHeight: 200,
    marginBottom: 15,
  },
  cuotaCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#444',
  },
  cuotaCardSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  cuotaHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cuotaNumero: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
  },
  cuotaFecha: {
    fontSize: 12,
    color: '#888',
  },
  cuotaMontoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cuotaMonto: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
  },
  cuotaEstado: {
    fontSize: 12,
    color: '#FFC107',
    backgroundColor: '#333',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  pagarTodoButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  pagarTodoText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  formularioPago: {
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    padding: 15,
    marginBottom: 15,
  },
  formaPagoContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  formaPagoButton: {
    flex: 1,
    backgroundColor: '#333',
    paddingVertical: 10,
    alignItems: 'center',
    borderRadius: 8,
    marginHorizontal: 2,
  },
  formaPagoActive: {
    backgroundColor: '#007AFF',
  },
  formaPagoText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  captureButton: {
    backgroundColor: '#333',
    borderRadius: 8,
    height: 120,
    marginBottom: 10,
    overflow: 'hidden',
  },
  captureImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  capturePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  capturePlaceholderText: {
    color: '#888',
    fontSize: 14,
    textAlign: 'center',
  },
  // Estilos para confirmación de efectivo
  efectivoConfirmacion: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  efectivoIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  efectivoTexto: {
    color: '#fff',
    fontSize: 14,
    flex: 1,
    lineHeight: 20,
  },
});
