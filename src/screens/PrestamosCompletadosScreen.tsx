import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Dimensions, Alert, Share, TextInput } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Prestamo } from '../types';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

const { width, height } = Dimensions.get('window');

interface Cliente {
  id: string;
  nombre: string;
  apellido: string;
  pais: string;
}

interface Pago {
  id: string;
  cuotaNumero: number;
  monto: number;
  fecha: string;
  comprobante: string | null;
  formaPago: 'transferencia' | 'efectivo';
  banco?: string;
  captureUrl?: string;
  balance: number;
}

export default function PrestamosCompletadosScreen({ 
  onBack, 
  onNavigateTo, 
  prestamos: prestamosProp, 
  setPrestamos 
}: { 
  onBack: () => void; 
  onNavigateTo?: (option: string) => void;
  prestamos?: Prestamo[];
  setPrestamos?: (prestamos: Prestamo[]) => void;
}) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-width));
  const [showDetail, setShowDetail] = useState<Prestamo | null>(null);
  const [searchText, setSearchText] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Usar datos de las props o valores por defecto
  const prestamos = prestamosProp || [];
  const updatePrestamos = setPrestamos || (() => {});

  // Filtrar prÃ©stamos completados
  const prestamosFiltrados = useMemo(() => {
    return prestamos.filter(prestamo => {
      const matchesName = prestamo.clienteNombre?.toLowerCase().includes(searchText.toLowerCase());
      const matchesDate = !filterDate || prestamo.fechaFin.includes(filterDate);
      return matchesName && matchesDate;
    });
  }, [prestamos, searchText, filterDate]);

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
    } else if (option === 'alertas') {
      if (onNavigateTo) {
        onNavigateTo('alertas');
      }
    }

  const handleVerDetalle = (prestamo: Prestamo) => {
    setShowDetail(prestamo);
  };

  const handleEliminarPrestamo = (prestamo: Prestamo) => {
    Alert.alert(
      'Eliminar PrÃ©stamo',
      `Â¿EstÃ¡s seguro de que deseas eliminar el prÃ©stamo de ${prestamo.clienteNombre || 'Cliente'} por $${prestamo.montoTotal}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => {
          // TODO: Implementar lÃ³gica de eliminaciÃ³n
          console.log('Eliminar prÃ©stamo:', prestamo.id);
          Alert.alert('Ã‰xito', 'PrÃ©stamo eliminado correctamente');
        }}
      ]
    );
  };

  const handleDescargarPDFIndividual = async (prestamo: Prestamo) => {
    try {
      const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="UTF-8">
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; background: #1a1a1a; color: #fff; }
            .header { text-align: center; border-bottom: 2px solid #007AFF; padding-bottom: 20px; margin-bottom: 30px; }
            .section { margin-bottom: 25px; }
            .title { font-size: 18px; font-weight: bold; color: #007AFF; margin-bottom: 10px; }
            .info { margin-bottom: 8px; font-size: 14px; }
            .payment-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            .payment-table th, .payment-table td { border: 1px solid #333; padding: 10px; text-align: left; }
            .payment-table th { background: #2a2a2a; font-weight: bold; }
            .total { font-size: 16px; font-weight: bold; color: #27ae60; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>ðŸ“„ COMPROBANTE DE PRÃ‰STAMO COMPLETADO</h1>
            <p>Generado el: ${new Date().toLocaleString()}</p>
          </div>
          <div class="section">
            <div class="title">ðŸ‘¤ INFORMACIÃ“N DEL CLIENTE</div>
            <div class="info">Nombre: ${prestamo.clienteNombre || 'N/A'}</div>
            <div class="info">PaÃ­s: ${prestamo.clientePais || 'N/A'}</div>
          </div>
          <div class="section">
            <div class="title">ðŸ’° INFORMACIÃ“N DEL PRÃ‰STAMO</div>
            <div class="info">Monto Total: $${prestamo.montoTotal?.toLocaleString()}</div>
            <div class="info">Tipo: ${prestamo.tipoPago === 'cuota' ? 'Por cuotas' : 'Pago Ãºnico'}</div>
            <div class="info">Fecha Inicio: ${prestamo.fechaInicio}</div>
            <div class="info">Fecha Fin: ${prestamo.fechaFin}</div>
            <div class="info">Tasa InterÃ©s: ${prestamo.tasaInteres}%</div>
            <div class="info">Cuotas: ${prestamo.cuotas}</div>
          </div>
          <div class="section">
            <div class="title">ðŸ“‹ HISTORIAL DE PAGOS</div>
            <table class="payment-table">
              <thead>
                <tr>
                  <th>Cuota</th>
                  <th>Fecha</th>
                  <th>Monto</th>
                  <th>Forma</th>
                  <th>Comprobante</th>
                </tr>
              </thead>
              <tbody>
                ${prestamo.pagos.map(pago => `
                  <tr>
                    <td>${pago.cuotaNumero}</td>
                    <td>${pago.fecha}</td>
                    <td>$${pago.monto?.toLocaleString()}</td>
                    <td>${pago.formaPago}</td>
                    <td>${pago.comprobante || 'N/A'}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <div class="total">
            TOTAL PAGADO: $${prestamo.pagos.reduce((sum, pago) => sum + (pago.monto || 0), 0).toLocaleString()}
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: 'Compartir PDF del PrÃ©stamo',
      });

      Alert.alert('Ã‰xito', 'PDF generado y listo para compartir');
    } catch (error) {
      console.error('Error generando PDF:', error);
      Alert.alert('Error', 'No se pudo generar el PDF');
    }
  };

  const handleDescargarReporte = async () => {
    try {
      // Generar reporte en formato texto (simulado)
      let reporte = 'REPORTE DE PRÃ‰STAMOS COMPLETADOS\n';
      reporte += '=================================\n\n';
      prestamosFiltrados.forEach((prestamo, index) => {
        reporte += `${index + 1}. ${prestamo.clienteNombre || 'Cliente'}\n`;
        reporte += `   Monto: $${prestamo.montoTotal}\n`;
        reporte += `   Tipo: ${prestamo.tipoPago === 'cuota' ? 'Por cuotas' : 'Pago Ãºnico'}\n`;
        reporte += `   Inicio: ${prestamo.fechaInicio}\n`;
        reporte += `   Fin: ${prestamo.fechaFin}\n`;
        reporte += `   Total pagado: $${prestamo.pagos.reduce((sum, pago) => sum + pago.monto, 0)}\n`;
        reporte += `   Cuotas pagadas: ${prestamo.pagos.length}\n\n`;
      });
      reporte += `Total prÃ©stamos completados: ${prestamosFiltrados.length}\n`;
      reporte += `Monto total procesado: $${prestamosFiltrados.reduce((sum, p) => sum + p.montoTotal, 0)}\n`;
      reporte += `\nGenerado el: ${new Date().toLocaleString()}`;

      // Compartir el reporte
      await Share.share({
        message: reporte,
        title: 'Reporte de PrÃ©stamos Completados'
      });
    } catch (error) {
      Alert.alert('Error', 'No se pudo generar el reporte');
    }
  };

  const renderPrestamoCard = (prestamo: Prestamo) => (
    <View key={prestamo.id} style={styles.prestamoCard}>
      <View style={styles.cardGradient}>
        <View style={styles.cardHeader}>
          <Text style={styles.clienteNombre}>{prestamo.clienteNombre}</Text>
          <View style={styles.estadoContainer}>
            <Text style={[styles.estadoBadge, styles.estadoCompletado]}>
              âœ… Completado
            </Text>
          </View>
        </View>
        <View style={styles.cardDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.infoLabel}>Monto:</Text>
            <Text style={styles.infoValue}>${prestamo.montoTotal?.toFixed(2)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.infoLabel}>Tipo:</Text>
            <Text style={styles.infoValue}>{prestamo.tipoPago === 'cuota' ? 'Por cuotas' : 'Pago Ãºnico'}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.infoLabel}>Finalizado:</Text>
            <Text style={styles.infoValue}>{prestamo.fechaFin}</Text>
          </View>
        </View>
      </View>
      <View style={styles.cardActions}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.pdfButton]} 
          onPress={() => handleDescargarPDFIndividual(prestamo)}
        >
          <Text style={styles.actionButtonText}>📄 PDF</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.actionButton, styles.eliminarButton]} 
          onPress={() => handleEliminarPrestamo(prestamo)}
        >
          <Text style={styles.actionButtonText}>🗑️ Eliminar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderDetalleModal = () => {
    if (!showDetail) return null;

    return (
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Detalle del PrÃ©stamo</Text>
            <TouchableOpacity onPress={() => setShowDetail(null)} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>âœ•</Text>
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>InformaciÃ³n del Cliente</Text>
              <Text style={styles.clienteName}>{showDetail.clienteNombre || 'Cliente'}</Text>
              <Text style={styles.detailItem}>PaÃ­s: {showDetail.clientePais || 'N/A'}</Text>
            </View>
            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>InformaciÃ³n del PrÃ©stamo</Text>
              <Text style={styles.detailItem}>Monto Total: ${showDetail.montoTotal}</Text>
              <Text style={styles.detailItem}>Tipo: {showDetail.tipoPago === 'cuota' ? 'Por cuotas' : 'Pago Ãºnico'}</Text>
              <Text style={styles.detailItem}>Fecha Inicio: {showDetail.fechaInicio}</Text>
              <Text style={styles.detailItem}>Fecha Fin: {showDetail.fechaFin}</Text>
            </View>
            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>Historial de Pagos</Text>
              {showDetail.pagos.map((pago, index) => (
                <View key={pago.id} style={styles.pagoItem}>
                  <Text style={styles.pagoNumero}>Cuota {pago.cuotaNumero}</Text>
                  <Text style={styles.pagoMonto}>${pago.monto}</Text>
                  <Text style={styles.pagoFecha}>{pago.fecha}</Text>
                  <Text style={styles.pagoForma}>{pago.formaPago === 'transferencia' ? 'Transferencia' : 'Efectivo'}</Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* MenÃº Deslizante */}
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
          <TouchableOpacity onPress={toggleMenu} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>âœ•</Text>
          </TouchableOpacity>
          <Text style={styles.menuTitle}>ðŸ“‹ MenÃº</Text>
        </View>
        <View style={styles.menuItems}>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => handleMenuOption('dashboard')}
          >
            <Text style={styles.menuItemIcon}>ðŸ </Text>
            <Text style={styles.menuItemText}>Dashboard</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => handleMenuOption('clientes')}
          >
            <Text style={styles.menuItemIcon}>ðŸ‘¥</Text>
            <Text style={styles.menuItemText}>Clientes</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => handleMenuOption('prestamos')}
          >
            <Text style={styles.menuItemIcon}>ðŸ’°</Text>
            <Text style={styles.menuItemText}>PrÃ©stamos</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => handleMenuOption('prestamosCompletados')}
          >
            <Text style={styles.menuItemIcon}>âœ…</Text>
            <Text style={styles.menuItemText}>PrÃ©stamos Completados</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.menuItem} 
            onPress={() => handleMenuOption('alertas')}
          >
            <Text style={styles.menuItemIcon}>ðŸ””</Text>
            <Text style={styles.menuItemText}>Alertas</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <View style={styles.header}>
        <TouchableOpacity onPress={toggleMenu} style={styles.menuButton}>
          <Text style={styles.menuIcon}>â˜°</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>âœ… PrÃ©stamos Completados</Text>
        <TouchableOpacity onPress={handleDescargarReporte} style={styles.reportButton}>
          <Text style={styles.reportButtonText}>ðŸ“Š</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>{prestamos.length}</Text>
            <Text style={styles.statLabel}>PrÃ©stamos Completados</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statNumber}>
              ${prestamos.reduce((sum, p) => sum + p.montoTotal, 0).toFixed(0)}
            </Text>
            <Text style={styles.statLabel}>Monto Total Procesado</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ðŸ“‹ Historial de PrÃ©stamos</Text>
          {prestamos.map(renderPrestamoCard)}
        </View>
      </ScrollView>

      {renderDetalleModal()}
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
    flex: 1,
    textAlign: 'center',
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
    backgroundColor: '#2a2a2a',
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
    marginLeft: 40,
  },
  reportButton: {
    padding: 5,
  },
  reportButtonText: {
    fontSize: 20,
    color: '#fff',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 10,
    marginHorizontal: 5,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  prestamosList: {
    flex: 1,
  },
  listTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  prestamoCard: {
    marginBottom: 15,
    borderRadius: 12,
    backgroundColor: '#2a2a2a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  cardGradient: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  clienteNombre: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  estadoContainer: {
    alignItems: 'flex-end',
  },
  estadoBadge: {
    fontSize: 12,
    color: '#fff',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  estadoCompletado: {
    backgroundColor: 'rgba(52, 199, 89, 0.3)',
  },
  cardDetails: {
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#fff',
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    backgroundColor: '#2a2a2a',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#333',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  detalleButton: {
    backgroundColor: '#333',
  },
  pdfButton: {
    backgroundColor: '#27ae60',
  },
  eliminarButton: {
    backgroundColor: '#e74c3c',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 10,
    width: width * 0.9,
    maxHeight: height * 0.8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  modalBody: {
    padding: 20,
  },
  detailSection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
  },
  detailItem: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  pagoItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  pagoNumero: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  clienteName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  pagoMonto: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  pagoFecha: {
    fontSize: 12,
    color: '#666',
  },
  pagoForma: {
    fontSize: 12,
    color: '#666',
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  section: {
    marginBottom: 20,
  },
});
}
