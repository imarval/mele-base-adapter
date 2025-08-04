# BaseAdapter - Node.js Cliente de integración

Un adaptador de integración robusto y listo para producción que conecta aplicaciones personalizadas de Node.js con IntegrationBridge. Construido con principios de Arquitectura Limpia y soporta tanto comunicación en tiempo real con SignalR como webhooks HTTP.

## Características

- **🏗️ Clean Architecture**: Separación de responsabilidades con capas de Dominio, Aplicación e Infraestructura
- **🔄 Comunicación Dual**: Soporte para SignalR (tiempo real) y webhooks HTTP
- **📦 Persistencia**: Almacenamiento local de eventos y registros con limpieza automática
- **🔄 Reintentos Automáticos**: Lógica de reintentos configurable para eventos fallidos
- **📊 Monitoreo**: Chequeos de salud, métricas y estadísticas incorporadas
- **🎯 Seguridad de Tipos**: Definiciones completas de TypeScript incluidas
- **🔧 Extensible**: Fácil de extender con implementaciones personalizadas de servicios externos
- **🚀 Listo para Producción**: Comprehensive logging, error handling, and graceful shutdown

## Inicio Rápido

### Instalación

```bash
npm install @integrationbridge/base-adapter
```

### Uso Básico
```javascript
const { BaseAdapter } = require('@integrationbridge/base-adapter');

async function main() {
  // Create adapter instance
  const adapter = new BaseAdapter({
    signalR: {
      enabled: true,
      url: 'http://localhost:5000/hubs/outbound-events',
      subscriptionId: 'your-tenant-id'
    },
    webhook: {
      enabled: true,
      port: 3000
    }
  });

  // Start the adapter
  await adapter.start();
  
  console.log('Adapter is running!');
  console.log(`Webhook URL: http://localhost:3000/webhook/events`);
}

main().catch(console.error);
```

## Arquitectura

```
BaseAdapter/
├── src/
│   ├── domain/                 # Business logic and entities
│   │   ├── entities/          # Domain entities (IntegrationEvent, CustomRecord)
│   │   ├── interfaces/        # Repository and service contracts
│   │   └── services/          # Domain services
│   ├── infrastructure/        # External concerns
│   │   ├── signalr/          # SignalR client implementation
│   │   ├── http/             # HTTP webhook server
│   │   ├── database/         # SQLite repositories
│   │   └── external/         # External service integrations
│   └── application/          # Use cases and orchestration
│       ├── use-cases/        # Application use cases
│       └── services/         # Application services
├── config/                   # Configuration files
└── examples/                # Usage examples
```

## Configuración

El adaptador utiliza un sistema de configuración jerárquico que soporta archivos JSON y variables de entorno.

### Archivos de Configuración

Crea archivos de configuración en el directorio `config/`:

**config/default.json** (configuración base):
```json
{
  "signalR": {
    "enabled": true,
    "url": "http://localhost:5000/hubs/outbound-events",
    "subscriptionId": "your-tenant-id"
  },
  "webhook": {
    "enabled": true,
    "port": 3000,
    "secret": null
  },
  "database": {
    "events": { "path": "./data/events.db" },
    "records": { "path": "./data/records.db" }
  },
  "processing": {
    "batchSize": 10,
    "maxRetries": 3
  }
}
```

**config/production.json** (sobreescrituras para producción):
```json
{
  "signalR": {
    "url": "https://integration-bridge.yourdomain.com/hubs/outbound-events"
  },
  "webhook": {
    "secret": "your-webhook-secret"
  },
  "logging": {
    "level": "warn",
    "file": { "enabled": true }
  }
}
```

### Variables de Entorno

Sobrescribe la configuración con variables de entorno:

```bash
export SIGNALR_URL="https://your-signalr-hub.com/hubs/outbound-events"
export SIGNALR_SUBSCRIPTION_ID="production-tenant"
export WEBHOOK_PORT=8080
export WEBHOOK_SECRET="your-webhook-secret"
export LOG_LEVEL="info"
```

## Métodos de Comunicación

### SignalR (Real-time)

Recibe eventos en tiempo real mediante conexión SignalR:
```javascript
const adapter = new BaseAdapter({
  signalR: {
    enabled: true,
    url: 'http://localhost:5000/hubs/outbound-events',
    subscriptionId: 'your-tenant-id',
    autoReconnect: true
  }
});
```

### HTTP Webhooks

Recibe eventos mediante peticiones HTTP POST:

```javascript
const adapter = new BaseAdapter({
  webhook: {
    enabled: true,
    port: 3000,
    secret: 'your-webhook-secret', // Optional signature validation
    cors: { enabled: true },
    rateLimit: { max: 100 }
  }
});
```

Envía eventos a: `POST http://your-server:3000/webhook/events`

## Integración con Servicios Externos Personalizados

Extiende `BaseExternalService` para integrar con tu aplicación personalizada:
```javascript
const { BaseAdapter, BaseExternalService } = require('@integrationbridge/base-adapter');

class MyAppService extends BaseExternalService {
  constructor(config, logger) {
    super(config, logger);
    this.serviceName = 'MyApp';
    this.supportedEntityTypes = ['Product', 'User', 'Order'];
  }

  async connect(config) {
    // Initialize connection to your app
    this.apiClient = new MyAppClient(config);
    return await this.apiClient.connect();
  }

  async createRecord(entityType, data, options) {
    // Create record in your app
    return await this.apiClient.create(entityType, data);
  }

  async updateRecord(entityType, externalId, data, options) {
    // Update record in your app
    return await this.apiClient.update(entityType, externalId, data);
  }

  // Implement other methods as needed...
}

// Use with adapter
const adapter = new BaseAdapter();
adapter.setExternalService(new MyAppService(config, logger));
```

## Procesamiento de Eventos

### Eventos de Integración

Los eventos siguen el formato de IntegrationBridge:

```javascript
{
  "eventType": "Create",           // Create, Update, Delete, Sync
  "entityType": "Product",         // Product, User, Store, etc.
  "eventId": "unique-event-id",
  "timeStamp": "2024-01-01T00:00:00Z",
  "sourceSystem": {
    "erpName": "MyERP",
    "instanceId": "prod-instance"
  },
  "payload": {
    "data": {
      "name": "Product Name",
      "price": 19.99,
      "description": "Product description"
    }
  },
  "context": {
    "header": {
      "tenantId": "tenant-123",
      "correlationId": "correlation-456"
    },
    "retryCount": 0
  }
}
```

### Manejadores de Eventos Personalizados

Añade lógica personalizada para el procesamiento de eventos:

```javascript
// Global event handler
adapter.onEvent((event) => {
  console.log('Processing event:', event.eventId);
  
  // Add custom business logic here
  if (event.entityType === 'Product') {
    // Handle product-specific logic
  }
});

// Manual event processing
const result = await adapter.processEvent(eventData);
console.log('Processing result:', result);
```

## Monitoreo y Operaciones

### Health Checks

```javascript
const health = await adapter.getHealth();
console.log('Health status:', health.status); // healthy, degraded, unhealthy
```

### Información de Estado
```javascript
const status = await adapter.getStatus();
console.log('Adapter status:', {
  running: status.running,
  uptime: status.uptime,
  eventsProcessed: status.statistics.eventsProcessed,
  queueSize: status.queueSize
});
```

### Estadísticas de Procesamiento

```javascript
const fromDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago
const toDate = new Date();

const stats = await adapter.getStatistics(fromDate, toDate);
console.log('Processing statistics:', stats);
```

### Reintentar Eventos Fallidos

```javascript
const retryResult = await adapter.retryFailedEvents({
  maxRetries: 5,
  batchSize: 20
});

console.log(`Retried ${retryResult.successful} events successfully`);
```

## API Endpoints

Cuando el servidor webhook está activo, estos endpoints están disponibles:

- `POST /webhook/events` - Recibe eventos de integración
- `GET /health` - Health check endpoint
- `GET /status` - Información detallada de estado
- `POST /webhook/test` - Test endpoint

## Base de Datos

El adaptador usa SQLite para persistencia local:

### Base de Datos de Eventos
- Almacena todos los eventos de integración recibidos
- Rastrea estado de procesamiento y conteo de reintentos
- Limpieza automática de eventos procesados

### Base de Datos de Registros
- Almacena registros personalizados procesados
- Mantiene relaciones y metadatos
- Soporta búsqueda y filtrado

## Manejo de Errores y Reintentos

### Reintentos Automáticos
- Los eventos fallidos se reintentan automáticamente
- Conteo de reintentos y demora configurables
- Soporte para retroceso exponencial

### Registro de Errores
- Registro de errores completo con contexto
- Formato de logs estructurado
- Múltiples niveles de log y transportes

## Despliegue en Producción

### Docker

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "index.js"]
```

### Docker Compose

```yaml
version: '3.8'
services:
  base-adapter:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - SIGNALR_URL=https://your-hub.com/hubs/outbound-events
      - WEBHOOK_SECRET=your-secret
    volumes:
      - ./data:/app/data
      - ./logs:/app/logs
    restart: unless-stopped
```

### Process Manager (PM2)

```json
{
  "name": "base-adapter",
  "script": "index.js",
  "instances": 1,
  "exec_mode": "cluster",
  "env": {
    "NODE_ENV": "production",
    "PORT": 3000
  },
  "log_file": "./logs/app.log",
  "out_file": "./logs/out.log",
  "error_file": "./logs/error.log",
  "merge_logs": true,
  "time": true
}
```

## Pruebas

### Unit Tests

```bash
npm test
```

### Integration Tests

```bash
npm run test:integration
```

### Test Coverage

```bash
npm run test:coverage
```

### Manual Testing

Send test events to your webhook:

```bash
curl -X POST http://localhost:3000/webhook/events \
  -H "Content-Type: application/json" \
  -d '{
    "eventType": "Create",
    "entityType": "Product",
    "eventId": "test-123",
    "timeStamp": "2024-01-01T00:00:00Z",
    "payload": {
      "data": {
        "name": "Test Product",
        "price": 19.99
      }
    }
  }'
```

## Solución de Problemas

### Problemas Comunes

1. **Falla la Conexión SignalR**
- Verifica URL y conectividad de red
- Confirma ID de suscripción
- Revisa configuración de firewall
  
2. **Webhook no Recibe Eventos**
   - Verifica que el puerto no esté en uso
   - Revisa configuración de firewall y red
   - Valida registro de URL webhook en API Integracion

3. **High Memory Usage**
   - Reduce tamaño de lote en configuración
   - Activa limpieza automática
   - Monitorea tamaño de cola de eventos

### Registro de Depuración

Activa registro de depuración para solución de problemas:

```javascript
const adapter = new BaseAdapter({
  logging: {
    level: 'debug',
    console: { enabled: true, colorize: true }
  }
});
```

### Monitoreo de Rendimiento

Monitorea métricas clave:
- Tasa de procesamiento de eventos
- Uso de memoria
- Tasa de errores

## Ejemplos

Consulta el directorio `examples/` para ejemplos completos de uso:

- `basic-usage.js` - Configuración básica del adaptador
- `custom-external-service.js` - Integración de servicio personalizado
- `webhook-only.js` - Configuración solo con webhook
- `signalr-only.js` - Configuración solo con SignalR

## Referencia de API

### Clase BaseAdapter

### Configuration Options

Consulta los archivos de configuración en `config/` para referencia completa.

## Contribución

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details.
---
