import { Prescription } from '@/modules/medical-records/entities/Prescription';
import {
  IPrescriptionsRepository,
  PrescriptionsRepository,
} from '@/modules/medical-records/repositories/PrescriptionsRepository';
import { Medication } from '@/modules/medications/entities/Medication';
import {
  IMedicationsRepository,
  MedicationsRepository,
} from '@/modules/medications/repositories/MedicationsRepository';
import { Gender, Patient } from '@/modules/patients/entities/Patient';
import {
  IPatientsRepository,
  PatientsRepository,
} from '@/modules/patients/repositories/PatientsRepository';
import { Batch } from '@/modules/pharmacies/entities/Batch';
import { Dispensation } from '@/modules/pharmacies/entities/Dispensation';
import {
  BatchRepository,
  IBatchRepository,
} from '@/modules/pharmacies/repositories/BatchRepository';
import {
  DispensationItemsRepository,
  IDispensationItemsRepository,
} from '@/modules/pharmacies/repositories/DispensationItemsRepository';
import {
  DispensationsRepository,
  IDispensationsRepository,
} from '@/modules/pharmacies/repositories/DispensationsRepository';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { BullMQProvider, IQueueProvider } from '@/shared/infra/events';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IDispenseMedicationService } from './IDispenseMedicationService';
import { DispenseMedicationService } from './DispenseMedicationService';

// ── Factories ────────────────────────────────────────────────────────────────

function makePrescription(overrides: Partial<Prescription> = {}): Prescription {
  return {
    id: 'uuid-presc-001',
    medicalRecordId: 'uuid-record-001',
    medicalRecord: null as any,
    prescriberId: 'uuid-doctor-001',
    prescriber: null as any,
    cid10: 'A00',
    isActive: true,
    validUntil: null,
    isControlled: false,
    notes: null,
    items: [],
    dispensations: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeBatch(overrides: Partial<Batch> = {}): Batch {
  return {
    id: 'uuid-batch-001',
    medicationId: 'uuid-med-001',
    medication: null as any,
    batchNumber: 'LOT-2026-001',
    supplierId: null,
    supplier: null,
    quantity: 100,
    remainingQuantity: 80,
    manufacturingDate: null,
    expirationDate: new Date('2027-01-01T00:00:00.000Z'),
    purchasePrice: 5.5,
    isBlocked: false,
    blockReason: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    dispensationItems: [],
    ...overrides,
  };
}

function makeMedication(overrides: Partial<Medication> = {}): Medication {
  return {
    id: 'uuid-med-001',
    name: 'Dipirona',
    genericName: null,
    activeIngredient: null,
    concentration: null,
    pharmaceuticalForm: null,
    manufacturer: null,
    anvisa: null,
    isControlled: false,
    controlledClass: null,
    isActive: true,
    minStock: 50,
    currentStock: 200,
    batches: [],
    prescriptionItems: [],
    interactions1: [],
    interactions2: [],
    dispensations: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makePatient(overrides: Partial<Patient> = {}): Patient {
  return {
    id: 'uuid-patient-001',
    medicalRecordNumber: 'HOSP-2026-001',
    userId: null,
    user: null,
    name: 'João da Silva',
    cpf: '12345678901',
    birthDate: new Date('1990-05-10T00:00:00.000Z'),
    gender: Gender.MALE,
    phone: null,
    email: null,
    address: null,
    bloodType: null,
    isDeceased: false,
    deceasedAt: null,
    isActive: true,
    deletedAt: null,
    deletedBy: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

function makeDispensation(overrides: Partial<Dispensation> = {}): Dispensation {
  return {
    id: 'uuid-disp-001',
    prescriptionId: 'uuid-presc-001',
    prescription: null as any,
    medicationId: 'uuid-med-001',
    medication: null as any,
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
    items: [],
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IDispenseMedicationService.Params> = {},
): IDispenseMedicationService.Params => ({
  userId: 'uuid-user-001',
  prescriptionId: 'uuid-presc-001',
  medicationId: 'uuid-med-001',
  patientId: 'uuid-patient-001',
  batchId: 'uuid-batch-001',
  quantity: 10,
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('DispenseMedicationService', () => {
  let prescriptionsRepository: IPrescriptionsRepository;
  let batchRepository: IBatchRepository;
  let medicationsRepository: IMedicationsRepository;
  let patientsRepository: IPatientsRepository;
  let dispensationsRepository: IDispensationsRepository;
  let dispensationItemsRepository: IDispensationItemsRepository;
  let queueProvider: IQueueProvider;
  let service: IDispenseMedicationService;

  beforeEach(() => {
    vi.restoreAllMocks();
    prescriptionsRepository = new PrescriptionsRepository();
    batchRepository = new BatchRepository();
    medicationsRepository = new MedicationsRepository();
    patientsRepository = new PatientsRepository();
    dispensationsRepository = new DispensationsRepository();
    dispensationItemsRepository = new DispensationItemsRepository();
    queueProvider = new BullMQProvider();
    service = new DispenseMedicationService(
      prescriptionsRepository,
      batchRepository,
      medicationsRepository,
      patientsRepository,
      dispensationsRepository,
      dispensationItemsRepository,
      queueProvider,
    );
  });

  // ── Caso feliz — sem alerta de estoque ───────────────────────────────────────
  describe('quando todos os dados são válidos e estoque acima do mínimo', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(makePrescription());
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch({ remainingQuantity: 80 }));
      vi.spyOn(medicationsRepository, 'findById')
        .mockResolvedValueOnce(makeMedication({ currentStock: 200 }))
        .mockResolvedValueOnce(makeMedication({ currentStock: 190, minStock: 50 }));
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(dispensationsRepository, 'create').mockResolvedValue(makeDispensation());
      vi.spyOn(dispensationItemsRepository, 'create').mockResolvedValue(undefined as any);
      vi.spyOn(batchRepository, 'decrement').mockResolvedValue(undefined);
      vi.spyOn(medicationsRepository, 'decrement').mockResolvedValue(undefined);
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('deve concluir sem lançar erros', async () => {
      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });

    it('deve criar a dispensação com os dados corretos', async () => {
      await service.execute(makeParams({ quantity: 10, secondCheckBy: undefined }));

      expect(dispensationsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: 'uuid-patient-001',
          medicationId: 'uuid-med-001',
          prescriptionId: 'uuid-presc-001',
          dispensedById: 'uuid-user-001',
          quantity: 10,
        }),
      );
    });

    it('deve criar o item de dispensação com o batchId e a quantidade corretos', async () => {
      await service.execute(makeParams({ quantity: 10 }));

      expect(dispensationItemsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ batchId: 'uuid-batch-001', quantity: 10 }),
      );
    });

    it('deve decrementar o estoque do lote', async () => {
      await service.execute(makeParams({ quantity: 10 }));

      expect(batchRepository.decrement).toHaveBeenCalledWith('uuid-batch-001', 10);
    });

    it('deve decrementar o estoque do medicamento', async () => {
      await service.execute(makeParams({ quantity: 10 }));

      expect(medicationsRepository.decrement).toHaveBeenCalledWith('uuid-med-001', 10);
    });

    it('não deve publicar evento quando estoque permanece acima do mínimo', async () => {
      await service.execute(makeParams());

      expect(queueProvider.publish).not.toHaveBeenCalled();
    });
  });

  // ── Caso feliz — com alerta de estoque baixo ─────────────────────────────────
  describe('quando a dispensação reduz o estoque ao nível mínimo ou abaixo', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(makePrescription());
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch({ remainingQuantity: 80 }));
      vi.spyOn(medicationsRepository, 'findById')
        .mockResolvedValueOnce(makeMedication({ currentStock: 60, minStock: 50 }))
        .mockResolvedValueOnce(makeMedication({ currentStock: 50, minStock: 50 }));
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
      vi.spyOn(dispensationsRepository, 'create').mockResolvedValue(makeDispensation());
      vi.spyOn(dispensationItemsRepository, 'create').mockResolvedValue(undefined as any);
      vi.spyOn(batchRepository, 'decrement').mockResolvedValue(undefined);
      vi.spyOn(medicationsRepository, 'decrement').mockResolvedValue(undefined);
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);
    });

    it('deve publicar evento de estoque baixo', async () => {
      await service.execute(makeParams());

      expect(queueProvider.publish).toHaveBeenCalledWith(
        'notification.medication_low_stock',
        expect.objectContaining({ medicationId: 'uuid-med-001' }),
      );
    });

    it('deve incluir currentStock e minStock no evento', async () => {
      await service.execute(makeParams());

      expect(queueProvider.publish).toHaveBeenCalledWith(
        'notification.medication_low_stock',
        expect.objectContaining({ currentStock: 50, minStock: 50 }),
      );
    });

    it('deve incluir o nome do medicamento no evento', async () => {
      await service.execute(makeParams());

      expect(queueProvider.publish).toHaveBeenCalledWith(
        'notification.medication_low_stock',
        expect.objectContaining({ medicationName: 'Dipirona' }),
      );
    });
  });

  // ── Medicamento controlado — dupla conferência ────────────────────────────────
  describe('quando o medicamento é controlado', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(makePrescription());
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch({ remainingQuantity: 80 }));
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(
        makeMedication({ isControlled: true }),
      );
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());
    });

    it('deve lançar BusinessRuleError quando secondCheckBy não é fornecido', async () => {
      await expect(
        service.execute(makeParams({ secondCheckBy: undefined })),
      ).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code SECOND_CHECK_REQUIRED', async () => {
      await expect(
        service.execute(makeParams({ secondCheckBy: undefined })),
      ).rejects.toMatchObject({ code: 'SECOND_CHECK_REQUIRED' });
    });

    it('deve prosseguir normalmente quando secondCheckBy é fornecido', async () => {
      vi.spyOn(medicationsRepository, 'findById')
        .mockResolvedValueOnce(makeMedication({ isControlled: true, currentStock: 200 }))
        .mockResolvedValueOnce(makeMedication({ isControlled: true, currentStock: 190, minStock: 50 }));
      vi.spyOn(dispensationsRepository, 'create').mockResolvedValue(makeDispensation());
      vi.spyOn(dispensationItemsRepository, 'create').mockResolvedValue(undefined as any);
      vi.spyOn(batchRepository, 'decrement').mockResolvedValue(undefined);
      vi.spyOn(medicationsRepository, 'decrement').mockResolvedValue(undefined);
      vi.spyOn(queueProvider, 'publish').mockResolvedValue(true);

      await expect(
        service.execute(makeParams({ secondCheckBy: 'uuid-user-002' })),
      ).resolves.not.toThrow();
    });
  });

  // ── Prescrição inválida ───────────────────────────────────────────────────────
  describe('quando a prescrição não é encontrada', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code INVALID_PRESCRIPTION', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'INVALID_PRESCRIPTION' });
    });

    it('não deve consultar o lote quando prescrição é inválida', async () => {
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch());

      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);

      expect(batchRepository.findById).not.toHaveBeenCalled();
    });
  });

  describe('quando a prescrição está inativa', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(
        makePrescription({ isActive: false }),
      );
    });

    it('deve lançar BusinessRuleError com code INVALID_PRESCRIPTION', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'INVALID_PRESCRIPTION' });
    });
  });

  // ── Lote não encontrado ───────────────────────────────────────────────────────
  describe('quando o lote não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(makePrescription());
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com code BATCH_NOT_FOUND_NOT_FOUND', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BATCH_NOT_FOUND_NOT_FOUND' });
    });

    it('não deve consultar o medicamento quando lote não existe', async () => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(medicationsRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Lote bloqueado ────────────────────────────────────────────────────────────
  describe('quando o lote está bloqueado', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(makePrescription());
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(
        makeBatch({ isBlocked: true, blockReason: 'Suspeita de contaminação' }),
      );
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code BATCH_BLOCKED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BATCH_BLOCKED' });
    });
  });

  // ── Lote vencido ──────────────────────────────────────────────────────────────
  describe('quando o lote está vencido', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(makePrescription());
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(
        makeBatch({ expirationDate: new Date('2020-01-01T00:00:00.000Z') }),
      );
    });

    it('deve lançar BusinessRuleError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code BATCH_EXPIRED', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'BATCH_EXPIRED' });
    });
  });

  // ── Estoque insuficiente ──────────────────────────────────────────────────────
  describe('quando o estoque do lote é insuficiente', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(makePrescription());
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(
        makeBatch({ remainingQuantity: 5 }),
      );
    });

    it('deve lançar BusinessRuleError ao solicitar mais do que o disponível', async () => {
      await expect(service.execute(makeParams({ quantity: 10 }))).rejects.toThrowError(BusinessRuleError);
    });

    it('deve lançar erro com code INSUFFICIENT_STOCK', async () => {
      await expect(service.execute(makeParams({ quantity: 10 }))).rejects.toMatchObject({
        code: 'INSUFFICIENT_STOCK',
      });
    });

    it('não deve consultar o medicamento quando estoque é insuficiente', async () => {
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());

      await expect(service.execute(makeParams({ quantity: 10 }))).rejects.toThrowError(BusinessRuleError);

      expect(medicationsRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Medicamento não encontrado ────────────────────────────────────────────────
  describe('quando o medicamento não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(makePrescription());
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch({ remainingQuantity: 80 }));
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com code MEDICATION_NOT_FOUND_NOT_FOUND', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'MEDICATION_NOT_FOUND_NOT_FOUND' });
    });

    it('não deve consultar o paciente quando medicamento não existe', async () => {
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(makePatient());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(patientsRepository.findById).not.toHaveBeenCalled();
    });
  });

  // ── Paciente não encontrado ───────────────────────────────────────────────────
  describe('quando o paciente não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(prescriptionsRepository, 'findById').mockResolvedValue(makePrescription());
      vi.spyOn(batchRepository, 'findById').mockResolvedValue(makeBatch({ remainingQuantity: 80 }));
      vi.spyOn(medicationsRepository, 'findById').mockResolvedValue(makeMedication());
      vi.spyOn(patientsRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com code PATIENT_NOT_FOUND_NOT_FOUND', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ code: 'PATIENT_NOT_FOUND_NOT_FOUND' });
    });

    it('não deve criar a dispensação quando paciente não existe', async () => {
      vi.spyOn(dispensationsRepository, 'create').mockResolvedValue(makeDispensation());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(dispensationsRepository.create).not.toHaveBeenCalled();
    });
  });
});
