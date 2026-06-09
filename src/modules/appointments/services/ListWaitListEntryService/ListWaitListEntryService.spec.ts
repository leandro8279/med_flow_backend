import {
  IWaitListEntriesRepository,
  WaitListEntriesRepository,
} from '@/modules/appointments/repositories/WaitListEntriesRepository';
import { WaitListEntry, WaitListStatus } from '@/modules/appointments/entities/WaitListEntry';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListWaitListEntryService } from './IListWaitListEntryService';
import { ListWaitListEntryService } from './ListWaitListEntryService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeWaitListEntry(overrides: Partial<WaitListEntry> = {}): WaitListEntry {
  return {
    id: 'uuid-entry-001',
    patientId: 'uuid-patient-001',
    patient: null,
    doctorId: 'uuid-doctor-001',
    preferredDate: null,
    cancelledAppointmentId: null,
    cancelledAppointment: null,
    status: WaitListStatus.WAITING,
    notifiedAt: null,
    createdAt: new Date('2026-01-01'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IListWaitListEntryService.Params> = {},
): IListWaitListEntryService.Params => ({
  doctorId: 'uuid-doctor-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListWaitListEntryService', () => {
  let waitListEntriesRepository: IWaitListEntriesRepository;
  let service: IListWaitListEntryService;

  beforeEach(() => {
    vi.restoreAllMocks();

    waitListEntriesRepository = new WaitListEntriesRepository();

    service = new ListWaitListEntryService(waitListEntriesRepository);
  });

  it('deve chamar listByDoctorId com o doctorId informado', async () => {
    vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockResolvedValue([]);

    await service.execute(makeParams({ doctorId: 'uuid-doctor-001' }));

    expect(waitListEntriesRepository.listByDoctorId).toHaveBeenCalledWith('uuid-doctor-001');
  });

  it('deve retornar a lista de entradas retornada pelo repositório', async () => {
    const entries = [
      makeWaitListEntry({ id: 'uuid-entry-001' }),
      makeWaitListEntry({ id: 'uuid-entry-002', patientId: 'uuid-patient-002' }),
    ];
    vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockResolvedValue(entries);

    const result = await service.execute(makeParams());

    expect(result).toHaveLength(2);
    expect(result).toEqual(entries);
  });

  it('deve retornar array vazio quando não houver entradas na fila', async () => {
    vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockResolvedValue([]);

    const result = await service.execute(makeParams());

    expect(result).toEqual([]);
  });

  it('deve chamar listByDoctorId apenas uma vez por execução', async () => {
    vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockResolvedValue([]);

    await service.execute(makeParams());

    expect(waitListEntriesRepository.listByDoctorId).toHaveBeenCalledTimes(1);
  });

  it('deve propagar erros lançados pelo repositório', async () => {
    vi.spyOn(waitListEntriesRepository, 'listByDoctorId').mockRejectedValue(
      new Error('Database error'),
    );

    await expect(service.execute(makeParams())).rejects.toThrowError('Database error');
  });
});
