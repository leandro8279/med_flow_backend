import { EntryType, MedicalEntry } from '@/modules/medical-records/entities/MedicalEntry';
import {
  IMedicalEntriesRepository,
  MedicalEntriesRepository,
} from '@/modules/medical-records/repositories/MedicalEntriesRepository';

import { BusinessRuleError, ForbiddenError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ISignMedicalEntryService } from './ISignMedicalEntryService';
import { SignMedicalEntryService } from './SignMedicalEntryService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeMedicalEntry(overrides: Partial<MedicalEntry> = {}): MedicalEntry {
  return {
    id: 'uuid-entry-001',
    medicalRecordId: 'uuid-record-001',
    medicalRecord: null as any,
    authorId: 'uuid-user-001',
    author: null as any,
    type: EntryType.CLINICAL_EVOLUTION,
    content: 'Paciente apresenta melhora clínica significativa.',
    cid10: null,
    signedAt: null,
    signatureHash: null,
    isAmended: false,
    amendments: [],
    createdAt: new Date('2026-06-01T09:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (overrides: Partial<ISignMedicalEntryService.Params> = {}): ISignMedicalEntryService.Params => ({
  entryId: 'uuid-entry-001',
  userId: 'uuid-user-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('SignMedicalEntryService', () => {
  let medicalEntriesRepository: IMedicalEntriesRepository;
  let service: ISignMedicalEntryService;

  beforeEach(() => {
    vi.restoreAllMocks();

    medicalEntriesRepository = new MedicalEntriesRepository();

    service = new SignMedicalEntryService(medicalEntriesRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o registro existe, não está assinado e o autor é o solicitante', () => {
    beforeEach(() => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(makeMedicalEntry());
      vi.spyOn(medicalEntriesRepository, 'update').mockResolvedValue(
        makeMedicalEntry({
          signedAt: new Date(),
          signatureHash: 'abc123hash',
        }),
      );
    });

    it('deve retornar o registro atualizado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-entry-001' });
    });

    it('deve atualizar o registro com signedAt como instância de Date', async () => {
      await service.execute(makeParams());

      expect(medicalEntriesRepository.update).toHaveBeenCalledWith(
        'uuid-entry-001',
        expect.objectContaining({ signedAt: expect.any(Date) }),
      );
    });

    it('deve atualizar o registro com signatureHash como string não vazia', async () => {
      await service.execute(makeParams());

      expect(medicalEntriesRepository.update).toHaveBeenCalledWith(
        'uuid-entry-001',
        expect.objectContaining({ signatureHash: expect.any(String) }),
      );

      const call = vi.mocked(medicalEntriesRepository.update).mock.calls[0][1];
      expect((call as any).signatureHash).not.toBe('');
    });

    it('deve usar o id do registro encontrado para atualizar', async () => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(makeMedicalEntry({ id: 'uuid-entry-real' }));

      await service.execute(makeParams());

      expect(medicalEntriesRepository.update).toHaveBeenCalledWith('uuid-entry-real', expect.anything());
    });

    it('deve buscar o registro pelo entryId recebido', async () => {
      await service.execute(makeParams({ entryId: 'uuid-entry-001' }));

      expect(medicalEntriesRepository.findById).toHaveBeenCalledWith('uuid-entry-001');
    });

    it('deve chamar update exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(medicalEntriesRepository.update).toHaveBeenCalledTimes(1);
    });
  });

  // ── Registro não encontrado ───────────────────────────────────────────────────
  describe('quando o registro não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('não deve chamar update quando registro não existe', async () => {
      vi.spyOn(medicalEntriesRepository, 'update').mockResolvedValue(makeMedicalEntry());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(medicalEntriesRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Registro já assinado ──────────────────────────────────────────────────────
  describe('quando o registro já foi assinado', () => {
    beforeEach(() => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(
        makeMedicalEntry({ signedAt: new Date('2026-06-01T10:00:00.000Z'), signatureHash: 'existinghash' }),
      );
    });

    it('deve lançar BusinessRuleError com code ENTRY_ALREADY_SIGNED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'ENTRY_ALREADY_SIGNED' });
    });

    it('não deve chamar update em registro já assinado', async () => {
      vi.spyOn(medicalEntriesRepository, 'update').mockResolvedValue(makeMedicalEntry());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(medicalEntriesRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Solicitante não é o autor ─────────────────────────────────────────────────
  describe('quando o userId não corresponde ao authorId do registro', () => {
    beforeEach(() => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(
        makeMedicalEntry({ authorId: 'uuid-user-owner' }),
      );
    });

    it('deve lançar ForbiddenError', async () => {
      await expect(service.execute(makeParams({ userId: 'uuid-user-outro' }))).rejects.toThrowError(ForbiddenError);
    });

    it('deve lançar erro com statusCode 403', async () => {
      await expect(service.execute(makeParams({ userId: 'uuid-user-outro' }))).rejects.toMatchObject({
        statusCode: 403,
      });
    });

    it('não deve chamar update quando userId não é o autor', async () => {
      vi.spyOn(medicalEntriesRepository, 'update').mockResolvedValue(makeMedicalEntry());

      await expect(service.execute(makeParams({ userId: 'uuid-user-outro' }))).rejects.toThrowError(ForbiddenError);

      expect(medicalEntriesRepository.update).not.toHaveBeenCalled();
    });

    it('deve permitir assinatura quando userId é o próprio autor', async () => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(
        makeMedicalEntry({ authorId: 'uuid-user-001' }),
      );
      vi.spyOn(medicalEntriesRepository, 'update').mockResolvedValue(makeMedicalEntry({ signedAt: new Date() }));

      await expect(service.execute(makeParams({ userId: 'uuid-user-001' }))).resolves.not.toThrow();
    });
  });

  // ── Ordem de verificação ─────────────────────────────────────────────────────
  describe('ordem de verificação de regras', () => {
    it('deve verificar ENTRY_ALREADY_SIGNED antes de verificar o autor', async () => {
      vi.spyOn(medicalEntriesRepository, 'findById').mockResolvedValue(
        makeMedicalEntry({
          authorId: 'uuid-user-owner',
          signedAt: new Date(),
        }),
      );

      await expect(service.execute(makeParams({ userId: 'uuid-user-outro' }))).rejects.toMatchObject({
        code: 'ENTRY_ALREADY_SIGNED',
      });
    });
  });
});
