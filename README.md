# BaseAdapter - Node.js Integration Client

A robust, production-ready integration adapter for connecting custom Node.js applications to IntegrationBridge. Built with Clean Architecture principles and supports both SignalR real-time communication and HTTP webhooks.

## Features

- **🏗️ Clean Architecture**: Separation of concerns with Domain, Application, and Infrastructure layers
- **🔄 Dual Communication**: Support for SignalR (real-time) and HTTP webhooks
- **📦 SQLite Persistence**: Local event and record storage with automatic cleanup
- **🔄 Automatic Retries**: Configurable retry logic for failed events
- **📊 Monitoring**: Built-in health checks, metrics, and statistics
- **🎯 Type Safety**: Full TypeScript definitions included
- **🔧 Extensible**: Easy to extend with custom external service implementations
- **🚀 Production Ready**: Comprehensive logging, error handling, and graceful shutdown

## Quick Start

### Installation

```bash
npm install @integrationbridge/base-adapter
```

### Basic Usage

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

## Architecture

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

## Configuration

The adapter uses a hierarchical configuration system supporting JSON files and environment variables.

### Configuration Files

Create configuration files in the `config/` directory:

**config/default.json** (base configuration):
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

**config/production.json** (production overrides):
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

### Environment Variables

Override configuration with environment variables:

```bash
export SIGNALR_URL="https://your-signalr-hub.com/hubs/outbound-events"
export SIGNALR_SUBSCRIPTION_ID="production-tenant"
export WEBHOOK_PORT=8080
export WEBHOOK_SECRET="your-webhook-secret"
export LOG_LEVEL="info"
```

## Communication Methods

### SignalR (Real-time)

Receive events in real-time via SignalR connection:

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

Receive events via HTTP POST requests:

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

Send events to: `POST http://your-server:3000/webhook/events`

## Custom External Service Integration

Extend the `BaseExternalService` to integrate with your custom application:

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

## Event Processing

### Integration Events

Events follow the IntegrationBridge format:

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

### Custom Event Handlers

Add custom logic for event processing:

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

## Monitoring and Operations

### Health Checks

```javascript
const health = await adapter.getHealth();
console.log('Health status:', health.status); // healthy, degraded, unhealthy
```

### Status Information

```javascript
const status = await adapter.getStatus();
console.log('Adapter status:', {
  running: status.running,
  uptime: status.uptime,
  eventsProcessed: status.statistics.eventsProcessed,
  queueSize: status.queueSize
});
```

### Processing Statistics

```javascript
const fromDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago
const toDate = new Date();

const stats = await adapter.getStatistics(fromDate, toDate);
console.log('Processing statistics:', stats);
```

### Retry Failed Events

```javascript
const retryResult = await adapter.retryFailedEvents({
  maxRetries: 5,
  batchSize: 20
});

console.log(`Retried ${retryResult.successful} events successfully`);
```

## API Endpoints

When webhook server is enabled, these endpoints are available:

- `POST /webhook/events` - Receive integration events
- `GET /health` - Health check endpoint
- `GET /status` - Detailed status information
- `POST /webhook/test` - Test endpoint

## Database

The adapter uses SQLite for local persistence:

### Events Database
- Stores all received integration events
- Tracks processing status and retry counts
- Automatic cleanup of processed events

### Records Database  
- Stores processed custom records
- Maintains relationships and metadata
- Supports search and filtering

## Error Handling and Retries

### Automatic Retries
- Failed events are automatically retried
- Configurable retry count and delay
- Exponential backoff support

### Error Logging
- Comprehensive error logging with context
- Structured logging format
- Multiple log levels and transports

## Production Deployment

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

## Testing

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

## Troubleshooting

### Common Issues

1. **SignalR Connection Fails**
   - Check URL and network connectivity
   - Verify subscription ID
   - Check firewall settings

2. **Webhook Not Receiving Events**
   - Verify port is not in use
   - Check firewall and network configuration
   - Validate webhook URL registration in IntegrationBridge

3. **Database Permission Errors**
   - Ensure write permissions to data directory
   - Check disk space availability

4. **High Memory Usage**
   - Reduce batch size in configuration
   - Enable automatic cleanup
   - Monitor event queue size

### Debug Logging

Enable debug logging for troubleshooting:

```javascript
const adapter = new BaseAdapter({
  logging: {
    level: 'debug',
    console: { enabled: true, colorize: true }
  }
});
```

### Performance Monitoring

Monitor key metrics:
- Event processing rate
- Queue depth
- Memory usage
- Database size
- Error rates

## Examples

See the `examples/` directory for complete usage examples:

- `basic-usage.js` - Basic adapter setup
- `custom-external-service.js` - Custom service integration
- `webhook-only.js` - HTTP webhook only setup
- `signalr-only.js` - SignalR only setup

## API Reference

### BaseAdapter Class

#### Methods

- `constructor(config)` - Create adapter instance
- `initialize()` - Initialize all components
- `start()` - Start the adapter
- `stop()` - Stop the adapter gracefully
- `getStatus()` - Get current status
- `getHealth()` - Get health information
- `processEvent(eventData)` - Process event manually
- `retryFailedEvents(options)` - Retry failed events
- `getStatistics(fromDate, toDate)` - Get processing statistics
- `setExternalService(service)` - Set custom external service
- `onEvent(handler)` - Add event handler

### Configuration Options

See the configuration files in `config/` for complete reference.

## Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details.

## Support

- GitHub Issues: [Report issues](https://github.com/your-org/integration-bridge-adapters/issues)
- Documentation: [Full documentation](https://docs.your-org.com/integration-bridge)
- Examples: See `examples/` directory