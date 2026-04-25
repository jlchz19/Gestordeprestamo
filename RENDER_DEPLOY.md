# 🚀 Despliegue en Render

## 📋 **Preparación para Render**

Render es una excelente opción para desplegar tu aplicación web de Gestor de Préstamos.

## ⚙️ **Pasos para Desplegar en Render**

### **1. Preparar el Repositorio**
El repositorio ya está listo en GitHub:
👉 https://github.com/jlchz19/Gestordeprestamo

### **2. Configurar Cuenta en Render**
1. Ve a https://render.com
2. Crea una cuenta o inicia sesión con GitHub
3. Conecta tu cuenta de GitHub

### **3. Crear el Web Service**
1. **Dashboard de Render** → **New +** → **Web Service**
2. **Connect Repository**: Selecciona `Gestordeprestamo`
3. **Configuración**:
   ```
   Name: gestor-prestamos
   Environment: Node
   Build Command: npm install && npm run build
   Start Command: npm start
   ```

### **4. Configurar Variables de Entorno**
En Render → Environment Variables:
```
NODE_ENV=production
PORT=10000
```

### **5. Configurar Firebase (Opcional)**
Si quieres sincronización con Firebase:
```
FIREBASE_API_KEY=tu_api_key
FIREBASE_PROJECT_ID=tu_project_id
FIREBASE_AUTH_DOMAIN=tu_projecto.firebaseapp.com
```

## 🔧 **Configuración Automática**

### **render.yaml**
El archivo `render.yaml` ya está configurado para:
- ✅ Build automático
- ✅ Health checks
- ✅ Variables de entorno
- ✅ Servidor Express

### **server.js**
Servidor Express listo para:
- ✅ Servir archivos estáticos
- ✅ API endpoints
- ✅ Health checks
- ✅ CORS configurado

## 📱 **Características en Render**

### **✅ Funcionalidad Web Completa**
- Gestión de clientes
- Sistema de préstamos
- Dashboard administrativo
- Reportes PDF/CSV
- Sincronización Firebase

### **✅ URL Pública**
Una vez desplegado, tendrás:
```
https://gestor-prestamos.onrender.com
```

### **✅ SSL Automático**
- HTTPS incluido
- Certificado SSL gratuito
- URL segura

### **✅ Despliegue Automático**
- Cada push a GitHub
- Build automático
- Despliegue continuo

## 🚀 **Comandos Útiles**

### **Local Development**
```bash
# Instalar dependencias
npm install

# Build para web
npm run build

# Iniciar servidor local
npm run serve

# Development concurrente
npm run dev
```

### **Deploy Commands**
```bash
# Build para Render
npm run build:render

# Verificar build
ls web-build/
```

## 📊 **Monitoreo en Render**

### **Health Checks**
- `/api/health` - Estado del API
- `/` - Aplicación principal
- Logs en tiempo real

### **Métricas**
- Uso de CPU
- Memoria RAM
- Tráfico de red
- Tiempo de respuesta

## 🔥 **Integración con Firebase**

### **Configuración en Render**
1. Ve a tu Web Service en Render
2. Environment → Add Environment Variable
3. Agrega tus credenciales de Firebase

### **Variables de Firebase**
```
FIREBASE_API_KEY=AIzaSy...
FIREBASE_AUTH_DOMAIN=gestor-cobros.firebaseapp.com
FIREBASE_PROJECT_ID=gestor-cobros
FIREBASE_STORAGE_BUCKET=gestor-cobros.appspot.com
FIREBASE_MESSAGING_SENDER_ID=123456789
FIREBASE_APP_ID=1:123456789:web:abc123
```

## 🌐 **Acceso a la Aplicación**

### **Una vez desplegado:**
1. **URL Principal**: https://gestor-prestamos.onrender.com
2. **API Health**: https://gestor-prestamos.onrender.com/api/health
3. **Clientes API**: https://gestor-prestamos.onrender.com/api/clientes

### **Usuarios de prueba:**
- **Administrador**: admin / admin123
- **Cliente**: cliente / cliente123

## 🎯 **Ventajas de Render**

### **✅ Fácil de Usar**
- Conexión con GitHub
- Despliegue automático
- Interfaz amigable

### **✅ Características Profesionales**
- SSL gratuito
- Dominios personalizados
- Logs en tiempo real
- Monitoreo

### **✅ Escalable**
- Plan gratuito generoso
- Escalabilidad automática
- Global CDN

### **✅ Perfecto para React/Expo**
- Soporte nativo
- Build automático
- Optimizado para web

## 🚨 **Consideraciones**

### **Limitaciones Gratuitas**
- 750 horas/mes
- 100GB bandwidth
- Sin custom domain (en plan gratuito)

### **Recomendaciones**
- Usa el plan gratuito para empezar
- Actualiza a plan pago si necesitas más
- Monitorea el uso regularmente

## 🎉 **Resultado Final**

**Tu aplicación estará disponible en:**
```
https://gestor-prestamos.onrender.com
```

**Con todas las características:**
- ✅ Gestión completa de préstamos
- ✅ Sincronización Firebase
- ✅ Dashboard en tiempo real
- ✅ Reportes PDF/CSV
- ✅ Interfaz moderna
- ✅ SSL y seguridad

**¡Listo para compartir con tus usuarios!** 🚀
