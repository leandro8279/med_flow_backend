import { MedicalRecord } from '@/modules/medical-records/entities/MedicalRecord';
import { Prescription } from '@/modules/medical-records/entities/Prescription';
import {
  IMedicalRecordsRepository,
  MedicalRecordsRepository,
} from '@/modules/medical-records/repositories/MedicalRecordsRepository';
import {
  IPrescriptionItemsRepository,
  PrescriptionItemsRepository,
} from '@/modules/medical-records/repositories/PrescriptionItemsRepository';
import {
  IPrescriptionsRepository,
  PrescriptionsRepository,
} from '@/modules/medical-records/repositories/PrescriptionsRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IAddPrescriptionService } from './IAddPrescriptionService';
import { AddPrescriptionService } from './AddPrescriptionService';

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

function makePrescription(overrides: Partial<Prescription> = {}): Prescription {
  return {
    id: 'uuid-prescription-001',
    medicalRecordId: 'uuid-record-001',
    medicalRecord: null as any,
    prescriberId: 'uuid-user-001',
    prescriber: null as any,
    cid10: 'J06',
    isActive: true,
    validUntil: null,
    isControlled: false,
    notes: null,
    items: [],
    dispensations: [],
    createdAt: new Date('2026-06-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeItem = () => ({
  medicationId: 'uuid-med-001',
  dosage: '500mg',
  frequency: '8/8h',
  quantity: 30,
});

const makeParams = (overrides: Partial<IAddPrescriptionService.Params> = {}): IAddPrescriptionService.Params => ({
  userId: 'uuid-user-001',
  medicalRecordId: 'uuid-record-001',
  cid10: 'J06',
  isControlled: false,
  items: [makeItem()],
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('AddPrescriptionService', () => {
  let prescriptionsRepository: IPrescriptionsRepository;
  let medicalRecordsRepository: IMedicalRecordsRepository;
  let prescriptionItemsRepository: IPrescriptionItemsRepository;
  let service: IAddPrescriptionService;

  beforeEach(() => {
    vi.restoreAllMocks();

    prescriptionsRepository = new PrescriptionsRepository();
    medicalRecordsRepository = new MedicalRecordsRepository();
    prescriptionItemsRepository = new PrescriptionItemsRepository();

    service = new AddPrescriptionService(
      prescriptionsRepository,
      medicalRecordsRepository,
      prescriptionItemsRepository,
    );
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando os dados são válidos', () => {
    beforeEach(() => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord());
      vi.spyOn(prescriptionsRepository, 'create').mockResolvedValue(makePrescription());
      vi.spyOn(prescriptionItemsRepository, 'create').mockResolvedValue(undefined as any);
    });

    it('deve retornar a prescrição criada', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-prescription-001', medicalRecordId: 'uuid-record-001' });
    });

    it('deve criar a prescrição com prescriberId igual ao userId recebido', async () => {
      await service.execute(makeParams({ userId: 'uuid-user-001' }));

      expect(prescriptionsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ prescriberId: 'uuid-user-001' }),
      );
    });

    it('deve criar a prescrição com o medicalRecordId do prontuário encontrado', async () => {
      vi.spyOn(medicalRecordsRepository, 'findById').mockResolvedValue(makeMedicalRecord({ id: 'uuid-record-real' }));

      await service.execute(makeParams());

      expect(prescriptionsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ medicalRecordId: 'uuid-record-real' }),
      );
    });

    it('deve criar os itens com o prescriptionId da prescrição criada', async () => {
      vi.spyOn(prescriptionsRepository, 'create').mockResolvedValue(makePrescription({ id: 'uuid-rx-001' }));

      await service.execute(makeParams());

      expect(prescriptionItemsRepository.create).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ prescriptionId: 'uuid-rx-001' })]),
      );
    });

    it('deve criar itens para todos os medicamentos da lista', async () => {
      const items = [makeItem(), { ...makeItem(), medicationId: 'uuid-med-002' }];

      await service.execute(makeParams({ items }));

      const call = vi.mocked(prescriptionItemsRepository.create).mock.calls[0][0] as any[];
      expect(call).toHaveLength(2);
    });

    it('deve criar itens exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(prescriptionItemsRepository.create).toHaveBeenCalledTimes(1);
    });

    it('deve buscar o prontuário pelo medicalRecordId recebido', async () => {
      await service.execute(makeParams({ medicalRecordId: 'uuid-record-001' }));

      expect(medicalRecordsRepository.findById).toHaveBeenCalledWith('uuid-record-001');
    });

    it('deve converter validUntil de string para Date ao criar a prescrição', async () => {
      await service.execute(makeParams({ validUntil: '2026-12-31' }));

      expect(prescriptionsRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ validUntil: expect.any(Date) }),
      );
    });

    it('deve omitir validUntil da prescrição quando não fornecido', async () => {
      await service.execute(makeParams());

      const call = vi.mocked(prescriptionsRepository.create).mock.calls[0][0];
      expect(call.validUntil).toBeUndefined();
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

    it('não deve criar a prescrição quando prontuário não existe', async () => {
      vi.spyOn(prescriptionsRepository, 'create').mockResolvedValue(makePrescription());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(prescriptionsRepository.create).not.toHaveBeenCalled();
    });

    it('não deve criar itens quando prontuário não existe', async () => {
      vi.spyOn(prescriptionItemsRepository, 'create').mockResolvedValue(undefined as any);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(prescriptionItemsRepository.create).not.toHaveBeenCalled();
    });
  });
});
