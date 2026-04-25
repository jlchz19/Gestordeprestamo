// Tipos compartidos para toda la aplicación

export interface Cliente {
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

export interface Pago {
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

export interface Prestamo {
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
  diaPago: number; // día del mes para pagos por cuota (ej: 2, 15, 30)
  fechaPagoUnico: string | null; // solo para pago único
}
