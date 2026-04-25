// Servidor Express para Render
const express = require('express');
const path = require('path');
const cors = require('cors');
const app = express();
const PORT = process.env.PORT || 10000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'web-build')));

// Rutas
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'web-build', 'index.html'));
});

app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    message: 'Gestor de Préstamos API funcionando',
    timestamp: new Date().toISOString()
  });
});

// API para clientes (simulada)
app.get('/api/clientes', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'API de clientes funcionando'
  });
});

// API para préstamos (simulada)
app.get('/api/prestamos', (req, res) => {
  res.json({
    success: true,
    data: [],
    message: 'API de préstamos funcionando'
  });
});

// Iniciar servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor Gestor de Préstamos funcionando en puerto ${PORT}`);
  console.log(`📱 Accede a: http://localhost:${PORT}`);
});

module.exports = app;
