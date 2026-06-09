import { IQueueProvider } from '@/shared/infra/events';
import { BullMQProvider } from '@/shared/infra/events/implementations/BullMQProvider';

let instance: IQueueProvider | null = null;

export function makeQueueProvider(): IQueueProvider {
  if (!instance) {
    instance = new BullMQProvider();
  }
  return instance;
}
