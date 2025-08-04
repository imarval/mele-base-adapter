/**
 * Basic Usage Example
 * Demonstrates how to use the BaseAdapter
 */

const { BaseAdapter } = require('../index');

async function main() {
  // Create adapter instance with custom configuration
  const adapter = new BaseAdapter({
    app: {
      name: 'MyCustomApp',
      version: '1.0.0'
    },
    signalR: {
      enabled: true,
      url: 'http://localhost:5000/hubs/outbound-events',
      subscriptionId: 'my-tenant-id'
    },
    webhook: {
      enabled: true,
      port: 3000,
      host: '0.0.0.0'
    },
    externalService: {
      enabled: false // Will use default BaseExternalService
    },
    logging: {
      level: 'info',
      console: { enabled: true, colorize: true }
    }
  });

  try {
    // Initialize and start the adapter
    console.log('Starting BaseAdapter...');
    await adapter.start();

    // Add custom event handler
    adapter.onEvent((event) => {
      console.log('Custom event handler:', {
        eventId: event.eventId,
        eventType: event.eventType,
        entityType: event.entityType
      });
    });

    // Log status
    const status = await adapter.getStatus();
    console.log('Adapter Status:', JSON.stringify(status, null, 2));

    // Log health
    const health = await adapter.getHealth();
    console.log('Adapter Health:', JSON.stringify(health, null, 2));

    console.log('BaseAdapter is running...');
    console.log(`Webhook URL: http://localhost:3000/webhook/events`);
    console.log('Press Ctrl+C to stop');

    // Example: Manually process an event
    setTimeout(async () => {
      try {
        console.log('Processing test event...');
        
        const testEvent = {
          eventType: 'Create',
          entityType: 'Product',
          eventId: 'test-event-' + Date.now(),
          timeStamp: new Date().toISOString(),
          payload: {
            data: {
              name: 'Test Product',
              price: 19.99,
              description: 'This is a test product'
            }
          },
          sourceSystem: {
            erpName: 'TestERP',
            instanceId: 'test-instance'
          }
        };

        const result = await adapter.processEvent(testEvent);
        console.log('Test event result:', result);

      } catch (error) {
        console.error('Error processing test event:', error.message);
      }
    }, 5000);

    // Example: Get statistics after some time
    setTimeout(async () => {
      try {
        const fromDate = new Date(Date.now() - 24 * 60 * 60 * 1000); // 24 hours ago
        const toDate = new Date();
        
        const stats = await adapter.getStatistics(fromDate, toDate);
        console.log('Processing Statistics:', JSON.stringify(stats, null, 2));

      } catch (error) {
        console.error('Error getting statistics:', error.message);
      }
    }, 10000);

  } catch (error) {
    console.error('Error starting adapter:', error.message);
    process.exit(1);
  }
}

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run the example
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}