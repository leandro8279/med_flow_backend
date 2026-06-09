import { IPrescriptionsRepository } from '@/modules/medical-records/repositories';
import { IMedicationsRepository } from '@/modules/medications/repositories';
import { IPatientsRepository } from '@/modules/patients/repositories';
import {
  IBatchRepository,
  IDispensationItemsRepository,
  IDispensationsRepository,
} from '@/modules/pharmacies/repositories';

import { BusinessRuleError, NotFoundError } from '@/shared/errors/AppError';
import { IQueueProvider } from '@/shared/infra/events';

import dayjs from 'dayjs';

import { IDispenseMedicationService } from './IDispenseMedicationService';

export class DispenseMedicationService implements IDispenseMedicationService {
  constructor(
    private readonly prescriptionsRepository: IPrescriptionsRepository,
    private readonly batchRepository: IBatchRepository,
    private readonly medicationsRepository: IMedicationsRepository,
    private readonly patientsRepository: IPatientsRepository,
    private readonly dispensationsRepository: IDispensationsRepository,
    private readonly dispensationItemsRepository: IDispensationItemsRepository,
    private readonly queueProvider: IQueueProvider,
  ) {}

  public async execute(params: IDispenseMedicationService.Params): Promise<IDispenseMedicationService.Response> {
    const prescription = await this.prescriptionsRepository.findById(params.prescriptionId);
    if (!prescription || !prescription.isActive) {
      throw new BusinessRuleError('INVALID_PRESCRIPTION', 'Prescrição inativa ou não encontrada');
    }

    const batch = await this.batchRepository.findById(params.batchId);
    if (!batch) {
      throw new NotFoundError('BATCH_NOT_FOUND', 'Lote não encontrado');
    }

    if (batch.isBlocked) {
      throw new BusinessRuleError('BATCH_BLOCKED', 'Lote bloqueado para dispensação');
    }

    if (dayjs().isAfter(dayjs(batch.expirationDate))) {
      throw new BusinessRuleError('BATCH_EXPIRED', 'Lote vencido — dispensação bloqueada automaticamente');
    }
    if (batch.remainingQuantity < params.quantity) {
      throw new BusinessRuleError('INSUFFICIENT_STOCK', 'Estoque insuficiente neste lote');
    }

    const medication = await this.medicationsRepository.findById(params.medicationId);

    if (!medication) {
      throw new NotFoundError('MEDICATION_NOT_FOUND', 'Medicamento não encontrado');
    }

    if (medication.isControlled && !params.secondCheckBy) {
      throw new BusinessRuleError('SECOND_CHECK_REQUIRED', 'Medicamento controlado requer dupla conferência');
    }

    const patient = await this.patientsRepository.findById(params.patientId);

    if (!patient) {
      throw new NotFoundError('PATIENT_NOT_FOUND', 'Paciente não encontrado');
    }

    await Promise.all([
      this.dispensationsRepository.create({
        patientId: patient.id,
        quantity: params.quantity,
        medicationId: medication.id,
        dispensedById: params.userId,
        prescriptionId: prescription.id,
        secondCheckBy: params.secondCheckBy,
      }),
      this.dispensationItemsRepository.create({ batchId: batch.id, quantity: params.quantity }),
      this.batchRepository.decrement(batch.id, params.quantity),
      this.medicationsRepository.decrement(medication.id, params.quantity),
    ]);

    const updated = await this.medicationsRepository.findById(medication.id);

    if (updated && updated.currentStock <= updated.minStock) {
      await this.queueProvider.publish('notification.medication_low_stock', {
        medicationId: medication.id,
        medicationName: updated.name,
        currentStock: updated.currentStock,
        minStock: updated.minStock,
      });
    }
  }
}
