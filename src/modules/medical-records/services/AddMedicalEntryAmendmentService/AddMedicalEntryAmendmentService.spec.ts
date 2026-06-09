import { MedicalEntry, EntryType } from '@/modules/medical-records/entities/MedicalEntry';
import { MedicalEntryAmendment } from '@/modules/medical-records/entities/MedicalEntryAmendment';
import {
  MedicalEntriesRepository,
  IMedicalEntriesRepository,
} from '@/modules/medical-records/repositories/MedicalEntriesRepository';
import {
  MedicalEntryAmendmentsRepository,
  IMedicalEntryAmendmentsRepository,
} from '@/modules/medical-records/repositories/MedicalEntryAmendmentsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IAddMedicalEntryAmendmentService } from './IAddMedicalEntryAmendmentService';
import { AddMedicalEntryAmendmentService } from './AddMedicalEntryAmendmentService';

// ── Factories ────────────────────────────────────────────────────────────────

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
    signedAt: new Date('2026-06-01T10:00:00.000Z'),
    signatureHash: 'abc123',
    isAmended: false,
    amendments: [],
    createdAt: new Date('2026-06-01T09:00:00.000Z'),
    ...overrides,
  };
}

function makeAmendment(overrides: Partial<MedicalEntryAmendment> = {}): MedicalEntryAmendment {
  return {
    id: 'uuid-amendment-001',
    entryId: 'uuid-entry-001',
    entry: null as any,
    authorId: 'uuid-user-001',
    author: null as any,
    content: 'Adendo: pressão arterial 120/80.',
    createdAt: new Date('2026-06-02T10:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IAddMedicalEntryAmendmentService.Params> = {},
): IAddMedicalEntryAmendmentService.Params => ({
  entryId: 'uuid-entry-001',
  userId: 'uuid-user-001',
  content: 'Adendo: pressão arterial 120/80.',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('AddMedicalEntryAmendmentService', () => {
  let medicalEntriesRepository: IMedicalEntriesRepository;
  let medicalEntryAmendmentsRepository: IMedicalEntryAmendmentsRepository;
  let service: IAddMedicalEntryAmendmentService;

  beforeEach(() => {
    vi.restoreAllMocks();

    medicalEntriesRepository = new MedicalEntriesRepository();
    medicalEntryAmendmentsRepository = new MedicalEntryAmendmentsRepository();

    service = new AddMedicalEntryAmendmentService(
      medicalEntryAmendmentsRepository,
      medicalEntriesRepository,
    );
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o registro existe e está assinado', () => {
    beforeEach(() => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(makeMedicalEntry());
      vi.spyOn(medicalEntryAmendmentsRepository, 'create').mockResolvedValue(makeAmendment());
      vi.spyOn(medicalEntriesRepository, 'update').mockResolvedValue(makeMedicalEntry({ isAmended: true }));
    });

    it('deve retornar o adendo criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-amendment-001', entryId: 'uuid-entry-001' });
    });

    it('deve criar o adendo com entryId, authorId e content corretos', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001', content: 'Adendo: pressão arterial 120/80.' }));

      expect(medicalEntryAmendmentsRepository.create).toHaveBeenCalledWith({
        entryId: 'uuid-entry-001',
        authorId: 'uuid-user-001',
        content: 'Adendo: pressão arterial 120/80.',
      });
    });

    it('deve marcar o registro como isAmended = true', async () => {
      await service.execute(makeParams());

      expect(medicalEntriesRepository.update).toHaveBeenCalledWith(
        'uuid-entry-001',
        expect.objectContaining({ isAmended: true }),
      );
    });

    it('deve usar o id do registro encontrado para atualizar', async () => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(makeMedicalEntry({ id: 'uuid-entry-real' }));

      await service.execute(makeParams());

      expect(medicalEntriesRepository.update).toHaveBeenCalledWith('uuid-entry-real', expect.anything());
    });

    it('deve retornar exatamente o adendo retornado pelo repositório', async () => {
      const amendment = makeAmendment({ id: 'uuid-amendment-xyz' });
      vi.spyOn(medicalEntryAmendmentsRepository, 'create').mockResolvedValue(amendment);

      const result = await service.execute(makeParams());

      expect(result).toBe(amendment);
    });
  });

  // ── Registro não encontrado ───────────────────────────────────────────────────
  describe('quando o registro médico não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve criar adendo quando registro não existe', async () => {
      vi.spyOn(medicalEntryAmendmentsRepository, 'create').mockResolvedValue(makeAmendment());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(medicalEntryAmendmentsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Registro não assinado ────────────────────────────────────────────────────
  describe('quando o registro ainda não foi assinado', () => {
    beforeEach(() => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(makeMedicalEntry({ signedAt: null }));
    });

    it('deve lançar BusinessRuleError com code ENTRY_NOT_SIGNED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'ENTRY_NOT_SIGNED' });
    });

    it('não deve criar adendo em registro não assinado', async () => {
      vi.spyOn(medicalEntryAmendmentsRepository, 'create').mockResolvedValue(makeAmendment());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(medicalEntryAmendmentsRepository.create).not.toHaveBeenCalled();
    });

    it('não deve atualizar o registro quando não está assinado', async () => {
      vi.spyOn(medicalEntriesRepository, 'update').mockResolvedValue(makeMedicalEntry());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(medicalEntriesRepository.update).not.toHaveBeenCalled();
    });
  });
});
