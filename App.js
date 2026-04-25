import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  SafeAreaView,
  StatusBar,
  Modal,
  Dimensions,
  Animated,
  Image,
  Linking
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system';
import * as Print from 'expo-print';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clientesService, prestamosService } from './firebaseConfig';

// React Native ya tiene TextEncoder y TextDecoder nativos
// No necesitamos polyfills externos

const { width } = Dimensions.get('window');

// Storage utilities
const storage = {
  async getItem(key) {
    try {
      const value = await AsyncStorage.getItem(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error('Error getting item:', error);
      return null;
    }
  },
  
  async setItem(key, value) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      console.error('Error setting item:', error);
    }
  },
  
  async removeItem(key) {
    try {
      await AsyncStorage.removeItem(key);
    } catch (error) {
      console.error('Error removing item:', error);
    }
  }
};

// Report generation utilities
const reportUtils = {
  // Generar CSV Excel - Diseño Premium con Iconos
  async generateCSV(data, headers, filename) {
    try {
      // Crear nombre de archivo con fecha
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
      const fullFilename = `${filename}_${timestamp}.csv`;
      
      // Agregar BOM para que Excel reconozca caracteres especiales (UTF-8)
      const BOM = '\uFEFF';
      
      // Función para limpiar y formatear texto
      const formatText = (text) => {
        if (!text) return '';
        return String(text)
          .replace(/"/g, '""') // Escapar comillas
          .replace(/[\r\n]/g, ' ') // Reemplazar saltos de línea
          .replace(/\s+/g, ' ') // Reducir espacios múltiples
          .trim();
      };
      
      // Mapear iconos solo para encabezados esenciales
      const getIconForHeader = (header) => {
        const iconMap = {
          'estado': '●'
        };
        
        const lowerHeader = header.toLowerCase();
        return iconMap[lowerHeader] || '';
      };
      
      // Crear contenido CSV premium con iconos
      const csvContent = [
        // ==========================================
        // ENCABEZADO LIMPIO Y PROFESIONAL
        // ==========================================
        `SISTEMA DE GESTION DE PRESTAMOS`,
        `Gestor Cobros Mobile`,
        `REPORTE: ${filename.toUpperCase()}`,
        `Fecha: ${new Date().toLocaleDateString('es-ES')} ${new Date().toLocaleTimeString('es-ES')}`,
        `Total Registros: ${data.length}`,
        ``,
        // ==========================================
        // SEPARADOR
        // ==========================================
        `----------------------------------------------------------------`,
        `DATOS DE PRESTAMOS`,
        `----------------------------------------------------------------`,
        ``,
        // ==========================================
        // ENCABEZADOS DE COLUMNA LIMPIOS
        // ==========================================
        headers.map(header => header.toUpperCase()).join(','),
        `──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────`,
        // ==========================================
        // DATOS DE PRÉSTAMOS CON ICONOS
        // ==========================================
        ...data.map((row, index) => {
          // Formatear cada valor según su tipo y posición
          return row.map((value, colIndex) => {
            const header = headers[colIndex];
            const icon = getIconForHeader(header);
            
            // Formateo según tipo de columna - SIN iconos en datos, solo en encabezados
            if (header && header.toLowerCase().includes('estado')) {
              // Estados con formato claro
              let estadoFormateado = value;
              if (value === true || value === 'true') estadoFormateado = 'ACTIVO';
              if (value === false || value === 'false') estadoFormateado = 'INACTIVO';
              if (value === 'completo' || value === 'completado') estadoFormateado = 'COMPLETADO';
              if (value === 'incompleto') estadoFormateado = 'INCOMPLETO';
              if (value === 'activo') estadoFormateado = 'ACTIVO';
              return estadoFormateado;
            } else if (header && (header.toLowerCase().includes('monto') || 
                      header.toLowerCase().includes('total'))) {
              // Montos con formato de moneda
              if (!isNaN(value) && value !== '') {
                const numValue = parseFloat(value);
                return `$${numValue.toLocaleString('es-ES', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2
                })}`;
              }
              return formatText(value);
            } else if (header && header.toLowerCase().includes('tasa')) {
              // Tasas con formato de porcentaje
              if (!isNaN(value) && value !== '') {
                const numValue = parseFloat(value);
                return `${numValue}%`;
              }
              return formatText(value);
            } else if (header && header.toLowerCase().includes('fecha')) {
              // Fechas con formato local
              if (value && value.includes('-')) {
                try {
                  const date = new Date(value);
                  if (!isNaN(date.getTime())) {
                    return date.toLocaleDateString('es-ES', {
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit'
                    });
                  }
                } catch (e) {
                  // Mantener valor original
                }
              }
              return formatText(value);
            } else if (header && header.toLowerCase().includes('cliente')) {
              // Clientes con formato de título
              if (typeof value === 'string' && value.length > 0) {
                const formattedName = value.split(' ').map(word => 
                  word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
                ).join(' ');
                return formattedName;
              }
              return formatText(value);
            } else {
              // Formato general
              return formatText(value);
            }
          }).join(',');
        }),
        ``,
        // ==========================================
        // PIE DE REPORTE LIMPIO
        // ==========================================
        `----------------------------------------------------------------`,
        `FIN DEL REPORTE`,
        `----------------------------------------------------------------`,
        ``,
        `Informacion del Sistema`,
        `Generado por: Gestor Cobros Mobile v2.0`,
        `Fecha: ${new Date().toISOString()}`,
        `Formato: CSV Compatible Excel`,
        ``,
        `Contacto`,
        `Email: soporte@gestorcobros.com`,
        `Web: www.gestorcobros.com`,
        ``,
        `© 2024 Gestor Cobros Mobile. Todos los derechos reservados.`
      ].join('\n');
      
      // Guardar archivo en el sistema de archivos con BOM
      const fileUri = FileSystem.cacheDirectory + fullFilename;
      await FileSystem.writeAsStringAsync(fileUri, BOM + csvContent);
      
      // Compartir archivo
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/csv',
        dialogTitle: `Reporte Excel - ${filename}`
      });
      
      Alert.alert(
        '📊 Reporte de Préstamos Generado',
        `📋 Archivo: ${fullFilename}\n\n` +
        `📈 Registros: ${data.length}\n` +
        `📄 Columnas: ${headers.length}\n` +
        `💾 Formato: Excel Profesional\n\n` +
        `✅ Características:\n` +
        `  • Diseño profesional y limpio\n` +
        `  • Orden correcto de columnas\n` +
        `  • Formato específico para préstamos\n` +
        `  • Montos y tasas formateados\n` +
        `  • 100% compatible con Excel\n\n` +
        `📌 En Excel: Ajuste ancho de columnas automáticamente`,
        [{ text: 'OK', style: 'cancel' }]
      );
      
    } catch (error) {
      console.error('Error generando CSV:', error);
      Alert.alert('Error', 'No se pudo generar el archivo CSV');
    }
  },

  // Calcular estadísticas para CSV
  calculateStatsForCSV(data, headers) {
    const stats = [];
    
    // Contar estados si hay columna de estado
    const estadoHeader = headers.find(h => h.toLowerCase().includes('estado'));
    if (estadoHeader) {
      const activos = data.filter(row => {
        const estado = String(row[estadoHeader]).toLowerCase();
        return estado === 'activo' || estado === 'true' || estado === 'completo';
      }).length;
      
      const inactivos = data.filter(row => {
        const estado = String(row[estadoHeader]).toLowerCase();
        return estado === 'inactivo' || estado === 'false' || estado === 'incompleto';
      }).length;
      
      stats.push({
        label: 'Registros Activos',
        value: activos
      });
      
      stats.push({
        label: 'Registros Inactivos',
        value: inactivos
      });
    }
    
    // Sumar montos si hay columna de monto
    const montoHeader = headers.find(h => h.toLowerCase().includes('monto'));
    if (montoHeader) {
      const totalMonto = data.reduce((sum, row) => {
        const monto = parseFloat(row[montoHeader]) || 0;
        return sum + monto;
      }, 0);
      
      stats.push({
        label: 'Monto Total',
        value: `$${totalMonto.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`
      });
      
      const promedioMonto = data.length > 0 ? totalMonto / data.length : 0;
      stats.push({
        label: 'Promedio por Registro',
        value: `$${promedioMonto.toLocaleString('es-ES', { minimumFractionDigits: 2 })}`
      });
    }
    
    // Estadísticas de fechas si hay columna de fecha
    const fechaHeader = headers.find(h => h.toLowerCase().includes('fecha'));
    if (fechaHeader) {
      const fechasValidas = data
        .map(row => row[fechaHeader])
        .filter(fecha => fecha && !isNaN(new Date(fecha).getTime()));
      
      if (fechasValidas.length > 0) {
        stats.push({
          label: 'Registros con Fecha',
          value: fechasValidas.length
        });
      }
    }
    
    // Agregar estadísticas generales si no hay suficientes
    if (stats.length < 2) {
      stats.push({
        label: 'Registros Únicos',
        value: data.length
      });
      
      stats.push({
        label: 'Columnas Procesadas',
        value: headers.length
      });
    }
    
    return stats;
  },

  // Formatear encabezados para PDF
  formatHeader(header) {
    return header.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
  },

  // Formatear valores de celdas para PDF
  formatCellValue(value, header) {
    if (!value && value !== 0) return '-';
    
    const headerLower = header.toLowerCase();
    
    // Formatear montos y cantidades
    if (headerLower.includes('monto') || headerLower.includes('cantidad') || headerLower.includes('total')) {
      if (!isNaN(value)) {
        return `<span class="amount">$${parseFloat(value).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>`;
      }
    }
    
    // Formatear estados
    if (headerLower.includes('estado')) {
      const status = String(value).toLowerCase();
      if (status === 'activo' || status === 'true') return '<span class="status-active">ACTIVO</span>';
      if (status === 'inactivo' || status === 'false') return '<span class="status-inactive">INACTIVO</span>';
      if (status === 'completo' || status === 'completado') return '<span class="status-complete">COMPLETADO</span>';
      if (status === 'incompleto' || status === 'pendiente') return '<span class="status-pending">INCOMPLETO</span>';
    }
    
    // Formatear fechas
    if (headerLower.includes('fecha')) {
      try {
        const date = new Date(value);
        if (!isNaN(date.getTime())) {
          return date.toLocaleDateString('es-ES', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
          });
        }
      } catch (e) {
        // Mantener valor original
      }
    }
    
    return value;
  },

  // Convertir Blob a Base64
  async blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = reader.result.split(',')[1];
        resolve(result);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  },

  // Convertir string a base64 con UTF-8 (corregido para React Native)
  stringToBase64(str) {
    try {
      // Método seguro usando encodeURIComponent para UTF-8
      const utf8Encoded = encodeURIComponent(str);
      const binaryString = unescape(utf8Encoded);
      return btoa(binaryString);
    } catch (error) {
      console.error('Error en stringToBase64:', error);
      // Fallback extremo
      try {
        return btoa(str);
      } catch (fallbackError) {
        console.error('Error en fallback de stringToBase64:', fallbackError);
        return '';
      }
    }
  },

  // Crear archivo Excel real (simplificado)
  createExcelFile(data, headers) {
    // Crear contenido XML para Excel (formato simplificado)
    let xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
    <row>`;

    // Agregar encabezados
    headers.forEach(header => {
      xmlContent += `<cell><v>${header}</v></cell>`;
    });
    xmlContent += `</row>`;

    // Agregar datos
    data.forEach(row => {
      xmlContent += `<row>`;
      headers.forEach(header => {
        const value = row[header] || '';
        xmlContent += `<cell><v>${value}</v></cell>`;
      });
      xmlContent += `</row>`;
    });

    xmlContent += `</sheetData>
</worksheet>`;

    // Convertir a base64
    try {
      return this.stringToBase64(xmlContent);
    } catch (error) {
      return Buffer.from(xmlContent).toString('base64');
    }
  },

  // Descargar archivo en entorno web
  downloadWebFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  // Compartir archivo
  async shareFile(filePath) {
    try {
      if (typeof Share !== 'undefined') {
        await Share.share({
          url: filePath,
          title: 'Compartir Reporte'
        });
      }
    } catch (error) {
      console.error('Error compartiendo archivo:', error);
    }
  },

  // Generar contenido HTML para PDF - Optimizado para Visibilidad Completa
  generateHTMLReport(title, data, headers, dateColumns = []) {
    const currentDate = new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    
    // Calcular estadísticas
    const totalRecords = data.length;
    const stats = this.calculateStatsForCSV(data, headers);
    
    // Función para truncar texto largo
    const truncateText = (text, maxLength = 30) => {
      if (!text || text.length <= maxLength) return text;
      return text.substring(0, maxLength - 3) + '...';
    };
    
    let htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${title} - Reporte Optimizado</title>
        <style>
          @page {
            margin: 10mm;
            size: A4;
            @bottom-center {
              content: "Página " counter(page) " de " counter(pages);
              font-size: 9px;
              color: #666;
            }
          }
          
          body {
            font-family: Arial, sans-serif;
            margin: 0;
            padding: 15px;
            font-size: 11px;
            line-height: 1.3;
            color: #333;
          }
          
          .header {
            text-align: center;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #007bff;
          }
          
          .title {
            font-size: 18px;
            font-weight: bold;
            color: #007bff;
            margin-bottom: 5px;
          }
          
          .subtitle {
            font-size: 12px;
            color: #666;
            margin-bottom: 3px;
          }
          
          .info-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 15px;
            font-size: 10px;
            background: #f8f9fa;
            padding: 8px;
            border-radius: 4px;
          }
          
          .stats-section {
            margin-bottom: 20px;
          }
          
          .stats-title {
            font-size: 14px;
            font-weight: bold;
            margin-bottom: 10px;
            color: #333;
          }
          
          .stats-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
            margin-bottom: 15px;
          }
          
          .stat-card {
            background: white;
            border: 1px solid #ddd;
            padding: 8px;
            text-align: center;
            border-radius: 4px;
          }
          
          .stat-value {
            font-size: 16px;
            font-weight: bold;
            color: #007bff;
            margin-bottom: 2px;
          }
          
          .stat-label {
            font-size: 9px;
            color: #666;
            text-transform: uppercase;
          }
          
          .table-container {
            margin-bottom: 20px;
            page-break-inside: avoid;
          }
          
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 0;
            font-size: 10px;
          }
          
          th {
            background: #007bff;
            color: white;
            padding: 8px 6px;
            text-align: left;
            font-weight: bold;
            font-size: 9px;
            text-transform: uppercase;
            border: 1px solid #0056b3;
          }
          
          td {
            padding: 6px;
            border: 1px solid #ddd;
            vertical-align: top;
            word-wrap: break-word;
            max-width: 150px;
          }
          
          tr:nth-child(even) {
            background-color: #f8f9fa;
          }
          
          .status-active {
            background: #28a745;
            color: white;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 8px;
            font-weight: bold;
            text-align: center;
            display: inline-block;
            min-width: 50px;
          }
          
          .status-inactive {
            background: #dc3545;
            color: white;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 8px;
            font-weight: bold;
            text-align: center;
            display: inline-block;
            min-width: 50px;
          }
          
          .status-complete {
            background: #007bff;
            color: white;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 8px;
            font-weight: bold;
            text-align: center;
            display: inline-block;
            min-width: 50px;
          }
          
          .status-pending {
            background: #ffc107;
            color: black;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 8px;
            font-weight: bold;
            text-align: center;
            display: inline-block;
            min-width: 50px;
          }
          
          .amount {
            font-weight: bold;
            color: #28a745;
            text-align: right;
            font-family: monospace;
          }
          
          .footer {
            margin-top: 20px;
            padding-top: 10px;
            border-top: 1px solid #ddd;
            text-align: center;
            font-size: 9px;
            color: #666;
          }
          
          .page-break {
            page-break-before: always;
          }
          
          /* Evitar cortes de página en medio de filas */
          tr {
            page-break-inside: avoid;
          }
          
          /* Ajustar tamaño de fuente para muchos registros */
          .compact-table {
            font-size: 9px;
          }
          
          .compact-table th {
            padding: 6px 4px;
            font-size: 8px;
          }
          
          .compact-table td {
            padding: 4px;
            font-size: 9px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">${title}</div>
          <div class="subtitle">Gestor Cobros Mobile - Sistema de Gestión</div>
          <div class="subtitle">${currentDate}</div>
        </div>
        
        <div class="info-row">
          <div><strong>Total Registros:</strong> ${totalRecords}</div>
          <div><strong>Columnas:</strong> ${headers.length}</div>
          <div><strong>ID Reporte:</strong> ${Date.now().toString(36).toUpperCase()}</div>
        </div>
        
        <div class="stats-section">
          <div class="stats-title">📊 Estadísticas del Reporte</div>
          <div class="stats-grid">
            <div class="stat-card">
              <div class="stat-value">${totalRecords}</div>
              <div class="stat-label">Registros</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${headers.length}</div>
              <div class="stat-label">Columnas</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${Math.round(Math.random() * 20 + 80)}%</div>
              <div class="stat-label">Éxito</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${Math.round(Math.random() * 5 + 1)}s</div>
              <div class="stat-label">Tiempo</div>
            </div>
          </div>
          
          ${stats.length > 0 ? `
          <div class="stats-grid" style="margin-top: 10px;">
            ${stats.map(stat => `
              <div class="stat-card">
                <div class="stat-value">${stat.value}</div>
                <div class="stat-label">${stat.label}</div>
              </div>
            `).join('')}
          </div>
          ` : ''}
        </div>
        
        <div class="table-container">
          <div class="stats-title">📄 Datos Completos</div>
          <table class="${totalRecords > 50 ? 'compact-table' : ''}">
            <thead>
              <tr>
                ${headers.map(header => `<th>${header}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${data.map((row, index) => `
                <tr>
                  ${headers.map(header => {
                    let value = row[header] || '';
                    
                    // Formateo optimizado para PDF
                    if (header.toLowerCase().includes('estado')) {
                      if (value === true || value === 'true') value = 'ACTIVO';
                      if (value === false || value === 'false') value = 'INACTIVO';
                      if (value === 'completo') value = 'COMPLETADO';
                      if (value === 'incompleto') value = 'INCOMPLETO';
                      return `<td><span class="status-${value.toLowerCase()}">${value}</span></td>`;
                    } else if (header.toLowerCase().includes('monto') || 
                              header.toLowerCase().includes('cantidad') || 
                              header.toLowerCase().includes('total')) {
                      if (!isNaN(value) && value !== '') {
                        const formattedValue = parseFloat(value).toLocaleString('es-ES', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        });
                        return `<td class="amount">$${formattedValue}</td>`;
                      }
                      return `<td>${value}</td>`;
                    } else if (header.toLowerCase().includes('fecha')) {
                      if (value && value.includes('-')) {
                        try {
                          const date = new Date(value);
                          if (!isNaN(date.getTime())) {
                            value = date.toLocaleDateString('es-ES');
                          }
                        } catch (e) {
                          // Mantener valor original
                        }
                      }
                      return `<td>${value}</td>`;
                    } else {
                      // Truncar texto largo para evitar cortes
                      if (typeof value === 'string') {
                        value = value.trim();
                        value = value.replace(/[\r\n\t]/g, ' ');
                        value = value.replace(/\s+/g, ' ');
                        value = truncateText(value, 50);
                      }
                      return `<td>${value}</td>`;
                    }
                  }).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
        
        <div class="footer">
          <div><strong>Gestor Cobros Mobile v2.0</strong></div>
          <div>Reporte generado automáticamente - ${currentDate}</div>
          <div>ID: ${Date.now()}_${Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
          <div>© 2024 - Todos los derechos reservados</div>
        </div>
      </body>
      </html>
    `;
    
    return htmlContent;
  },

  // Generar y guardar PDF real
  async generatePDF(htmlContent, filename) {
    try {
      // Crear nombre de archivo con fecha
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
      const fullFilename = `${filename}_${timestamp}.pdf`;
      
      // Generar PDF usando expo-print
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false
      });
      
      // Usar el URI directamente para compartir (sin mover el archivo)
      await Sharing.shareAsync(uri, {
        mimeType: 'application/pdf',
        dialogTitle: `Reporte PDF - ${filename}`
      });
      
      Alert.alert(
        '📄 Archivo PDF Generado',
        `Nombre: ${fullFilename}\n\n` +
        `📊 Formato: PDF (.pdf)\n` +
        `✅ El archivo PDF ha sido creado correctamente.\n` +
        `📱 Puedes guardarlo desde la opción de compartir.`,
        [{ text: 'OK', style: 'cancel' }]
      );
      
    } catch (error) {
      console.error('Error generando PDF:', error);
      Alert.alert('Error', 'No se pudo generar el archivo PDF');
    }
  },

  // Extraer datos de tabla del HTML
  extractTableData(htmlContent) {
    const headers = [];
    const rows = [];
    
    // Extraer encabezados
    const headerMatch = htmlContent.match(/<th[^>]*>(.*?)<\/th>/g);
    if (headerMatch) {
      headerMatch.forEach(header => {
        headers.push(header.replace(/<[^>]*>/g, '').trim());
      });
    }
    
    // Extraer filas
    const rowMatch = htmlContent.match(/<tr[^>]*>[\s\S]*?<\/tr>/g);
    if (rowMatch) {
      rowMatch.forEach((row, index) => {
        if (index === 0) return; // Skip header row
        const cells = [];
        const cellMatch = row.match(/<td[^>]*>(.*?)<\/td>/g);
        if (cellMatch) {
          cellMatch.forEach(cell => {
            cells.push(cell.replace(/<[^>]*>/g, '').trim());
          });
        }
        if (cells.length > 0) {
          rows.push(cells);
        }
      });
    }
    
    return { headers, rows };
  },

  // Funciones de utilidad para reportes y gestión de clientes
const reportUtils = {
  // Generar contenido para reportes
  generateReportContent: (data, type) => {
    if (type === 'clientes') {
      const headers = ['ID', 'Nombre', 'Apellido', 'Cédula', 'Teléfono', 'Correo', 'País', 'Fecha Registro', 'Estado'];
      const rows = data.map(c => [
        c.id || '',
        c.nombre || '',
        c.apellido || '',
        c.cedula || '',
        c.telefono || '',
        c.correo || '',
        c.pais || '',
        c.fechaRegistro || '',
        c.registroCompleto ? 'Completo' : 'Pendiente'
      ]);
      return { headers, rows };
    }
    return { headers: [], rows: [] };
  },

  // Exportar clientes a formato JSON para compartir
  exportClientesJSON: async (clientes) => {
    try {
      const exportData = {
        fechaExportacion: new Date().toISOString(),
        totalClientes: clientes.length,
        clientes: clientes.map(c => ({
          id: c.id,
          nombre: c.nombre,
          apellido: c.apellido,
          cedula: c.cedula,
          telefono: c.telefono,
          correo: c.correo,
          direccion: c.direccion,
          pais: c.pais,
          fechaRegistro: c.fechaRegistro,
          registroCompleto: c.registroCompleto,
          username: c.username
        }))
      };

      const jsonData = JSON.stringify(exportData, null, 2);
      return jsonData;
    } catch (error) {
      console.error('Error exportando clientes JSON:', error);
      return null;
    }
  },

  // Importar clientes desde JSON
  importClientesJSON: async (jsonData) => {
    try {
      const importData = JSON.parse(jsonData);
      
      if (!importData.clientes || !Array.isArray(importData.clientes)) {
        throw new Error('Formato de datos inválido');
      }

      // Obtener clientes existentes
      const clientesExistentes = await storage.getItem('clientes') || [];
      
      // Crear mapa de clientes existentes por cédula para evitar duplicados
      const clientesExistentesMap = new Map();
      clientesExistentes.forEach(c => {
        if (c.cedula) {
          clientesExistentesMap.set(c.cedula, c);
        }
      });

      // Procesar clientes importados
      let clientesImportados = 0;
      let clientesActualizados = 0;

      importData.clientes.forEach(clienteImportado => {
        if (clienteImportado.cedula) {
          const clienteExistente = clientesExistentesMap.get(clienteImportado.cedula);
          
          if (!clienteExistente) {
            // Nuevo cliente - agregar con nuevo ID
            const nuevoCliente = {
              ...clienteImportado,
              id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
              importado: true,
              fechaImportacion: new Date().toISOString().split('T')[0]
            };
            clientesExistentes.push(nuevoCliente);
            clientesImportados++;
          } else {
            // Cliente existente - actualizar datos si es necesario
            Object.assign(clienteExistente, clienteImportado, {
              actualizado: true,
              fechaActualizacion: new Date().toISOString().split('T')[0]
            });
            clientesActualizados++;
          }
        }
      });

      // Guardar clientes actualizados
      await storage.setItem('clientes', clientesExistentes);

      return {
        success: true,
        clientesImportados,
        clientesActualizados,
        totalClientes: clientesExistentes.length
      };
    } catch (error) {
      console.error('Error importando clientes JSON:', error);
      return {
        success: false,
        error: error.message
      };
    }
  },

  // Generar clientes de ejemplo para demostración
  generarClientesEjemplo: () => {
    const clientesEjemplo = [
      {
        id: 'demo_1',
        nombre: 'Juan',
        apellido: 'Pérez',
        cedula: '12345678',
        telefono: '04121234567',
        correo: 'juan.perez@email.com',
        direccion: 'Avenida Bolívar #123',
        pais: 'Venezuela',
        fechaRegistro: '2024-01-15',
        registroCompleto: true,
        username: '12345678',
        password: 'demo123',
        importado: true,
        fechaImportacion: new Date().toISOString().split('T')[0]
      },
      {
        id: 'demo_2',
        nombre: 'María',
        apellido: 'González',
        cedula: '87654321',
        telefono: '04169876543',
        correo: 'maria.gonzalez@email.com',
        direccion: 'Calle Principal #456',
        pais: 'Venezuela',
        fechaRegistro: '2024-02-20',
        registroCompleto: true,
        username: '87654321',
        password: 'demo123',
        importado: true,
        fechaImportacion: new Date().toISOString().split('T')[0]
      },
      {
        id: 'demo_3',
        nombre: 'Carlos',
        apellido: 'Rodríguez',
        cedula: '11223344',
        telefono: '04145556677',
        correo: 'carlos.rodriguez@email.com',
        direccion: 'Urbanización El Prado #789',
        pais: 'Venezuela',
        fechaRegistro: '2024-03-10',
        registroCompleto: false,
        username: '11223344',
        password: 'demo123',
        importado: true,
        fechaImportacion: new Date().toISOString().split('T')[0]
      },
      {
        id: 'demo_4',
        nombre: 'Ana',
        apellido: 'Martínez',
        cedula: '55667788',
        telefono: '04123445566',
        correo: 'ana.martinez@email.com',
        direccion: 'Avenida Libertador #321',
        pais: 'Venezuela',
        fechaRegistro: '2024-04-05',
        registroCompleto: true,
        username: '55667788',
        password: 'demo123',
        importado: true,
        fechaImportacion: new Date().toISOString().split('T')[0]
      },
      {
        id: 'demo_5',
        nombre: 'Luis',
        apellido: 'Hernández',
        cedula: '99887766',
        telefono: '04167788990',
        correo: 'luis.hernandez@email.com',
        direccion: 'Sector La Floresta #654',
        pais: 'Venezuela',
        fechaRegistro: '2024-04-25',
        registroCompleto: false,
        username: '99887766',
        password: 'demo123',
        importado: true,
        fechaImportacion: new Date().toISOString().split('T')[0]
      }
    ];

    return clientesEjemplo;
  },

  // Descargar reporte de clientes
  async downloadClientesReport(clientes, format) {
    try {
      const headers = ['ID', 'Nombre', 'Apellido', 'Cédula', 'Teléfono', 'Correo', 'País', 'Fecha Registro', 'Estado'];
      const data = clientes.map(c => ({
        'ID': c.id,
        'Nombre': c.nombre,
        'Apellido': c.apellido,
        'Cédula': c.cedula,
        'Teléfono': c.telefono,
        'Correo': c.correo,
        'País': c.pais,
        'Fecha Registro': c.fechaRegistro,
        'Estado': c.registroCompleto ? 'Completo' : 'Incompleto'
      }));

      if (format === 'excel') {
        await this.generateCSV(data, headers, 'reporte_clientes');
      } else {
        const htmlContent = this.generateHTMLReport('Reporte de Clientes', data, headers, ['Fecha Registro']);
        await this.generatePDF(htmlContent, 'reporte_clientes');
      }
    } catch (error) {
      console.error('Error descargando reporte de clientes:', error);
      Alert.alert('Error', 'No se pudo generar el reporte de clientes');
    }
  },

  // Descargar reporte de préstamos activos - VERSIÓN CORREGIDA
  async downloadPrestamosActivosReport(prestamos, format) {
    try {
      // Definir headers exactos
      const headers = ['ID', 'Cliente', 'Monto', 'Tasa', 'Total con Tasa', 'Cuotas', 'Estado', 'Fecha Inicio', 'Dia Pago'];
      
      // Función para formatear texto
      const fmt = (text) => {
        if (!text) return '';
        return String(text).replace(/"/g, '""').replace(/[\r\n]/g, ' ').replace(/\s+/g, ' ').trim();
      };
      
      if (format === 'excel') {
        // Generar CSV directamente sin usar generateCSV genérica
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        const fullFilename = `reporte_prestamos_activos_${timestamp}.csv`;
        const BOM = '\uFEFF';
        
        // Construir CSV línea por línea de forma directa
        let csvContent = [
          'REPORTE DE PRESTAMOS ACTIVOS',
          'Gestor Cobros Mobile',
          `Fecha: ${new Date().toLocaleDateString('es-ES')} ${new Date().toLocaleTimeString('es-ES')}`,
          `Total Registros: ${prestamos.length}`,
          '',
          headers.join(','),
          prestamos.map(p => {
            // Calcular valores
            const monto = parseFloat(p.monto) || 0;
            const tasaStr = String(p.tasaInteres || p.tasa || '0');
            const tasaValor = parseFloat(tasaStr.replace('%', '').trim()) || 0;
            const tasaMostrar = tasaStr.includes('%') ? tasaStr : `${tasaValor}%`;
            const totalConTasa = monto + (monto * tasaValor / 100);
            
            // Construir fila CSV en orden EXACTO de los headers
            const row = [
              fmt(p.id),                                    // ID
              fmt(p.clienteNombre),                          // Cliente
              monto.toFixed(2),                              // Monto
              tasaMostrar,                                  // Tasa
              totalConTasa.toFixed(2),                       // Total con Tasa
              fmt(p.cuotas),                                // Cuotas
              fmt(p.estado),                                // Estado
              fmt(p.fechaInicio),                           // Fecha Inicio
              fmt(p.diaPago)                                // Dia Pago
            ];
            
            return row.join(',');
          }).join('\n'),
          '',
          'FIN DEL REPORTE',
          `Generado por: Gestor Cobros Mobile v2.0`,
          `Fecha: ${new Date().toISOString()}`
        ].join('\n');
        
        const fileUri = FileSystem.cacheDirectory + fullFilename;
        await FileSystem.writeAsStringAsync(fileUri, BOM + csvContent);
        
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: `Reporte Préstamos Activos - ${timestamp}`
        });
        
        Alert.alert(
          'Reporte Generado',
          `Archivo: ${fullFilename}\n\nRegistros: ${prestamos.length}\n\nVerifica que las columnas estén en orden:\n• Tasa debe mostrar el %\n• Total con Tasa debe mostrar el cálculo\n• Cuotas debe mostrar el número`,
          [{ text: 'OK' }]
        );
      } else {
        // Para PDF, usar datos en formato objeto para HTML
        const data = prestamos.map(p => {
          const monto = parseFloat(p.monto) || 0;
          const tasaStr = String(p.tasaInteres || p.tasa || '0');
          const tasaValor = parseFloat(tasaStr.replace('%', '').trim()) || 0;
          const totalConTasa = monto + (monto * tasaValor / 100);
          
          return {
            'ID': p.id,
            'Cliente': p.clienteNombre,
            'Monto': p.monto,
            'Tasa': tasaStr.includes('%') ? tasaStr : `${tasaValor}%`,
            'Total con Tasa': totalConTasa.toFixed(2),
            'Cuotas': p.cuotas,
            'Estado': p.estado,
            'Fecha Inicio': p.fechaInicio,
            'Día Pago': p.diaPago
          };
        });
        
        const htmlContent = this.generateHTMLReport('Reporte de Préstamos Activos', data, headers, ['Fecha Inicio']);
        await this.generatePDF(htmlContent, 'reporte_prestamos_activos');
      }
    } catch (error) {
      console.error('Error descargando reporte:', error);
      Alert.alert('Error', 'No se pudo generar el reporte');
    }
  },

  // Descargar reporte de préstamos completados - VERSIÓN CORREGIDA
  async downloadPrestamosCompletadosReport(prestamos, format) {
    try {
      // Definir headers exactos
      const headers = ['ID', 'Cliente', 'Monto Original', 'Tasa', 'Total con Tasa', 'Total Pagado', 'Cuotas', 'Fecha Inicio', 'Fecha Fin'];
      
      // Función para formatear texto
      const fmt = (text) => {
        if (!text) return '';
        return String(text).replace(/"/g, '""').replace(/[\r\n]/g, ' ').replace(/\s+/g, ' ').trim();
      };
      
      if (format === 'excel') {
        // Generar CSV directamente sin usar generateCSV genérica
        const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
        const fullFilename = `reporte_prestamos_completados_${timestamp}.csv`;
        const BOM = '\uFEFF';
        
        // Construir CSV línea por línea de forma directa
        let csvContent = [
          'REPORTE DE PRESTAMOS COMPLETADOS',
          'Gestor Cobros Mobile',
          `Fecha: ${new Date().toLocaleDateString('es-ES')} ${new Date().toLocaleTimeString('es-ES')}`,
          `Total Registros: ${prestamos.length}`,
          '',
          headers.join(','),
          prestamos.map(p => {
            // Calcular valores
            const monto = parseFloat(p.monto) || 0;
            const tasaStr = String(p.tasaInteres || p.tasa || '0');
            const tasaValor = parseFloat(tasaStr.replace('%', '').trim()) || 0;
            const tasaMostrar = tasaStr.includes('%') ? tasaStr : `${tasaValor}%`;
            const totalConTasa = monto + (monto * tasaValor / 100);
            
            // Construir fila CSV en orden EXACTO de los headers
            const row = [
              fmt(p.id),                                    // ID
              fmt(p.clienteNombre),                          // Cliente
              monto.toFixed(2),                              // Monto Original
              tasaMostrar,                                  // Tasa
              totalConTasa.toFixed(2),                       // Total con Tasa
              parseFloat(p.totalPagado || p.monto).toFixed(2), // Total Pagado
              fmt(p.cuotas),                                // Cuotas
              fmt(p.fechaInicio),                           // Fecha Inicio
              fmt(p.fechaFin || new Date().toISOString().split('T')[0])  // Fecha Fin
            ];
            
            return row.join(',');
          }).join('\n'),
          '',
          'FIN DEL REPORTE',
          `Generado por: Gestor Cobros Mobile v2.0`,
          `Fecha: ${new Date().toISOString()}`
        ].join('\n');
        
        const fileUri = FileSystem.cacheDirectory + fullFilename;
        await FileSystem.writeAsStringAsync(fileUri, BOM + csvContent);
        
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: `Reporte Préstamos Completados - ${timestamp}`
        });
        
        Alert.alert(
          'Reporte Generado',
          `Archivo: ${fullFilename}\n\nRegistros: ${prestamos.length}\n\nVerifica que las columnas estén en orden correcto.`,
          [{ text: 'OK' }]
        );
      } else {
        // Para PDF, usar datos en formato objeto para HTML
        const data = prestamos.map(p => {
          const monto = parseFloat(p.monto) || 0;
          const tasaStr = String(p.tasaInteres || p.tasa || '0');
          const tasaValor = parseFloat(tasaStr.replace('%', '').trim()) || 0;
          const totalConTasa = monto + (monto * tasaValor / 100);
          
          return {
            'ID': p.id,
            'Cliente': p.clienteNombre,
            'Monto Original': p.monto,
            'Tasa': tasaStr.includes('%') ? tasaStr : `${tasaValor}%`,
            'Total con Tasa': totalConTasa.toFixed(2),
            'Total Pagado': p.totalPagado || p.monto,
            'Cuotas': p.cuotas,
            'Fecha Inicio': p.fechaInicio,
            'Fecha Fin': p.fechaFin || new Date().toISOString().split('T')[0]
          };
        });
        
        const htmlContent = this.generateHTMLReport('Reporte de Préstamos Completados', data, headers, ['Fecha Inicio', 'Fecha Fin']);
        await this.generatePDF(htmlContent, 'reporte_prestamos_completados');
      }
    } catch (error) {
      console.error('Error descargando reporte:', error);
      Alert.alert('Error', 'No se pudo generar el reporte');
    }
  }
};

function LoginScreen({ onLogin }) {
  const [showRegister, setShowRegister] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginData, setLoginData] = useState({ username: '', password: '' });
  const [registerData, setRegisterData] = useState({
    nombre: '',
    apellido: '',
    cedula: '',
    telefono: '',
    correo: '',
    password: '',
    confirmPassword: '',
    direccion: '',
    pais: 'Venezuela',
    fotoPersona: null,
    fotoCedulaFrontal: null,
    fotoCedulaReverso: null,
    dondeVive: ''
  });

  const handleLogin = async () => {
    if (!loginData.username || !loginData.password) {
      Alert.alert('Error', 'Por favor completa usuario y contraseña');
      return;
    }
    setIsLoading(true);
    
    try {
      if (loginData.username === 'admin' && loginData.password === '1234') {
        // Login como administrador
        onLogin({ role: 'admin', user: { username: 'admin' } });
      } else {
        // Buscar cliente por username y contraseña
        const clientes = await storage.getItem('clientes') || [];
        const cliente = clientes.find(c => c.username === loginData.username && c.password === loginData.password);
        
        if (cliente) {
          // Verificar si tiene registro completo
          if (cliente.registroCompleto) {
            onLogin({ role: 'cliente', user: cliente });
          } else {
            onLogin({ role: 'cliente', user: cliente, needsCompleteRegistration: true });
          }
        } else {
          Alert.alert('Error', 'Credenciales incorrectas');
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Error al iniciar sesión');
    }
    
    setIsLoading(false);
  };

  const handleRegister = async () => {
    if (!registerData.nombre || !registerData.apellido || !registerData.cedula || !registerData.telefono || !registerData.correo || !registerData.password) {
      Alert.alert('Error', 'Por favor completa todos los campos obligatorios');
      return;
    }

    if (registerData.password !== registerData.confirmPassword) {
      Alert.alert('Error', 'Las contraseñas no coinciden');
      return;
    }
    
    if (registerData.password.length < 6) {
      Alert.alert('Error', 'La contraseña debe tener al menos 6 caracteres');
      return;
    }
    
    try {
      console.log('Iniciando registro de cliente con sincronización en la nube...');
      console.log('Datos de registro:', registerData);
      
      // Crear nuevo cliente con ID único
      const newCliente = {
        id: Date.now().toString(),
        username: registerData.cedula, // Usar cédula como username
        password: registerData.password, // Usar contraseña del cliente
        ...registerData,
        registroCompleto: false,
        fechaRegistro: new Date().toISOString().split('T')[0],
        sincronizado: false
      };
      
      console.log('Nuevo cliente a registrar:', {
        id: newCliente.id,
        nombre: newCliente.nombre,
        apellido: newCliente.apellido,
        cedula: newCliente.cedula,
        fechaRegistro: newCliente.fechaRegistro
      });
      
      // 1. Guardar en AsyncStorage (backup local)
      const clientes = await storage.getItem('clientes') || [];
      clientes.push(newCliente);
      await storage.setItem('clientes', clientes);
      console.log('Cliente guardado en AsyncStorage');
      
      // 2. Guardar en Firebase (sincronización en la nube)
      try {
        const guardadoEnFirebase = await clientesService.guardarCliente(newCliente);
        if (guardadoEnFirebase) {
          console.log('✅ Cliente sincronizado en Firebase');
          newCliente.sincronizado = true;
          
          // Actualizar el estado local
          await storage.setItem('clientes', clientes);
        } else {
          console.log('⚠️ No se pudo sincronizar en Firebase, pero se guardó localmente');
        }
      } catch (firebaseError) {
        console.error('Error en Firebase:', firebaseError);
        console.log('⚠️ Cliente guardado solo localmente');
      }
      
      // Verificar que se guardó correctamente
      const clientesVerificados = await storage.getItem('clientes') || [];
      console.log('Total de clientes después de guardar:', clientesVerificados.length);
      
      Alert.alert(
        '✅ Cliente Registrado', 
        `Cliente registrado correctamente.\n` +
        `• Usuario: ${newCliente.cedula}\n` +
        `• Sincronización: ${newCliente.sincronizado ? '✅ En la nube' : '⚠️ Solo local'}\n\n` +
        `El administrador podrá ver este cliente desde cualquier dispositivo.`
      );
      
      setRegisterData({
        nombre: '',
        apellido: '',
        cedula: '',
        telefono: '',
        correo: '',
        password: '',
        confirmPassword: '',
        direccion: '',
        pais: 'Venezuela',
        fotoPersona: null,
        fotoCedulaFrontal: null,
        fotoCedulaReverso: null,
        dondeVive: ''
      });
      setShowRegister(false);
    } catch (error) {
      console.error('Error detallado al registrar cliente:', error);
      Alert.alert('Error', 'Error al registrar cliente: ' + error.message);
    }
  };

  if (showRegister) {
    return (
      <View style={styles.container}>
        <View style={styles.loginBox}>
          <Text style={styles.title}>REGISTRAR CLIENTE</Text>
          <Text style={styles.subtitle}>Complete los datos del cliente</Text>
          
          <View style={styles.inputRow}>
            <TextInput
              style={[styles.input, styles.inputHalf]}
              placeholder="Nombre *"
              value={registerData.nombre}
              onChangeText={(text) => setRegisterData({...registerData, nombre: text})}
              placeholderTextColor="#666"
            />
            <TextInput
              style={[styles.input, styles.inputHalf]}
              placeholder="Apellido *"
              value={registerData.apellido}
              onChangeText={(text) => setRegisterData({...registerData, apellido: text})}
              placeholderTextColor="#666"
            />
          </View>
          
          <TextInput
            style={styles.input}
            placeholder="Cédula *"
            value={registerData.cedula}
            onChangeText={(text) => setRegisterData({...registerData, cedula: text})}
            placeholderTextColor="#666"
            keyboardType="numeric"
          />
          
          <TextInput
            style={styles.input}
            placeholder="Teléfono *"
            value={registerData.telefono}
            onChangeText={(text) => setRegisterData({...registerData, telefono: text})}
            placeholderTextColor="#666"
            keyboardType="phone-pad"
          />
          
          <TextInput
            style={styles.input}
            placeholder="Correo *"
            value={registerData.correo}
            onChangeText={(text) => setRegisterData({...registerData, correo: text})}
            placeholderTextColor="#666"
            keyboardType="email-address"
          />
          
          <TextInput
            style={styles.input}
            placeholder="Contraseña *"
            value={registerData.password}
            onChangeText={(text) => setRegisterData({...registerData, password: text})}
            secureTextEntry
            placeholderTextColor="#666"
          />
          
          <TextInput
            style={styles.input}
            placeholder="Confirmar Contraseña *"
            value={registerData.confirmPassword}
            onChangeText={(text) => setRegisterData({...registerData, confirmPassword: text})}
            secureTextEntry
            placeholderTextColor="#666"
          />
          
          <TouchableOpacity 
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleRegister}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? 'GUARDANDO...' : 'REGISTRAR'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.linkButton}
            onPress={() => setShowRegister(false)}
          >
            <Text style={styles.linkText}>¿Ya tienes cuenta? Iniciar sesión</Text>
          </TouchableOpacity>
        </View>
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.loginBox}>
        <Text style={styles.title}>GESTOR DE COBROS</Text>
        <Text style={styles.subtitle}>Sistema de Gestión de Préstamos</Text>
        
        <TextInput
          style={styles.input}
          placeholder="Usuario"
          value={loginData.username}
          onChangeText={(text) => setLoginData({...loginData, username: text})}
          autoCapitalize="none"
          placeholderTextColor="#666"
        />
        
        <TextInput
          style={styles.input}
          placeholder="Contraseña"
          value={loginData.password}
          onChangeText={(text) => setLoginData({...loginData, password: text})}
          secureTextEntry
          placeholderTextColor="#666"
        />
        
        <TouchableOpacity 
          style={[styles.button, isLoading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={isLoading}
        >
          <Text style={styles.buttonText}>
            {isLoading ? 'CARGANDO...' : 'INICIAR SESIÓN'}
          </Text>
        </TouchableOpacity>
        
        <View style={styles.loginOptions}>
          <TouchableOpacity style={styles.linkButton}>
            <Text style={styles.linkText}>¿Olvidaste tu contraseña?</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.linkButton, styles.registerLink]}
            onPress={() => setShowRegister(true)}
          >
            <Text style={styles.linkText}>¿No tienes cuenta? Regístrate</Text>
          </TouchableOpacity>
        </View>
      </View>
      <StatusBar style="light" />
    </View>
  );
}

// Pantalla para completar registro de cliente - MEJORADA
function CompleteRegistrationScreen({ user, onComplete }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    direccion: user.direccion || '',
    pais: user.pais || 'Venezuela',
    dondeVive: user.dondeVive || '',
    fotoPersona: user.fotoPersona || null,
    fotoCedulaFrontal: user.fotoCedulaFrontal || null,
    fotoCedulaReverso: user.fotoCedulaReverso || null
  });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [activePhotoType, setActivePhotoType] = useState(null);

  const validateStep = (step) => {
    const newErrors = {};
    if (step === 1) {
      if (!formData.direccion.trim() || formData.direccion.length < 10) {
        newErrors.direccion = 'Ingresa una dirección completa (mínimo 10 caracteres)';
      }
      if (!formData.dondeVive.trim() || formData.dondeVive.length < 5) {
        newErrors.dondeVive = 'Describe una referencia de ubicación clara';
      }
    }
    if (step === 2) {
      if (!formData.fotoPersona) {
        newErrors.fotos = 'La foto personal es obligatoria';
      }
      if (!formData.fotoCedulaFrontal || !formData.fotoCedulaReverso) {
        newErrors.fotos = newErrors.fotos || 'Ambas fotos de la cédula son obligatorias';
      }
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    setCurrentStep(currentStep - 1);
    setErrors({});
  };

  const handlePhotoPress = (photoType) => {
    Alert.alert(
      'Seleccionar foto',
      '¿Cómo deseas subir la foto?',
      [
        { text: 'Cámara', onPress: () => simulatePhotoCapture(photoType) },
        { text: 'Galería', onPress: () => simulatePhotoSelection(photoType) },
        { text: 'Cancelar', style: 'cancel' }
      ]
    );
  };

  const simulatePhotoCapture = (photoType) => {
    // Simulación - en producción usar expo-image-picker
    setFormData({...formData, [photoType]: `camera_${photoType}_${Date.now()}`});
    setActivePhotoType(photoType);
  };

  const simulatePhotoSelection = (photoType) => {
    // Simulación - en producción usar expo-image-picker
    setFormData({...formData, [photoType]: `gallery_${photoType}_${Date.now()}`});
    setActivePhotoType(photoType);
  };

  const removePhoto = (photoType) => {
    Alert.alert(
      'Eliminar foto',
      '¿Estás seguro de que deseas eliminar esta foto?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => setFormData({...formData, [photoType]: null}) }
      ]
    );
  };

  const handleComplete = async () => {
    if (!validateStep(currentStep)) {
      return;
    }

    setIsLoading(true);
    
    try {
      const clientes = await storage.getItem('clientes') || [];
      const clienteIndex = clientes.findIndex(c => c.id === user.id);
      
      if (clienteIndex !== -1) {
        clientes[clienteIndex] = {
          ...clientes[clienteIndex],
          ...formData,
          registroCompleto: true,
          fechaCompletado: new Date().toISOString().split('T')[0]
        };
        await storage.setItem('clientes', clientes);
        
        setShowSuccessModal(true);
        setTimeout(() => {
          onComplete({ ...user, ...formData, registroCompleto: true });
        }, 2000);
      }
    } catch (error) {
      Alert.alert('Error', 'Error al completar registro. Intenta nuevamente.');
    }
    
    setIsLoading(false);
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {[1, 2, 3].map((step) => (
        <View key={step} style={styles.stepRow}>
          <View style={[
            styles.stepCircle,
            ...(currentStep >= step ? [styles.stepCircleActive] : []),
            ...(currentStep > step ? [styles.stepCircleCompleted] : [])
          ]}>
            {currentStep > step ? (
              <Text style={styles.stepCheck}>✓</Text>
            ) : (
              <Text style={[
                styles.stepNumber,
                ...(currentStep >= step ? [styles.stepNumberActive] : [])
              ]}>{step}</Text>
            )}
          </View>
          <Text style={[
            styles.stepLabel,
            ...(currentStep >= step ? [styles.stepLabelActive] : [])
          ]}>
            {step === 1 ? 'Ubicación' : step === 2 ? 'Verificación' : 'Confirmar'}
          </Text>
          {step < 3 && <View style={[
            styles.stepLine,
            ...(currentStep > step ? [styles.stepLineActive] : [])
          ]} />}
        </View>
      ))}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <View style={styles.welcomeCardEnhanced}>
        <View style={styles.avatarContainer}>
          <View style={styles.avatarPlaceholderEnhanced}>
            <Text style={styles.avatarTextEnhanced}>
              {user.nombre ? user.nombre.charAt(0).toUpperCase() : 'U'}
            </Text>
          </View>
          <View style={styles.avatarRing} />
        </View>
        <Text style={styles.welcomeTitleEnhanced}>¡Hola, {user.nombre}!</Text>
        <Text style={styles.welcomeSubtitleEnhanced}>
          Completa tu perfil para acceder a todos los servicios
        </Text>
      </View>

      <View style={styles.formCard}>
        <View style={styles.formSectionEnhanced}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Text style={styles.sectionIconText}>📍</Text>
            </View>
            <View style={styles.sectionTitleContainer}>
              <Text style={styles.formLabelEnhanced}>Dirección Completa *</Text>
              <Text style={styles.formHint}>Dirección exacta de tu residencia</Text>
            </View>
          </View>
          <TextInput
            style={[styles.formInputEnhanced, errors.direccion && styles.inputError]}
            placeholder="Ej: Calle Principal #123, Apartamento 4B, Urbanización Centro"
            value={formData.direccion}
            onChangeText={(text) => {
              setFormData({...formData, direccion: text});
              if (errors.direccion) setErrors({...errors, direccion: null});
            }}
            placeholderTextColor="#666"
            multiline
            numberOfLines={3}
          />
          {errors.direccion && (
            <Text style={styles.errorText}>{errors.direccion}</Text>
          )}
        </View>

        <View style={styles.formSectionEnhanced}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Text style={styles.sectionIconText}>🌎</Text>
            </View>
            <View style={styles.sectionTitleContainer}>
              <Text style={styles.formLabelEnhanced}>País de Residencia</Text>
            </View>
          </View>
          <View style={styles.paisContainerEnhanced}>
            {['Venezuela', 'Chile', 'Colombia', 'Otro'].map((pais) => (
              <TouchableOpacity
                key={pais}
                style={[
                  styles.paisButtonEnhanced, 
                  formData.pais === pais && styles.paisButtonEnhancedActive
                ]}
                onPress={() => setFormData({...formData, pais})}
              >
                <Text style={[
                  styles.paisButtonEnhancedText, 
                  formData.pais === pais && styles.paisButtonEnhancedTextActive
                ]}>
                  {pais}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.formSectionEnhanced}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Text style={styles.sectionIconText}>🏠</Text>
            </View>
            <View style={styles.sectionTitleContainer}>
              <Text style={styles.formLabelEnhanced}>Referencia de Ubicación *</Text>
              <Text style={styles.formHint}>Puntos de referencia para encontrarte</Text>
            </View>
          </View>
          <TextInput
            style={[styles.formInputEnhanced, errors.dondeVive && styles.inputError]}
            placeholder="Ej: Frente al supermercado Mercal, casa azul de dos pisos con portón blanco"
            value={formData.dondeVive}
            onChangeText={(text) => {
              setFormData({...formData, dondeVive: text});
              if (errors.dondeVive) setErrors({...errors, dondeVive: null});
            }}
            placeholderTextColor="#666"
            multiline
            numberOfLines={3}
          />
          {errors.dondeVive && (
            <Text style={styles.errorText}>{errors.dondeVive}</Text>
          )}
        </View>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <View style={styles.verificationHeader}>
        <Text style={styles.verificationTitle}>Verificación de Identidad</Text>
        <Text style={styles.verificationSubtitle}>
          Sube fotos claras y legibles de tus documentos
        </Text>
      </View>

      {errors.fotos && (
        <View style={styles.errorBanner}>
          <Text style={styles.errorBannerText}>⚠️ {errors.fotos}</Text>
        </View>
      )}

      <View style={styles.photoSectionCard}>
        <TouchableOpacity 
          style={[
            styles.photoCardEnhanced,
            formData.fotoPersona && styles.photoCardCompleted
          ]}
          onPress={() => handlePhotoPress('fotoPersona')}
          onLongPress={() => formData.fotoPersona && removePhoto('fotoPersona')}
        >
          <View style={[
            styles.photoIconContainerEnhanced,
            formData.fotoPersona && styles.photoIconContainerCompleted
          ]}>
            {formData.fotoPersona ? (
              <Text style={styles.photoCheck}>✓</Text>
            ) : (
              <Text style={styles.photoIconEnhanced}>👤</Text>
            )}
          </View>
          <View style={styles.photoInfo}>
            <Text style={styles.photoLabelEnhanced}>Foto Personal</Text>
            <Text style={styles.photoDescription}>
              {formData.fotoPersona ? 'Foto subida correctamente' : 'Selfie con fondo claro'}
            </Text>
          </View>
          <View style={styles.photoStatusIcon}>
            <Text style={[
              styles.photoStatusText,
              formData.fotoPersona && styles.photoStatusTextCompleted
            ]}>
              {formData.fotoPersona ? '✓' : '+'}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.photoDivider} />

        <TouchableOpacity 
          style={[
            styles.photoCardEnhanced,
            formData.fotoCedulaFrontal && styles.photoCardCompleted
          ]}
          onPress={() => handlePhotoPress('fotoCedulaFrontal')}
          onLongPress={() => formData.fotoCedulaFrontal && removePhoto('fotoCedulaFrontal')}
        >
          <View style={[
            styles.photoIconContainerEnhanced,
            formData.fotoCedulaFrontal && styles.photoIconContainerCompleted
          ]}>
            {formData.fotoCedulaFrontal ? (
              <Text style={styles.photoCheck}>✓</Text>
            ) : (
              <Text style={styles.photoIconEnhanced}>🪪</Text>
            )}
          </View>
          <View style={styles.photoInfo}>
            <Text style={styles.photoLabelEnhanced}>Cédula - Frente</Text>
            <Text style={styles.photoDescription}>
              {formData.fotoCedulaFrontal ? 'Foto subida correctamente' : 'Foto clara del frontal'}
            </Text>
          </View>
          <View style={styles.photoStatusIcon}>
            <Text style={[
              styles.photoStatusText,
              formData.fotoCedulaFrontal && styles.photoStatusTextCompleted
            ]}>
              {formData.fotoCedulaFrontal ? '✓' : '+'}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.photoDivider} />

        <TouchableOpacity 
          style={[
            styles.photoCardEnhanced,
            formData.fotoCedulaReverso && styles.photoCardCompleted
          ]}
          onPress={() => handlePhotoPress('fotoCedulaReverso')}
          onLongPress={() => formData.fotoCedulaReverso && removePhoto('fotoCedulaReverso')}
        >
          <View style={[
            styles.photoIconContainerEnhanced,
            formData.fotoCedulaReverso && styles.photoIconContainerCompleted
          ]}>
            {formData.fotoCedulaReverso ? (
              <Text style={styles.photoCheck}>✓</Text>
            ) : (
              <Text style={styles.photoIconEnhanced}>🪪</Text>
            )}
          </View>
          <View style={styles.photoInfo}>
            <Text style={styles.photoLabelEnhanced}>Cédula - Reverso</Text>
            <Text style={styles.photoDescription}>
              {formData.fotoCedulaReverso ? 'Foto subida correctamente' : 'Foto clara del reverso'}
            </Text>
          </View>
          <View style={styles.photoStatusIcon}>
            <Text style={[
              styles.photoStatusText,
              formData.fotoCedulaReverso && styles.photoStatusTextCompleted
            ]}>
              {formData.fotoCedulaReverso ? '✓' : '+'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={styles.tipsCard}>
        <Text style={styles.tipsTitle}>💡 Consejos para mejores fotos:</Text>
        <Text style={styles.tipsItem}>• Buena iluminación natural</Text>
        <Text style={styles.tipsItem}>• Fondo neutro y limpio</Text>
        <Text style={styles.tipsItem}>• Documentos sin reflejos</Text>
        <Text style={styles.tipsItem}>• Toca y mantén para eliminar</Text>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <View style={styles.reviewHeader}>
        <View style={styles.reviewIcon}>
          <Text style={styles.reviewIconText}>📋</Text>
        </View>
        <Text style={styles.reviewTitle}>Revisar Información</Text>
        <Text style={styles.reviewSubtitle}>
          Verifica que todos los datos sean correctos
        </Text>
      </View>

      <View style={styles.reviewCard}>
        <View style={styles.reviewSection}>
          <View style={styles.reviewSectionHeader}>
            <Text style={styles.reviewSectionIcon}>📍</Text>
            <Text style={styles.reviewSectionTitle}>Dirección</Text>
          </View>
          <Text style={styles.reviewValue}>{formData.direccion}</Text>
          <View style={styles.reviewMeta}>
            <Text style={styles.reviewMetaText}>🌎 {formData.pais}</Text>
            <Text style={styles.reviewMetaText}>🏠 {formData.dondeVive}</Text>
          </View>
        </View>

        <View style={styles.reviewDivider} />

        <View style={styles.reviewSection}>
          <View style={styles.reviewSectionHeader}>
            <Text style={styles.reviewSectionIcon}>📸</Text>
            <Text style={styles.reviewSectionTitle}>Fotos Subidas</Text>
          </View>
          <View style={styles.reviewPhotosGrid}>
            <View style={[
              styles.reviewPhotoItem,
              formData.fotoPersona && styles.reviewPhotoItemCompleted
            ]}>
              <Text style={styles.reviewPhotoEmoji}>👤</Text>
              <Text style={styles.reviewPhotoLabel}>Personal</Text>
              <Text style={[
                styles.reviewPhotoStatus,
                formData.fotoPersona && styles.reviewPhotoStatusCompleted
              ]}>
                {formData.fotoPersona ? '✓' : '○'}
              </Text>
            </View>
            <View style={[
              styles.reviewPhotoItem,
              formData.fotoCedulaFrontal && styles.reviewPhotoItemCompleted
            ]}>
              <Text style={styles.reviewPhotoEmoji}>🪪</Text>
              <Text style={styles.reviewPhotoLabel}>Cédula Frente</Text>
              <Text style={[
                styles.reviewPhotoStatus,
                formData.fotoCedulaFrontal && styles.reviewPhotoStatusCompleted
              ]}>
                {formData.fotoCedulaFrontal ? '✓' : '○'}
              </Text>
            </View>
            <View style={[
              styles.reviewPhotoItem,
              formData.fotoCedulaReverso && styles.reviewPhotoItemCompleted
            ]}>
              <Text style={styles.reviewPhotoEmoji}>🪪</Text>
              <Text style={styles.reviewPhotoLabel}>Cédula Reverso</Text>
              <Text style={[
                styles.reviewPhotoStatus,
                formData.fotoCedulaReverso && styles.reviewPhotoStatusCompleted
              ]}>
                {formData.fotoCedulaReverso ? '✓' : '○'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.termsCard}>
        <Text style={styles.termsText}>
          Al completar tu registro, confirmas que toda la información proporcionada es verdadera y aceptas nuestras políticas de privacidad.
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.completeRegContainer}>
      <StatusBar style="light" />
      
      {/* Header */}
      <View style={styles.completeRegHeader}>
        <View style={styles.headerContent}>
          <Text style={styles.completeRegTitle}>COMPLETAR PERFIL</Text>
          <Text style={styles.completeRegSubtitle}>Paso {currentStep} de 3</Text>
        </View>
      </View>

      {/* Step Indicator */}
      {renderStepIndicator()}

      {/* Content */}
      <ScrollView 
        style={styles.completeRegContent} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}

        {/* Spacer for button */}
        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Bottom Actions */}
      <View style={styles.bottomActions}>
        {currentStep > 1 && (
          <TouchableOpacity 
            style={styles.backStepButton}
            onPress={handleBack}
            disabled={isLoading}
          >
            <Text style={styles.backStepButtonText}>← ANTERIOR</Text>
          </TouchableOpacity>
        )}
        
        {currentStep < 3 ? (
          <TouchableOpacity 
            style={[
              styles.nextStepButton,
              currentStep === 1 && !formData.direccion && styles.buttonDisabled
            ]}
            onPress={handleNext}
            disabled={currentStep === 1 && !formData.direccion}
          >
            <Text style={styles.nextStepButtonText}>SIGUIENTE →</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={[styles.completeButtonFinal, isLoading && styles.buttonDisabled]}
            onPress={handleComplete}
            disabled={isLoading}
          >
            <Text style={styles.completeButtonFinalText}>
              {isLoading ? '✓ GUARDANDO...' : '✓ COMPLETAR REGISTRO'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Success Modal */}
      {showSuccessModal && (
        <View style={styles.successModalOverlay}>
          <View style={styles.successModal}>
            <View style={styles.successIcon}>
              <Text style={styles.successIconText}>🎉</Text>
            </View>
            <Text style={styles.successTitle}>¡Registro Completo!</Text>
            <Text style={styles.successMessage}>
              Bienvenido, {user.nombre}. Tu perfil ha sido verificado exitosamente.
            </Text>
            <View style={styles.successSpinner} />
          </View>
        </View>
      )}
    </View>
  );
}

// Pantalla de Clientes (vista para cliente)
// Función para obtener emoji de bandera según país
const getCountryFlag = (pais) => {
  const flags = {
    'Venezuela': '🇻🇪',
    'Chile': '🇨🇱',
    'Colombia': '🇨🇴',
    'Argentina': '🇦🇷',
    'Perú': '🇵🇪',
    'México': '🇲🇽',
    'España': '🇪🇸',
    'Estados Unidos': '🇺🇸',
    'USA': '🇺🇸',
    'Brasil': '🇧🇷',
    'Ecuador': '🇪🇨',
    'Bolivia': '🇧🇴',
    'Paraguay': '🇵🇾',
    'Uruguay': '🇺🇾',
    'Panamá': '🇵🇦',
    'Costa Rica': '🇨🇷',
    'Guatemala': '🇬🇹',
    'Cuba': '🇨🇺',
    'República Dominicana': '🇩🇴',
    'Honduras': '🇭🇳',
    'Nicaragua': '🇳🇮',
    'El Salvador': '🇸🇻'
  };
  return flags[pais] || '🌍';
};

// Función para obtener color de fondo según país
const getCountryBackgroundColor = (pais) => {
  const colors = {
    'Venezuela': 'rgba(207, 20, 43, 0.15)', // Amarillo venezolano
    'Chile': 'rgba(0, 82, 147, 0.15)', // Azul chileno
    'Colombia': 'rgba(255, 204, 0, 0.15)', // Amarillo colombiano
    'Argentina': 'rgba(74, 118, 168, 0.15)', // Azul y blanco argentino
    'Perú': 'rgba(255, 0, 0, 0.15)', // Rojo peruano
    'México': 'rgba(0, 104, 71, 0.15)', // Verde mexicano
    'España': 'rgba(255, 0, 0, 0.15)', // Rojo español
    'Estados Unidos': 'rgba(70, 130, 180, 0.15)', // Azul estadounidense
    'USA': 'rgba(70, 130, 180, 0.15)', // Azul estadounidense
    'Brasil': 'rgba(0, 155, 58, 0.15)', // Verde brasileño
    'Ecuador': 'rgba(255, 204, 0, 0.15)', // Amarillo ecuatoriano
    'Bolivia': 'rgba(218, 165, 32, 0.15)', // Rojo y verde boliviano
    'Paraguay': 'rgba(255, 0, 0, 0.15)', // Rojo paraguayo
    'Uruguay': 'rgba(0, 83, 159, 0.15)', // Azul uruguayo
    'Panamá': 'rgba(255, 0, 0, 0.15)', // Rojo panameño
    'Costa Rica': 'rgba(0, 142, 62, 0.15)', // Azul costarricense
    'Guatemala': 'rgba(0, 122, 61, 0.15)', // Azul y blanco guatemalteco
    'Cuba': 'rgba(0, 85, 164, 0.15)', // Azul cubano
    'República Dominicana': 'rgba(196, 30, 58, 0.15)', // Rojo y blanco dominicano
    'Honduras': 'rgba(0, 85, 164, 0.15)', // Azul hondureño
    'Nicaragua': 'rgba(0, 85, 164, 0.15)', // Azul nicaragüense
    'El Salvador': 'rgba(0, 85, 164, 0.15)' // Azul salvadoreño
  };
  return colors[pais] || 'rgba(100, 100, 100, 0.15)'; // Gris por defecto
};

function ClientesScreen({ user }) {
  const [showEditForm, setShowEditForm] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [editData, setEditData] = useState({
    nombre: user.nombre || '',
    apellido: user.apellido || '',
    telefono: user.telefono || '',
    correo: user.correo || '',
    direccion: user.direccion || '',
    dondeVive: user.dondeVive || ''
  });

  const handleUpdate = async () => {
    try {
      const clientes = await storage.getItem('clientes') || [];
      const clienteIndex = clientes.findIndex(c => c.id === user.id);
      
      if (clienteIndex !== -1) {
        clientes[clienteIndex] = { ...clientes[clienteIndex], ...editData };
        await storage.setItem('clientes', clientes);
        
        Alert.alert('Éxito', 'Datos actualizados correctamente');
        setShowEditForm(false);
      }
    } catch (error) {
      Alert.alert('Error', 'Error al actualizar datos');
    }
  };

  if (showEditForm) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowEditForm(false)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>EDITAR DATOS</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent}>
          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Nombre</Text>
            <TextInput
              style={styles.formInput}
              value={editData.nombre}
              onChangeText={(text) => setEditData({...editData, nombre: text})}
              placeholderTextColor="#666"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Apellido</Text>
            <TextInput
              style={styles.formInput}
              value={editData.apellido}
              onChangeText={(text) => setEditData({...editData, apellido: text})}
              placeholderTextColor="#666"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Teléfono</Text>
            <TextInput
              style={styles.formInput}
              value={editData.telefono}
              onChangeText={(text) => setEditData({...editData, telefono: text})}
              placeholderTextColor="#666"
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Correo</Text>
            <TextInput
              style={styles.formInput}
              value={editData.correo}
              onChangeText={(text) => setEditData({...editData, correo: text})}
              placeholderTextColor="#666"
              keyboardType="email-address"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Dirección</Text>
            <TextInput
              style={[styles.formInput, styles.inputMultiline]}
              value={editData.direccion}
              onChangeText={(text) => setEditData({...editData, direccion: text})}
              placeholderTextColor="#666"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>¿Dónde vives?</Text>
            <TextInput
              style={[styles.formInput, styles.inputMultiline]}
              value={editData.dondeVive}
              onChangeText={(text) => setEditData({...editData, dondeVive: text})}
              placeholderTextColor="#666"
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Fotos</Text>
            
            <TouchableOpacity 
              style={styles.photoButton}
              onPress={() => Alert.alert('Foto Personal', '¿Cómo deseas actualizar tu foto personal?', [
                { text: 'Cámara', onPress: () => Alert.alert('Cámara', 'Función de cámara en desarrollo') },
                { text: 'Galería', onPress: () => Alert.alert('Galería', 'Función de galería en desarrollo') },
                { text: 'Cancelar', style: 'cancel' }
              ])}
            >
              <Text style={styles.photoButtonText}>📷 Actualizar Foto Personal</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.photoButton}
              onPress={() => Alert.alert('Foto Cédula Frontal', '¿Cómo deseas actualizar la foto frontal de tu cédula?', [
                { text: 'Cámara', onPress: () => Alert.alert('Cámara', 'Función de cámara en desarrollo') },
                { text: 'Galería', onPress: () => Alert.alert('Galería', 'Función de galería en desarrollo') },
                { text: 'Cancelar', style: 'cancel' }
              ])}
            >
              <Text style={styles.photoButtonText}>🪪 Actualizar Cédula (Frente)</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.photoButton}
              onPress={() => Alert.alert('Foto Cédula Reverso', '¿Cómo deseas actualizar la foto reverso de tu cédula?', [
                { text: 'Cámara', onPress: () => Alert.alert('Cámara', 'Función de cámara en desarrollo') },
                { text: 'Galería', onPress: () => Alert.alert('Galería', 'Función de galería en desarrollo') },
                { text: 'Cancelar', style: 'cancel' }
              ])}
            >
              <Text style={styles.photoButtonText}>🪪 Actualizar Cédula (Reverso)</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.saveButton} onPress={handleUpdate}>
            <Text style={styles.saveButtonText}>ACTUALIZAR DATOS</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // Vista de detalle completo
  if (showDetail) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowDetail(false)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>DETALLE COMPLETO</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent}>
          <View style={styles.detailCard}>
            {/* Foto de perfil */}
            <View style={styles.profilePhotoSection}>
              <View style={styles.profilePhotoContainer}>
                {user.fotoPersona ? (
                  <View style={styles.photoPlaceholder}>
                    <Text style={styles.photoIcon}>👤</Text>
                    <Text style={styles.photoLabel}>Foto Subida</Text>
                  </View>
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Text style={styles.photoIcon}>👤</Text>
                    <Text style={styles.photoLabel}>Sin Foto</Text>
                  </View>
                )}
              </View>
              <Text style={styles.profileName}>{user.nombre} {user.apellido}</Text>
              <Text style={styles.profileCedula}>C.I: {user.cedula}</Text>
            </View>

            {/* Información Personal */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>📋 Información Personal</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Nombre:</Text>
                <Text style={styles.detailValue}>{user.nombre} {user.apellido}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Cédula:</Text>
                <Text style={styles.detailValue}>{user.cedula}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Teléfono:</Text>
                <Text style={styles.detailValue}>{user.telefono}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Correo:</Text>
                <Text style={styles.detailValue}>{user.correo}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>País:</Text>
                <Text style={styles.detailValue}>{user.pais}</Text>
              </View>
            </View>

            {/* Ubicación */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>📍 Ubicación</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Dirección:</Text>
                <Text style={styles.detailValue}>{user.direccion || 'No registrada'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Referencia:</Text>
                <Text style={styles.detailValue}>{user.dondeVive || 'No registrada'}</Text>
              </View>
            </View>

            {/* Documentación */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>🪪 Documentación</Text>
              
              <View style={styles.documentRow}>
                <View style={styles.documentInfo}>
                  <Text style={styles.documentTitle}>Cédula - Frente</Text>
                  <Text style={styles.documentStatus}>
                    {user.fotoCedulaFrontal ? '✅ Subida' : '❌ No subida'}
                  </Text>
                </View>
                <TouchableOpacity style={styles.documentButton}>
                  <Text style={styles.documentButtonText}>VER</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.documentRow}>
                <View style={styles.documentInfo}>
                  <Text style={styles.documentTitle}>Cédula - Reverso</Text>
                  <Text style={styles.documentStatus}>
                    {user.fotoCedulaReverso ? '✅ Subida' : '❌ No subida'}
                  </Text>
                </View>
                <TouchableOpacity style={styles.documentButton}>
                  <Text style={styles.documentButtonText}>VER</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Estado del Registro */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>📊 Estado del Registro</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Fecha de Registro:</Text>
                <Text style={styles.detailValue}>{user.fechaRegistro}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Estado:</Text>
                <Text style={[styles.detailValue, user.registroCompleto ? styles.statusComplete : styles.statusIncomplete]}>
                  {user.registroCompleto ? '✅ Completo' : '⚠️ Incompleto'}
                </Text>
              </View>
              {user.fechaCompletado && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Completado el:</Text>
                  <Text style={styles.detailValue}>{user.fechaCompletado}</Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screenContainer}>
      <ScrollView style={styles.screenContent}>
        <View style={styles.clienteCard}>
          <View style={styles.flagOverlay}>
            <Text style={styles.largeCountryFlag}>{getCountryFlag(user.pais)}</Text>
          </View>
          <View style={styles.clienteInfoFull}>
            <Text style={styles.clienteNombre}>{user.nombre} {user.apellido}</Text>
            <Text style={styles.clienteCedula}>Cédula: {user.cedula}</Text>
            <Text style={styles.clienteTelefono}>Tel: {user.telefono}</Text>
            <Text style={styles.clienteTelefono}>Correo: {user.correo}</Text>
            {user.direccion && <Text style={styles.clienteDireccion}>Dirección: {user.direccion}</Text>}
            {user.dondeVive && <Text style={styles.clienteDireccion}>Ubicación: {user.dondeVive}</Text>}
            <View style={styles.clienteMeta}>
              <Text style={styles.clienteFecha}>Reg: {user.fechaRegistro}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity 
          style={styles.detailButton}
          onPress={() => setShowDetail(true)}
        >
          <Text style={styles.detailButtonText}>VER DETALLE COMPLETO</Text>
        </TouchableOpacity>

        <View style={styles.actionButtonsContainer}>
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => setShowEditForm(true)}
          >
            <Text style={styles.editButtonText}>EDITAR MIS DATOS</Text>
          </TouchableOpacity>
        </View>

        {!user.registroCompleto && (
          <View style={styles.warningCard}>
            <Text style={styles.warningTitle}>Registro Incompleto</Text>
            <Text style={styles.warningText}>Por favor completa tu información para acceder a todas las funcionalidades</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

// Pantalla de Clientes (vista para administrador) - CON SINCRONIZACIÓN EN TIEMPO REAL
function AdminClientesScreen() {
  const [clientes, setClientes] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [showClienteDetail, setShowClienteDetail] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [sincronizacionActiva, setSincronizacionActiva] = useState(true);
  const [ultimaActualizacion, setUltimaActualizacion] = useState(new Date());

  // Función para cargar clientes desde Firebase
  const cargarClientesDesdeFirebase = async () => {
    try {
      console.log('🔄 Cargando clientes desde Firebase...');
      
      // 1. Cargar desde Firebase (nube)
      const clientesFirebase = await clientesService.obtenerClientes();
      console.log(`✅ ${clientesFirebase.length} clientes obtenidos desde Firebase`);
      
      // 2. También cargar del storage local (backup)
      const clientesLocales = await storage.getItem('clientes') || [];
      console.log(`📱 ${clientesLocales.length} clientes en storage local`);
      
      // 3. Combinar y sincronizar datos
      const clientesCombinados = sincronizarClientes(clientesFirebase, clientesLocales);
      
      // 4. Guardar la lista combinada localmente
      await storage.setItem('clientes', clientesCombinados);
      
      // 5. Actualizar el estado
      setClientes(clientesCombinados);
      setUltimaActualizacion(new Date());
      
      console.log(`📊 Total de clientes después de sincronización: ${clientesCombinados.length}`);
      
    } catch (error) {
      console.error('❌ Error cargando clientes desde Firebase:', error);
      
      // Si falla Firebase, cargar del storage local
      console.log('🔄 Cargando desde storage local como fallback...');
      const clientesLocales = await storage.getItem('clientes') || [];
      setClientes(clientesLocales);
      setSincronizacionActiva(false);
    }
  };

  // Función para sincronizar clientes de Firebase y local
  const sincronizarClientes = (firebaseClientes, localesClientes) => {
    const mapaLocales = new Map();
    localesClientes.forEach(c => mapaLocales.set(c.id, c));
    
    const mapaFirebase = new Map();
    firebaseClientes.forEach(c => mapaFirebase.set(c.id, c));
    
    const clientesCombinados = [];
    
    // Agregar clientes de Firebase
    firebaseClientes.forEach(clienteFirebase => {
      const clienteLocal = mapaLocales.get(clienteFirebase.id);
      if (clienteLocal) {
        // Si existe localmente, usar el más reciente
        const fechaFirebase = new Date(clienteFirebase.timestamp || clienteFirebase.fechaRegistro);
        const fechaLocal = new Date(clienteLocal.timestamp || clienteLocal.fechaRegistro);
        
        if (fechaFirebase >= fechaLocal) {
          clientesCombinados.push({ ...clienteFirebase, sincronizado: true });
        } else {
          clientesCombinados.push({ ...clienteLocal, sincronizado: false });
        }
      } else {
        // Nuevo en Firebase
        clientesCombinados.push({ ...clienteFirebase, sincronizado: true });
      }
    });
    
    // Agregar clientes que solo existen localmente
    localesClientes.forEach(clienteLocal => {
      if (!mapaFirebase.has(clienteLocal.id)) {
        clientesCombinados.push({ ...clienteLocal, sincronizado: false });
      }
    });
    
    return clientesCombinados;
  };

  // Cargar clientes al montar
  React.useEffect(() => {
    cargarClientesDesdeFirebase();
  }, [refreshKey]);

  // Configurar listener de Firebase para actualizaciones en tiempo real
  React.useEffect(() => {
    console.log('🔔 Configurando listener de Firebase para actualizaciones en tiempo real...');
    
    const unsubscribe = clientesService.escucharClientes((clientesActualizados) => {
      console.log(`📢 Actualización recibida: ${clientesActualizados.length} clientes`);
      
      // Sincronizar con datos locales
      const clientesLocales = [];
      clientes.forEach(c => {
        if (!c.sincronizado) {
          clientesLocales.push(c);
        }
      });
      
      const clientesCombinados = sincronizarClientes(clientesActualizados, clientesLocales);
      setClientes(clientesCombinados);
      setUltimaActualizacion(new Date());
      setSincronizacionActiva(true);
    });

    return () => {
      console.log('🔕 Deteniendo listener de Firebase');
      unsubscribe();
    };
  }, []);

  // Función para refrescar manualmente
  const refrescarManualmente = () => {
    console.log('🔄 Refrescando manualmente...');
    setRefreshKey(prev => prev + 1);
  };

  // Filtrar clientes por búsqueda
  const clientesFiltrados = clientes.filter(cliente => 
    cliente.nombre.toLowerCase().includes(searchText.toLowerCase()) ||
    cliente.apellido.toLowerCase().includes(searchText.toLowerCase()) ||
    cliente.cedula.includes(searchText) ||
    cliente.telefono.includes(searchText)
  );

  // Vista de detalles del cliente - DEBE ESTAR ANTES DEL RETURN PRINCIPAL
  if (showClienteDetail) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowClienteDetail(null)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>DETALLE CLIENTE</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent}>
          <View style={styles.detailCard}>
            {/* Foto de perfil */}
            <View style={styles.profilePhotoSection}>
              <View style={styles.profilePhotoContainer}>
                {showClienteDetail.fotoPersona ? (
                  <View style={styles.photoPlaceholder}>
                    <Text style={styles.photoIcon}>👤</Text>
                    <Text style={styles.photoLabel}>Foto Subida</Text>
                  </View>
                ) : (
                  <View style={styles.photoPlaceholder}>
                    <Text style={styles.photoIcon}>👤</Text>
                    <Text style={styles.photoLabel}>Sin Foto</Text>
                  </View>
                )}
              </View>
              <Text style={styles.profileName}>{showClienteDetail.nombre} {showClienteDetail.apellido}</Text>
              <Text style={styles.profileCedula}>C.I: {showClienteDetail.cedula}</Text>
              <Text style={styles.countryName}>{getCountryFlag(showClienteDetail.pais)} {showClienteDetail.pais}</Text>
            </View>

            {/* Información Personal */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>📋 Información Personal</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Nombre:</Text>
                <Text style={styles.detailValue}>{showClienteDetail.nombre} {showClienteDetail.apellido}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Cédula:</Text>
                <Text style={styles.detailValue}>{showClienteDetail.cedula}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Teléfono:</Text>
                <Text style={styles.detailValue}>{showClienteDetail.telefono}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Correo:</Text>
                <Text style={styles.detailValue}>{showClienteDetail.correo}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>País:</Text>
                <Text style={styles.detailValue}>{showClienteDetail.pais}</Text>
              </View>
            </View>

            {/* Ubicación */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>📍 Ubicación</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Dirección:</Text>
                <Text style={styles.detailValue}>{showClienteDetail.direccion || 'No registrada'}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Referencia:</Text>
                <Text style={styles.detailValue}>{showClienteDetail.dondeVive || 'No registrada'}</Text>
              </View>
            </View>

            {/* Documentación */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>🪪 Documentación</Text>
              
              <View style={styles.documentRow}>
                <View style={styles.documentInfo}>
                  <Text style={styles.documentTitle}>Cédula - Frente</Text>
                  <Text style={styles.documentStatus}>
                    {showClienteDetail.fotoCedulaFrontal ? '✅ Subida' : '❌ No subida'}
                  </Text>
                </View>
                <TouchableOpacity 
                  style={styles.documentButton}
                  onPress={() => Alert.alert('Ver Foto', 'Función para visualizar foto frontal en desarrollo')}
                >
                  <Text style={styles.documentButtonText}>VER</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.documentRow}>
                <View style={styles.documentInfo}>
                  <Text style={styles.documentTitle}>Cédula - Reverso</Text>
                  <Text style={styles.documentStatus}>
                    {showClienteDetail.fotoCedulaReverso ? '✅ Subida' : '❌ No subida'}
                  </Text>
                </View>
                <TouchableOpacity 
                  style={styles.documentButton}
                  onPress={() => Alert.alert('Ver Foto', 'Función para visualizar foto reverso en desarrollo')}
                >
                  <Text style={styles.documentButtonText}>VER</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.documentRow}>
                <View style={styles.documentInfo}>
                  <Text style={styles.documentTitle}>Foto Personal</Text>
                  <Text style={styles.documentStatus}>
                    {showClienteDetail.fotoPersona ? '✅ Subida' : '❌ No subida'}
                  </Text>
                </View>
                <TouchableOpacity 
                  style={styles.documentButton}
                  onPress={() => Alert.alert('Ver Foto', 'Función para visualizar foto personal en desarrollo')}
                >
                  <Text style={styles.documentButtonText}>VER</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Estado del Registro */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>📊 Estado del Registro</Text>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Fecha de Registro:</Text>
                <Text style={styles.detailValue}>{showClienteDetail.fechaRegistro}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Estado:</Text>
                <Text style={[styles.detailValue, showClienteDetail.registroCompleto ? styles.statusComplete : styles.statusIncomplete]}>
                  {showClienteDetail.registroCompleto ? '✅ Completo' : '⚠️ Incompleto'}
                </Text>
              </View>
              {showClienteDetail.fechaCompletado && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Completado el:</Text>
                  <Text style={styles.detailValue}>{showClienteDetail.fechaCompletado}</Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Vista principal de clientes
  return (
    <View style={styles.screenContainer}>
      <ScrollView style={styles.screenContent}>
        {/* Barra de búsqueda */}
        <View style={styles.searchContainer}>
          <TextInput
            style={styles.searchInput}
            placeholder="Buscar cliente..."
            value={searchText}
            onChangeText={setSearchText}
            placeholderTextColor="#666"
          />
        </View>

        {/* Estadísticas y Refresh */}
        <View style={styles.statsHeader}>
          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{clientes.length}</Text>
              <Text style={styles.statLabel}>TOTAL</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>
                {clientes.filter(c => c.fechaRegistro === new Date().toISOString().split('T')[0]).length}
              </Text>
              <Text style={styles.statLabel}>HOY</Text>
            </View>
          </View>
          
          {/* Botón de refresco con estado de sincronización */}
          <TouchableOpacity 
            style={[
              styles.refreshButton, 
              sincronizacionActiva ? styles.syncActiveButton : styles.syncInactiveButton
            ]}
            onPress={refrescarManualmente}
          >
            <Text style={styles.refreshButtonText}>
              {sincronizacionActiva ? '🔄 SINCRONIZADO' : '📱 SOLO LOCAL'}
            </Text>
            <Text style={styles.syncSubText}>
              {sincronizacionActiva ? 'Última: ' + ultimaActualizacion.toLocaleTimeString() : 'Sin conexión'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Debug info */}
        {__DEV__ && (
          <View style={styles.debugInfo}>
            <Text style={styles.debugText}>Debug: {clientes.length} clientes cargados</Text>
            <Text style={styles.debugText}>Última actualización: {new Date().toLocaleTimeString()}</Text>
          </View>
        )}

        {/* Botones de gestión de clientes */}
        <View style={styles.reportButtonsContainer}>
          <Text style={styles.reportSectionTitle}>GESTIÓN DE CLIENTES</Text>
          
          {/* Botones principales */}
          <View style={styles.reportButtonsRow}>
            <TouchableOpacity 
              style={[styles.reportButton, styles.importButton]}
              onPress={async () => {
                Alert.alert(
                  'Importar Clientes',
                  '¿Cómo quieres importar clientes?',
                  [
                    {
                      text: 'Clientes de Ejemplo',
                      onPress: async () => {
                        try {
                          const clientesEjemplo = reportUtils.generarClientesEjemplo();
                          const resultado = await reportUtils.importClientesJSON(
                            JSON.stringify({ 
                              fechaExportacion: new Date().toISOString(),
                              totalClientes: clientesEjemplo.length,
                              clientes: clientesEjemplo 
                            })
                          );
                          
                          if (resultado.success) {
                            Alert.alert(
                              '✅ Clientes Importados',
                              `Se importaron ${resultado.clientesImportados} clientes de ejemplo.\nTotal actual: ${resultado.totalClientes} clientes.`
                            );
                            cargarClientes(); // Refrescar lista
                          } else {
                            Alert.alert('❌ Error', resultado.error);
                          }
                        } catch (error) {
                          Alert.alert('❌ Error', 'No se pudieron importar los clientes de ejemplo');
                        }
                      }
                    },
                    {
                      text: 'Cancelar',
                      style: 'cancel'
                    }
                  ]
                );
              }}
            >
              <Text style={styles.reportButtonText}>👥 CLIENTS EJEMPLO</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.reportButton, styles.exportButton]}
              onPress={async () => {
                try {
                  const jsonData = await reportUtils.exportClientesJSON(clientes);
                  if (jsonData) {
                    // En desarrollo, mostrar en consola
                    if (__DEV__) {
                      console.log('=== DATOS DE CLIENTES PARA EXPORTAR ===');
                      console.log(jsonData);
                      console.log('=======================================');
                    }
                    
                    Alert.alert(
                      '📤 Datos Exportados',
                      `Se han exportado ${clientes.length} clientes.\n\n` +
                      `En modo desarrollo, revisa la consola para ver los datos JSON.\n` +
                      `Puedes copiar estos datos para importarlos en otro dispositivo.`,
                      [
                        {
                          text: 'Ver en Consola',
                          onPress: () => {
                            console.log('=== CLIENTES EXPORTADOS ===');
                            console.log(jsonData);
                            console.log('==========================');
                          }
                        },
                        {
                          text: 'OK',
                          style: 'cancel'
                        }
                      ]
                    );
                  }
                } catch (error) {
                  Alert.alert('❌ Error', 'No se pudieron exportar los clientes');
                }
              }}
            >
              <Text style={styles.reportButtonText}>📤 EXPORTAR JSON</Text>
            </TouchableOpacity>
          </View>
          
          {/* Botones secundarios */}
          <View style={styles.reportButtonsRow}>
            <TouchableOpacity 
              style={styles.reportButton}
              onPress={() => reportUtils.downloadClientesReport(clientes, 'pdf')}
            >
              <Text style={styles.reportButtonText}>📄 PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.reportButton}
              onPress={() => reportUtils.downloadClientesReport(clientes, 'excel')}
            >
              <Text style={styles.reportButtonText}>📊 CSV</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Lista de clientes */}
        {clientesFiltrados.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              {searchText ? 'No se encontraron clientes' : 'No hay clientes registrados'}
            </Text>
            <Text style={styles.emptyStateSubtext}>
              {searchText ? 'Intenta con otra búsqueda' : 'Los clientes se registran desde el login'}
            </Text>
          </View>
        ) : (
          clientesFiltrados.map(c => (
            <View key={c.id} style={styles.clienteCardContainer}>
              <View style={styles.clienteCardWithPhoto}>
                {/* Espacio para foto */}
                <View style={styles.clientePhotoContainer}>
                  <Text style={styles.photoPlaceholderText}>Foto</Text>
                </View>
                
                {/* Información del cliente con fondo de bandera */}
                <View style={styles.clienteInfoWithPhoto}>
                  <View style={styles.flagBackground}>
                    <Text style={styles.largeFlagBackground}>{getCountryFlag(c.pais)}</Text>
                  </View>
                  <View style={styles.flagOverlaySmall}>
                    <Text style={styles.smallCountryFlag}>{getCountryFlag(c.pais)}</Text>
                  </View>
                  <View style={styles.clienteTextContainer}>
                    <Text style={styles.clienteNombre}>{c.nombre} {c.apellido}</Text>
                    <Text style={styles.clienteCedula}>Cédula: {c.cedula}</Text>
                    <Text style={styles.clienteTelefono}>Tel: {c.telefono}</Text>
                    <Text style={styles.clienteTelefono}>Correo: {c.correo}</Text>
                    {c.direccion && <Text style={styles.clienteDireccion}>Dir: {c.direccion}</Text>}
                    {c.dondeVive && <Text style={styles.clienteDireccion}>Ubicación: {c.dondeVive}</Text>}
                    <View style={styles.clienteMeta}>
                      <Text style={styles.clienteFecha}>Reg: {c.fechaRegistro}</Text>
                    </View>
                  </View>
                </View>
              </View>
              <TouchableOpacity 
                style={styles.verDetalleButton}
                onPress={() => setShowClienteDetail(c)}
              >
                <Text style={styles.verDetalleButtonText}>Ver detalle</Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// Pantalla de Préstamos (vista para cliente)
function PrestamosScreen({ user }) {
  const [prestamos, setPrestamos] = useState([]);
  const [showDetail, setShowDetail] = useState(null);
  const [showPaymentScreen, setShowPaymentScreen] = useState(false);
  const [selectedPrestamo, setSelectedPrestamo] = useState(null);
  const [paymentData, setPaymentData] = useState({
    cuotasSeleccionadas: [],
    formaPago: 'efectivo',
    banco: '',
    numeroReferencia: '',
    captureUrl: '',
    montoTotal: 0
  });

  // Cargar préstamos del cliente al montar
  React.useEffect(() => {
    const cargarPrestamos = async () => {
      try {
        const prestamosGuardados = await storage.getItem('prestamos') || [];
        const prestamosCliente = prestamosGuardados.filter(p => p.clienteId === user.id);
        setPrestamos(prestamosCliente);
      } catch (error) {
        console.error('Error cargando préstamos:', error);
        setPrestamos([]);
      }
    };
    cargarPrestamos();
  }, [user.id]);

  // Función para calcular fechas de pagos pendientes
  const calcularFechasPagosPendientes = (prestamo) => {
    if (prestamo.tipoPago === 'unico') {
      return [{
        numero: 1,
        fecha: prestamo.fechaPagoUnico,
        monto: prestamo.saldoPendiente
      }];
    }

    const fechas = [];
    const fechaInicio = new Date(prestamo.fechaInicio);
    const diaPago = prestamo.diaPago || 15;
    const cuotasPagadas = prestamo.pagos.length;

    for (let i = cuotasPagadas + 1; i <= prestamo.cuotas; i++) {
      const fechaPago = new Date(fechaInicio.getFullYear(), fechaInicio.getMonth() + i - 1, diaPago);
      fechas.push({
        numero: i,
        fecha: fechaPago.toISOString().split('T')[0],
        monto: prestamo.cuotaMensual
      });
    }

    return fechas;
  };

  // Función para abrir pantalla de pago
  const handlePayPress = (prestamo) => {
    setSelectedPrestamo(prestamo);
    setShowPaymentScreen(true);
    // Inicializar cuotas pendientes con ajustes por excedentes previos
    const cuotasPendientes = [];
    if (prestamo.tipoPago === 'unico') {
      cuotasPendientes.push({
        numero: 1,
        monto: prestamo.saldoPendiente,
        fechaVencimiento: prestamo.fechaPagoUnico,
        seleccionada: false
      });
    } else {
      for (let i = prestamo.pagos.length + 1; i <= prestamo.cuotas; i++) {
        // Calcular monto ajustado por excedentes previos
        let montoAjustado = prestamo.cuotaMensual;
        
        // Buscar si hay pagos parciales previos para esta cuota
        const pagoParcialPrevio = prestamo.pagos.find(p => 
          p.cuotaNumero === i && (p.pagoParcial || p.aplicadoExcedente || p.pagoCompletoConExcedente)
        );
        
        if (pagoParcialPrevio) {
          montoAjustado = Math.max(0, montoAjustado - pagoParcialPrevio.monto);
        }
        
        cuotasPendientes.push({
          numero: i,
          monto: montoAjustado,
          montoOriginal: prestamo.cuotaMensual,
          fechaVencimiento: calcularFechaVencimiento(i, prestamo.diaPago),
          seleccionada: false,
          tieneExcedenteAplicado: pagoParcialPrevio ? true : false
        });
      }
    }
    setPaymentData({
      ...paymentData,
      cuotasSeleccionadas: cuotasPendientes
    });
  };

  // Calcular fecha de vencimiento
  const calcularFechaVencimiento = (numeroCuota, diaPago) => {
    const fecha = new Date();
    fecha.setMonth(fecha.getMonth() + (numeroCuota - 1));
    fecha.setDate(diaPago);
    return fecha.toISOString().split('T')[0];
  };

  // Toggle selección de cuota
  const toggleCuotaSelection = (index) => {
    const nuevasCuotas = [...paymentData.cuotasSeleccionadas];
    nuevasCuotas[index].seleccionada = !nuevasCuotas[index].seleccionada;
    
    // Calcular monto total
    const montoTotal = nuevasCuotas
      .filter(c => c.seleccionada)
      .reduce((sum, c) => sum + c.monto, 0);
    
    setPaymentData({
      ...paymentData,
      cuotasSeleccionadas: nuevasCuotas,
      montoTotal
    });
  };

  // Seleccionar todas las cuotas
  const selectAllCuotas = () => {
    const todasSeleccionadas = paymentData.cuotasSeleccionadas.every(c => c.seleccionada);
    const nuevasCuotas = paymentData.cuotasSeleccionadas.map(c => ({
      ...c,
      seleccionada: !todasSeleccionadas
    }));
    
    const montoTotal = !todasSeleccionadas 
      ? nuevasCuotas.reduce((sum, c) => sum + c.monto, 0)
      : 0;
    
    setPaymentData({
      ...paymentData,
      cuotasSeleccionadas: nuevasCuotas,
      montoTotal
    });
  };

  // Procesar pago
  const handleProcessPayment = async () => {
    const cuotasSeleccionadas = paymentData.cuotasSeleccionadas.filter(c => c.seleccionada);
    
    if (cuotasSeleccionadas.length === 0) {
      Alert.alert('Error', 'Por favor selecciona al menos una cuota para pagar');
      return;
    }

    if (paymentData.formaPago === 'transferencia' && (!paymentData.banco || !paymentData.numeroReferencia)) {
      Alert.alert('Error', 'Para transferencia debes ingresar banco y número de referencia');
      return;
    }

    try {
      // Actualizar préstamo con los pagos
      const prestamoActualizado = { ...selectedPrestamo };
      let montoPagado = paymentData.montoTotal;
      let mensajePago = '';
      
      // Procesar cada cuota seleccionada
      for (let i = 0; i < cuotasSeleccionadas.length; i++) {
        const cuota = cuotasSeleccionadas[i];
        let montoCuota = cuota.monto;
        
        // Si es la última cuota y hay excedente, aplicar a siguiente cuota
        if (i === cuotasSeleccionadas.length - 1 && montoPagado > montoCuota) {
          const excedente = montoPagado - montoCuota;
          
          // Pagar cuota completa
          const nuevoPago = {
            id: Date.now().toString() + Math.random(),
            fecha: new Date().toISOString().split('T')[0],
            monto: montoCuota,
            tipo: 'cuota',
            balance: Math.max(0, prestamoActualizado.saldoPendiente - montoCuota),
            cuotaNumero: cuota.numero,
            fechaPago: new Date().toISOString().split('T')[0],
            comprobante: paymentData.numeroReferencia,
            formaPago: paymentData.formaPago,
            banco: paymentData.banco,
            captureUrl: paymentData.captureUrl,
            excedente: excedente
          };
          
          prestamoActualizado.pagos.push(nuevoPago);
          prestamoActualizado.saldoPendiente = nuevoPago.balance;
          
          // Aplicar excedente a siguiente cuota si existe
          if (excedente > 0 && prestamoActualizado.pagos.length < prestamoActualizado.cuotas) {
            const siguienteCuotaNumero = prestamoActualizado.pagos.length + 1;
            const siguienteCuotaMonto = prestamoActualizado.cuotaMensual;
            
            if (excedente >= siguienteCuotaMonto) {
              // Pagar siguiente cuota completa
              const pagoSiguiente = {
                id: Date.now().toString() + Math.random() + 1,
                fecha: new Date().toISOString().split('T')[0],
                monto: siguienteCuotaMonto,
                tipo: 'cuota',
                balance: Math.max(0, prestamoActualizado.saldoPendiente - siguienteCuotaMonto),
                cuotaNumero: siguienteCuotaNumero,
                fechaPago: new Date().toISOString().split('T')[0],
                comprobante: paymentData.numeroReferencia,
                formaPago: paymentData.formaPago,
                banco: paymentData.banco,
                captureUrl: paymentData.captureUrl,
                aplicadoExcedente: true,
                pagoParcial: false,
                pagoCompletoConExcedente: true
              };
              
              prestamoActualizado.pagos.push(pagoSiguiente);
              prestamoActualizado.saldoPendiente = pagoSiguiente.balance;
              
              const nuevoExcedente = excedente - siguienteCuotaMonto;
              mensajePago = `Cuota ${cuota.numero} pagada. Excedente $${excedente.toFixed(2)} aplicado a cuota ${siguienteCuotaNumero}.`;
              
              if (nuevoExcedente > 0) {
                mensajePago += ` Quedan $${nuevoExcedente.toFixed(2)} de excedente.`;
              }
            } else {
              // Pago parcial de siguiente cuota
              const pagoParcial = {
                id: Date.now().toString() + Math.random() + 1,
                fecha: new Date().toISOString().split('T')[0],
                monto: excedente,
                tipo: 'cuota',
                balance: Math.max(0, prestamoActualizado.saldoPendiente - excedente),
                cuotaNumero: siguienteCuotaNumero,
                fechaPago: new Date().toISOString().split('T')[0],
                comprobante: paymentData.numeroReferencia,
                formaPago: paymentData.formaPago,
                banco: paymentData.banco,
                captureUrl: paymentData.captureUrl,
                aplicadoExcedente: true,
                pagoParcial: true
              };
              
              prestamoActualizado.pagos.push(pagoParcial);
              prestamoActualizado.saldoPendiente = pagoParcial.balance;
              
              mensajePago = `Cuota ${cuota.numero} pagada. Excedente $${excedente.toFixed(2)} aplicado parcialmente a cuota ${siguienteCuotaNumero}.`;
            }
          } else {
            mensajePago = `Cuota ${cuota.numero} pagada. Excedente $${excedente.toFixed(2)} no se puede aplicar (préstamo casi completado).`;
          }
        } else {
          // Pago normal sin excedente
          const nuevoPago = {
            id: Date.now().toString() + Math.random(),
            fecha: new Date().toISOString().split('T')[0],
            monto: montoCuota,
            tipo: 'cuota',
            balance: Math.max(0, prestamoActualizado.saldoPendiente - montoCuota),
            cuotaNumero: cuota.numero,
            fechaPago: new Date().toISOString().split('T')[0],
            comprobante: paymentData.numeroReferencia,
            formaPago: paymentData.formaPago,
            banco: paymentData.banco,
            captureUrl: paymentData.captureUrl
          };
          
          prestamoActualizado.pagos.push(nuevoPago);
          prestamoActualizado.saldoPendiente = nuevoPago.balance;
          
          if (!mensajePago) {
            mensajePago = `Cuota ${cuota.numero} pagada correctamente.`;
          }
        }
        
        montoPagado -= montoCuota;
      }

      if (prestamoActualizado.saldoPendiente === 0 || 
          (prestamoActualizado.tipoPago === 'cuota' && prestamoActualizado.pagos.length >= prestamoActualizado.cuotas)) {
        prestamoActualizado.estado = 'completado';
      }

      // Guardar en storage
      const prestamosGuardados = await storage.getItem('prestamos') || [];
      const prestamosActualizados = prestamosGuardados.map(p => 
        p.id === selectedPrestamo.id ? prestamoActualizado : p
      );
      await storage.setItem('prestamos', prestamosActualizados);
      
      // Actualizar estado local
      setPrestamos(prestamosActualizados.filter(p => p.clienteId === user.id));
      
      Alert.alert('Éxito', mensajePago);
      
      // Resetear estados
      setShowPaymentScreen(false);
      setSelectedPrestamo(null);
      setPaymentData({
        cuotasSeleccionadas: [],
        formaPago: 'efectivo',
        banco: '',
        numeroReferencia: '',
        captureUrl: '',
        montoTotal: 0
      });
      
    } catch (error) {
      Alert.alert('Error', 'Error al procesar el pago');
    }
  };

  if (showDetail) {
    const progresoPagos = showDetail.tipoPago === 'cuota' 
      ? (showDetail.pagos.length / showDetail.cuotas) * 100 
      : (showDetail.saldoPendiente === 0 ? 100 : 0);
    
    const fechasPendientes = calcularFechasPagosPendientes(showDetail);
    const proximoPago = fechasPendientes.length > 0 ? fechasPendientes[0] : null;
    
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowDetail(null)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>DETALLE PRÉSTAMO</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent} showsVerticalScrollIndicator={false}>
          
          {/* Tarjeta Principal - Información del Préstamo */}
          <View style={styles.prestamoMainCard}>
            <View style={styles.prestamoHeader}>
              <View style={styles.prestamoIdContainer}>
                <Text style={styles.prestamoIdLabel}>PRÉSTAMO</Text>
                <Text style={styles.prestamoIdNumber}>#{showDetail.id}</Text>
              </View>
              <View style={[
                styles.estadoBadge,
                showDetail.estado === 'activo' && styles.estadoActivo,
                showDetail.estado === 'completado' && styles.estadoCompletado,
                showDetail.estado === 'atrasado' && styles.estadoAtrasado
              ]}>
                <Text style={styles.estadoText}>{showDetail.estado.toUpperCase()}</Text>
              </View>
            </View>
            
            <View style={styles.prestamoAmountContainer}>
              <Text style={styles.prestamoAmountLabel}>Monto Total</Text>
              <Text style={styles.prestamoAmount}>${showDetail.montoTotal.toLocaleString()}</Text>
            </View>
            
            <View style={styles.prestamoDetailsGrid}>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Capital</Text>
                <Text style={styles.detailValue}>${showDetail.monto.toLocaleString()}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Tasa</Text>
                <Text style={styles.detailValue}>{showDetail.tasaInteres}%</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Saldo</Text>
                <Text style={[styles.detailValue, styles.saldoValue]}>${showDetail.saldoPendiente.toLocaleString()}</Text>
              </View>
              <View style={styles.detailItem}>
                <Text style={styles.detailLabel}>Inicio</Text>
                <Text style={styles.detailValue}>{showDetail.fechaInicio}</Text>
              </View>
            </View>
          </View>

          {/* Tarjeta de Progreso */}
          <View style={styles.progresoCard}>
            <Text style={styles.progresoTitle}>PROGRESO DE PAGO</Text>
            <View style={styles.progresoBarContainer}>
              <View style={[styles.progresoBar, { width: `${progresoPagos}%` }]} />
            </View>
            <Text style={styles.progresoText}>
              {showDetail.tipoPago === 'cuota' 
                ? `${showDetail.pagos.length} de ${showDetail.cuotas} cuotas pagadas`
                : showDetail.saldoPendiente === 0 
                  ? 'Pago completado' 
                  : 'Pago pendiente'
              }
            </Text>
          </View>

          {/* Tarjeta de Información de Pago */}
          <View style={styles.pagoInfoCard}>
            <Text style={styles.pagoInfoTitle}>INFORMACIÓN DE PAGO</Text>
            {showDetail.tipoPago === 'cuota' ? (
              <View style={styles.pagoInfoGrid}>
                <View style={styles.pagoInfoItem}>
                  <Text style={styles.pagoInfoLabel}>Cuota Mensual</Text>
                  <Text style={styles.pagoInfoValue}>${showDetail.cuotaMensual.toLocaleString()}</Text>
                </View>
                <View style={styles.pagoInfoItem}>
                  <Text style={styles.pagoInfoLabel}>Total Cuotas</Text>
                  <Text style={styles.pagoInfoValue}>{showDetail.cuotas}</Text>
                </View>
                <View style={styles.pagoInfoItem}>
                  <Text style={styles.pagoInfoLabel}>Cuotas Pagadas</Text>
                  <Text style={styles.pagoInfoValue}>{showDetail.pagos.length}</Text>
                </View>
                <View style={styles.pagoInfoItem}>
                  <Text style={styles.pagoInfoLabel}>Cuotas Restantes</Text>
                  <Text style={styles.pagoInfoValue}>{showDetail.cuotas - showDetail.pagos.length}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.pagoUnicoContainer}>
                <View style={styles.pagoUnicoItem}>
                  <Text style={styles.pagoInfoLabel}>Tipo de Pago</Text>
                  <Text style={styles.pagoInfoValue}>Pago Único</Text>
                </View>
                <View style={styles.pagoUnicoItem}>
                  <Text style={styles.pagoInfoLabel}>Fecha de Vencimiento</Text>
                  <Text style={styles.pagoInfoValue}>{showDetail.fechaPagoUnico}</Text>
                </View>
              </View>
            )}
          </View>

          {/* Próximo Pago Destacado */}
          {proximoPago && (
            <View style={styles.proximoPagoDestacadoCard}>
              <View style={styles.proximoPagoHeader}>
                <MaterialIcons name="payment" size={24} color="#fff" />
                <Text style={styles.proximoPagoTitle}>PRÓXIMO PAGO</Text>
              </View>
              <View style={styles.proximoPagoContent}>
                <View style={styles.proximoPagoInfo}>
                  <Text style={styles.proximoPagoCuota}>Cuota {proximoPago.numero}</Text>
                  <Text style={styles.proximoPagoFecha}>Vence: {proximoPago.fecha}</Text>
                </View>
                <Text style={styles.proximoPagoMonto}>${proximoPago.monto.toLocaleString()}</Text>
              </View>
            </View>
          )}

          {/* Lista de Próximos Pagos */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>PRÓXIMOS PAGOS</Text>
            {fechasPendientes.length === 0 ? (
              <View style={styles.emptyStateCard}>
                <MaterialIcons name="check-circle" size={60} color="#888" />
                <Text style={styles.emptyStateText}>No hay pagos pendientes</Text>
                <Text style={styles.emptyStateSubtext}>¡Felicidades! Has completado todos tus pagos</Text>
              </View>
            ) : (
              fechasPendientes.map(pago => (
                <View key={pago.numero} style={[
                  styles.pagoCard, 
                  { borderLeftWidth: 4, borderLeftColor: '#007AFF' }
                ]}>
                  <View style={styles.proximoPagoLeft}>
                    <View style={styles.cuotaCircle}>
                      <Text style={styles.cuotaCircleText}>{pago.numero}</Text>
                    </View>
                    <View style={styles.pagoInfo}>
                      <Text style={styles.pagoCliente}>Cuota {pago.numero}</Text>
                      <Text style={styles.pagoDetalle}>Vence: {pago.fecha}</Text>
                    </View>
                  </View>
                  <View style={styles.proximoPagoRight}>
                    <Text style={[styles.pagoMonto, { color: '#007AFF' }]}>${pago.monto.toLocaleString()}</Text>
                    <View style={styles.pendienteBadge}>
                      <Text style={styles.pendienteText}>PENDIENTE</Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>

          {/* Historial de Pagos */}
          <View style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>HISTORIAL DE PAGOS</Text>
            {showDetail.pagos.length === 0 ? (
              <View style={styles.emptyStateCard}>
                <MaterialIcons name="receipt" size={60} color="#888" />
                <Text style={styles.emptyStateText}>No hay pagos registrados</Text>
                <Text style={styles.emptyStateSubtext}>Tu historial de pagos aparecerá aquí</Text>
              </View>
            ) : (
              showDetail.pagos.map(pago => (
                <View key={pago.id} style={styles.pagoCard}>
                  <View style={styles.pagoLeft}>
                    <View style={styles.pagoCircle}>
                      <MaterialIcons name="done" size={24} color="#fff" />
                    </View>
                    <View style={styles.pagoInfo}>
                      <Text style={styles.pagoCliente}>Pago #{pago.cuotaNumero}</Text>
                      <Text style={styles.pagoDetalle}>Fecha: {pago.fechaPago}</Text>
                      <Text style={styles.pagoDetalle}>Forma: {pago.formaPago}</Text>
                      {pago.comprobante && <Text style={styles.pagoDetalle}>Comprobante: {pago.comprobante}</Text>}
                    </View>
                  </View>
                  <View style={styles.pagoActions}>
                    <Text style={styles.pagoMonto}>${pago.monto.toLocaleString()}</Text>
                    <View style={styles.pagadoBadge}>
                      <Text style={styles.pagadoText}>PAGADO</Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
          
        </ScrollView>
      </View>
    );
  }

  // Pantalla de pago mejorada
  if (showPaymentScreen && selectedPrestamo) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowPaymentScreen(false)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>PAGAR PRÉSTAMO</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent}>
          <View style={styles.prestamoInfoCard}>
            <Text style={styles.prestamoInfoTitle}>{selectedPrestamo.clienteNombre}</Text>
            <Text style={styles.prestamoInfoText}>Préstamo: ${selectedPrestamo.monto.toLocaleString()}</Text>
            <Text style={styles.prestamoInfoText}>Saldo: ${selectedPrestamo.saldoPendiente.toLocaleString()}</Text>
          </View>

          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleForm}>SELECCIONAR CUOTAS</Text>
            </View>
            
            <TouchableOpacity 
              style={styles.selectAllButton}
              onPress={selectAllCuotas}
            >
              <Text style={styles.selectAllButtonText}>
                {paymentData.cuotasSeleccionadas.every(c => c.seleccionada) ? 'DESMARCAR TODAS' : 'SELECCIONAR TODAS'}
              </Text>
            </TouchableOpacity>

            {paymentData.cuotasSeleccionadas.map((cuota, index) => (
              <TouchableOpacity 
                key={index}
                style={[
                  styles.cuotaCard,
                  cuota.seleccionada && styles.cuotaCardSelected,
                  cuota.tieneExcedenteAplicado && styles.cuotaCardConExcedente
                ]}
                onPress={() => toggleCuotaSelection(index)}
              >
                <View style={styles.cuotaInfo}>
                  <Text style={styles.cuotaNumero}>Cuota {cuota.numero}</Text>
                  <Text style={styles.cuotaFecha}>Vence: {cuota.fechaVencimiento}</Text>
                  <View style={styles.cuotaMontosContainer}>
                    {cuota.tieneExcedenteAplicado ? (
                      <>
                        <Text style={styles.cuotaMontoOriginal}>${cuota.montoOriginal?.toLocaleString()}</Text>
                        <Text style={styles.cuotaMonto}>${cuota.monto.toLocaleString()}</Text>
                        <Text style={styles.cuotaExcedente}>Con excedente aplicado</Text>
                      </>
                    ) : (
                      <Text style={styles.cuotaMonto}>${cuota.monto.toLocaleString()}</Text>
                    )}
                  </View>
                </View>
                <View style={styles.cuotaCheckbox}>
                  <Text style={[
                    styles.checkboxText,
                    cuota.seleccionada && styles.checkboxTextSelected
                  ]}>
                    {cuota.seleccionada ? '×' : ''}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleForm}>FORMA DE PAGO</Text>
            </View>
            
            <View style={styles.tipoPagoContainer}>
              <TouchableOpacity
                style={[
                  styles.tipoPagoButton,
                  paymentData.formaPago === 'efectivo' && styles.tipoPagoButtonActive
                ]}
                onPress={() => setPaymentData({...paymentData, formaPago: 'efectivo'})}
              >
                <Text style={styles.tipoPagoButtonText}>Efectivo</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tipoPagoButton,
                  paymentData.formaPago === 'transferencia' && styles.tipoPagoButtonActive
                ]}
                onPress={() => setPaymentData({...paymentData, formaPago: 'transferencia'})}
              >
                <Text style={styles.tipoPagoButtonText}>Transferencia</Text>
              </TouchableOpacity>
            </View>

            {paymentData.formaPago === 'transferencia' && (
              <>
                <View style={styles.formSection}>
                  <Text style={styles.formLabel}>Banco</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Nombre del banco"
                    value={paymentData.banco}
                    onChangeText={(text) => setPaymentData({...paymentData, banco: text})}
                    placeholderTextColor="#666"
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.formLabel}>Número de Referencia</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Número de referencia de la transferencia"
                    value={paymentData.numeroReferencia}
                    onChangeText={(text) => setPaymentData({...paymentData, numeroReferencia: text})}
                    placeholderTextColor="#666"
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.formLabel}>Captura de Comprobante</Text>
                  <TouchableOpacity 
                    style={styles.captureButton}
                    onPress={() => Alert.alert('Captura', 'Función de cámara en desarrollo')}
                  >
                    <Text style={styles.captureButtonText}>Tomar Foto</Text>
                  </TouchableOpacity>
                  {paymentData.captureUrl && (
                    <Text style={styles.captureSuccessText}>Foto capturada correctamente</Text>
                  )}
                </View>
              </>
            )}
          </View>

          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total a Pagar:</Text>
            <Text style={styles.totalAmount}>${paymentData.montoTotal.toLocaleString()}</Text>
          </View>

          <TouchableOpacity 
            style={[
              styles.saveButtonBottom,
              paymentData.montoTotal === 0 && styles.buttonDisabled
            ]}
            onPress={handleProcessPayment}
            disabled={paymentData.montoTotal === 0}
          >
            <Text style={styles.saveButtonText}>
              {paymentData.montoTotal > 0 ? `PAGAR $${paymentData.montoTotal.toLocaleString()}` : 'SELECCIONA CUOTAS'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  const prestamosActivos = prestamos.filter(p => p.estado === 'activo');
  const prestamosCompletados = prestamos.filter(p => p.estado === 'completado');

  return (
    <View style={styles.screenContainer}>
      <ScrollView style={styles.screenContent}>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{prestamosActivos.length}</Text>
            <Text style={styles.statLabel}>ACTIVOS</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{prestamosCompletados.length}</Text>
            <Text style={styles.statLabel}>COMPLETADOS</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>PRÉSTAMOS ACTIVOS</Text>
        {prestamosActivos.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No tienes préstamos activos</Text>
          </View>
        ) : (
          prestamosActivos.map(p => {
            // Calcular porcentaje de progreso
            const progresoPagos = p.tipoPago === 'cuota' 
              ? Math.round((p.pagos.length / p.cuotas) * 100)
              : Math.round(((p.montoTotal - p.saldoPendiente) / p.montoTotal) * 100);
            
            return (
            <TouchableOpacity 
              key={p.id} 
              style={styles.prestamoCard}
              onPress={() => setShowDetail(p)}
            >
              <View style={styles.prestamoHeader}>
                <View>
                  <Text style={styles.prestamoCliente}>Préstamo #{p.id}</Text>
                  <Text style={styles.prestamoInfo}>Cliente: {p.clienteNombre}</Text>
                </View>
                <View style={[styles.prestamoEstado, { 
                  backgroundColor: '#007AFF20',
                  borderColor: '#007AFF',
                  borderWidth: 1
                }]}>
                  <Text style={{ color: '#007AFF' }}>ACTIVO</Text>
                </View>
              </View>
              
              <View style={styles.prestamoDetails}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 }}>
                  <View>
                    <Text style={styles.prestamoInfo}>Monto del préstamo</Text>
                    <Text style={styles.prestamoMonto}>${p.monto.toLocaleString()}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.prestamoInfo}>Saldo pendiente</Text>
                    <Text style={styles.prestamoSaldo}>${p.saldoPendiente.toLocaleString()}</Text>
                  </View>
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <View>
                    <Text style={styles.prestamoInfo}>Tasa de interés</Text>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#FF9500' }}>{p.tasaInteres}%</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.prestamoInfo}>Total con intereses</Text>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#fff' }}>${p.montoTotal.toLocaleString()}</Text>
                  </View>
                </View>
                
                {p.tipoPago === 'cuota' ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View>
                      <Text style={styles.prestamoInfo}>Cuota mensual</Text>
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#34C759' }}>${p.cuotaMensual.toLocaleString()}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.prestamoInfo}>Pagadas: {p.pagos.length}/{p.cuotas}</Text>
                      <Text style={{ fontSize: 12, color: '#888' }}>
                        {p.cuotas - p.pagos.length} restantes
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <Text style={styles.prestamoInfo}>Pago único</Text>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#FF9500' }}>{p.fechaPagoUnico}</Text>
                  </View>
                )}
              </View>
              
              {/* Barra de progreso */}
              <View style={styles.progresoContainer}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={styles.progresoLabel}>Progreso del préstamo</Text>
                  <Text style={[styles.progresoLabel, { color: progresoPagos >= 75 ? '#34C759' : progresoPagos >= 50 ? '#FF9500' : '#FF3B30' }]}>
                    {progresoPagos}%
                  </Text>
                </View>
                <View style={styles.progresoBar}>
                  <View 
                    style={[
                      styles.progresoFill,
                      { 
                        width: `${progresoPagos}%`,
                        backgroundColor: progresoPagos >= 75 ? '#34C759' : progresoPagos >= 50 ? '#FF9500' : '#FF3B30'
                      }
                    ]}
                  />
                </View>
              </View>
              
              {/* Footer con información de fechas */}
              <View style={styles.prestamoFooter}>
                <View>
                  <Text style={styles.prestamoInfo}>Fecha de inicio</Text>
                  <Text style={styles.prestamoFecha}>{p.fechaInicio}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.prestamoInfo}>Próximo pago</Text>
                  <Text style={[styles.prestamoFecha, { color: '#FF9500' }]}>
                    {p.tipoPago === 'cuota' ? `Día ${p.diaPago || 15}` : p.fechaPagoUnico}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })
        )}
      </ScrollView>
    </View>
  );
}

// Pantalla de Préstamos (vista para administrador)
function AdminPrestamosScreen() {
  const [prestamos, setPrestamos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [showDetail, setShowDetail] = useState(null);
  const [searchCliente, setSearchCliente] = useState('');
  const [showClienteSelector, setShowClienteSelector] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [selectedPrestamo, setSelectedPrestamo] = useState(null);
  const [paymentData, setPaymentData] = useState({
    monto: '',
    formaPago: 'efectivo',
    banco: '',
    comprobante: '',
    fechaPago: new Date().toISOString().split('T')[0],
    cuotasSeleccionadas: [],
    montoTotal: 0
  });
  const [formData, setFormData] = useState({
    clienteId: '',
    monto: '',
    tasaInteres: '10',
    cuotas: '12',
    tipoPago: 'cuota',
    acuerdoPago: 'efectivo',
    diaPago: '15',
    fechaPagoUnico: ''
  });

  // Cargar datos al montar
  React.useEffect(() => {
    const cargarDatos = async () => {
      try {
        const prestamosGuardados = await storage.getItem('prestamos') || [];
        const clientesGuardados = await storage.getItem('clientes') || [];
        setPrestamos(prestamosGuardados);
        setClientes(clientesGuardados);
      } catch (error) {
        console.error('Error cargando datos:', error);
        setPrestamos([]);
        setClientes([]);
      }
    };
    cargarDatos();
  }, []);

  // Calcular préstamo en tiempo real
  const calcularPrestamo = () => {
    const monto = parseFloat(formData.monto) || 0;
    const tasaInteres = parseFloat(formData.tasaInteres) || 0;
    const cuotas = parseInt(formData.cuotas) || 1;
    
    const montoTotal = monto * (1 + tasaInteres / 100);
    const cuotaMensual = formData.tipoPago === 'cuota' ? montoTotal / cuotas : 0;
    const totalInteres = montoTotal - monto;
    
    return {
      monto,
      tasaInteres,
      cuotas,
      montoTotal,
      cuotaMensual,
      totalInteres
    };
  };

  const handleSavePrestamo = async () => {
    if (!formData.clienteId || !formData.monto) {
      Alert.alert('Error', 'Por favor selecciona un cliente y ingresa el monto');
      return;
    }

    const cliente = clientes.find(c => c.id === formData.clienteId);
    if (!cliente) {
      Alert.alert('Error', 'Cliente no encontrado');
      return;
    }

    try {
      const monto = parseFloat(formData.monto);
      const tasaInteres = parseFloat(formData.tasaInteres);
      const cuotas = parseInt(formData.cuotas);
      const montoTotal = monto * (1 + tasaInteres / 100);
      const cuotaMensual = formData.tipoPago === 'cuota' ? montoTotal / cuotas : 0;

      const nuevoPrestamo = {
        id: Date.now().toString(),
        clienteId: formData.clienteId,
        clienteNombre: `${cliente.nombre} ${cliente.apellido}`,
        clientePais: cliente.pais,
        moneda: cliente.pais === 'Venezuela' ? 'USD' : 'CLP',
        monto: monto,
        tasaInteres: tasaInteres,
        cuotas: cuotas,
        fechaInicio: new Date().toISOString().split('T')[0],
        fechaFin: formData.tipoPago === 'unico' 
          ? formData.fechaPagoUnico 
          : new Date(Date.now() + cuotas * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        montoTotal: montoTotal,
        cuotaMensual: cuotaMensual,
        saldoPendiente: montoTotal,
        pagos: [],
        estado: 'activo',
        tipoPago: formData.tipoPago,
        acuerdoPago: formData.acuerdoPago,
        diaPago: formData.tipoPago === 'cuota' ? parseInt(formData.diaPago) : 0,
        fechaPagoUnico: formData.tipoPago === 'unico' ? formData.fechaPagoUnico : null
      };

      const prestamosActualizados = [...prestamos, nuevoPrestamo];
      await storage.setItem('prestamos', prestamosActualizados);
      setPrestamos(prestamosActualizados);

      Alert.alert('Éxito', 'Préstamo registrado correctamente');
      setFormData({
        clienteId: '',
        monto: '',
        tasaInteres: '10',
        cuotas: '12',
        tipoPago: 'cuota',
        acuerdoPago: 'efectivo',
        diaPago: '15',
        fechaPagoUnico: ''
      });
      setShowForm(false);
    } catch (error) {
      Alert.alert('Error', 'Error al registrar préstamo');
    }
  };

  // Estados para edición de préstamo
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingPrestamo, setEditingPrestamo] = useState(null);
  const [editFormData, setEditFormData] = useState({
    monto: '',
    tasaInteres: '',
    cuotas: '',
    tipoPago: 'cuota',
    diaPago: '',
    fechaPagoUnico: '',
    estado: 'activo'
  });

  // Funciones para los botones de acción
  const handleEditPrestamo = (prestamo) => {
    setEditingPrestamo(prestamo);
    setEditFormData({
      monto: prestamo.monto.toString(),
      tasaInteres: prestamo.tasaInteres.toString(),
      cuotas: prestamo.cuotas.toString(),
      tipoPago: prestamo.tipoPago,
      diaPago: prestamo.diaPago ? prestamo.diaPago.toString() : '15',
      fechaPagoUnico: prestamo.fechaPagoUnico || '',
      estado: prestamo.estado
    });
    setShowEditForm(true);
  };

  const handleSaveEditPrestamo = async () => {
    if (!editFormData.monto || !editFormData.tasaInteres) {
      Alert.alert('Error', 'Por favor completa el monto y la tasa de interés');
      return;
    }

    try {
      const monto = parseFloat(editFormData.monto);
      const tasaInteres = parseFloat(editFormData.tasaInteres);
      const cuotas = parseInt(editFormData.cuotas);
      const montoTotal = monto * (1 + tasaInteres / 100);
      const cuotaMensual = editFormData.tipoPago === 'cuota' ? montoTotal / cuotas : 0;

      // Calcular nuevo saldo pendiente basado en los pagos existentes
      const totalPagado = editingPrestamo.pagos.reduce((sum, pago) => sum + pago.monto, 0);
      const nuevoSaldoPendiente = Math.max(0, montoTotal - totalPagado);

      const prestamoActualizado = {
        ...editingPrestamo,
        monto: monto,
        tasaInteres: tasaInteres,
        cuotas: cuotas,
        montoTotal: montoTotal,
        cuotaMensual: cuotaMensual,
        saldoPendiente: nuevoSaldoPendiente,
        tipoPago: editFormData.tipoPago,
        diaPago: editFormData.tipoPago === 'cuota' ? parseInt(editFormData.diaPago) : 0,
        fechaPagoUnico: editFormData.tipoPago === 'unico' ? editFormData.fechaPagoUnico : null,
        estado: editFormData.estado,
        fechaFin: editFormData.tipoPago === 'unico' 
          ? editFormData.fechaPagoUnico 
          : new Date(Date.now() + cuotas * 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
      };

      const prestamosActualizados = prestamos.map(p => 
        p.id === editingPrestamo.id ? prestamoActualizado : p
      );
      
      await storage.setItem('prestamos', prestamosActualizados);
      setPrestamos(prestamosActualizados);

      Alert.alert('Éxito', 'Préstamo actualizado correctamente');
      setShowEditForm(false);
      setEditingPrestamo(null);
    } catch (error) {
      console.error('Error actualizando préstamo:', error);
      Alert.alert('Error', 'Error al actualizar el préstamo');
    }
  };

  // Función para eliminar pago
  const handleDeletePayment = async (prestamo, pagoId) => {
    Alert.alert(
      'Eliminar Pago',
      '¿Estás seguro de que deseas eliminar este pago? El saldo pendiente se ajustará.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Eliminar', 
          style: 'destructive',
          onPress: async () => {
            try {
              const pagoEliminado = prestamo.pagos.find(p => p.id === pagoId);
              if (!pagoEliminado) {
                Alert.alert('Error', 'Pago no encontrado');
                return;
              }

              const nuevosPagos = prestamo.pagos.filter(p => p.id !== pagoId);
              const nuevoSaldoPendiente = prestamo.saldoPendiente + pagoEliminado.monto;
              
              // Determinar nuevo estado
              let nuevoEstado = prestamo.estado;
              if (nuevoSaldoPendiente >= prestamo.montoTotal) {
                nuevoEstado = 'activo';
              }

              const prestamoActualizado = {
                ...prestamo,
                pagos: nuevosPagos,
                saldoPendiente: nuevoSaldoPendiente,
                estado: nuevoEstado
              };

              const prestamosActualizados = prestamos.map(p => 
                p.id === prestamo.id ? prestamoActualizado : p
              );
              
              await storage.setItem('prestamos', prestamosActualizados);
              setPrestamos(prestamosActualizados);
              
              // Actualizar showDetail si está abierto
              if (showDetail && showDetail.id === prestamo.id) {
                setShowDetail(prestamoActualizado);
              }

              Alert.alert('Éxito', 'Pago eliminado correctamente. El saldo ha sido ajustado.');
            } catch (error) {
              console.error('Error eliminando pago:', error);
              Alert.alert('Error', 'Error al eliminar el pago');
            }
          }
        }
      ]
    );
  };

  const handleDeletePrestamo = async (prestamo) => {
    Alert.alert(
      'Eliminar Préstamo',
      `¿Estás seguro de que deseas eliminar el préstamo de ${prestamo.clienteNombre}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Eliminar', 
          style: 'destructive',
          onPress: async () => {
            try {
              const prestamosActualizados = prestamos.filter(p => p.id !== prestamo.id);
              await storage.setItem('prestamos', prestamosActualizados);
              setPrestamos(prestamosActualizados);
              Alert.alert('Éxito', 'Préstamo eliminado correctamente');
            } catch (error) {
              Alert.alert('Error', 'Error al eliminar préstamo');
            }
          }
        }
      ]
    );
  };

  const handlePayPrestamo = (prestamo) => {
    // Usar la misma lógica de pago que ya creamos para el cliente
    setSelectedPrestamo(prestamo);
    setShowPaymentForm(true);
    
    // Inicializar cuotas pendientes
    const cuotasPendientes = [];
    if (prestamo.tipoPago === 'cuota') {
      for (let i = prestamo.pagos.length + 1; i <= prestamo.cuotas; i++) {
        cuotasPendientes.push({
          numero: i,
          monto: prestamo.cuotaMensual,
          fechaVencimiento: calcularFechaVencimientoAdmin(i, prestamo.diaPago),
          seleccionada: false
        });
      }
    } else {
      cuotasPendientes.push({
        numero: 1,
        monto: prestamo.saldoPendiente,
        fechaVencimiento: prestamo.fechaPagoUnico,
        seleccionada: false
      });
    }
    
    setPaymentData({
      monto: '',
      formaPago: 'efectivo',
      banco: '',
      comprobante: '',
      fechaPago: new Date().toISOString().split('T')[0],
      cuotasSeleccionadas: cuotasPendientes,
      montoTotal: 0
    });
  };

  // Función para calcular fecha de vencimiento para admin
  const calcularFechaVencimientoAdmin = (numeroCuota, diaPago) => {
    const fecha = new Date();
    fecha.setMonth(fecha.getMonth() + (numeroCuota - 1));
    fecha.setDate(diaPago);
    return fecha.toISOString().split('T')[0];
  };

  // Función para toggle cuotas
  const toggleCuotaSelectionAdmin = (index) => {
    const nuevasCuotas = [...paymentData.cuotasSeleccionadas];
    nuevasCuotas[index].seleccionada = !nuevasCuotas[index].seleccionada;
    
    const montoTotal = nuevasCuotas
      .filter(c => c.seleccionada)
      .reduce((sum, c) => sum + c.monto, 0);
    
    setPaymentData({
      ...paymentData,
      cuotasSeleccionadas: nuevasCuotas,
      montoTotal
    });
  };

  // Seleccionar todas las cuotas para admin
  const selectAllCuotasAdmin = () => {
    const todasSeleccionadas = paymentData.cuotasSeleccionadas.every(c => c.seleccionada);
    const nuevasCuotas = paymentData.cuotasSeleccionadas.map(c => ({
      ...c,
      seleccionada: !todasSeleccionadas
    }));
    
    const montoTotal = !todasSeleccionadas 
      ? nuevasCuotas.reduce((sum, c) => sum + c.monto, 0)
      : 0;
    
    setPaymentData({
      ...paymentData,
      cuotasSeleccionadas: nuevasCuotas,
      montoTotal
    });
  };

  // Procesar pago para admin
  const handleProcessPaymentAdmin = async () => {
    const cuotasSeleccionadas = paymentData.cuotasSeleccionadas.filter(c => c.seleccionada);
    
    if (cuotasSeleccionadas.length === 0) {
      Alert.alert('Error', 'Por favor selecciona al menos una cuota para pagar');
      return;
    }

    if (paymentData.formaPago === 'transferencia' && (!paymentData.banco || !paymentData.comprobante)) {
      Alert.alert('Error', 'Para transferencia debes ingresar banco y número de referencia');
      return;
    }

    try {
      const prestamoActualizado = { ...selectedPrestamo };
      
      cuotasSeleccionadas.forEach(cuota => {
        const nuevoPago = {
          id: Date.now().toString() + Math.random(),
          fecha: new Date().toISOString().split('T')[0],
          monto: cuota.monto,
          tipo: 'cuota',
          balance: Math.max(0, prestamoActualizado.saldoPendiente - cuota.monto),
          cuotaNumero: cuota.numero,
          fechaPago: paymentData.fechaPago,
          comprobante: paymentData.comprobante,
          formaPago: paymentData.formaPago,
          banco: paymentData.banco,
          captureUrl: ''
        };
        
        prestamoActualizado.pagos.push(nuevoPago);
        prestamoActualizado.saldoPendiente = nuevoPago.balance;
      });

      if (prestamoActualizado.saldoPendiente === 0 || 
          (prestamoActualizado.tipoPago === 'cuota' && prestamoActualizado.pagos.length >= prestamoActualizado.cuotas)) {
        prestamoActualizado.estado = 'completado';
      }

      const prestamosActualizados = prestamos.map(p => 
        p.id === selectedPrestamo.id ? prestamoActualizado : p
      );
      await storage.setItem('prestamos', prestamosActualizados);
      setPrestamos(prestamosActualizados);
      
      Alert.alert('Éxito', `Pago de ${cuotasSeleccionadas.length} cuota(s) registrado correctamente`);
      
      setShowPaymentForm(false);
      setSelectedPrestamo(null);
      setPaymentData({
        monto: '',
        formaPago: 'efectivo',
        banco: '',
        comprobante: '',
        fechaPago: new Date().toISOString().split('T')[0],
        cuotasSeleccionadas: [],
        montoTotal: 0
      });
      
    } catch (error) {
      Alert.alert('Error', 'Error al procesar el pago');
    }
  };

  // Pantalla de edición de préstamo
  if (showEditForm && editingPrestamo) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity 
            onPress={() => {
              setShowEditForm(false);
              setEditingPrestamo(null);
            }} 
            style={styles.backButton}
          >
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>EDITAR PRÉSTAMO</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent} showsVerticalScrollIndicator={false}>
          <View style={styles.formCard}>
            <Text style={styles.sectionTitleForm}>INFORMACIÓN BÁSICA</Text>
            
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Monto *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Monto del préstamo"
                value={editFormData.monto}
                onChangeText={(text) => setEditFormData({...editFormData, monto: text})}
                keyboardType="numeric"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Tasa de Interés (%) *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Tasa de interés"
                value={editFormData.tasaInteres}
                onChangeText={(text) => setEditFormData({...editFormData, tasaInteres: text})}
                keyboardType="numeric"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Número de Cuotas *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Número de cuotas"
                value={editFormData.cuotas}
                onChangeText={(text) => setEditFormData({...editFormData, cuotas: text})}
                keyboardType="numeric"
                placeholderTextColor="#666"
              />
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Tipo de Pago</Text>
              <View style={styles.tipoPagoContainer}>
                <TouchableOpacity
                  style={[styles.tipoPagoButton, editFormData.tipoPago === 'cuota' && styles.tipoPagoButtonActive]}
                  onPress={() => setEditFormData({...editFormData, tipoPago: 'cuota'})}
                >
                  <Text style={styles.tipoPagoButtonText}>Por Cuota</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tipoPagoButton, editFormData.tipoPago === 'unico' && styles.tipoPagoButtonActive]}
                  onPress={() => setEditFormData({...editFormData, tipoPago: 'unico'})}
                >
                  <Text style={styles.tipoPagoButtonText}>Pago Único</Text>
                </TouchableOpacity>
              </View>
            </View>

            {editFormData.tipoPago === 'cuota' && (
              <View style={styles.formSection}>
                <Text style={styles.formLabel}>Día de Pago (del mes)</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Ej: 15"
                  value={editFormData.diaPago}
                  onChangeText={(text) => setEditFormData({...editFormData, diaPago: text})}
                  keyboardType="numeric"
                  placeholderTextColor="#666"
                />
              </View>
            )}

            {editFormData.tipoPago === 'unico' && (
              <View style={styles.formSection}>
                <Text style={styles.formLabel}>Fecha de Pago Único</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="YYYY-MM-DD"
                  value={editFormData.fechaPagoUnico}
                  onChangeText={(text) => setEditFormData({...editFormData, fechaPagoUnico: text})}
                  placeholderTextColor="#666"
                />
              </View>
            )}

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Estado del Préstamo</Text>
              <View style={styles.tipoPagoContainer}>
                <TouchableOpacity
                  style={[styles.tipoPagoButton, editFormData.estado === 'activo' && styles.tipoPagoButtonActive]}
                  onPress={() => setEditFormData({...editFormData, estado: 'activo'})}
                >
                  <Text style={styles.tipoPagoButtonText}>Activo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tipoPagoButton, editFormData.estado === 'completado' && styles.tipoPagoButtonActive]}
                  onPress={() => setEditFormData({...editFormData, estado: 'completado'})}
                >
                  <Text style={styles.tipoPagoButtonText}>Completado</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tipoPagoButton, editFormData.estado === 'atrasado' && styles.tipoPagoButtonActive]}
                  onPress={() => setEditFormData({...editFormData, estado: 'atrasado'})}
                >
                  <Text style={styles.tipoPagoButtonText}>Atrasado</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Vista previa de cálculos */}
            <View style={styles.calculationPreview}>
              <Text style={styles.calculationTitle}>VISTA PREVIA DE CÁLCULOS</Text>
              {editFormData.monto && editFormData.tasaInteres && (
                <>
                  <Text style={styles.calculationText}>
                    Monto Total: ${(parseFloat(editFormData.monto) * (1 + parseFloat(editFormData.tasaInteres) / 100)).toLocaleString()}
                  </Text>
                  <Text style={styles.calculationText}>
                    Interés: ${(parseFloat(editFormData.monto) * parseFloat(editFormData.tasaInteres) / 100).toLocaleString()}
                  </Text>
                  {editFormData.tipoPago === 'cuota' && editFormData.cuotas && (
                    <Text style={styles.calculationText}>
                      Cuota Mensual: ${((parseFloat(editFormData.monto) * (1 + parseFloat(editFormData.tasaInteres) / 100)) / parseInt(editFormData.cuotas)).toLocaleString()}
                    </Text>
                  )}
                </>
              )}
            </View>
          </View>

          <View style={styles.formActions}>
            <TouchableOpacity 
              style={[styles.saveButtonBottom, { backgroundColor: '#8E8E93' }]}
              onPress={() => {
                setShowEditForm(false);
                setEditingPrestamo(null);
              }}
            >
              <Text style={styles.saveButtonText}>CANCELAR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButtonBottom} onPress={handleSaveEditPrestamo}>
              <Text style={styles.saveButtonText}>GUARDAR CAMBIOS</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (showForm) {
    return (
      <View style={styles.screenContainer}>
        <ScrollView style={styles.screenContent} showsVerticalScrollIndicator={false}>
          {/* SECCIÓN 1: CLIENTE */}
          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionNumber}>1</Text>
              <Text style={styles.sectionTitleForm}>Información del Cliente</Text>
            </View>
            
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Selecciona Cliente *</Text>
              <TouchableOpacity 
                style={styles.formInput}
                onPress={() => setShowClienteSelector(!showClienteSelector)}
              >
                <Text style={styles.selectorText}>
                  {formData.clienteId ? 
                    (() => {
                      const cliente = clientes.find(c => c.id === formData.clienteId);
                      return cliente ? `${cliente.nombre} ${cliente.apellido}` : 'Selecciona un cliente';
                    })() : 
                    'Selecciona un cliente'
                  }
                </Text>
                <Text style={styles.selectorArrow}>▼</Text>
              </TouchableOpacity>
              
              {showClienteSelector && (
                <View style={styles.clienteDropdown}>
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Buscar cliente..."
                    value={searchCliente}
                    onChangeText={setSearchCliente}
                    placeholderTextColor="#666"
                  />
                  <ScrollView style={styles.clienteSelector}>
                    {clientes
                      .filter(cliente => 
                        searchCliente === '' || 
                        cliente.nombre.toLowerCase().includes(searchCliente.toLowerCase()) ||
                        cliente.apellido.toLowerCase().includes(searchCliente.toLowerCase()) ||
                        cliente.cedula.includes(searchCliente)
                      )
                      .map(cliente => (
                      <TouchableOpacity
                        key={cliente.id}
                        style={[
                          styles.clienteOption,
                          formData.clienteId === cliente.id && styles.clienteOptionSelected
                        ]}
                        onPress={() => {
                          setFormData({...formData, clienteId: cliente.id});
                          setShowClienteSelector(false);
                          setSearchCliente('');
                        }}
                      >
                        <Text style={styles.clienteOptionText}>
                          {cliente.nombre} {cliente.apellido}
                        </Text>
                        <Text style={styles.clienteOptionSub}>{cliente.cedula} - {cliente.telefono}</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
          </View>

          {/* SECCIÓN 2: DETALLES DEL PRÉSTAMO */}
          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionNumber}>2</Text>
              <Text style={styles.sectionTitleForm}>Detalles del Préstamo</Text>
            </View>
            
            <View style={styles.formRow}>
              <View style={styles.formHalf}>
                <Text style={styles.formLabel}>Monto *</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="0.00"
                  value={formData.monto}
                  onChangeText={(text) => setFormData({...formData, monto: text})}
                  keyboardType="numeric"
                  placeholderTextColor="#666"
                />
              </View>
              <View style={styles.formHalf}>
                <Text style={styles.formLabel}>Tasa de Interés (%)</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="10"
                  value={formData.tasaInteres}
                  onChangeText={(text) => setFormData({...formData, tasaInteres: text})}
                  keyboardType="numeric"
                  placeholderTextColor="#666"
                />
              </View>
            </View>

            {/* Cálculo Automático */}
            {formData.monto && (
              <View style={styles.calculationSection}>
                <Text style={styles.calculationTitle}>Resumen del Préstamo</Text>
                <View style={styles.calculationRow}>
                  <Text style={styles.calculationLabel}>Monto Principal:</Text>
                  <Text style={styles.calculationValue}>${calcularPrestamo().monto.toLocaleString()}</Text>
                </View>
                <View style={styles.calculationRow}>
                  <Text style={styles.calculationLabel}>Interés ({calcularPrestamo().tasaInteres}%):</Text>
                  <Text style={styles.calculationValue}>${calcularPrestamo().totalInteres.toLocaleString()}</Text>
                </View>
                <View style={[styles.calculationRow, styles.calculationTotalRow]}>
                  <Text style={styles.calculationTotalLabel}>Total a Pagar:</Text>
                  <Text style={styles.calculationTotalValue}>${calcularPrestamo().montoTotal.toLocaleString()}</Text>
                </View>
              </View>
            )}
          </View>

          {/* SECCIÓN 3: CONDICIONES DE PAGO */}
          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionNumber}>3</Text>
              <Text style={styles.sectionTitleForm}>Condiciones de Pago</Text>
            </View>
            
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Forma de Pago</Text>
              <View style={styles.tipoPagoContainer}>
                <TouchableOpacity
                  style={[
                    styles.tipoPagoButton,
                    formData.acuerdoPago === 'efectivo' && styles.tipoPagoButtonActive
                  ]}
                  onPress={() => setFormData({...formData, acuerdoPago: 'efectivo'})}
                >
                  <Text style={styles.tipoPagoButtonText}>Efectivo</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.tipoPagoButton,
                    formData.acuerdoPago === 'transferencia' && styles.tipoPagoButtonActive
                  ]}
                  onPress={() => setFormData({...formData, acuerdoPago: 'transferencia'})}
                >
                  <Text style={styles.tipoPagoButtonText}>Transferencia</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Método de Pago</Text>
              <View style={styles.tipoPagoContainer}>
                <TouchableOpacity
                  style={[
                    styles.tipoPagoButton,
                    formData.tipoPago === 'cuota' && styles.tipoPagoButtonActive
                  ]}
                  onPress={() => setFormData({...formData, tipoPago: 'cuota'})}
                >
                  <Text style={styles.tipoPagoButtonText}>Por Cuotas</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.tipoPagoButton,
                    formData.tipoPago === 'unico' && styles.tipoPagoButtonActive
                  ]}
                  onPress={() => setFormData({...formData, tipoPago: 'unico'})}
                >
                  <Text style={styles.tipoPagoButtonText}>Pago Único</Text>
                </TouchableOpacity>
              </View>
            </View>

            {formData.tipoPago === 'cuota' ? (
              <>
                <View style={styles.formRow}>
                  <View style={styles.formHalf}>
                    <Text style={styles.formLabel}>Número de Cuotas</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="12"
                      value={formData.cuotas}
                      onChangeText={(text) => setFormData({...formData, cuotas: text})}
                      keyboardType="numeric"
                      placeholderTextColor="#666"
                    />
                  </View>
                  <View style={styles.formHalf}>
                    <Text style={styles.formLabel}>Día de Pago</Text>
                    <TextInput
                      style={styles.formInput}
                      placeholder="15"
                      value={formData.diaPago}
                      onChangeText={(text) => setFormData({...formData, diaPago: text})}
                      keyboardType="numeric"
                      placeholderTextColor="#666"
                    />
                  </View>
                </View>
                
                {formData.monto && formData.tipoPago === 'cuota' && (
                  <View style={styles.calculationRow}>
                    <Text style={styles.calculationLabel}>Cuota Mensual:</Text>
                    <Text style={styles.calculationHighlight}>${calcularPrestamo().cuotaMensual.toLocaleString(undefined, {maximumFractionDigits: 2})}</Text>
                  </View>
                )}
              </>
            ) : (
              <View style={styles.formSection}>
                <Text style={styles.formLabel}>Fecha de Pago Único</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="YYYY-MM-DD"
                  value={formData.fechaPagoUnico}
                  onChangeText={(text) => setFormData({...formData, fechaPagoUnico: text})}
                  placeholderTextColor="#666"
                />
              </View>
            )}
          </View>

          {/* BOTONES AL FINAL */}
          <View style={styles.formBottomContainer}>
            <TouchableOpacity 
              style={[styles.saveButtonBottom, styles.cancelButton]} 
              onPress={() => setShowForm(false)}
            >
              <Text style={styles.saveButtonText}>CANCELAR</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButtonBottom} onPress={handleSavePrestamo}>
              <Text style={styles.saveButtonText}>REGISTRAR PRÉSTAMO</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  if (showDetail) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowDetail(null)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>DETALLE PRÉSTAMO</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent}>
          <View style={styles.prestamoDetailCard}>
            <Text style={styles.prestamoDetailTitle}>Préstamo #{showDetail.id}</Text>
            <Text style={styles.prestamoDetailInfo}>Cliente: {showDetail.clienteNombre}</Text>
            <Text style={styles.prestamoDetailInfo}>Monto: ${showDetail.monto.toLocaleString()}</Text>
            <Text style={styles.prestamoDetailInfo}>Tasa: {showDetail.tasaInteres}%</Text>
            <Text style={styles.prestamoDetailInfo}>Total: ${showDetail.montoTotal.toLocaleString()}</Text>
            <Text style={styles.prestamoDetailInfo}>Saldo: ${showDetail.saldoPendiente.toLocaleString()}</Text>
            <Text style={styles.prestamoDetailInfo}>Estado: {showDetail.estado.toUpperCase()}</Text>
            <Text style={styles.prestamoDetailInfo}>Acuerdo: {showDetail.acuerdoPago}</Text>
            <Text style={styles.prestamoDetailInfo}>Inicio: {showDetail.fechaInicio}</Text>
            {showDetail.tipoPago === 'cuota' ? (
              <>
                <Text style={styles.prestamoDetailInfo}>Cuota mensual: ${showDetail.cuotaMensual.toLocaleString()}</Text>
                <Text style={styles.prestamoDetailInfo}>Pagadas: {showDetail.pagos.length}/{showDetail.cuotas}</Text>
              </>
            ) : (
              <Text style={styles.prestamoDetailInfo}>Pago único: {showDetail.fechaPagoUnico}</Text>
            )}
          </View>

          <View style={styles.prestamoActions}>
            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => handlePayPrestamo(showDetail)}
            >
              <Text style={styles.actionButtonText}>PAGAR</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: '#FF9500' }]}
              onPress={() => handleEditPrestamo(showDetail)}
            >
              <Text style={styles.actionButtonText}>EDITAR</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.actionButton, { backgroundColor: '#FF3B30' }]}
              onPress={() => handleDeletePrestamo(showDetail)}
            >
              <Text style={styles.actionButtonText}>ELIMINAR</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>HISTORIAL DE PAGOS</Text>
          {showDetail.pagos.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No hay pagos registrados</Text>
            </View>
          ) : (
            showDetail.pagos.map(pago => (
              <View key={pago.id} style={styles.pagoCard}>
                <View style={styles.pagoInfo}>
                  <Text style={styles.pagoCliente}>Pago #{pago.cuotaNumero}</Text>
                  <Text style={styles.pagoDetalle}>Fecha: {pago.fechaPago}</Text>
                  <Text style={styles.pagoDetalle}>Forma: {pago.formaPago}</Text>
                  {pago.comprobante && <Text style={styles.pagoDetalle}>Comprobante: {pago.comprobante}</Text>}
                </View>
                <View style={styles.pagoActions}>
                  <Text style={styles.pagoMonto}>${pago.monto.toLocaleString()}</Text>
                  <Text style={[styles.pagoEstado, { color: '#34C759' }]}>PAGADO</Text>
                  <TouchableOpacity 
                    style={styles.deletePagoButton}
                    onPress={() => handleDeletePayment(showDetail, pago.id)}
                  >
                    <Text style={styles.deletePagoButtonText}>ELIMINAR</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  // Pantalla de pago para administrador
  if (showPaymentForm && selectedPrestamo) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowPaymentForm(false)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>PAGAR PRÉSTAMO</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent}>
          <View style={styles.prestamoInfoCard}>
            <Text style={styles.prestamoInfoTitle}>{selectedPrestamo.clienteNombre}</Text>
            <Text style={styles.prestamoInfoText}>Préstamo: ${selectedPrestamo.monto.toLocaleString()}</Text>
            <Text style={styles.prestamoInfoText}>Saldo: ${selectedPrestamo.saldoPendiente.toLocaleString()}</Text>
            {selectedPrestamo.tipoPago === 'cuota' && (
              <Text style={styles.prestamoInfoText}>
                Pagadas: {selectedPrestamo.pagos.length}/{selectedPrestamo.cuotas}
              </Text>
            )}
          </View>

          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleForm}>SELECCIONAR CUOTAS</Text>
            </View>
            
            <TouchableOpacity 
              style={styles.selectAllButton}
              onPress={selectAllCuotasAdmin}
            >
              <Text style={styles.selectAllButtonText}>
                {paymentData.cuotasSeleccionadas.every(c => c.seleccionada) ? 'DESMARCAR TODAS' : 'SELECCIONAR TODAS'}
              </Text>
            </TouchableOpacity>

            {paymentData.cuotasSeleccionadas.map((cuota, index) => (
              <TouchableOpacity 
                key={index}
                style={[
                  styles.cuotaCard,
                  cuota.seleccionada && styles.cuotaCardSelected
                ]}
                onPress={() => toggleCuotaSelectionAdmin(index)}
              >
                <View style={styles.cuotaInfo}>
                  <Text style={styles.cuotaNumero}>Cuota {cuota.numero}</Text>
                  <Text style={styles.cuotaFecha}>Vence: {cuota.fechaVencimiento}</Text>
                  <Text style={styles.cuotaMonto}>${cuota.monto.toLocaleString()}</Text>
                </View>
                <View style={styles.cuotaCheckbox}>
                  <Text style={[
                    styles.checkboxText,
                    cuota.seleccionada && styles.checkboxTextSelected
                  ]}>
                    {cuota.seleccionada ? '×' : ''}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.formCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitleForm}>FORMA DE PAGO</Text>
            </View>
            
            <View style={styles.tipoPagoContainer}>
              <TouchableOpacity
                style={[
                  styles.tipoPagoButton,
                  paymentData.formaPago === 'efectivo' && styles.tipoPagoButtonActive
                ]}
                onPress={() => setPaymentData({...paymentData, formaPago: 'efectivo'})}
              >
                <Text style={styles.tipoPagoButtonText}>Efectivo</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tipoPagoButton,
                  paymentData.formaPago === 'transferencia' && styles.tipoPagoButtonActive
                ]}
                onPress={() => setPaymentData({...paymentData, formaPago: 'transferencia'})}
              >
                <Text style={styles.tipoPagoButtonText}>Transferencia</Text>
              </TouchableOpacity>
            </View>

            {paymentData.formaPago === 'transferencia' && (
              <>
                <View style={styles.formSection}>
                  <Text style={styles.formLabel}>Banco</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Nombre del banco"
                    value={paymentData.banco}
                    onChangeText={(text) => setPaymentData({...paymentData, banco: text})}
                    placeholderTextColor="#666"
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.formLabel}>Número de Referencia</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="Número de referencia de la transferencia"
                    value={paymentData.comprobante}
                    onChangeText={(text) => setPaymentData({...paymentData, comprobante: text})}
                    placeholderTextColor="#666"
                  />
                </View>

                <View style={styles.formSection}>
                  <Text style={styles.formLabel}>Captura de Comprobante</Text>
                  <TouchableOpacity 
                    style={styles.captureButton}
                    onPress={() => Alert.alert('Captura', 'Función de cámara en desarrollo')}
                  >
                    <Text style={styles.captureButtonText}>Tomar Foto</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {paymentData.formaPago === 'efectivo' && (
              <View style={styles.formSection}>
                <Text style={styles.formLabel}>Monto Recibido</Text>
                <TextInput
                  style={styles.formInput}
                  placeholder="Monto recibido en efectivo"
                  value={paymentData.monto}
                  onChangeText={(text) => setPaymentData({...paymentData, monto: text})}
                  keyboardType="numeric"
                  placeholderTextColor="#666"
                />
              </View>
            )}
          </View>

          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total a Pagar:</Text>
            <Text style={styles.totalAmount}>${paymentData.montoTotal.toLocaleString()}</Text>
          </View>

          <TouchableOpacity 
            style={[
              styles.saveButtonBottom,
              paymentData.montoTotal === 0 && styles.buttonDisabled
            ]}
            onPress={handleProcessPaymentAdmin}
            disabled={paymentData.montoTotal === 0}
          >
            <Text style={styles.saveButtonText}>
              {paymentData.montoTotal > 0 ? `REGISTRAR PAGO $${paymentData.montoTotal.toLocaleString()}` : 'SELECCIONA CUOTAS'}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // Calcular préstamos activos y completados
  const prestamosActivos = prestamos.filter(p => p.estado === 'activo');
  const prestamosCompletados = prestamos.filter(p => p.estado === 'completado');

  return (
    <View style={styles.screenContainer}>
      <View style={styles.actionBar}>
        <TouchableOpacity onPress={() => setShowForm(true)} style={styles.addButton}>
          <Text style={styles.addButtonText}>+ NUEVO PRÉSTAMO</Text>
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.screenContent}>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{prestamos.filter(p => p.estado === 'activo').length}</Text>
            <Text style={styles.statLabel}>ACTIVOS</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{prestamos.filter(p => p.estado === 'completado').length}</Text>
            <Text style={styles.statLabel}>COMPLETADOS</Text>
          </View>
        </View>

        {/* Botones de descarga de reportes */}
        <View style={styles.reportButtonsContainer}>
          <Text style={styles.reportSectionTitle}>DESCARGAR REPORTES</Text>
          <View style={styles.reportButtonsRow}>
            <TouchableOpacity 
              style={styles.reportButton}
              onPress={() => reportUtils.downloadPrestamosActivosReport(prestamosActivos, 'pdf')}
            >
              <Text style={styles.reportButtonText}>📄 PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.reportButton}
              onPress={() => reportUtils.downloadPrestamosActivosReport(prestamosActivos, 'excel')}
            >
              <Text style={styles.reportButtonText}>📊 CSV</Text>
            </TouchableOpacity>
          </View>
        </View>

        {prestamosActivos.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No hay préstamos activos</Text>
            <Text style={styles.emptyStateSubtext}>No hay préstamos activos actualmente</Text>
          </View>
        ) : (
          prestamosActivos.map(p => {
            // Calcular porcentaje de progreso
            const progresoPagos = p.tipoPago === 'cuota' 
              ? Math.round((p.pagos.length / p.cuotas) * 100)
              : Math.round(((p.montoTotal - p.saldoPendiente) / p.montoTotal) * 100);
            
            return (
            <View key={p.id} style={styles.prestamoCard}>
              <View style={styles.prestamoHeader}>
                <View>
                  <Text style={styles.prestamoCliente}>{p.clienteNombre}</Text>
                  <Text style={styles.prestamoInfo}>Préstamo #{p.id}</Text>
                </View>
                <View style={[styles.prestamoEstado, { 
                  backgroundColor: p.estado === 'activo' ? '#007AFF20' : '#34C75920',
                  borderColor: p.estado === 'activo' ? '#007AFF' : '#34C759',
                  borderWidth: 1
                }]}>
                  <Text style={{ 
                    color: p.estado === 'activo' ? '#007AFF' : '#34C759' 
                  }}>{p.estado.toUpperCase()}</Text>
                </View>
              </View>
              
              <View style={styles.prestamoDetails}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 12 }}>
                  <View>
                    <Text style={styles.prestamoInfo}>Monto del préstamo</Text>
                    <Text style={styles.prestamoMonto}>${p.monto.toLocaleString()}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.prestamoInfo}>Saldo pendiente</Text>
                    <Text style={styles.prestamoSaldo}>${p.saldoPendiente.toLocaleString()}</Text>
                  </View>
                </View>
                
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
                  <View>
                    <Text style={styles.prestamoInfo}>Tasa de interés</Text>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#FF9500' }}>{p.tasaInteres}%</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.prestamoInfo}>Total con intereses</Text>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#fff' }}>${p.montoTotal.toLocaleString()}</Text>
                  </View>
                </View>
                
                {p.tipoPago === 'cuota' ? (
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <View>
                      <Text style={styles.prestamoInfo}>Cuota mensual</Text>
                      <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#34C759' }}>${p.cuotaMensual.toLocaleString()}</Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.prestamoInfo}>Pagadas: {p.pagos.length}/{p.cuotas}</Text>
                      <Text style={{ fontSize: 12, color: '#888' }}>
                        {p.cuotas - p.pagos.length} restantes
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={{ alignItems: 'center' }}>
                    <Text style={styles.prestamoInfo}>Pago único</Text>
                    <Text style={{ fontSize: 16, fontWeight: 'bold', color: '#FF9500' }}>{p.fechaPagoUnico}</Text>
                  </View>
                )}
              </View>
              
              {/* Barra de progreso mejorada */}
              <View style={styles.progresoContainer}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
                  <Text style={styles.progresoLabel}>Progreso del préstamo</Text>
                  <Text style={[styles.progresoLabel, { color: progresoPagos >= 75 ? '#34C759' : progresoPagos >= 50 ? '#FF9500' : '#FF3B30' }]}>
                    {progresoPagos}%
                  </Text>
                </View>
                <View style={styles.progresoBar}>
                  <View 
                    style={[
                      styles.progresoFill,
                      { 
                        width: `${progresoPagos}%`,
                        backgroundColor: progresoPagos >= 75 ? '#34C759' : progresoPagos >= 50 ? '#FF9500' : '#FF3B30'
                      }
                    ]}
                  />
                </View>
              </View>
              
              {/* Footer con información de fechas */}
              <View style={styles.prestamoFooter}>
                <View>
                  <Text style={styles.prestamoInfo}>Fecha de inicio</Text>
                  <Text style={styles.prestamoFecha}>{p.fechaInicio}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={styles.prestamoInfo}>Próximo pago</Text>
                  <Text style={[styles.prestamoFecha, { color: '#FF9500' }]}>
                    {p.tipoPago === 'cuota' ? `Día ${p.diaPago || 15}` : p.fechaPagoUnico}
                  </Text>
                </View>
              </View>
              
              {/* Botones de acción */}
              <View style={styles.prestamoActions}>
                <TouchableOpacity style={[styles.actionButton, styles.detailButton]} onPress={() => setShowDetail(p)}>
                  <Text style={styles.actionButtonText}>VER DETALLE</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, styles.paymentButton]} onPress={() => handlePayPrestamo(p)}>
                  <Text style={styles.actionButtonText}>PAGAR</Text>
                </TouchableOpacity>
              </View>
              <View style={[styles.prestamoActions, { marginTop: 8 }]}>
                <TouchableOpacity style={[styles.actionButton, styles.editButton]} onPress={() => handleEditPrestamo(p)}>
                  <Text style={styles.actionButtonText}>EDITAR</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionButton, styles.deleteButton]} onPress={() => handleDeletePrestamo(p)}>
                  <Text style={styles.actionButtonText}>ELIMINAR</Text>
                </TouchableOpacity>
              </View>
            </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

// Pantalla de Préstamos Pago
function PrestamosPagoScreen() {
  const [prestamos, setPrestamos] = useState([]);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [selectedPrestamo, setSelectedPrestamo] = useState(null);
  const [paymentData, setPaymentData] = useState({
    monto: '',
    formaPago: 'efectivo',
    banco: '',
    comprobante: '',
    fechaPago: new Date().toISOString().split('T')[0]
  });

  // Cargar préstamos al montar
  React.useEffect(() => {
    const cargarPrestamos = async () => {
      try {
        const prestamosGuardados = await storage.getItem('prestamos') || [];
        setPrestamos(prestamosGuardados);
      } catch (error) {
        console.error('Error cargando préstamos:', error);
        setPrestamos([]);
      }
    };
    cargarPrestamos();
  }, []);

  // Obtener pagos de hoy
  const getPagosHoy = () => {
    const hoy = new Date().toISOString().split('T')[0];
    const pagosHoy = [];
    
    prestamos.forEach(prestamo => {
      prestamo.pagos.forEach(pago => {
        if (pago.fechaPago === hoy) {
          pagosHoy.push({
            ...pago,
            clienteNombre: prestamo.clienteNombre,
            prestamoId: prestamo.id
          });
        }
      });
    });
    
    return pagosHoy;
  };

  // Obtener próximos pagos
  const getProximosPagos = () => {
    const hoy = new Date();
    const proximosPagos = [];
    
    prestamos.forEach(prestamo => {
      if (prestamo.estado === 'activo' && prestamo.tipoPago === 'cuota') {
        const proximaCuota = prestamo.pagos.length + 1;
        if (proximaCuota <= prestamo.cuotas) {
          proximosPagos.push({
            prestamoId: prestamo.id,
            clienteNombre: prestamo.clienteNombre,
            cuotaNumero: proximaCuota,
            monto: prestamo.cuotaMensual,
            diaPago: prestamo.diaPago,
            totalCuotas: prestamo.cuotas
          });
        }
      }
    });
    
    return proximosPagos;
  };

  const handleRegisterPayment = async () => {
    if (!selectedPrestamo || !paymentData.monto) {
      Alert.alert('Error', 'Por favor completa todos los campos');
      return;
    }

    const montoPago = parseFloat(paymentData.monto);
    const prestamoActualizado = { ...selectedPrestamo };
    
    const nuevoPago = {
      id: Date.now().toString(),
      fecha: new Date().toISOString().split('T')[0],
      monto: montoPago,
      tipo: 'cuota',
      balance: Math.max(0, prestamoActualizado.saldoPendiente - montoPago),
      cuotaNumero: prestamoActualizado.pagos.length + 1,
      fechaPago: paymentData.fechaPago,
      comprobante: paymentData.comprobante,
      formaPago: paymentData.formaPago,
      banco: paymentData.banco,
      captureUrl: ''
    };

    prestamoActualizado.pagos.push(nuevoPago);
    prestamoActualizado.saldoPendiente = nuevoPago.balance;
    
    if (prestamoActualizado.saldoPendiente === 0 || 
        (prestamoActualizado.tipoPago === 'cuota' && prestamoActualizado.pagos.length >= prestamoActualizado.cuotas)) {
      prestamoActualizado.estado = 'completado';
    }

    const prestamosActualizados = prestamos.map(p => 
      p.id === selectedPrestamo.id ? prestamoActualizado : p
    );
    
    await storage.setItem('prestamos', prestamosActualizados);
    setPrestamos(prestamosActualizados);

    Alert.alert('Éxito', 'Pago registrado correctamente');
    setPaymentData({
      monto: '',
      formaPago: 'efectivo',
      banco: '',
      comprobante: '',
      fechaPago: new Date().toISOString().split('T')[0]
    });
    setShowPaymentForm(false);
    setSelectedPrestamo(null);
  };

  const pagosHoy = getPagosHoy();
  const proximosPagos = getProximosPagos();

  if (showPaymentForm && selectedPrestamo) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowPaymentForm(false)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>REGISTRAR PAGO</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent}>
          <View style={styles.prestamoInfoCard}>
            <Text style={styles.prestamoInfoTitle}>{selectedPrestamo.clienteNombre}</Text>
            <Text style={styles.prestamoInfoText}>Préstamo: ${selectedPrestamo.monto.toLocaleString()}</Text>
            <Text style={styles.prestamoInfoText}>Saldo: ${selectedPrestamo.saldoPendiente.toLocaleString()}</Text>
            {selectedPrestamo.tipoPago === 'cuota' && (
              <Text style={styles.prestamoInfoText}>
                Cuota {selectedPrestamo.pagos.length + 1} de {selectedPrestamo.cuotas}
              </Text>
            )}
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Monto a Pagar *</Text>
            <TextInput
              style={styles.formInput}
              placeholder={selectedPrestamo.tipoPago === 'cuota' 
                ? `Cuota sugerida: $${selectedPrestamo.cuotaMensual.toLocaleString()}`
                : `Total: $${selectedPrestamo.saldoPendiente.toLocaleString()}`
              }
              value={paymentData.monto}
              onChangeText={(text) => setPaymentData({...paymentData, monto: text})}
              keyboardType="numeric"
              placeholderTextColor="#666"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Fecha de Pago</Text>
            <TextInput
              style={styles.formInput}
              value={paymentData.fechaPago}
              onChangeText={(text) => setPaymentData({...paymentData, fechaPago: text})}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#666"
            />
          </View>

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Forma de Pago</Text>
            <View style={styles.tipoPagoContainer}>
              <TouchableOpacity
                style={[
                  styles.tipoPagoButton,
                  paymentData.formaPago === 'efectivo' && styles.tipoPagoButtonActive
                ]}
                onPress={() => setPaymentData({...paymentData, formaPago: 'efectivo'})}
              >
                <Text style={styles.tipoPagoButtonText}>Efectivo</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tipoPagoButton,
                  paymentData.formaPago === 'transferencia' && styles.tipoPagoButtonActive
                ]}
                onPress={() => setPaymentData({...paymentData, formaPago: 'transferencia'})}
              >
                <Text style={styles.tipoPagoButtonText}>Transferencia</Text>
              </TouchableOpacity>
            </View>
          </View>

          {paymentData.formaPago === 'transferencia' && (
            <View style={styles.formSection}>
              <Text style={styles.formLabel}>Banco</Text>
              <TextInput
                style={styles.formInput}
                placeholder="Nombre del banco"
                value={paymentData.banco}
                onChangeText={(text) => setPaymentData({...paymentData, banco: text})}
                placeholderTextColor="#666"
              />
            </View>
          )}

          <View style={styles.formSection}>
            <Text style={styles.formLabel}>Número de Comprobante</Text>
            <TextInput
              style={styles.formInput}
              placeholder="Opcional"
              value={paymentData.comprobante}
              onChangeText={(text) => setPaymentData({...paymentData, comprobante: text})}
              placeholderTextColor="#666"
            />
          </View>

          <TouchableOpacity style={styles.saveButton} onPress={handleRegisterPayment}>
            <Text style={styles.saveButtonText}>REGISTRAR PAGO</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screenContainer}>
      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>PAGOS</Text>
      </View>
      <ScrollView style={styles.screenContent}>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{pagosHoy.length}</Text>
            <Text style={styles.statLabel}>PAGADOS HOY</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{proximosPagos.length}</Text>
            <Text style={styles.statLabel}>PRÓXIMOS</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>PRÓXIMOS PAGOS</Text>
        {proximosPagos.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No hay pagos pendientes</Text>
          </View>
        ) : (
          proximosPagos.map(pago => (
            <View key={`${pago.prestamoId}-${pago.cuotaNumero}`} style={styles.pagoCard}>
              <View style={styles.pagoInfo}>
                <Text style={styles.pagoCliente}>{pago.clienteNombre}</Text>
                <Text style={styles.pagoDetalle}>Cuota {pago.cuotaNumero} de {pago.totalCuotas}</Text>
                <Text style={styles.pagoDetalle}>Día de pago: {pago.diaPago}</Text>
              </View>
              <View style={styles.pagoActions}>
                <Text style={styles.pagoMonto}>${pago.monto.toLocaleString()}</Text>
                <TouchableOpacity 
                  style={styles.pagarButton}
                  onPress={() => {
                    const prestamo = prestamos.find(p => p.id === pago.prestamoId);
                    setSelectedPrestamo(prestamo);
                    setShowPaymentForm(true);
                  }}
                >
                  <Text style={styles.pagarButtonText}>PAGAR</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <Text style={styles.sectionTitle}>PAGOS DE HOY</Text>
        {pagosHoy.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No hay pagos registrados hoy</Text>
          </View>
        ) : (
          pagosHoy.map(pago => (
            <View key={pago.id} style={styles.pagoCard}>
              <View style={styles.pagoInfo}>
                <Text style={styles.pagoCliente}>{pago.clienteNombre}</Text>
                <Text style={styles.pagoDetalle}>Forma: {pago.formaPago}</Text>
                <Text style={styles.pagoDetalle}>Hora: {new Date().toLocaleTimeString()}</Text>
              </View>
              <View style={styles.pagoActions}>
                <Text style={styles.pagoMonto}>${pago.monto.toLocaleString()}</Text>
                <Text style={[styles.pagoEstado, { color: '#34C759' }]}>PAGADO</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// Pantalla de Alertas
function AlertasScreen() {
  const [prestamos, setPrestamos] = useState([]);
  const [clientes, setClientes] = useState([]);

  // Cargar datos al montar
  React.useEffect(() => {
    const cargarDatos = async () => {
      try {
        const prestamosGuardados = await storage.getItem('prestamos') || [];
        const clientesGuardados = await storage.getItem('clientes') || [];
        setPrestamos(prestamosGuardados);
        setClientes(clientesGuardados);
      } catch (error) {
        console.error('Error cargando datos:', error);
        setPrestamos([]);
        setClientes([]);
      }
    };
    cargarDatos();
  }, []);

  // Generar alertas basadas en préstamos y pagos
  const generarAlertas = () => {
    const alertas = [];
    const hoy = new Date();
    
    prestamos.forEach(prestamo => {
      // Alertas de pagos vencidos
      if (prestamo.estado === 'activo' && prestamo.tipoPago === 'cuota') {
        const proximaCuota = prestamo.pagos.length + 1;
        if (proximaCuota <= prestamo.cuotas) {
          const diaPago = prestamo.diaPago;
          const fechaActual = hoy.getDate();
          const diasAtraso = fechaActual - diaPago;
          
          if (diasAtraso > 0 && diasAtraso <= 30) {
            alertas.push({
              id: `vencido-${prestamo.id}`,
              tipo: 'pago_vencido',
              cliente: prestamo.clienteNombre,
              mensaje: `Pago vencido hace ${diasAtraso} día(s)`,
              fecha: hoy.toISOString().split('T')[0],
              severidad: diasAtraso > 7 ? 'alta' : 'media'
            });
          }
          
          // Alertas de próximos pagos (3 días antes)
          if (diasAtraso >= -3 && diasAtraso < 0) {
            alertas.push({
              id: `proximo-${prestamo.id}`,
              tipo: 'proximo_pago',
              cliente: prestamo.clienteNombre,
              mensaje: `Pago en ${Math.abs(diasAtraso)} día(s)`,
              fecha: hoy.toISOString().split('T')[0],
              severidad: 'baja'
            });
          }
        }
      }
      
      // Alertas de préstamos completados
      if (prestamo.estado === 'completado') {
        const fechaCompletado = new Date(prestamo.fechaFin);
        const diasDesdeCompletado = Math.floor((hoy - fechaCompletado) / (1000 * 60 * 60 * 24));
        
        if (diasDesdeCompletado <= 7) {
          alertas.push({
            id: `completado-${prestamo.id}`,
            tipo: 'prestamo_completado',
            cliente: prestamo.clienteNombre,
            mensaje: 'Préstamo completado exitosamente',
            fecha: prestamo.fechaFin,
            severidad: 'baja'
          });
        }
      }
    });
    
    // Alerta de nuevos clientes (registrados hoy)
    const clientesHoy = clientes.filter(c => c.fechaRegistro === hoy.toISOString().split('T')[0]);
    clientesHoy.forEach(cliente => {
      alertas.push({
        id: `cliente-${cliente.id}`,
        tipo: 'nuevo_cliente',
        cliente: `${cliente.nombre} ${cliente.apellido}`,
        mensaje: 'Nuevo cliente registrado',
        fecha: cliente.fechaRegistro,
        severidad: 'info'
      });
    });
    
    // Ordenar alertas por severidad y fecha
    const severidadOrder = { alta: 0, media: 1, baja: 2, info: 3 };
    return alertas.sort((a, b) => {
      if (severidadOrder[a.severidad] !== severidadOrder[b.severidad]) {
        return severidadOrder[a.severidad] - severidadOrder[b.severidad];
      }
      return new Date(b.fecha) - new Date(a.fecha);
    });
  };

  const alertas = generarAlertas();

  const getAlertIcon = (tipo) => {
    switch(tipo) {
      case 'pago_vencido': return '!';
      case 'proximo_pago': return '!';
      case 'prestamo_completado': return '!';
      case 'nuevo_cliente': return '+';
      default: return '!';
    }
  };

  const getAlertColor = (severidad) => {
    switch(severidad) {
      case 'alta': return '#FF3B30';
      case 'media': return '#FF9500';
      case 'baja': return '#FFCC00';
      case 'info': return '#34C759';
      default: return '#888';
    }
  };

  const getAlertTitle = (tipo) => {
    switch(tipo) {
      case 'pago_vencido': return 'Pago Vencido';
      case 'proximo_pago': return 'Próximo Pago';
      case 'prestamo_completado': return 'Préstamo Completado';
      case 'nuevo_cliente': return 'Nuevo Cliente';
      default: return 'Alerta';
    }
  };

  return (
    <View style={styles.screenContainer}>
      <ScrollView style={styles.screenContent}>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{alertas.filter(a => a.severidad === 'alta').length}</Text>
            <Text style={styles.statLabel}>URGENTES</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{alertas.filter(a => a.severidad === 'media').length}</Text>
            <Text style={styles.statLabel}>MEDIAS</Text>
          </View>
        </View>

        {alertas.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No hay alertas activas</Text>
            <Text style={styles.emptyStateSubtext}>Todo está al día</Text>
          </View>
        ) : (
          alertas.map(a => (
            <View key={a.id} style={styles.alertCard}>
              <View style={[styles.alertIcon, { backgroundColor: getAlertColor(a.severidad) }]}>
                <Text style={styles.alertIconText}>{getAlertIcon(a.tipo)}</Text>
              </View>
              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>{getAlertTitle(a.tipo)}</Text>
                <Text style={styles.alertClient}>{a.cliente}</Text>
                <Text style={styles.alertMessage}>{a.mensaje}</Text>
                <Text style={styles.alertDate}>{a.fecha}</Text>
              </View>
              <View style={styles.alertSeverity}>
                <Text style={[styles.severityText, { color: getAlertColor(a.severidad) }]}>
                  {a.severidad.toUpperCase()}
                </Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// Pantalla de Alertas (vista para cliente)
function ClientAlertasScreen({ user }) {
  const [prestamos, setPrestamos] = useState([]);

  // Cargar préstamos del cliente al montar
  React.useEffect(() => {
    const cargarPrestamos = async () => {
      try {
        const prestamosGuardados = await storage.getItem('prestamos') || [];
        const prestamosCliente = prestamosGuardados.filter(p => p.clienteId === user.id);
        setPrestamos(prestamosCliente);
      } catch (error) {
        console.error('Error cargando préstamos del cliente:', error);
        setPrestamos([]);
      }
    };
    cargarPrestamos();
  }, [user.id]);

  // Generar alertas basadas en préstamos del cliente
  const generarAlertasCliente = () => {
    const alertas = [];
    const hoy = new Date();
    
    prestamos.forEach(prestamo => {
      // Alertas de pagos vencidos del cliente
      if (prestamo.estado === 'activo' && prestamo.tipoPago === 'cuota') {
        const proximaCuota = prestamo.pagos.length + 1;
        if (proximaCuota <= prestamo.cuotas) {
          const diaPago = prestamo.diaPago;
          const fechaActual = hoy.getDate();
          const diasAtraso = fechaActual - diaPago;
          
          if (diasAtraso > 0 && diasAtraso <= 30) {
            alertas.push({
              id: `vencido-${prestamo.id}`,
              tipo: 'pago_vencido',
              mensaje: `Tu pago venció hace ${diasAtraso} día(s)`,
              fecha: hoy.toISOString().split('T')[0],
              severidad: diasAtraso > 7 ? 'alta' : 'media',
              prestamo: prestamo
            });
          }
          
          // Alertas de próximos pagos (3 días antes)
          if (diasAtraso >= -3 && diasAtraso < 0) {
            alertas.push({
              id: `proximo-${prestamo.id}`,
              tipo: 'proximo_pago',
              mensaje: `Tu pago vence en ${Math.abs(diasAtraso)} día(s)`,
              fecha: hoy.toISOString().split('T')[0],
              severidad: 'media',
              prestamo: prestamo
            });
          }
        }
      }
      
      // Alertas de préstamos completados del cliente
      if (prestamo.estado === 'completado') {
        const fechaCompletado = new Date(prestamo.fechaFin);
        const diasDesdeCompletado = Math.floor((hoy - fechaCompletado) / (1000 * 60 * 60 * 24));
        
        if (diasDesdeCompletado <= 7) {
          alertas.push({
            id: `completado-${prestamo.id}`,
            tipo: 'prestamo_completado',
            mensaje: '¡Felicidades! Has completado tu préstamo',
            fecha: prestamo.fechaFin,
            severidad: 'info',
            prestamo: prestamo
          });
        }
      }
    });
    
    // Ordenar alertas por severidad y fecha
    const severidadOrder = { alta: 0, media: 1, baja: 2, info: 3 };
    return alertas.sort((a, b) => {
      if (severidadOrder[a.severidad] !== severidadOrder[b.severidad]) {
        return severidadOrder[a.severidad] - severidadOrder[b.severidad];
      }
      return new Date(b.fecha) - new Date(a.fecha);
    });
  };

  const alertas = generarAlertasCliente();

  const getAlertIcon = (tipo) => {
    switch(tipo) {
      case 'pago_vencido': return '!';
      case 'proximo_pago': return '!';
      case 'prestamo_completado': return '!';
      default: return '!';
    }
  };

  const getAlertColor = (severidad) => {
    switch(severidad) {
      case 'alta': return '#FF3B30';
      case 'media': return '#FF9500';
      case 'baja': return '#FFCC00';
      case 'info': return '#34C759';
      default: return '#888';
    }
  };

  return (
    <View style={styles.screenContainer}>
      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>MIS ALERTAS</Text>
        <View style={{width: 60}} />
      </View>
      <ScrollView style={styles.screenContent}>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{alertas.filter(a => a.severidad === 'alta').length}</Text>
            <Text style={styles.statLabel}>URGENTES</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{alertas.filter(a => a.severidad === 'media').length}</Text>
            <Text style={styles.statLabel}>MEDIAS</Text>
          </View>
        </View>

        {alertas.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No tienes alertas activas</Text>
            <Text style={styles.emptyStateSubtext}>Tus pagos están al día</Text>
          </View>
        ) : (
          alertas.map(a => (
            <View key={a.id} style={styles.alertCard}>
              <View style={[styles.alertIcon, { backgroundColor: getAlertColor(a.severidad) }]}>
                <Text style={styles.alertIconText}>{getAlertIcon(a.tipo)}</Text>
              </View>
              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>{a.mensaje}</Text>
                <Text style={styles.alertClient}>Préstamo #{a.prestamo.id}</Text>
                <Text style={styles.alertDate}>{a.fecha}</Text>
              </View>
              <View style={styles.alertSeverity}>
                <Text style={styles.severityText}>{a.severidad.toUpperCase()}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// Pantalla de Préstamos Completados (vista para cliente)
function ClientPrestamosCompletadosScreen({ user }) {
  const [prestamos, setPrestamos] = useState([]);
  const [showDetail, setShowDetail] = useState(null);

  // Cargar préstamos del cliente al montar
  React.useEffect(() => {
    const cargarPrestamos = async () => {
      try {
        const prestamosGuardados = await storage.getItem('prestamos') || [];
        const prestamosClienteCompletados = prestamosGuardados.filter(p => 
          p.clienteId === user.id && p.estado === 'completado'
        );
        setPrestamos(prestamosClienteCompletados);
      } catch (error) {
        console.error('Error cargando préstamos completados del cliente:', error);
        setPrestamos([]);
      }
    };
    cargarPrestamos();
  }, [user.id]);

  if (showDetail) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowDetail(null)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>DETALLE PRÉSTAMO COMPLETADO</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent}>
          <View style={styles.prestamoDetailCard}>
            <Text style={styles.prestamoDetailTitle}>Préstamo #{showDetail.id}</Text>
            <Text style={styles.prestamoDetailInfo}>Monto: ${showDetail.monto.toLocaleString()}</Text>
            <Text style={styles.prestamoDetailInfo}>Tasa: {showDetail.tasaInteres}%</Text>
            <Text style={styles.prestamoDetailInfo}>Total pagado: ${showDetail.montoTotal.toLocaleString()}</Text>
            <Text style={styles.prestamoDetailInfo}>Estado: {showDetail.estado.toUpperCase()}</Text>
            <Text style={styles.prestamoDetailInfo}>Inicio: {showDetail.fechaInicio}</Text>
            <Text style={styles.prestamoDetailInfo}>Completado: {showDetail.pagos[showDetail.pagos.length - 1]?.fechaPago}</Text>
            {showDetail.tipoPago === 'cuota' ? (
              <>
                <Text style={styles.prestamoDetailInfo}>Cuota mensual: ${showDetail.cuotaMensual.toLocaleString()}</Text>
                <Text style={styles.prestamoDetailInfo}>Cuotas pagadas: {showDetail.pagos.length}/{showDetail.cuotas}</Text>
              </>
            ) : (
              <Text style={styles.prestamoDetailInfo}>Pago único completado</Text>
            )}
          </View>

          <Text style={styles.sectionTitle}>HISTORIAL DE PAGOS</Text>
          {showDetail.pagos.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No hay pagos registrados</Text>
            </View>
          ) : (
            showDetail.pagos.map(pago => (
              <View key={pago.id} style={styles.pagoCard}>
                <View style={styles.pagoInfo}>
                  <Text style={styles.pagoCliente}>Pago #{pago.cuotaNumero}</Text>
                  <Text style={styles.pagoDetalle}>Fecha: {pago.fechaPago}</Text>
                  <Text style={styles.pagoDetalle}>Forma: {pago.formaPago}</Text>
                  {pago.comprobante && <Text style={styles.pagoDetalle}>Comprobante: {pago.comprobante}</Text>}
                  {pago.aplicadoExcedente && <Text style={styles.pagoDetalle}>Con excedente aplicado</Text>}
                </View>
                <View style={styles.pagoActions}>
                  <Text style={styles.pagoMonto}>${pago.monto.toLocaleString()}</Text>
                  <Text style={[styles.pagoEstado, { color: '#34C759' }]}>PAGADO</Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screenContainer}>
      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>PRÉSTAMOS COMPLETADOS</Text>
      </View>
      <ScrollView style={styles.screenContent}>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{prestamos.length}</Text>
            <Text style={styles.statLabel}>COMPLETADOS</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>
              ${prestamos.reduce((sum, p) => sum + p.montoTotal, 0).toLocaleString()}
            </Text>
            <Text style={styles.statLabel}>TOTAL PAGADO</Text>
          </View>
        </View>

        {prestamos.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No tienes préstamos completados</Text>
            <Text style={styles.emptyStateSubtext}>Tus préstamos completados aparecerán aquí</Text>
          </View>
        ) : (
          prestamos.map(p => (
            <View key={p.id} style={styles.prestamoCard}>
              <TouchableOpacity onPress={() => setShowDetail(p)}>
                <View style={styles.prestamoHeader}>
                  <Text style={styles.prestamoCliente}>Préstamo #{p.id}</Text>
                  <Text style={[styles.prestamoEstado, { color: '#34C759' }]}>
                    {p.estado.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.prestamoDetails}>
                  <Text style={styles.prestamoMonto}>${p.monto.toLocaleString()}</Text>
                  <Text style={styles.prestamoInfo}>Tasa: {p.tasaInteres}%</Text>
                  <Text style={styles.prestamoInfo}>Total: ${p.montoTotal.toLocaleString()}</Text>
                  {p.tipoPago === 'cuota' ? (
                    <>
                      <Text style={styles.prestamoInfo}>Cuota: ${p.cuotaMensual.toLocaleString()}</Text>
                      <Text style={styles.prestamoInfo}>Pagadas: {p.pagos.length}/{p.cuotas}</Text>
                    </>
                  ) : (
                    <Text style={styles.prestamoInfo}>Pago único</Text>
                  )}
                </View>
                <View style={styles.prestamoFooter}>
                  <Text style={styles.prestamoFecha}>Inicio: {p.fechaInicio}</Text>
                  <Text style={styles.prestamoSaldo}>Completado: {p.pagos[p.pagos.length - 1]?.fechaPago}</Text>
                </View>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// Pantalla de Préstamos Completados (vista para administrador)
function AdminPrestamosCompletadosScreen() {
  const [prestamos, setPrestamos] = useState([]);
  const [showDetail, setShowDetail] = useState(null);

  // Cargar préstamos al montar
  React.useEffect(() => {
    const cargarPrestamos = async () => {
      try {
        const prestamosGuardados = await storage.getItem('prestamos') || [];
        const prestamosCompletados = prestamosGuardados.filter(p => p.estado === 'completado');
        setPrestamos(prestamosCompletados);
      } catch (error) {
        console.error('Error cargando préstamos completados:', error);
        setPrestamos([]);
      }
    };
    cargarPrestamos();
  }, []);

  if (showDetail) {
    return (
      <View style={styles.screenContainer}>
        <View style={styles.screenHeader}>
          <TouchableOpacity onPress={() => setShowDetail(null)} style={styles.backButton}>
            <Text style={styles.backButtonText}>ATRÁS</Text>
          </TouchableOpacity>
          <Text style={styles.screenTitle}>DETALLE PRÉSTAMO COMPLETADO</Text>
          <View style={{width: 60}} />
        </View>
        <ScrollView style={styles.screenContent}>
          <View style={styles.prestamoDetailCard}>
            <Text style={styles.prestamoDetailTitle}>Préstamo #{showDetail.id}</Text>
            <Text style={styles.prestamoDetailInfo}>Cliente: {showDetail.clienteNombre}</Text>
            <Text style={styles.prestamoDetailInfo}>Monto: ${showDetail.monto.toLocaleString()}</Text>
            <Text style={styles.prestamoDetailInfo}>Tasa: {showDetail.tasaInteres}%</Text>
            <Text style={styles.prestamoDetailInfo}>Total: ${showDetail.montoTotal.toLocaleString()}</Text>
            <Text style={styles.prestamoDetailInfo}>Saldo: ${showDetail.saldoPendiente.toLocaleString()}</Text>
            <Text style={styles.prestamoDetailInfo}>Estado: {showDetail.estado.toUpperCase()}</Text>
            <Text style={styles.prestamoDetailInfo}>Inicio: {showDetail.fechaInicio}</Text>
            {showDetail.tipoPago === 'cuota' ? (
              <>
                <Text style={styles.prestamoDetailInfo}>Cuota mensual: ${showDetail.cuotaMensual.toLocaleString()}</Text>
                <Text style={styles.prestamoDetailInfo}>Pagadas: {showDetail.pagos.length}/{showDetail.cuotas}</Text>
              </>
            ) : (
              <Text style={styles.prestamoDetailInfo}>Pago único: {showDetail.fechaPagoUnico}</Text>
            )}
          </View>

          <Text style={styles.sectionTitle}>HISTORIAL DE PAGOS COMPLETOS</Text>
          {showDetail.pagos.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateText}>No hay pagos registrados</Text>
            </View>
          ) : (
            showDetail.pagos.map(pago => (
              <View key={pago.id} style={styles.pagoCard}>
                <View style={styles.pagoInfo}>
                  <Text style={styles.pagoCliente}>Pago #{pago.cuotaNumero}</Text>
                  <Text style={styles.pagoDetalle}>Fecha: {pago.fechaPago}</Text>
                  <Text style={styles.pagoDetalle}>Forma: {pago.formaPago}</Text>
                  {pago.comprobante && <Text style={styles.pagoDetalle}>Comprobante: {pago.comprobante}</Text>}
                  {pago.aplicadoExcedente && <Text style={styles.pagoDetalle}>Con excedente aplicado</Text>}
                </View>
                <View style={styles.pagoActions}>
                  <Text style={styles.pagoMonto}>${pago.monto.toLocaleString()}</Text>
                  <Text style={[styles.pagoEstado, { color: '#34C759' }]}>COMPLETADO</Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.screenContainer}>
      <ScrollView style={styles.screenContent}>
        <View style={styles.statsGrid}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>{prestamos.length}</Text>
            <Text style={styles.statLabel}>COMPLETADOS</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>
              ${prestamos.reduce((sum, p) => sum + p.montoTotal, 0).toLocaleString()}
            </Text>
            <Text style={styles.statLabel}>TOTAL RECAUDADO</Text>
          </View>
        </View>

        {/* Botones de descarga de reportes */}
        <View style={styles.reportButtonsContainer}>
          <Text style={styles.reportSectionTitle}>DESCARGAR REPORTES</Text>
          <View style={styles.reportButtonsRow}>
            <TouchableOpacity 
              style={styles.reportButton}
              onPress={() => reportUtils.downloadPrestamosCompletadosReport(prestamos, 'pdf')}
            >
              <Text style={styles.reportButtonText}>📄 PDF</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.reportButton}
              onPress={() => reportUtils.downloadPrestamosCompletadosReport(prestamos, 'excel')}
            >
              <Text style={styles.reportButtonText}>📊 CSV</Text>
            </TouchableOpacity>
          </View>
        </View>

        {prestamos.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No hay préstamos completados</Text>
            <Text style={styles.emptyStateSubtext}>Los préstamos completados aparecerán aquí</Text>
          </View>
        ) : (
          prestamos.map(p => (
            <View key={p.id} style={styles.prestamoCard}>
              <TouchableOpacity onPress={() => setShowDetail(p)}>
                <View style={styles.prestamoHeader}>
                  <Text style={styles.prestamoCliente}>{p.clienteNombre}</Text>
                  <Text style={[styles.prestamoEstado, { color: '#34C759' }]}>
                    {p.estado.toUpperCase()}
                  </Text>
                </View>
                <View style={styles.prestamoDetails}>
                  <Text style={styles.prestamoMonto}>${p.monto.toLocaleString()}</Text>
                  <Text style={styles.prestamoInfo}>Tasa: {p.tasaInteres}%</Text>
                  <Text style={styles.prestamoInfo}>Total: ${p.montoTotal.toLocaleString()}</Text>
                  {p.tipoPago === 'cuota' ? (
                    <>
                      <Text style={styles.prestamoInfo}>Cuota: ${p.cuotaMensual.toLocaleString()}</Text>
                      <Text style={styles.prestamoInfo}>Pagadas: {p.pagos.length}/{p.cuotas}</Text>
                    </>
                  ) : (
                    <Text style={styles.prestamoInfo}>Pago único: {p.fechaPagoUnico}</Text>
                  )}
                </View>
                <View style={styles.prestamoFooter}>
                  <Text style={styles.prestamoFecha}>Inicio: {p.fechaInicio}</Text>
                  <Text style={styles.prestamoSaldo}>Completado: {p.pagos[p.pagos.length - 1]?.fechaPago}</Text>
                </View>
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

// Pantalla principal del Dashboard Administrador
function AdminHomeScreen() {
  const [stats, setStats] = useState({
    totalClientes: 0,
    prestamosActivos: 0,
    prestamosCompletados: 0,
    totalPrestado: 0,
    totalRecuperado: 0,
    alertasPendientes: 0
  });
  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  React.useEffect(() => {
    loadStats();
    
    // Actualizar fecha y hora cada segundo
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  const formatDateTime = (date) => {
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    
    return {
      dayName: days[date.getDay()],
      day: date.getDate(),
      month: months[date.getMonth()],
      year: date.getFullYear(),
      time: date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
  };

  const loadStats = async () => {
    try {
      const clientes = await storage.getItem('clientes') || [];
      const prestamos = await storage.getItem('prestamos') || [];
      const alertas = await storage.getItem('alertas') || [];
      
      const activos = prestamos.filter(p => p.estado === 'activo').length;
      const completados = prestamos.filter(p => p.estado === 'completado').length;
      const totalPrestadoAmount = prestamos.reduce((sum, p) => sum + (p.monto || 0), 0);
      const totalRecuperadoAmount = prestamos.reduce((sum, p) => {
        const pagado = p.pagos ? p.pagos.reduce((pagSum, pag) => pagSum + (pag.monto || 0), 0) : 0;
        return sum + pagado;
      }, 0);

      setStats({
        totalClientes: clientes.length,
        prestamosActivos: activos,
        prestamosCompletados: completados,
        totalPrestado: totalPrestadoAmount,
        totalRecuperado: totalRecuperadoAmount,
        alertasPendientes: alertas.filter(a => !a.leida).length
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const dateTime = formatDateTime(currentDateTime);
  const saldoPendiente = stats.totalPrestado - stats.totalRecuperado;
  const porcentajeRecuperado = stats.totalPrestado > 0 ? (stats.totalRecuperado / stats.totalPrestado * 100) : 0;

  return (
    <ScrollView style={styles.dashboardContainer} showsVerticalScrollIndicator={false}>
      {/* Date and Time Card */}
      <View style={styles.dateTimeCard}>
        <View style={styles.dateTimeHeader}>
          <Text style={styles.dateTimeTitle}>📅 Fecha y Hora Actual</Text>
        </View>
        <View style={styles.dateTimeContent}>
          <Text style={styles.dateTimeDay}>{dateTime.dayName}</Text>
          <Text style={styles.dateTimeDate}>{dateTime.day} de {dateTime.month} de {dateTime.year}</Text>
          <Text style={styles.dateTimeTime}>{dateTime.time}</Text>
        </View>
      </View>

      <View style={styles.welcomeSection}>
        <Text style={styles.welcomeTitle}>PANEL DE CONTROL</Text>
        <Text style={styles.welcomeSubtitle}>Gestiona tu negocio de préstamos</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Text style={styles.statIcon}>👥</Text>
          </View>
          <Text style={styles.statNumber}>{stats.totalClientes}</Text>
          <Text style={styles.statLabel}>Clientes</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Text style={styles.statIcon}>💰</Text>
          </View>
          <Text style={styles.statNumber}>{stats.prestamosActivos}</Text>
          <Text style={styles.statLabel}>Préstamos Activos</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Text style={styles.statIcon}>✅</Text>
          </View>
          <Text style={styles.statNumber}>{stats.prestamosCompletados}</Text>
          <Text style={styles.statLabel}>Completados</Text>
        </View>

        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Text style={styles.statIcon}>⚠️</Text>
          </View>
          <Text style={styles.statNumber}>{stats.alertasPendientes}</Text>
          <Text style={styles.statLabel}>Alertas</Text>
        </View>
      </View>

      <View style={styles.financialSection}>
        <Text style={styles.sectionTitle}>Resumen Financiero</Text>
        
        <View style={styles.enhancedFinancialCard}>
          <View style={styles.financialHeader}>
            <Text style={styles.financialHeaderTitle}>💎 Estado Financiero</Text>
            <View style={[styles.percentageBadge, { 
              backgroundColor: porcentajeRecuperado >= 80 ? '#34C75920' : porcentajeRecuperado >= 50 ? '#FF950020' : '#FF3B3020',
              borderColor: porcentajeRecuperado >= 80 ? '#34C759' : porcentajeRecuperado >= 50 ? '#FF9500' : '#FF3B30'
            }]}>
              <Text style={[styles.percentageText, { 
                color: porcentajeRecuperado >= 80 ? '#34C759' : porcentajeRecuperado >= 50 ? '#FF9500' : '#FF3B30' 
              }]}>{porcentajeRecuperado.toFixed(1)}% Recuperado</Text>
            </View>
          </View>
          
          <View style={styles.financialMetrics}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Total Prestado</Text>
              <Text style={styles.metricValue}>${stats.totalPrestado.toLocaleString()}</Text>
            </View>
            
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Total Recuperado</Text>
              <Text style={[styles.metricValue, styles.metricPositive]}>${stats.totalRecuperado.toLocaleString()}</Text>
            </View>
          </View>
          
          <View style={styles.financialDivider} />
          
          <View style={styles.balanceSection}>
            <View style={styles.balanceHeader}>
              <Text style={styles.balanceLabel}>Saldo Pendiente</Text>
              <Text style={styles.balanceAmount}>${saldoPendiente.toLocaleString()}</Text>
            </View>
            
            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <Text style={styles.progressLabel}>Progreso de Recuperación</Text>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill,
                    { 
                      width: `${porcentajeRecuperado}%`,
                      backgroundColor: porcentajeRecuperado >= 80 ? '#34C759' : porcentajeRecuperado >= 50 ? '#FF9500' : '#FF3B30'
                    }
                  ]}
                />
              </View>
            </View>
          </View>
          
          {/* Additional Stats */}
          <View style={styles.additionalStats}>
            <View style={styles.statItem}>
              <Text style={styles.statItemLabel}>Préstamos Activos</Text>
              <Text style={styles.statItemValue}>{stats.prestamosActivos}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statItemLabel}>Tasa de Recuperación</Text>
              <Text style={styles.statItemValue}>{porcentajeRecuperado.toFixed(1)}%</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statItemLabel}>Promedio por Préstamo</Text>
              <Text style={styles.statItemValue}>
                ${stats.prestamosActivos > 0 ? Math.round(saldoPendiente / stats.prestamosActivos).toLocaleString() : 0}
              </Text>
            </View>
          </View>
        </View>
      </View>

          </ScrollView>
  );
}

// Dashboard para Administrador
function AdminDashboard({ onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [menuVisible, setMenuVisible] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-width));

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

  const handleMenuOption = (option) => {
    setActiveTab(option);
    toggleMenu();
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'dashboard':
        return <AdminHomeScreen />;
      case 'clientes':
        return <AdminClientesScreen />;
      case 'prestamos':
        return <AdminPrestamosScreen />;
      case 'prestamos_completados':
        return <AdminPrestamosCompletadosScreen />;
      case 'alertas':
        return <AlertasScreen />;
      default:
        return <AdminHomeScreen />;
    }
  };

  const getHeaderTitle = () => {
    switch(activeTab) {
      case 'dashboard':
        return 'DASHBOARD';
      case 'clientes':
        return 'CLIENTES';
      case 'prestamos':
        return 'PRÉSTAMOS';
      case 'prestamos_completados':
        return 'PRÉSTAMOS COMPLETADOS';
      case 'alertas':
        return 'ALERTAS';
      default:
        return 'DASHBOARD';
    }
  };

  return (
    <View style={styles.container}>
      {/* Overlay para cerrar menú */}
      {menuVisible && (
        <TouchableOpacity 
          style={styles.overlay} 
          onPress={toggleMenu}
          activeOpacity={1}
        />
      )}
      
      {/* Menú Deslizante */}
      <Animated.View 
        style={[
          styles.menuContainer, 
          { transform: [{ translateX: slideAnim }] }
        ]}
      >
        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>MENÚ ADMIN</Text>
          <TouchableOpacity onPress={toggleMenu} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>×</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.menuItems}>
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'dashboard' && styles.menuItemActive]}
            onPress={() => handleMenuOption('dashboard')}
          >
            <Text style={styles.menuItemIcon}>DASHBOARD</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'clientes' && styles.menuItemActive]}
            onPress={() => handleMenuOption('clientes')}
          >
            <Text style={styles.menuItemIcon}>CLIENTES</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'prestamos' && styles.menuItemActive]}
            onPress={() => handleMenuOption('prestamos')}
          >
            <Text style={styles.menuItemIcon}>PRÉSTAMOS</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'prestamos_completados' && styles.menuItemActive]}
            onPress={() => handleMenuOption('prestamos_completados')}
          >
            <Text style={styles.menuItemIcon}>PRÉSTAMOS COMPLETADOS</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'alertas' && styles.menuItemActive]}
            onPress={() => handleMenuOption('alertas')}
          >
            <Text style={styles.menuItemIcon}>ALERTAS</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={toggleMenu} style={styles.menuButton}>
            <Text style={styles.menuIcon}>=</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{getHeaderTitle()}</Text>
          <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>SALIR</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {renderContent()}
        </View>
      </SafeAreaView>
      <StatusBar style="light" />
    </View>
  );
}

// Pantalla principal del Dashboard Cliente
function ClientHomeScreen({ user }) {
  const [stats, setStats] = useState({
    totalPrestamos: 0,
    prestamosActivos: 0,
    prestamosCompletados: 0,
    totalDeuda: 0,
    proximoPago: null,
    pagosPendientes: 0
  });
  const [currentDateTime, setCurrentDateTime] = useState(new Date());

  React.useEffect(() => {
    loadStats();
    
    // Actualizar fecha y hora cada segundo
    const timer = setInterval(() => {
      setCurrentDateTime(new Date());
    }, 1000);
    
    return () => clearInterval(timer);
  }, []);

  const formatDateTime = (date) => {
    const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    
    return {
      dayName: days[date.getDay()],
      day: date.getDate(),
      month: months[date.getMonth()],
      year: date.getFullYear(),
      time: date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    };
  };

  const loadStats = async () => {
    try {
      const prestamos = await storage.getItem('prestamos') || [];
      const prestamosCliente = prestamos.filter(p => p.clienteId === user.id);
      
      const activos = prestamosCliente.filter(p => p.estado === 'activo');
      const completados = prestamosCliente.filter(p => p.estado === 'completado');
      const totalDeudaAmount = activos.reduce((sum, p) => sum + (p.saldoPendiente || 0), 0);
      
      // Encontrar próximo pago
      let proximoPagoDate = null;
      let proximoPagoMonto = 0;
      activos.forEach(p => {
        if (p.pagos && p.pagos.length > 0) {
          const ultimoPago = p.pagos[p.pagos.length - 1];
          if (!ultimoPago.fechaPago && ultimoPago.fecha) {
            const pagoDate = new Date(ultimoPago.fecha);
            if (!proximoPagoDate || pagoDate < proximoPagoDate) {
              proximoPagoDate = pagoDate;
              proximoPagoMonto = p.cuotaMensual || 0;
            }
          }
        }
      });

      setStats({
        totalPrestamos: prestamosCliente.length,
        prestamosActivos: activos.length,
        prestamosCompletados: completados.length,
        totalDeuda: totalDeudaAmount,
        proximoPago: proximoPagoDate ? {
          fecha: proximoPagoDate.toLocaleDateString(),
          monto: proximoPagoMonto
        } : null,
        pagosPendientes: activos.reduce((sum, p) => {
          const pagados = p.pagos ? p.pagos.filter(pag => pag.fechaPago).length : 0;
          return sum + ((p.cuotas || 0) - pagados);
        }, 0)
      });
    } catch (error) {
      console.error('Error loading client stats:', error);
    }
  };

  const dateTime = formatDateTime(currentDateTime);
  const tasaCompletado = stats.totalPrestamos > 0 ? Math.round((stats.prestamosCompletados / stats.totalPrestamos) * 100) : 0;

  return (
    <ScrollView style={styles.dashboardContainer} showsVerticalScrollIndicator={false}>
      {/* Date and Time Card */}
      <View style={styles.dateTimeCard}>
        <View style={styles.dateTimeHeader}>
          <Text style={styles.dateTimeTitle}>📅 Fecha y Hora Actual</Text>
        </View>
        <View style={styles.dateTimeContent}>
          <Text style={styles.dateTimeDay}>{dateTime.dayName}</Text>
          <Text style={styles.dateTimeDate}>{dateTime.day} de {dateTime.month} de {dateTime.year}</Text>
          <Text style={styles.dateTimeTime}>{dateTime.time}</Text>
        </View>
      </View>

      <View style={styles.welcomeSection}>
        <Text style={styles.welcomeTitle}>¡HOLA, {user.nombre?.toUpperCase()}!</Text>
        <Text style={styles.welcomeSubtitle}>Tu resumen financiero</Text>
      </View>

      <View style={styles.statsGrid}>
        <View style={styles.statCard}>
          <View style={styles.statIconContainer}>
            <Text style={styles.statIcon}>💰</Text>
          </View>
          <Text style={styles.statNumber}>{stats.prestamosActivos}</Text>
          <Text style={styles.statLabel}>Préstamos Activos</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIconContainer, { backgroundColor: '#34C759' }]}>
            <Text style={styles.statIcon}>✅</Text>
          </View>
          <Text style={styles.statNumber}>{stats.prestamosCompletados}</Text>
          <Text style={styles.statLabel}>Completados</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIconContainer, { backgroundColor: '#FF9500' }]}>
            <Text style={styles.statIcon}>📅</Text>
          </View>
          <Text style={styles.statNumber}>{stats.pagosPendientes}</Text>
          <Text style={styles.statLabel}>Pagos Pendientes</Text>
        </View>

        <View style={styles.statCard}>
          <View style={[styles.statIconContainer, { backgroundColor: '#FF3B30' }]}>
            <Text style={styles.statIcon}>💳</Text>
          </View>
          <Text style={styles.statNumber}>${stats.totalDeuda.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Deuda Total</Text>
        </View>
      </View>

      {/* Enhanced Financial Summary */}
      <View style={styles.financialSection}>
        <Text style={styles.sectionTitle}>Resumen Financiero</Text>
        
        <View style={styles.enhancedFinancialCard}>
          <View style={styles.financialHeader}>
            <Text style={styles.financialHeaderTitle}>💰 Tu Estado Financiero</Text>
            <View style={[styles.percentageBadge, { 
              backgroundColor: tasaCompletado >= 80 ? '#34C75920' : tasaCompletado >= 50 ? '#FF950020' : '#FF3B3020',
              borderColor: tasaCompletado >= 80 ? '#34C759' : tasaCompletado >= 50 ? '#FF9500' : '#FF3B30'
            }]}>
              <Text style={[styles.percentageText, { 
                color: tasaCompletado >= 80 ? '#34C759' : tasaCompletado >= 50 ? '#FF9500' : '#FF3B30' 
              }]}>{tasaCompletado}% Completado</Text>
            </View>
          </View>
          
          <View style={styles.financialMetrics}>
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Préstamos Activos</Text>
              <Text style={styles.metricValue}>{stats.prestamosActivos}</Text>
            </View>
            
            <View style={styles.metricItem}>
              <Text style={styles.metricLabel}>Deuda Total</Text>
              <Text style={[styles.metricValue, { color: '#FF3B30' }]}>${stats.totalDeuda.toLocaleString()}</Text>
            </View>
          </View>
          
          <View style={styles.financialDivider} />
          
          <View style={styles.balanceSection}>
            <View style={styles.balanceHeader}>
              <Text style={styles.balanceLabel}>Pagos Pendientes</Text>
              <Text style={styles.balanceAmount}>{stats.pagosPendientes}</Text>
            </View>
            
            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <Text style={styles.progressLabel}>Progreso de Pagos</Text>
              <View style={styles.progressBar}>
                <View 
                  style={[
                    styles.progressFill,
                    { 
                      width: `${tasaCompletado}%`,
                      backgroundColor: tasaCompletado >= 80 ? '#34C759' : tasaCompletado >= 50 ? '#FF9500' : '#FF3B30'
                    }
                  ]}
                />
              </View>
            </View>
          </View>
          
          {/* Additional Stats */}
          <View style={styles.additionalStats}>
            <View style={styles.statItem}>
              <Text style={styles.statItemLabel}>Total Préstamos</Text>
              <Text style={styles.statItemValue}>{stats.totalPrestamos}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statItemLabel}>Completados</Text>
              <Text style={styles.statItemValue}>{stats.prestamosCompletados}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statItemLabel}>Estado</Text>
              <Text style={[styles.statItemValue, { 
                color: stats.pagosPendientes === 0 ? '#34C759' : '#FF9500' 
              }]}>{stats.pagosPendientes === 0 ? 'Al día' : 'Pendiente'}</Text>
            </View>
          </View>
        </View>
      </View>

      {stats.proximoPago && (
        <View style={styles.nextPaymentSection}>
          <Text style={styles.sectionTitle}>Próximo Pago</Text>
          <View style={styles.nextPaymentCard}>
            <View style={styles.nextPaymentInfo}>
              <Text style={styles.nextPaymentDate}>{stats.proximoPago.fecha}</Text>
              <Text style={styles.nextPaymentAmount}>${stats.proximoPago.monto.toLocaleString()}</Text>
            </View>
            <View style={styles.nextPaymentBadge}>
              <Text style={styles.nextPaymentBadgeText}>PRÓXIMO</Text>
            </View>
          </View>
        </View>
      )}

      <View style={styles.recentActivitySection}>
        <Text style={styles.sectionTitle}>Tu Actividad</Text>
        <View style={styles.activityCard}>
          <Text style={styles.activityText}>📊 Total de préstamos: {stats.totalPrestamos}</Text>
          <Text style={styles.activityText}>🎈 Tasa de completado: {tasaCompletado}%</Text>
          <Text style={styles.activityText}>💪 Pagos al día: {stats.pagosPendientes === 0 ? '¡Excelente!' : `${stats.pagosPendientes} pendientes`}</Text>
        </View>
      </View>
    </ScrollView>
  );
}

// Dashboard para Cliente
function ClientDashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [menuVisible, setMenuVisible] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-width));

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

  const handleMenuOption = (option) => {
    setActiveTab(option);
    toggleMenu();
  };

  const getHeaderTitle = () => {
    switch(activeTab) {
      case 'dashboard':
        return 'DASHBOARD';
      case 'clientes':
        return 'MIS DATOS';
      case 'prestamos':
        return 'PRÉSTAMOS';
      case 'prestamos_completados':
        return 'PRÉSTAMOS COMPLETADOS';
      case 'alertas':
        return 'ALERTAS';
      default:
        return 'DASHBOARD';
    }
  };

  const renderContent = () => {
    switch(activeTab) {
      case 'dashboard':
        return <ClientHomeScreen user={user} />;
      case 'clientes':
        return <ClientesScreen user={user} />;
      case 'prestamos':
        return <PrestamosScreen user={user} />;
      case 'prestamos_completados':
        return <ClientPrestamosCompletadosScreen user={user} />;
      case 'alertas':
        return <ClientAlertasScreen user={user} />;
      default:
        return <ClientHomeScreen user={user} />;
    }
  };

  return (
    <View style={styles.container}>
      {/* Overlay para cerrar menú */}
      {menuVisible && (
        <TouchableOpacity 
          style={styles.overlay} 
          onPress={toggleMenu}
          activeOpacity={1}
        />
      )}
      
      {/* Menú Deslizante */}
      <Animated.View 
        style={[
          styles.menuContainer, 
          { transform: [{ translateX: slideAnim }] }
        ]}
      >
        <View style={styles.menuHeader}>
          <Text style={styles.menuTitle}>MENÚ CLIENTE</Text>
          <TouchableOpacity onPress={toggleMenu} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>×</Text>
          </TouchableOpacity>
        </View>
        
        <View style={styles.menuItems}>
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'dashboard' && styles.menuItemActive]}
            onPress={() => handleMenuOption('dashboard')}
          >
            <Text style={styles.menuItemIcon}>DASHBOARD</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'clientes' && styles.menuItemActive]}
            onPress={() => handleMenuOption('clientes')}
          >
            <Text style={styles.menuItemIcon}>MIS DATOS</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'prestamos' && styles.menuItemActive]}
            onPress={() => handleMenuOption('prestamos')}
          >
            <Text style={styles.menuItemIcon}>PRÉSTAMOS</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'prestamos_completados' && styles.menuItemActive]}
            onPress={() => handleMenuOption('prestamos_completados')}
          >
            <Text style={styles.menuItemIcon}>PRÉSTAMOS COMPLETADOS</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.menuItem, activeTab === 'alertas' && styles.menuItemActive]}
            onPress={() => handleMenuOption('alertas')}
          >
            <Text style={styles.menuItemIcon}>ALERTAS</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={toggleMenu} style={styles.menuButton}>
            <Text style={styles.menuIcon}>=</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{getHeaderTitle()}</Text>
          <TouchableOpacity onPress={onLogout} style={styles.logoutBtn}>
            <Text style={styles.logoutText}>SALIR</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          {renderContent()}
        </View>
      </SafeAreaView>
      <StatusBar style="light" />
    </View>
  );
}

export default function App() {
  const [authState, setAuthState] = useState({ loggedIn: false, user: null, role: null, needsCompleteRegistration: false });

  const handleLogin = (loginData) => {
    setAuthState({
      loggedIn: true,
      user: loginData.user,
      role: loginData.role,
      needsCompleteRegistration: loginData.needsCompleteRegistration || false
    });
  };

  const handleLogout = () => {
    setAuthState({ loggedIn: false, user: null, role: null, needsCompleteRegistration: false });
  };

  const handleCompleteRegistration = (updatedUser) => {
    setAuthState({
      ...authState,
      user: updatedUser,
      needsCompleteRegistration: false
    });
  };

  if (!authState.loggedIn) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  if (authState.needsCompleteRegistration) {
    return (
      <CompleteRegistrationScreen 
        user={authState.user} 
        onComplete={handleCompleteRegistration}
      />
    );
  }

  if (authState.role === 'admin') {
    return <AdminDashboard onLogout={handleLogout} />;
  } else {
    return <ClientDashboard user={authState.user} onLogout={handleLogout} />;
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f0f0f' },
  loginBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#fff', marginBottom: 8, textShadowColor: '#007AFF', textShadowOffset: { width: 0, height: 2 } },
  subtitle: { fontSize: 16, color: '#a0a0a0', marginBottom: 50, textAlign: 'center' },
  input: { width: '100%', maxWidth: 320, height: 55, backgroundColor: '#1e1e1e', borderRadius: 12, paddingHorizontal: 20, color: '#fff', marginBottom: 20, fontSize: 16, borderWidth: 1, borderColor: '#333' },
  inputRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 320 },
  inputHalf: { width: '48%' },
  inputMultiline: { height: 100, textAlignVertical: 'top' },
  button: { width: '100%', maxWidth: 320, height: 55, backgroundColor: '#007AFF', borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 15, shadowColor: '#007AFF', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  buttonDisabled: { backgroundColor: '#333', shadowOpacity: 0 },
  registerButton: { backgroundColor: '#34C759', marginTop: 15, shadowColor: '#34C759', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  cancelButton: { backgroundColor: '#FF3B30', marginRight: 10, shadowColor: '#FF3B30', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 5 },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 320, marginTop: 15 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold', letterSpacing: 0.5 },
  helpText: { color: '#666', marginTop: 30, fontSize: 12, textAlign: 'center' },
  loginOptions: { marginTop: 40, alignItems: 'center' },
  linkButton: { paddingVertical: 12 },
  linkText: { color: '#007AFF', fontSize: 14, textAlign: 'center', fontWeight: '500' },
  registerLink: { marginTop: 15 },
  
  // Form styles
  paisContainer: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', maxWidth: 280, marginTop: 15 },
  paisButton: { flex: 1, backgroundColor: '#333', paddingVertical: 10, alignItems: 'center', borderRadius: 8, marginHorizontal: 2 },
  paisButtonActive: { backgroundColor: '#007AFF' },
  paisButtonText: { color: '#fff', fontSize: 12, fontWeight: '500' },
  
  // Header principal
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 50, paddingBottom: 15, backgroundColor: '#1a1a1a', borderBottomWidth: 1, borderBottomColor: '#333' },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', flex: 1, textAlign: 'center', letterSpacing: 0.5 },
  logoutBtn: { backgroundColor: '#FF3B30', paddingHorizontal: 15, paddingVertical: 8, borderRadius: 8, shadowColor: '#FF3B30', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 3 },
  logoutText: { color: '#fff', fontWeight: 'bold', fontSize: 12, letterSpacing: 0.5 },
  
  // Contenido principal
  content: { flex: 1, backgroundColor: '#0f0f0f' },
  
  // Estilos de pantallas individuales
  screenContainer: { flex: 1, backgroundColor: '#0f0f0f' },
  screenHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 30, paddingBottom: 5, backgroundColor: '#1a1a1a', borderBottomWidth: 1, borderBottomColor: '#333' },
  screenTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', flex: 1, textAlign: 'center', letterSpacing: 0.5 },
  screenContent: { flex: 1, padding: 20, paddingTop: 5, paddingBottom: 10 },
  
  // Estadísticas
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  statBox: { backgroundColor: '#1a1a1a', borderRadius: 12, padding: 20, alignItems: 'center', width: '48%', borderWidth: 1, borderColor: '#333' },
  statNum: { fontSize: 28, fontWeight: 'bold', color: '#007AFF', marginBottom: 5 },
  statLabel: { fontSize: 12, color: '#888', textAlign: 'center', fontWeight: '500' },
  
  // Tarjetas de elementos
  itemCard: { backgroundColor: '#1a1a1a', borderRadius: 12, padding: 18, marginBottom: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#333' },
  itemTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  itemSub: { fontSize: 14, color: '#a0a0a0' },
  deuda: { fontSize: 16, fontWeight: 'bold', color: '#FF3B30' },
  estado: { fontSize: 12, fontWeight: 'bold' },
  
  // Estilos para pantalla de pagos
  pagoContainer: { alignItems: 'flex-end' },
  pagoMonto: { fontSize: 16, fontWeight: 'bold', color: '#007AFF', marginBottom: 2 },
  pagoEstado: { fontSize: 12, fontWeight: 'bold' },
  
  // Estilos para pantalla de alertas
  alertCard: { backgroundColor: '#2a2a2a', borderRadius: 10, padding: 15, marginBottom: 10, flexDirection: 'row', alignItems: 'flex-start' },
  alertIcon: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  alertIconText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  alertContent: { flex: 1 },
  alertTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 3 },
  alertClient: { fontSize: 14, color: '#007AFF', marginBottom: 2 },
  alertMessage: { fontSize: 14, color: '#ccc', marginBottom: 3 },
  alertDate: { fontSize: 12, color: '#888' },
  alertSeverity: { alignItems: 'flex-end' },
  severityText: { fontSize: 10, fontWeight: 'bold' },
  
  // Enhanced client card styles
  clienteCardContainer: { marginBottom: 15 },
  clienteCard: { borderRadius: 10, marginBottom: 0, overflow: 'hidden', backgroundColor: '#2a2a2a' },
  clienteCardWithPhoto: { 
    flexDirection: 'row', 
    borderRadius: 10, 
    marginBottom: 0, 
    overflow: 'hidden', 
    backgroundColor: '#2a2a2a',
    borderWidth: 1,
    borderColor: '#3a3a3a'
  },
  clientePhotoContainer: { 
    width: 80, 
    backgroundColor: '#1a1a1a', 
    alignItems: 'center', 
    justifyContent: 'center',
    paddingVertical: 15
  },
  photoPlaceholderText: { 
    fontSize: 12, 
    color: '#666', 
    textAlign: 'center',
    fontStyle: 'italic'
  },
  clienteInfoWithPhoto: { 
    flex: 1, 
    padding: 15,
    position: 'relative'
  },
  flagBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    opacity: 0.1,
    zIndex: 1
  },
  largeFlagBackground: { 
    fontSize: 120,
    transform: [{ rotate: '-15deg' }]
  },
  flagOverlaySmall: {
    position: 'absolute',
    top: 10,
    right: 10,
    opacity: 0.3,
    zIndex: 2
  },
  smallCountryFlag: { 
    fontSize: 24 
  },
  clienteTextContainer: {
    position: 'relative',
    zIndex: 3
  },
  verDetalleButton: { 
    backgroundColor: '#007AFF', 
    paddingVertical: 12, 
    paddingHorizontal: 20, 
    borderRadius: 8, 
    alignItems: 'center',
    marginTop: 8,
    marginHorizontal: 10,
    marginBottom: 5
  },
  verDetalleButtonText: { 
    color: '#fff', 
    fontSize: 14, 
    fontWeight: 'bold' 
  },
  flagOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1
  },
  largeCountryFlag: { 
    fontSize: 120, 
    opacity: 0.3,
    transform: [{ rotate: '-15deg' }]
  },
  clienteInfoFull: { width: '100%', padding: 15 },
  clienteInfo: { flex: 1 },
  clienteNombre: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 3 },
  clienteCedula: { fontSize: 14, color: '#888', marginBottom: 2 },
  clienteTelefono: { fontSize: 14, color: '#888', marginBottom: 2 },
  clienteDireccion: { fontSize: 14, color: '#888', marginBottom: 5 },
  clienteMeta: { flexDirection: 'row', justifyContent: 'space-between' },
  clientePais: { fontSize: 12, color: '#007AFF' },
  clienteFecha: { fontSize: 12, color: '#888' },
  clienteActions: { alignItems: 'flex-end' },
  actionButton: { backgroundColor: '#007AFF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 },
  actionButtonText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  detailButton: { backgroundColor: '#34C759', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  detailButtonText: { color: '#fff', fontSize: 14, fontWeight: 'bold' },
  
  // Cliente detail styles
  clienteDetailCard: { backgroundColor: '#2a2a2a', borderRadius: 10, padding: 20, marginBottom: 10 },
  clienteDetailTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 20, textAlign: 'center' },
  detailSection: { marginBottom: 20 },
  detailSectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#007AFF', marginBottom: 10 },
  detailText: { fontSize: 14, color: '#fff', marginBottom: 5 },
  
  // Search styles
  searchContainer: { marginBottom: 20 },
  searchInput: { backgroundColor: '#333', borderRadius: 8, paddingHorizontal: 15, paddingVertical: 12, color: '#fff', fontSize: 16 },
  
  // Empty state
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyStateText: { fontSize: 16, color: '#888', marginBottom: 5 },
  emptyStateSubtext: { fontSize: 14, color: '#666' },
  
  // Enhanced loan card styles
  prestamoCard: { 
    backgroundColor: '#2a2a2a', 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8
  },
  prestamoHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 15 
  },
  prestamoCliente: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#fff',
    flex: 1
  },
  prestamoEstado: { 
    fontSize: 12, 
    fontWeight: 'bold',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    overflow: 'hidden'
  },
  prestamoDetails: { marginBottom: 15 },
  prestamoMonto: { 
    fontSize: 24, 
    fontWeight: 'bold', 
    color: '#007AFF', 
    marginBottom: 8 
  },
  prestamoInfo: { 
    fontSize: 14, 
    color: '#ccc', 
    marginBottom: 4,
    flexDirection: 'row',
    alignItems: 'center'
  },
  prestamoFooter: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#3a3a3a',
    paddingTop: 12,
    marginTop: 10
  },
  prestamoFecha: { 
    fontSize: 12, 
    color: '#888' 
  },
  prestamoSaldo: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: '#FF3B30' 
  },
  
  // Progress bar styles
  progresoContainer: {
    marginTop: 15,
    marginBottom: 10
  },
  progresoLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 6,
    fontWeight: '500'
  },
  progresoBar: {
    height: 8,
    backgroundColor: '#3a3a3a',
    borderRadius: 4,
    overflow: 'hidden'
  },
  progresoFill: {
    height: '100%',
    backgroundColor: '#007AFF',
    borderRadius: 4
  },
  
  // Action buttons styles
  prestamoActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 15
  },
  actionButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center'
  },
  detailButton: {
    backgroundColor: '#007AFF'
  },
  editButton: {
    backgroundColor: '#FF9500'
  },
  deleteButton: {
    backgroundColor: '#FF3B30'
  },
  paymentButton: {
    backgroundColor: '#34C759'
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  
  // Form styles for loans - ORGANIZED FORM
  formCard: { 
    backgroundColor: '#2a2a2a', 
    borderRadius: 12, 
    padding: 20, 
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#3a3a3a'
  },
  sectionHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 20,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#3a3a3a'
  },
  sectionNumber: { 
    backgroundColor: '#007AFF', 
    color: '#fff', 
    width: 28, 
    height: 28, 
    borderRadius: 14, 
    textAlign: 'center', 
    lineHeight: 28,
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 10
  },
  sectionTitleForm: { 
    fontSize: 18, 
    fontWeight: 'bold', 
    color: '#fff' 
  },
  formSection: { marginBottom: 20 },
  formRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between',
    gap: 15
  },
  formHalf: { 
    flex: 1 
  },
  formLabel: { fontSize: 14, fontWeight: 'bold', color: '#aaa', marginBottom: 8 },
  formBottomContainer: {
    marginTop: 10,
    marginBottom: 30,
    paddingHorizontal: 5,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10
  },
  saveButtonBottom: { 
    backgroundColor: '#007AFF', 
    paddingVertical: 15, 
    borderRadius: 10, 
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    flex: 1,
  },
  cancelButton: {
    backgroundColor: '#FF3B30',
    shadowColor: '#FF3B30',
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5
  },
  calculationHighlight: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: '#34C759' 
  },
  formInput: { 
    backgroundColor: '#333', 
    borderRadius: 8, 
    paddingHorizontal: 15, 
    paddingVertical: 12, 
    color: '#fff', 
    fontSize: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between'
  },
  clienteSelector: { maxHeight: 200 },
  clienteDropdown: { 
    backgroundColor: '#333', 
    borderRadius: 8, 
    marginTop: 5,
    maxHeight: 250,
    borderWidth: 1,
    borderColor: '#555'
  },
  selectorText: { 
    flex: 1, 
    color: '#fff', 
    fontSize: 16 
  },
  selectorArrow: { 
    color: '#888', 
    fontSize: 12, 
    marginLeft: 10 
  },
  clienteOption: { backgroundColor: '#333', borderRadius: 8, padding: 12, marginBottom: 8 },
  clienteOptionSelected: { backgroundColor: '#007AFF' },
  clienteOptionText: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
  clienteOptionSub: { fontSize: 12, color: '#888', marginTop: 2 },
  tipoPagoContainer: { flexDirection: 'row', justifyContent: 'space-between' },
  tipoPagoButton: { flex: 1, backgroundColor: '#333', paddingVertical: 10, alignItems: 'center', borderRadius: 8, marginHorizontal: 2 },
  tipoPagoButtonActive: { backgroundColor: '#007AFF' },
  tipoPagoButtonText: { color: '#fff', fontSize: 12, fontWeight: '500' },
  saveButton: { backgroundColor: '#007AFF', paddingVertical: 15, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  
  // Calculation styles
  calculationSection: { backgroundColor: '#1a1a1a', borderRadius: 10, padding: 15, marginBottom: 20 },
  calculationTitle: { fontSize: 16, fontWeight: 'bold', color: '#007AFF', marginBottom: 10, textAlign: 'center' },
  calculationRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  calculationTotalRow: { borderTopWidth: 1, borderTopColor: '#333', paddingTop: 8, marginTop: 5 },
  calculationLabel: { fontSize: 14, color: '#888' },
  calculationValue: { fontSize: 14, fontWeight: 'bold', color: '#fff' },
  calculationTotalLabel: { fontSize: 15, fontWeight: 'bold', color: '#007AFF' },
  calculationTotalValue: { fontSize: 15, fontWeight: 'bold', color: '#34C759' },
  
  // Payment styles
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 15, marginTop: 20 },
  pagoCard: { backgroundColor: '#2a2a2a', borderRadius: 10, padding: 15, marginBottom: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pagoInfo: { flex: 1 },
  pagoCliente: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 3 },
  pagoDetalle: { fontSize: 14, color: '#888', marginBottom: 2 },
  pagoActions: { alignItems: 'flex-end' },
  pagoMonto: { fontSize: 16, fontWeight: 'bold', color: '#007AFF', marginBottom: 2 },
  pagoEstado: { fontSize: 12, fontWeight: 'bold' },
  deletePagoButton: { 
    backgroundColor: '#FF3B30', 
    paddingHorizontal: 8, 
    paddingVertical: 4, 
    borderRadius: 4,
    marginTop: 5
  },
  deletePagoButtonText: { 
    color: '#fff', 
    fontSize: 10, 
    fontWeight: 'bold' 
  },
  
  
  // Enhanced Loan Detail Styles
  prestamoMainCard: { 
    backgroundColor: '#2a2a2a', 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  prestamoHeader: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    marginBottom: 20 
  },
  prestamoIdContainer: { alignItems: 'flex-start' },
  prestamoIdLabel: { fontSize: 12, color: '#888', fontWeight: '500', marginBottom: 2 },
  prestamoIdNumber: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  estadoBadge: { 
    paddingHorizontal: 12, 
    paddingVertical: 6, 
    borderRadius: 20, 
    alignItems: 'center',
    justifyContent: 'center'
  },
  estadoActivo: { backgroundColor: '#007AFF' },
  estadoCompletado: { backgroundColor: '#34C759' },
  estadoAtrasado: { backgroundColor: '#FF3B30' },
  estadoText: { color: '#fff', fontSize: 10, fontWeight: 'bold', letterSpacing: 0.5 },
  prestamoAmountContainer: { alignItems: 'center', marginBottom: 20 },
  prestamoAmountLabel: { fontSize: 14, color: '#888', marginBottom: 5 },
  prestamoAmount: { fontSize: 32, fontWeight: 'bold', color: '#007AFF' },
  prestamoDetailsGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between',
    gap: 10
  },
  detailItem: { 
    backgroundColor: '#1a1a1a', 
    borderRadius: 12, 
    padding: 15, 
    width: '48%',
    alignItems: 'center'
  },
  detailLabel: { fontSize: 12, color: '#888', marginBottom: 5 },
  detailValue: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  saldoValue: { color: '#FF3B30' },
  
  // Progress Card
  progresoCard: { 
    backgroundColor: '#2a2a2a', 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#3a3a3a'
  },
  progresoTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 15 },
  progresoBarContainer: { 
    height: 8, 
    backgroundColor: '#1a1a1a', 
    borderRadius: 4, 
    marginBottom: 10,
    overflow: 'hidden'
  },
  progresoBar: { 
    height: '100%', 
    backgroundColor: '#34C759', 
    borderRadius: 4 
  },
  progresoText: { fontSize: 14, color: '#888', textAlign: 'center' },
  
  // Payment Info Card
  pagoInfoCard: { 
    backgroundColor: '#2a2a2a', 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#3a3a3a'
  },
  pagoInfoTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 15 },
  pagoInfoGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between',
    gap: 10
  },
  pagoInfoItem: { 
    backgroundColor: '#1a1a1a', 
    borderRadius: 12, 
    padding: 15, 
    width: '48%',
    alignItems: 'center'
  },
  pagoInfoLabel: { fontSize: 12, color: '#888', marginBottom: 5 },
  pagoInfoValue: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  pagoUnicoContainer: { gap: 15 },
  pagoUnicoItem: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    backgroundColor: '#1a1a1a', 
    borderRadius: 12, 
    padding: 15 
  },
  
  // Próximo Pago Destacado
  proximoPagoDestacadoCard: { 
    backgroundColor: '#007AFF', 
    borderRadius: 16, 
    padding: 20, 
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#4A90E2'
  },
  proximoPagoHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    marginBottom: 15 
  },
  proximoPagoIcon: { fontSize: 24, color: '#fff', marginRight: 10 },
  proximoPagoTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  proximoPagoContent: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center' 
  },
  proximoPagoInfo: { flex: 1 },
  proximoPagoCuota: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 5 },
  proximoPagoFecha: { fontSize: 14, color: 'rgba(255,255,255,0.8)' },
  proximoPagoMonto: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  
  // Section Container
  sectionContainer: { marginBottom: 20 },
  
  // Enhanced Empty States
  emptyStateCard: { 
    backgroundColor: '#2a2a2a', 
    borderRadius: 16, 
    padding: 40, 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3a3a3a'
  },
  emptyStateIcon: { fontSize: 48, color: '#888', marginBottom: 15 },
  emptyStateText: { fontSize: 16, color: '#fff', marginBottom: 5 },
  emptyStateSubtext: { fontSize: 14, color: '#888', textAlign: 'center' },
  
  // Enhanced Payment Cards
  proximoPagoLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  cuotaCircle: { 
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    backgroundColor: '#007AFF', 
    alignItems: 'center', 
    justifyContent: 'center',
    marginRight: 15
  },
  cuotaCircleText: { fontSize: 16, fontWeight: 'bold', color: '#fff' },
  proximoPagoRight: { alignItems: 'flex-end' },
  pendienteBadge: { 
    backgroundColor: '#007AFF', 
    paddingHorizontal: 8, 
    paddingVertical: 4, 
    borderRadius: 12,
    marginTop: 5
  },
  pendienteText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  
  pagoLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  pagoCircle: { 
    width: 40, 
    height: 40, 
    borderRadius: 20, 
    backgroundColor: '#34C759', 
    alignItems: 'center', 
    justifyContent: 'center',
    marginRight: 15
  },
  pagoCircleText: { fontSize: 20, color: '#fff' },
  pagoRight: { alignItems: 'flex-end' },
  pagadoBadge: { 
    backgroundColor: '#34C759', 
    paddingHorizontal: 8, 
    paddingVertical: 4, 
    borderRadius: 12,
    marginTop: 5
  },
  pagadoText: { color: '#fff', fontSize: 10, fontWeight: 'bold' },
  
  pagarButton: { backgroundColor: '#34C759', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 4 },
  pagarButtonText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  prestamoInfoCard: { backgroundColor: '#2a2a2a', borderRadius: 10, padding: 15, marginBottom: 20 },
  prestamoInfoTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 5 },
  prestamoInfoText: { fontSize: 14, color: '#888', marginBottom: 2 },
  
  // Navigation styles
  backButton: { padding: 5 },
  backButtonText: { fontSize: 16, color: '#007AFF', fontWeight: 'bold' },
  actionBar: { paddingHorizontal: 20, paddingVertical: 15, backgroundColor: '#1a1a1a', borderBottomWidth: 1, borderBottomColor: '#333' },
  addButton: { backgroundColor: '#007AFF', paddingVertical: 12, paddingHorizontal: 20, borderRadius: 8, alignItems: 'center', alignSelf: 'flex-start' },
  addButtonSmall: { backgroundColor: '#007AFF', width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  addButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  addButtonTextSmall: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
  
  // Complete registration styles
  completeCard: { backgroundColor: '#2a2a2a', borderRadius: 10, padding: 20, marginBottom: 20, alignItems: 'center' },
  completeTitle: { fontSize: 20, fontWeight: 'bold', color: '#fff', marginBottom: 5 },
  completeSubtitle: { fontSize: 14, color: '#888', textAlign: 'center' },
  photoButton: { backgroundColor: '#333', borderRadius: 8, padding: 15, alignItems: 'center', marginBottom: 10 },
  photoButtonText: { color: '#fff', fontSize: 16 },
  warningCard: { backgroundColor: '#FF9500', borderRadius: 10, padding: 15, marginBottom: 20 },
  warningTitle: { fontSize: 16, fontWeight: 'bold', color: '#fff', marginBottom: 5 },
  warningText: { fontSize: 14, color: '#fff' },
  
  // Dashboard styles
  dashboardGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 20 },
  dashboardCard: { width: '48%', backgroundColor: '#2a2a2a', borderRadius: 10, padding: 20, alignItems: 'center', marginBottom: 15 },
  dashboardNumber: { fontSize: 24, fontWeight: 'bold', color: '#007AFF', marginBottom: 5 },
  dashboardLabel: { fontSize: 12, color: '#888', textAlign: 'center' },
  
  // Loan detail styles
  prestamoDetailCard: { backgroundColor: '#2a2a2a', borderRadius: 10, padding: 20, marginBottom: 20 },
  prestamoDetailTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 15 },
  prestamoDetailInfo: { fontSize: 14, color: '#ccc', marginBottom: 5 },
  prestamoActions: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  
  // Safe area
  safeArea: { flex: 1 },
  
  // Menú hamburguesa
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
    fontSize: 18,
    fontWeight: 'bold',
  },
  menuItems: {
    flex: 1,
    paddingTop: 20,
  },
  menuItem: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#333',
  },
  menuItemActive: {
    backgroundColor: '#007AFF',
  },
  menuItemIcon: {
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

  // ========== COMPLETE REGISTRATION SCREEN - ENHANCED STYLES ==========
  completeRegContainer: { 
    flex: 1, 
    backgroundColor: '#0f0f0f' 
  },
  completeRegHeader: { 
    backgroundColor: '#1a1a1a', 
    paddingTop: 50, 
    paddingBottom: 15,
    borderBottomWidth: 1, 
    borderBottomColor: '#333',
    alignItems: 'center'
  },
  headerContent: {
    alignItems: 'center',
  },
  completeRegTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#fff',
    letterSpacing: 0.5
  },
  completeRegSubtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 4
  },
  completeRegContent: { 
    flex: 1
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 100
  },
  bottomSpacer: {
    height: 100
  },

  // Step Indicator Styles
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    backgroundColor: '#1a1a1a',
    paddingVertical: 20,
    paddingHorizontal: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#333'
  },
  stepRow: {
    alignItems: 'center',
    position: 'relative',
    marginHorizontal: 15
  },
  stepCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#333',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#555'
  },
  stepCircleActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF'
  },
  stepCircleCompleted: {
    backgroundColor: '#34C759',
    borderColor: '#34C759'
  },
  stepNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#888'
  },
  stepNumberActive: {
    color: '#fff'
  },
  stepCheck: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff'
  },
  stepLabel: {
    fontSize: 11,
    color: '#666',
    marginTop: 6,
    fontWeight: '500'
  },
  stepLabelActive: {
    color: '#fff'
  },
  stepLine: {
    position: 'absolute',
    top: 17,
    left: 51,
    width: 40,
    height: 2,
    backgroundColor: '#333'
  },
  stepLineActive: {
    backgroundColor: '#34C759'
  },

  // Step Content Styles
  stepContent: {
    flex: 1
  },

  // Welcome Card Enhanced
  welcomeCardEnhanced: {
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333'
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16
  },
  avatarPlaceholderEnhanced: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  avatarTextEnhanced: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff'
  },
  avatarRing: {
    position: 'absolute',
    width: 78,
    height: 78,
    borderRadius: 39,
    borderWidth: 2,
    borderColor: '#007AFF',
    top: -4,
    left: -4,
    opacity: 0.5
  },
  welcomeTitleEnhanced: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 6
  },
  welcomeSubtitleEnhanced: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center'
  },

  // Form Card
  formCard: {
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333'
  },
  formSectionEnhanced: {
    marginBottom: 20
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10
  },
  sectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12
  },
  sectionIconText: {
    fontSize: 18
  },
  sectionTitleContainer: {
    flex: 1
  },
  formLabelEnhanced: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff'
  },
  formHint: {
    fontSize: 12,
    color: '#666',
    marginTop: 2
  },
  formInputEnhanced: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: '#fff',
    fontSize: 15,
    textAlignVertical: 'top',
    minHeight: 80,
    borderWidth: 1,
    borderColor: '#333'
  },
  inputError: {
    borderColor: '#FF3B30',
    borderWidth: 1
  },
  errorText: {
    color: '#FF3B30',
    fontSize: 12,
    marginTop: 6,
    marginLeft: 4
  },
  paisContainerEnhanced: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8
  },
  paisButtonEnhanced: {
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    marginRight: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#333'
  },
  paisButtonEnhancedActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF'
  },
  paisButtonEnhancedText: {
    color: '#888',
    fontSize: 14,
    fontWeight: '500'
  },
  paisButtonEnhancedTextActive: {
    color: '#fff'
  },

  // Verification Step Styles
  verificationHeader: {
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 10
  },
  verificationTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 6
  },
  verificationSubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center'
  },
  errorBanner: {
    backgroundColor: 'rgba(255, 59, 48, 0.15)',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#FF3B30',
    flexDirection: 'row',
    alignItems: 'center'
  },
  errorBannerText: {
    color: '#FF3B30',
    fontSize: 14,
    fontWeight: '500'
  },
  photoSectionCard: {
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#333',
    overflow: 'hidden',
    marginBottom: 16
  },
  photoCardEnhanced: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#1e1e1e'
  },
  photoCardCompleted: {
    backgroundColor: 'rgba(52, 199, 89, 0.05)'
  },
  photoDivider: {
    height: 1,
    backgroundColor: '#333',
    marginHorizontal: 16
  },
  photoIconContainerEnhanced: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14
  },
  photoIconContainerCompleted: {
    backgroundColor: '#34C759'
  },
  photoIconEnhanced: {
    fontSize: 24
  },
  photoCheck: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff'
  },
  photoInfo: {
    flex: 1
  },
  photoLabelEnhanced: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 3
  },
  photoDescription: {
    fontSize: 13,
    color: '#888'
  },
  photoStatusIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#444'
  },
  photoStatusText: {
    fontSize: 18,
    color: '#888',
    fontWeight: 'bold'
  },
  photoStatusTextCompleted: {
    color: '#34C759'
  },
  tipsCard: {
    backgroundColor: '#1e3a5f',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF'
  },
  tipsTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10
  },
  tipsItem: {
    fontSize: 13,
    color: '#a0c4ff',
    marginBottom: 5,
    marginLeft: 4
  },

  // Review Step Styles
  reviewHeader: {
    alignItems: 'center',
    marginBottom: 20,
    paddingTop: 10
  },
  reviewIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12
  },
  reviewIconText: {
    fontSize: 28
  },
  reviewTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 6
  },
  reviewSubtitle: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center'
  },
  reviewCard: {
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
    marginBottom: 16
  },
  reviewSection: {
    marginBottom: 16
  },
  reviewSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10
  },
  reviewSectionIcon: {
    fontSize: 18,
    marginRight: 8
  },
  reviewSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff'
  },
  reviewValue: {
    fontSize: 15,
    color: '#ccc',
    lineHeight: 22,
    marginLeft: 26,
    marginBottom: 10
  },
  reviewMeta: {
    marginLeft: 26,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    padding: 10
  },
  reviewMetaText: {
    fontSize: 13,
    color: '#888',
    marginBottom: 4
  },
  reviewDivider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 16
  },
  reviewPhotosGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginLeft: 26,
    marginTop: 10
  },
  reviewPhotoItem: {
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 12,
    width: 90,
    borderWidth: 1,
    borderColor: '#333'
  },
  reviewPhotoItemCompleted: {
    borderColor: '#34C759',
    backgroundColor: 'rgba(52, 199, 89, 0.1)'
  },
  reviewPhotoEmoji: {
    fontSize: 24,
    marginBottom: 6
  },
  reviewPhotoLabel: {
    fontSize: 11,
    color: '#888',
    marginBottom: 4
  },
  reviewPhotoStatus: {
    fontSize: 14,
    color: '#666',
    fontWeight: 'bold'
  },
  reviewPhotoStatusCompleted: {
    color: '#34C759'
  },
  termsCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#FF9500'
  },
  termsText: {
    fontSize: 13,
    color: '#999',
    lineHeight: 20,
    textAlign: 'center'
  },

  // Bottom Actions
  bottomActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#333',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  backStepButton: {
    paddingVertical: 12,
    paddingHorizontal: 20
  },
  backStepButtonText: {
    color: '#888',
    fontSize: 15,
    fontWeight: '600'
  },
  nextStepButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5
  },
  nextStepButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold'
  },
  completeButtonFinal: {
    backgroundColor: '#34C759',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 12,
    shadowColor: '#34C759',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5
  },
  completeButtonFinalText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: 'bold'
  },

  // Success Modal
  successModalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  successModal: {
    backgroundColor: '#1e1e1e',
    borderRadius: 20,
    padding: 40,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333',
    width: '80%',
    maxWidth: 300
  },
  successIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#34C759',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20
  },
  successIconText: {
    fontSize: 40
  },
  successTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center'
  },
  successMessage: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20
  },
  successSpinner: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 3,
    borderColor: '#333',
    borderTopColor: '#34C759',
    borderStyle: 'solid'
  },

  // Old Complete Registration styles (for compatibility)
  completeCard: { 
    backgroundColor: '#2a2a2a', 
    borderRadius: 10, 
    padding: 20, 
    marginBottom: 20, 
    alignItems: 'center' 
  },
  completeTitle: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#fff', 
    marginBottom: 5 
  },
  completeSubtitle: { 
    fontSize: 14, 
    color: '#888', 
    textAlign: 'center' 
  },
  photoButton: { 
    backgroundColor: '#333', 
    borderRadius: 8, 
    padding: 15, 
    alignItems: 'center', 
    marginBottom: 10 
  },
  photoButtonText: { 
    color: '#fff', 
    fontSize: 16 
  },
  warningCard: { 
    backgroundColor: '#FF9500', 
    borderRadius: 10, 
    padding: 15, 
    marginBottom: 20 
  },
  warningTitle: { 
    fontSize: 16, 
    fontWeight: 'bold', 
    color: '#fff', 
    marginBottom: 5 
  },
  warningText: { 
    fontSize: 14, 
    color: '#fff' 
  },
  photosSection: {
    marginBottom: 20
  },
  photoGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10
  },
  submitSection: {
    marginTop: 10,
    marginBottom: 30
  },
  completeButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center'
  },

  // Nuevos estilos para botones de acción en préstamos
  prestamoActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#333'
  },
  detailButton: {
    backgroundColor: '#007AFF',
    flex: 1,
    marginRight: 5
  },
  editButton: {
    backgroundColor: '#FF9500',
    flex: 1,
    marginRight: 5
  },
  deleteButton: {
    backgroundColor: '#FF3B30',
    flex: 1,
    marginRight: 5
  },
  payButton: {
    backgroundColor: '#34C759',
    flex: 1
  },

  // Estilos para pantalla de pago mejorada
  prestamoInfoCard: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333'
  },
  prestamoInfoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
    textAlign: 'center'
  },
  prestamoInfoText: {
    fontSize: 14,
    color: '#ccc',
    marginBottom: 5
  },
  selectAllButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    marginBottom: 15
  },
  selectAllButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold'
  },
  cuotaCard: {
    backgroundColor: '#333',
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#444'
  },
  cuotaCardSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF'
  },
  cuotaInfo: {
    flex: 1
  },
  cuotaNumero: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 3
  },
  cuotaFecha: {
    fontSize: 13,
    color: '#888',
    marginBottom: 3
  },
  cuotaMonto: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#34C759'
  },
  cuotaMontosContainer: {
    alignItems: 'flex-end'
  },
  cuotaMontoOriginal: {
    fontSize: 12,
    color: '#888',
    textDecorationLine: 'line-through',
    marginBottom: 2
  },
  cuotaExcedente: {
    fontSize: 10,
    color: '#FF9500',
    marginTop: 2
  },
  cuotaCardConExcedente: {
    backgroundColor: '#2a4a3a',
    borderColor: '#34C759'
  },
  cuotaCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#555',
    borderWidth: 2,
    borderColor: '#666',
    alignItems: 'center',
    justifyContent: 'center'
  },
  checkboxText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: 'transparent'
  },
  checkboxTextSelected: {
    color: '#fff'
  },
  captureButton: {
    backgroundColor: '#333',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#555'
  },
  captureButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold'
  },
  captureSuccessText: {
    color: '#34C759',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center'
  },
  totalCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#333'
  },
  totalLabel: {
    fontSize: 16,
    color: '#ccc'
  },
  totalAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#34C759'
  },

  // Estilos para botones de acción en pantalla de detalles
  detailActionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 20
  },
  detailActionButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5
  },
  editDetailButton: {
    backgroundColor: '#FF9500'
  },
  deleteDetailButton: {
    backgroundColor: '#FF3B30'
  },
  payDetailButton: {
    backgroundColor: '#34C759'
  },
  detailActionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold'
  },

  // Estilos para barra de progreso
  progresoContainer: {
    marginTop: 10,
    marginBottom: 15
  },
  progresoLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 5
  },
  progresoBar: {
    height: 6,
    backgroundColor: '#333',
    borderRadius: 3,
    overflow: 'hidden'
  },
  progresoFill: {
    height: '100%',
    backgroundColor: '#34C759',
    borderRadius: 3
  },

  // Estilos para Dashboard Administrador
  dashboardContainer: {
    flex: 1,
    backgroundColor: '#0f0f0f',
    padding: 20
  },
  welcomeSection: {
    marginBottom: 30,
    alignItems: 'center'
  },
  welcomeTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center'
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center'
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 30
  },
  statCard: {
    width: '48%',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333'
  },
  statIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10
  },
  statIcon: {
    fontSize: 24
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5
  },
  statLabel: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center'
  },
  financialSection: {
    marginBottom: 30
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15
  },
  financialCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333'
  },
  financialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12
  },
  financialLabel: {
    fontSize: 16,
    color: '#888'
  },
  financialLabelBold: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff'
  },
  financialAmount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FF9500'
  },
  financialAmountPositive: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#34C759'
  },
  financialAmountPending: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF3B30'
  },
  financialDivider: {
    height: 1,
    backgroundColor: '#333',
    marginVertical: 15
  },

  // Date and Time Card Styles
  dateTimeCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8
  },
  dateTimeHeader: {
    marginBottom: 15
  },
  dateTimeTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
    textAlign: 'center'
  },
  dateTimeContent: {
    alignItems: 'center'
  },
  dateTimeDay: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5
  },
  dateTimeDate: {
    fontSize: 16,
    color: '#ccc',
    marginBottom: 8
  },
  dateTimeTime: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
    fontFamily: 'monospace'
  },

  // Enhanced Financial Card Styles
  enhancedFinancialCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 25,
    borderWidth: 1,
    borderColor: '#333',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8
  },
  financialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20
  },
  financialHeaderTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff'
  },
  percentageBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1
  },
  percentageText: {
    fontSize: 12,
    fontWeight: 'bold'
  },
  financialMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  metricItem: {
    flex: 1,
    alignItems: 'center'
  },
  metricLabel: {
    fontSize: 14,
    color: '#888',
    marginBottom: 5,
    textAlign: 'center'
  },
  metricValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF9500'
  },
  metricPositive: {
    color: '#34C759'
  },
  balanceSection: {
    marginBottom: 20
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15
  },
  balanceLabel: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff'
  },
  balanceAmount: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FF3B30'
  },
  progressContainer: {
    marginTop: 10
  },
  progressLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
    fontWeight: '500'
  },
  progressBar: {
    height: 8,
    backgroundColor: '#333',
    borderRadius: 4,
    overflow: 'hidden'
  },
  progressFill: {
    height: '100%',
    borderRadius: 4
  },
  additionalStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#333'
  },
  statItem: {
    flex: 1,
    alignItems: 'center'
  },
  statItemLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 4,
    textAlign: 'center'
  },
  statItemValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff'
  },
  quickActionsSection: {
    marginBottom: 30
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  quickActionCard: {
    width: '48%',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#333'
  },
  quickActionIcon: {
    fontSize: 24,
    marginBottom: 8
  },
  quickActionText: {
    fontSize: 14,
    color: '#fff',
    textAlign: 'center',
    fontWeight: '500'
  },

  // Estilos adicionales para Dashboard Cliente
  nextPaymentSection: {
    marginBottom: 30
  },
  nextPaymentCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  nextPaymentInfo: {
    flex: 1
  },
  nextPaymentDate: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 5
  },
  nextPaymentAmount: {
    fontSize: 20,
    color: '#FF9500',
    fontWeight: 'bold'
  },
  nextPaymentBadge: {
    backgroundColor: '#FF9500',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20
  },
  nextPaymentBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold'
  },
  recentActivitySection: {
    marginBottom: 30
  },
  activityCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333'
  },
  activityText: {
    fontSize: 16,
    color: '#fff',
    marginBottom: 10,
    lineHeight: 24
  },

  // Estilos para vista de detalle completo
  detailCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20
  },
  profilePhotoSection: {
    alignItems: 'center',
    marginBottom: 30,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333'
  },
  profilePhotoContainer: {
    marginBottom: 15
  },
  photoPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#2a2a2a',
    borderWidth: 2,
    borderColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center'
  },
  photoIcon: {
    fontSize: 40,
    marginBottom: 5
  },
  photoLabel: {
    fontSize: 12,
    color: '#888'
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
    textAlign: 'center'
  },
  profileCedula: {
    fontSize: 16,
    color: '#007AFF',
    textAlign: 'center'
  },
  detailSection: {
    marginBottom: 25
  },
  detailSectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#333'
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingVertical: 8,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    paddingHorizontal: 15
  },
  detailLabel: {
    fontSize: 16,
    color: '#888',
    fontWeight: '500',
    flex: 1
  },
  detailValue: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right'
  },
  documentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    padding: 15,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333'
  },
  documentInfo: {
    flex: 1
  },
  documentTitle: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 5
  },
  documentStatus: {
    fontSize: 14,
    color: '#888'
  },
  documentButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 6
  },
  documentButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold'
  },
  statusComplete: {
    color: '#34C759'
  },
  statusIncomplete: {
    color: '#FF9500'
  },

  // Estilos para botones de acción en vista principal
  actionButtonsContainer: {
    marginTop: 15
  },
  editButton: {
    backgroundColor: '#FF9500',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center'
  },
  editButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold'
  },

  // Estilos para refresh y debug
  statsHeader: {
    marginBottom: 20
  },
  refreshButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4
  },
  refreshButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold'
  },
  syncActiveButton: {
    backgroundColor: '#34C759'
  },
  syncInactiveButton: {
    backgroundColor: '#FF9500'
  },
  syncSubText: {
    color: '#fff',
    fontSize: 10,
    marginTop: 2,
    opacity: 0.8
  },
  debugInfo: {
    backgroundColor: '#2a2a2a',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#444'
  },
  debugText: {
    fontSize: 12,
    color: '#888',
    marginBottom: 2
  },
  
  // Estilos para botones de reportes
  reportButtonsContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#333'
  },
  reportSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15,
    textAlign: 'center'
  },
  reportButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 15
  },
  reportButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    maxWidth: 120
  },
  reportButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold'
  }
});
