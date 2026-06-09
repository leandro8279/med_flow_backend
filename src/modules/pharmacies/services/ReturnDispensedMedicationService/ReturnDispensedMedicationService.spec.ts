import {
  AuditLogsRepository,
  IAuditLogsRepository,
} from '@/modules/audit-logs/repositories/AuditLogsRepository';
import { Medication } from '@/modules/medications/entities/Medication';
import {
  IMedicationsRepository,
  MedicationsRepository,
} from '@/modules/medications/repositories/MedicationsRepository';
import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';
import { DispensationItem } from '@/modules/pharmacies/entities/DispensationItem';
import {
  BatchRepository,
  IBatchRepository,
} from '@/modules/pharmacies/repositories/BatchRepository';
import {
  DispensationsRepository,
  IDispensationsRepository,
} from '@/modules/pharmacies/repositories/DispensationsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IReturnDispensedMedicationService } from './IReturnDispensedMedicationService';
import { ReturnDispensedMedicationService } from './ReturnDispensedMedicationService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeDispensationItem(overrides: Partial<DispensationItem> = {}): DispensationItem {
  return {
    id: 'uuid-disp-item-001',
    dispensationId: 'uuid-disp-001',
    dispensation: null as any,
    batchId: 'uuid-batch-001',
    batch: null as any,
    quantity: 10,
    createdAt: new Date('2026-01-15T10:00:00.000Z'),
    ...overrides,
  };
}

function makeDispensation(overrides: Partial<Dispensation> = {}): Dispensation {
  return {
    id: 'uuid-disp-001',
    prescriptionId: 'uuid-presc-001',
    prescription: null as any,
    medicationId: 'uuid-med-001',
    medication: { name: 'Dipirona' } as Medication,
    patientId: 'uuid-patient-001',
    dispensedById: 'uuid-user-001',
    dispensedBy: null as any,
    secondCheckBy: null,
    secondChecker: null,
    quantity: 10,
    returnReason: null,
    isReturned: false,
    returnedAt: null,
    createdAt: new Date('2026-01-15T10:00:00.000Z'),
    items: [makeDispensationItem()],
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IReturnDispensedMedicationService.Params> = {},
): IReturnDispensedMedicationService.Params => ({
  userId: 'uuid-user-001',
  dispensationId: 'uuid-disp-001',
  quantity: 5,
  reason: 'Paciente não utilizou o medicamento',
  destination: 'DISCARD',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ReturnDispensedMedicationService', () => {
  let dispensationsRepository: IDispensationsRepository;
  let batchRepository: IBatchRepository;
  let medicationsRepository: IMedicationsRepository;
  let auditLogsRepository: IAuditLogsRepository;
  let service: IReturnDispensedMedicationService;

  beforeEach(() => {
    vi.restoreAllMocks();
    dispensationsRepository = new DispensationsRepository();
    batchRepository = new BatchRepository();
    medicationsRepository = new MedicationsRepository();
    auditLogsRepository = new AuditLogsRepository();
    service = new ReturnDispensedMedicationService(
      dispensationsRepository,
      batchRepository,
      medicationsRepository,
      auditLogsRepository,
    );
  });

  // ── Caso feliz — destino DISCARD ──────────────────────────────────────────────
  describe('quando a dispensação existe e o destino é DISCARD', () => {
    beforeEach(() => {
      vi.spyOn(dispensationsRepository, 'findById').mockResolvedValue(makeDispensation());
      vi.spyOn(dispensationsRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(batchRepository, 'increment').mockResolvedValue(undefined);
      vi.spyOn(medicationsRepository, 'increment').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
    });

    it('deve marcar a dispensação como devolvida', async () => {
      await service.execute(makeParams({ destination: 'DISCARD' }));

      expect(dispensationsRepository.update).toHaveBeenCalledWith(
        'uuid-disp-001',
        expect.objectContaining({ isReturned: true }),
      );
    });

    it('deve salvar o motivo da devolução', async () => {
      await service.execute(makeParams({ destination: 'DISCARD', reason: 'Medicamento recusado' }));

      expect(dispensationsRepository.update).toHaveBeenCalledWith(
        'uuid-disp-001',
        expect.objectContaining({ returnReason: 'Medicamento recusado' }),
      );
    });

    it('deve registrar a data de devolução', async () => {
      await service.execute(makeParams({ destination: 'DISCARD' }));

      expect(dispensationsRepository.update).toHaveBeenCalledWith(
        'uuid-disp-001',
        expect.objectContaining({ returnedAt: expect.any(Date) }),
      );
    });

    it('não deve incrementar o estoque do lote quando destino é DISCARD', async () => {
      await service.execute(makeParams({ destination: 'DISCARD' }));

      expect(batchRepository.increment).not.toHaveBeenCalled();
    });

    it('não deve incrementar o estoque do medicamento quando destino é DISCARD', async () => {
      await service.execute(makeParams({ destination: 'DISCARD' }));

      expect(medicationsRepository.increment).not.toHaveBeenCalled();
    });

    it('não deve criar log de auditoria quando destino é DISCARD', async () => {
      await service.execute(makeParams({ destination: 'DISCARD' }));

      expect(auditLogsRepository.create).not.toHaveBeenCalled();
    });
  });

  // ── Caso feliz — destino RESTOCK ──────────────────────────────────────────────
  describe('quando a dispensação existe e o destino é RESTOCK', () => {
    beforeEach(() => {
      vi.spyOn(dispensationsRepository, 'findById').mockResolvedValue(makeDispensation());
      vi.spyOn(dispensationsRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(batchRepository, 'increment').mockResolvedValue(undefined);
      vi.spyOn(medicationsRepository, 'increment').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);
    });

    it('deve marcar a dispensação como devolvida', async () => {
      await service.execute(makeParams({ destination: 'RESTOCK' }));

      expect(dispensationsRepository.update).toHaveBeenCalledWith(
        'uuid-disp-001',
        expect.objectContaining({ isReturned: true }),
      );
    });

    it('deve incrementar o estoque do lote com a quantidade devolvida', async () => {
      await service.execute(makeParams({ destination: 'RESTOCK', quantity: 5 }));

      expect(batchRepository.increment).toHaveBeenCalledWith('uuid-batch-001', 5);
    });

    it('deve incrementar o estoque do medicamento com a quantidade devolvida', async () => {
      await service.execute(makeParams({ destination: 'RESTOCK', quantity: 5 }));

      expect(medicationsRepository.increment).toHaveBeenCalledWith('uuid-med-001', 5);
    });

    it('deve criar log de auditoria com a ação MEDICATION_RETURN', async () => {
      await service.execute(makeParams({ destination: 'RESTOCK' }));

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'MEDICATION_RETURN', resource: 'dispensation' }),
      );
    });

    it('deve incluir os detalhes no log de auditoria', async () => {
      await service.execute(makeParams({ destination: 'RESTOCK', reason: 'Teste', quantity: 3 }));

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            reason: 'Teste',
            quantity: 3,
            destination: 'RESTOCK',
          }),
        }),
      );
    });

    it('deve registrar o userId no log de auditoria', async () => {
      await service.execute(makeParams({ destination: 'RESTOCK', userId: 'uuid-user-farmacia' }));

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'uuid-user-farmacia' }),
      );
    });

    it('deve usar o id da dispensação no log de auditoria', async () => {
      await service.execute(makeParams({ destination: 'RESTOCK' }));

      expect(auditLogsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ resourceId: 'uuid-disp-001' }),
      );
    });
  });

  // ── Dispensação não encontrada ────────────────────────────────────────────────
  describe('quando a dispensação não é encontrada', () => {
    beforeEach(() => {
      vi.spyOn(dispensationsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('deve lançar erro com code DISPENSATION_NOT_FOUND_NOT_FOUND', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'DISPENSATION_NOT_FOUND_NOT_FOUND' });
    });

    it('não deve atualizar a dispensação quando ela não existe', async () => {
      vi.spyOn(dispensationsRepository, 'update').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(dispensationsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Dispensação já devolvida ──────────────────────────────────────────────────
  describe('quando a dispensação já foi devolvida', () => {
    beforeEach(() => {
      vi.spyOn(dispensationsRepository, 'findById').mockResolvedValue(
        makeDispensation({ isReturned: true, returnedAt: new Date() }),
      );
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code ALREADY_RETURNED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'ALREADY_RETURNED' });
    });

    it('não deve atualizar a dispensação quando já devolvida', async () => {
      vi.spyOn(dispensationsRepository, 'update').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(dispensationsRepository.update).not.toHaveBeenCalled();
    });
  });

  // ── Quantidade excede a dispensada ───────────────────────────────────────────
  describe('quando a quantidade a devolver excede a dispensada', () => {
    beforeEach(() => {
      vi.spyOn(dispensationsRepository, 'findById').mockResolvedValue(
        makeDispensation({ quantity: 10 }),
      );
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(service.execute(makeParams({ quantity: 11 }))).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code RETURN_QTY_EXCEEDS', async () => {
      await expect(service.execute(makeParams({ quantity: 11 }))).rejects.toMatchObject({
        code: 'RETURN_QTY_EXCEEDS',
      });
    });

    it('não deve atualizar a dispensação quando quantidade excede', async () => {
      vi.spyOn(dispensationsRepository, 'update').mockResolvedValue(undefined);

      await expect(service.execute(makeParams({ quantity: 99 }))).rejects.toThrowError(BusinessRuleError);

      expect(dispensationsRepository.update).not.toHaveBeenCalled();
    });

    it('deve aceitar quantidade exatamente igual à dispensada', async () => {
      vi.spyOn(dispensationsRepository, 'update').mockResolvedValue(undefined);
      vi.spyOn(batchRepository, 'increment').mockResolvedValue(undefined);
      vi.spyOn(medicationsRepository, 'increment').mockResolvedValue(undefined);
      vi.spyOn(auditLogsRepository, 'create').mockResolvedValue(undefined);

      await expect(service.execute(makeParams({ quantity: 10 }))).resolves.not.toThrow();
    });
  });
});
