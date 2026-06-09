export type QueueName =
  | 'hospital.notifications'
  | 'hospital.appointment_reminders'
  | 'hospital.exam_results'
  | 'hospital.medication_alerts';

export interface IQueueProvider {
  connect(): Promise<void>;
  close(): Promise<void>;
  publish(routingKey: string, payload: unknown, options?: { priority?: number }): Promise<boolean>;
  consume(queue: QueueName, handler: (message: unknown) => Promise<void>): Promise<void>;
  isAvailable(): boolean;
}
