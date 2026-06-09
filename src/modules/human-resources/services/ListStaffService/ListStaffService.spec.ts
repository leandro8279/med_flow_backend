import { ContractType, Staff } from '@/modules/human-resources/entities/Staff';
import {
  StaffRepository,
  IStaffRepository,
} from '@/modules/human-resources/repositories/StaffRepository';
import { Role, User } from '@/modules/users/entities/User';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListStaffService } from './IListStaffService';
import { ListStaffService } from './ListStaffService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'uuid-user-001',
    name: 'Dr. Ana Costa',
    cpf: '12345678901',
    email: 'ana@hospital.com',
    passwordHash: 'hash',
    role: 'DOCTOR' as Role,
    isActive: true,
    isBlocked: false,
    blockedUntil: null,
    failedLoginCount: 0,
    lastLoginAt: null,
    crm: 'CRM-12345',
    crmState: 'SP',
    crmExpiresAt: null,
    coren: null,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    updatedAt: new Date('2026-01-01T00:00:00.000Z'),
    deletedAt: null,
    ...overrides,
  };
}

function makeStaff(overrides: Partial<Staff> = {}): Staff {
  return {
    id: 'uuid-staff-001',
    userId: 'uuid-user-001',
    user: makeUser(),
    department: 'Cardiologia',
    position: 'Médico',
    contractType: ContractType.CLT,
    weeklyHours: 40,
    hiredAt: new Date('2024-01-01'),
    terminatedAt: null,
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    schedules: [],
    leaves: [],
    ...overrides,
  };
}

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListStaffService', () => {
  let staffRepository: IStaffRepository;
  let service: IListStaffService;

  beforeEach(() => {
    vi.restoreAllMocks();

    staffRepository = new StaffRepository();

    service = new ListStaffService(staffRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem funcionários cadastrados', () => {
    beforeEach(() => {
      vi.spyOn(staffRepository, 'list').mockResolvedValue([
        makeStaff(),
        makeStaff({ id: 'uuid-staff-002', department: 'Enfermagem', position: 'Enfermeiro' }),
      ]);
    });

    it('deve retornar a lista de funcionários', async () => {
      const result = await service.execute();

      expect(result).toHaveLength(2);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute();

      expect(staffRepository.list).toHaveBeenCalledTimes(1);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const staffList = [makeStaff(), makeStaff({ id: 'uuid-staff-002' })];
      vi.spyOn(staffRepository, 'list').mockResolvedValue(staffList);

      const result = await service.execute();

      expect(result).toStrictEqual(staffList);
    });

    it('deve chamar list sem argumentos', async () => {
      await service.execute();

      expect(staffRepository.list).toHaveBeenCalledWith();
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem funcionários', () => {
    it('deve retornar lista vazia', async () => {
      vi.spyOn(staffRepository, 'list').mockResolvedValue([]);

      const result = await service.execute();

      expect(result).toHaveLength(0);
      expect(result).toStrictEqual([]);
    });
  });

  // ── Tipos de contrato ─────────────────────────────────────────────────────────
  describe('tipos de contrato retornados', () => {
    it.each([ContractType.CLT, ContractType.PLANTAO, ContractType.TERCEIRIZADO])(
      'deve retornar funcionários com contrato tipo %s',
      async (contractType) => {
        vi.spyOn(staffRepository, 'list').mockResolvedValue([makeStaff({ contractType })]);

        const result = await service.execute();

        expect(result[0].contractType).toBe(contractType);
      },
    );
  });

  // ── Múltiplos funcionários ────────────────────────────────────────────────────
  describe('quando há múltiplos funcionários', () => {
    it('deve retornar todos os funcionários da lista', async () => {
      const staffList = Array.from({ length: 5 }, (_, i) =>
        makeStaff({ id: `uuid-staff-00${i + 1}`, department: `Departamento ${i + 1}` }),
      );
      vi.spyOn(staffRepository, 'list').mockResolvedValue(staffList);

      const result = await service.execute();

      expect(result).toHaveLength(5);
    });

    it('deve preservar a ordem retornada pelo repositório', async () => {
      const staffList = [
        makeStaff({ id: 'uuid-staff-003' }),
        makeStaff({ id: 'uuid-staff-001' }),
        makeStaff({ id: 'uuid-staff-002' }),
      ];
      vi.spyOn(staffRepository, 'list').mockResolvedValue(staffList);

      const result = await service.execute();

      expect(result.map((s) => s.id)).toStrictEqual(['uuid-staff-003', 'uuid-staff-001', 'uuid-staff-002']);
    });
  });
});
