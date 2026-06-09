import { Queue, Worker, type Job, type ConnectionOptions } from 'bullmq';

import { logger } from '../../../helpers/logger';
import type { IQueueProvider, QueueName } from '../IQueueProvider';

const ROUTING_TABLE: Record<string, QueueName> = {
  'appointment': 'hospital.appointment_reminders',
  'notification': 'hospital.notifications',
  'exam': 'hospital.exam_results',
  'medication': 'hospital.medication_alerts',
};

function resolveQueue(routingKey: string): QueueName {
  const prefix = routingKey.split('.')[0] ?? '';
  return ROUTING_TABLE[prefix] ?? 'hospital.notifications';
}

export class BullMQProvider implements IQueueProvider {
  private readonly redisUrl: string | null;
  private readonly connection: ConnectionOptions | null;
  private readonly queues = new Map<QueueName, Queue>();
  private readonly workers = new Map<QueueName, Worker>();
  private connected = false;

  constructor() {
    const redisUrl = process.env['REDIS_URL'];
    if (!redisUrl) {
      this.redisUrl = null;
      this.connection = null;

      return;
    }
    this.redisUrl = redisUrl;
    this.connection = {
      url: redisUrl,
      maxRetriesPerRequest: null,
      enableOfflineQueue: false,
    };
  }

  async connect(): Promise<void> {
    if (!this.connection) return;

    try {
      for (const queueName of Object.values(ROUTING_TABLE) as QueueName[]) {
        const queue = new Queue(queueName, {
          connection: this.connection,
          defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 1000 } },
        });
        this.queues.set(queueName, queue);
      }
      this.connected = true;
      logger.info('BullMQ connected — queues initialized');
    } catch (error) {
      logger.error({ error }, 'BullMQ connection failed — running without queue');
    }
  }

  async publish(
    routingKey: string,
    payload: unknown,
    options?: { priority?: number },
  ): Promise<boolean> {
    const queueName = resolveQueue(routingKey);
    const queue = this.queues.get(queueName);

    if (!queue) {
      logger.warn({ routingKey }, 'BullMQ not available, skipping event publish');
      return false;
    }
    try {
      await queue.add(routingKey, payload, { priority: options?.priority ?? 0 });
      return true;
    } catch (error) {
      logger.error({ error, routingKey }, 'Failed to publish event');
      return false;
    }
  }

  async consume(queue: QueueName, handler: (message: unknown) => Promise<void>): Promise<void> {
    if (!this.connected || !this.connection) {
      logger.warn({ queue }, 'BullMQ not available, skipping consumer setup');
      return;
    }
    const worker = new Worker(
      queue,
      async (job: Job) => {
        await handler(job.data as unknown);
      },
      { connection: this.connection, concurrency: 10 },
    );

    worker.on('failed', (job, err) => {
      logger.error({ err, queue, jobId: job?.id }, 'BullMQ job failed');
    });

    this.workers.set(queue, worker);
    logger.info({ queue }, 'BullMQ consumer registered');
  }

  isAvailable(): boolean {
    return this.connected && this.queues.size > 0;
  }

  async close(): Promise<void> {
    if (!this.connected) return;
    try {
      await Promise.all([
        ...[...this.workers.values()].map((w) => w.close()),
        ...[...this.queues.values()].map((q) => q.close()),
      ]);
      this.workers.clear();
      this.queues.clear();
      this.connected = false;
      logger.info('BullMQ connections closed gracefully');
    } catch (error) {
      logger.error({ error }, 'Error closing BullMQ connections');
    }
  }
}
