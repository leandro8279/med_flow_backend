import { EntryType, MedicalEntry } from '@/modules/medical-records/entities/MedicalEntry';
import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';
import {
  IMedicalEntriesRepository,
  MedicalEntriesRepository,
} from '@/modules/medical-records/repositories/MedicalEntriesRepository';
import {
  IMedicalRecordsRepository,
  MedicalRecordsRepository,
} from '@/modules/medical-records/repositories/MedicalRecordsRepository';
import { Role } from '@/modules/users/enums/Role';

import { ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IAddMedicalEntryService } from './IAddMedicalEntryService';
import { AddMedicalEntryService } from './AddMedicalEntryService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeMedicalRecord(overrides: Partial<MedicalRecord> = {}): MedicalRecord {
  return {
    id: 'uuid-record-001',
    patientId: 'uuid-patient-001',
    patient: null as any,
    entries: [],
    prescriptions: [],
    examOrders: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeMedicalEntry(overrides: Partial<MedicalEntry> = {}): MedicalEntry {
  return {
    id: 'uuid-entry-001',
    medicalRecordId: 'uuid-record-001',
    medicalRecord: null as any,
    authorId: 'uuid-user-001',
    author: null as any,
    type: EntryType.CLINICAL_EVOLUTION,
    content: 'Paciente apresenta melhora.',
    cid10: null,
    signedAt: null,
    signatureHash: null,
    isAmended: false,
    amendments: [],
    createdAt: new Date('2026-06-01T09:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<IAddMedicalEntryService.Params> = {}): IAddMedicalEntryService.Params => ({
  role: Role.DOCTOR,
  userId: 'uuid-user-001',
  type: EntryType.CLINICAL_EVOLUTION,
  content: 'Paciente apresenta melhora.',
  medicalRecordId: 'uuid-record-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('AddMedicalEntryService', () => {
  let medicalEntriesRepository: IMedicalEntriesRepository;
  let medicalRecordsRepository: IMedicalRecordsRepository;
  let service: IAddMedicalEntryService;

  beforeEach(() => {
    vi.restoreAllMocks();

    medicalEntriesRepository = new MedicalEntriesRepository();
    medicalRecordsRepository = new MedicalRecordsRepository();

    service = new AddMedicalEntryService(medicalEntriesRepository, medicalRecordsRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord());
      vi.spyOn(medicalEntriesRepository, 'create').mockResolvedValue(makeMedicalEntry());
    });

    it('deve retornar o registro criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-entry-001', medicalRecordId: 'uuid-record-001' });
    });

    it('deve criar o registro com authorId igual ao userId recebido', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(medicalEntriesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ authorId: 'uuid-user-001' }),
      );
    });

    it('deve criar o registro com o medicalRecordId do prontuário encontrado', async () => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord({ id: 'uuid-record-real' }));

      await service.execute(makeParams());

      expect(medicalEntriesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ medicalRecordId: 'uuid-record-real' }),
      );
    });

    it('deve criar o registro com type, content e cid10 corretos', async () => {
      await service.execute(makeParams({ type: EntryType.ANAMNESIS, content: 'Queixa principal: dor.', cid10: 'J06' }));

      expect(medicalEntriesRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ type: EntryType.ANAMNESIS, content: 'Queixa principal: dor.', cid10: 'J06' }),
      );
    });

    it('deve buscar o prontuário pelo medicalRecordId recebido', async () => {
      await service.execute(makeParams({ medicalRecordId: 'uuid-record-001' }));

      expect(medicalRecordsRepository.findById).toHaveBeenCalledWith('uuid-record-001');
    });
  });

  // ── Prontuário não encontrado ─────────────────────────────────────────────────
  describe('quando o prontuário não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve criar registro quando prontuário não existe', async () => {
      vi.spyOn(medicalEntriesRepository, 'create').mockResolvedValue(makeMedicalEntry());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(medicalEntriesRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Restrição de enfermeiro ───────────────────────────────────────────────────
  describe('quando o role é NURSE', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord());
    });

    it('deve permitir NURSE adicionar CLINICAL_EVOLUTION', async () => {
      vi.spyOn(medicalEntriesRepository, 'create').mockResolvedValue(makeMedicalEntry());

      await expect(
        service.execute(makeParams({ role: Role.NURSE, type: EntryType.CLINICAL_EVOLUTION })),
      ).resolves.not.toThrow();
    });

    it.each([EntryType.ANAMNESIS, EntryType.PHYSICAL_EXAM, EntryType.PROCEDURE, EntryType.OBSERVATION])(
      'deve lançar ForbiddenError quando NURSE tenta adicionar %s',
      async (type) => {
        await expect(service.execute(makeParams({ role: Role.NURSE, type }))).rejects.toThrowError(ForbiddenError);
      },
    );

    it.each([EntryType.ANAMNESIS, EntryType.PHYSICAL_EXAM, EntryType.PROCEDURE, EntryType.OBSERVATION])(
      'não deve criar registro quando NURSE tenta adicionar %s',
      async (type) => {
        vi.spyOn(medicalEntriesRepository, 'create').mockResolvedValue(makeMedicalEntry());

        await expect(service.execute(makeParams({ role: Role.NURSE, type }))).rejects.toThrowError(ForbiddenError);

        expect(medicalEntriesRepository.create).not.toHaveBeenCalled();
      },
    );
  });

  // ── Outros roles sem restrição ────────────────────────────────────────────────
  describe('quando o role não é NURSE', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord());
      vi.spyOn(medicalEntriesRepository, 'create').mockResolvedValue(makeMedicalEntry());
    });

    it.each([Role.DOCTOR, Role.ADMIN])(
      'deve permitir %s adicionar qualquer tipo de registro',
      async (role) => {
        for (const type of Object.values(EntryType)) {
          await expect(service.execute(makeParams({ role, type }))).resolves.not.toThrow();
        }
      },
    );
  });
});
