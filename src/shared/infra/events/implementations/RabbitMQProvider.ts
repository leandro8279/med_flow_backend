import amqp from 'amqplib';

import { logger } from '../../../helpers/logger';
import type { IQueueProvider, QueueName } from '../IQueueProvider';

export const QUEUES = {
  NOTIFICATIONS: 'hospital.notifications' as QueueName,
  APPOINTMENT_REMINDERS: 'hospital.appointment_reminders' as QueueName,
  EXAM_RESULTS: 'hospital.exam_results' as QueueName,
  MEDICATION_ALERTS: 'hospital.medication_alerts' as QueueName,
} as const;

export const EXCHANGES = {
  HOSPITAL: 'hospital.events',
  NOTIFICATIONS: 'hospital.notifications.exchange',
} as const;

export class RabbitMQProvider implements IQueueProvider {
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;
  private readonly url: string;
  private readonly reconnectDelayMs: number;

  constructor(
    url = process.env['RABBITMQ_URL'] ?? 'amqp://guest:guest@localhost:5672',
    reconnectDelayMs = 5000,
  ) {
    this.url = url;
    this.reconnectDelayMs = reconnectDelayMs;
  }

  async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(this.url);
      this.channel = await this.connection.createChannel();

      await this.channel.assertExchange(EXCHANGES.HOSPITAL, 'topic', { durable: true });
      await this.channel.assertExchange(EXCHANGES.NOTIFICATIONS, 'direct', { durable: true });

      for (const queue of Object.values(QUEUES)) {
        await this.channel.assertQueue(queue, { durable: true });
      }

      await this.channel.bindQueue(QUEUES.NOTIFICATIONS, EXCHANGES.HOSPITAL, 'notification.*');
      await this.channel.bindQueue(
        QUEUES.APPOINTMENT_REMINDERS,
        EXCHANGES.HOSPITAL,
        'appointment.*',
      );
      await this.channel.bindQueue(QUEUES.EXAM_RESULTS, EXCHANGES.HOSPITAL, 'exam.*');

      logger.info('RabbitMQ connected and queues configured');

      this.connection.on('error', (err: Error) =>
        logger.error({ err }, 'RabbitMQ connection error'),
      );
      this.connection.on('close', () => {
        logger.warn('RabbitMQ connection closed, attempting reconnect...');
        setTimeout(() => this.connect(), this.reconnectDelayMs);
      });
    } catch (error) {
      logger.error({ error }, 'RabbitMQ connection failed — running without queue');
    }
  }

  async publish(
    routingKey: string,
    payload: unknown,
    options?: { priority?: number },
  ): Promise<boolean> {
    if (!this.channel) {
      logger.warn({ routingKey }, 'RabbitMQ not available, skipping event publish');
      return false;
    }
    try {
      const message = Buffer.from(JSON.stringify(payload));
      return this.channel.publish(EXCHANGES.HOSPITAL, routingKey, message, {
        persistent: true,
        contentType: 'application/json',
        priority: options?.priority ?? 0,
        timestamp: Date.now(),
      });
    } catch (error) {
      logger.error({ error, routingKey }, 'Failed to publish event');
      return false;
    }
  }

  async consume(queue: QueueName, handler: (message: unknown) => Promise<void>): Promise<void> {
    if (!this.channel) {
      logger.warn({ queue }, 'RabbitMQ not available, skipping consumer setup');
      return;
    }
    await this.channel.prefetch(10);
    await this.channel.consume(queue, async (msg: amqp.ConsumeMessage | null) => {
      if (!msg) return;
      try {
        const payload = JSON.parse(msg.content.toString()) as unknown;
        await handler(payload);
        this.channel!.ack(msg);
      } catch (error) {
        logger.error({ error, queue }, 'Failed to process queue message');
        this.channel!.nack(msg, false, false);
      }
    });
  }

  isAvailable(): boolean {
    return this.channel !== null && this.connection !== null;
  }

  async close(): Promise<void> {
    try {
      await this.channel?.close();
      await this.connection?.close();
      this.channel = null;
      this.connection = null;
      logger.info('RabbitMQ connection closed gracefully');
    } catch (error) {
      logger.error({ error }, 'Error closing RabbitMQ connection');
    }
  }
}
