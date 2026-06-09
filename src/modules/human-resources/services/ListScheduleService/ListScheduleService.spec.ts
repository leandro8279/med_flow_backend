import { Schedule, ScheduleType } from '@/modules/human-resources/entities/Schedule';
import {
  SchedulesRepository,
  ISchedulesRepository,
} from '@/modules/human-resources/repositories/SchedulesRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListScheduleService } from './IListScheduleService';
import { ListScheduleService } from './ListScheduleService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeSchedule(overrides: Partial<Schedule> = {}): Schedule {
  return {
    id: 'uuid-schedule-001',
    staffId: 'uuid-staff-001',
    staff: null as any,
    date: new Date('2026-06-10'),
    startTime: '08:00',
    endTime: '18:00',
    type: ScheduleType.REGULAR,
    isConfirmed: false,
    swappedWith: null,
    metadata: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IListScheduleService.Params> = {}): IListScheduleService.Params => ({
  date: new Date('2026-06-10'),
  staffId: 'uuid-staff-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListScheduleService', () => {
  let schedulesRepository: ISchedulesRepository;
  let service: IListScheduleService;

  beforeEach(() => {
    vi.restoreAllMocks();

    schedulesRepository = new SchedulesRepository();

    service = new ListScheduleService(schedulesRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem agendamentos', () => {
    beforeEach(() => {
      vi.spyOn(schedulesRepository, 'list').mockResolvedValue([
        makeSchedule(),
        makeSchedule({ id: 'uuid-schedule-002', startTime: '18:00', endTime: '22:00' }),
      ]);
    });

    it('deve retornar a lista de agendamentos', async () => {
      const result = await service.execute(makeParams());

      expect(result).toHaveLength(2);
    });

    it('deve repassar os params diretamente ao repositório', async () => {
      const params = makeParams({ staffId: 'uuid-staff-002', date: new Date('2026-07-01') });

      await service.execute(params);

      expect(schedulesRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const schedules = [makeSchedule(), makeSchedule({ id: 'uuid-schedule-002' })];
      vi.spyOn(schedulesRepository, 'list').mockResolvedValue(schedules);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(schedules);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(schedulesRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem agendamentos', () => {
    it('deve retornar lista vazia', async () => {
      vi.spyOn(schedulesRepository, 'list').mockResolvedValue([]);

      const result = await service.execute(makeParams());

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Filtros ───────────────────────────────────────────────────────────────────
  describe('filtros', () => {
    beforeEach(() => {
      vi.spyOn(schedulesRepository, 'list').mockResolvedValue([]);
    });

    it('deve repassar staffId ao repositório', async () => {
      await service.execute(makeParams({ staffId: 'uuid-staff-xyz' }));

      expect(schedulesRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ staffId: 'uuid-staff-xyz' }),
      );
    });

    it('deve repassar date ao repositório', async () => {
      const date = new Date('2026-08-15');

      await service.execute(makeParams({ date }));

      expect(schedulesRepository.list).toHaveBeenCalledWith(expect.objectContaining({ date }));
    });
  });

  // ── Tipos de escala ───────────────────────────────────────────────────────────
  describe('tipos de escala retornados', () => {
    it.each([ScheduleType.REGULAR, ScheduleType.OVERTIME, ScheduleType.ON_CALL, ScheduleType.HOLIDAY])(
      'deve retornar agendamentos do tipo %s',
      async (type) => {
        vi.spyOn(schedulesRepository, 'list').mockResolvedValue([makeSchedule({ type })]);

        const result = await service.execute(makeParams());

        expect(result[0].type).toBe(type);
      },
    );
  });
});
