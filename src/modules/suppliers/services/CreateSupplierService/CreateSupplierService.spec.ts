import { Supplier } from '@/modules/suppliers/entities/Supplier';
import {
  ISuppliersRepository,
  SuppliersRepository,
} from '@/modules/suppliers/repositories/SuppliersRepository';

import { ConflictError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ICreateSupplierService } from './ICreateSupplierService';
import { CreateSupplierService } from './CreateSupplierService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeSupplier(overrides: Partial<Supplier> = {}): Supplier {
  return {
    id: 'uuid-supplier-001',
    name: 'Farmacêutica Ltda',
    cnpj: '12345678000195',
    phone: null,
    email: null,
    address: null,
    isActive: true,
    batches: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<ICreateSupplierService.Params> = {},
): ICreateSupplierService.Params => ({
  name: 'Farmacêutica Ltda',
  cnpj: '12.345.678/0001-95',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('CreateSupplierService', () => {
  let suppliersRepository: ISuppliersRepository;
  let service: ICreateSupplierService;

  beforeEach(() => {
    vi.restoreAllMocks();
    suppliersRepository = new SuppliersRepository();
    service = new CreateSupplierService(suppliersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o CNPJ não está em uso', () => {
    beforeEach(() => {
      vi.spyOn(suppliersRepository, 'findByCNPJ').mockResolvedValue(null);
      vi.spyOn(suppliersRepository, 'create').mockResolvedValue(makeSupplier());
    });

    it('deve retornar o fornecedor criado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-supplier-001' });
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const supplier = makeSupplier({ name: 'Distribuidora ABC' });
      vi.spyOn(suppliersRepository, 'create').mockResolvedValue(supplier);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(supplier);
    });

    it('deve remover a máscara do CNPJ antes de buscar duplicidade', async () => {
      await service.execute(makeParams({ cnpj: '12.345.678/0001-95' }));

      expect(suppliersRepository.findByCNPJ).toHaveBeenCalledWith('12345678000195');
    });

    it('deve remover a máscara do CNPJ antes de criar o fornecedor', async () => {
      await service.execute(makeParams({ cnpj: '12.345.678/0001-95' }));

      expect(suppliersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ cnpj: '12345678000195' }),
      );
    });

    it('deve aceitar CNPJ já sem máscara e não alterar os dígitos', async () => {
      await service.execute(makeParams({ cnpj: '12345678000195' }));

      expect(suppliersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ cnpj: '12345678000195' }),
      );
    });

    it('deve repassar name, phone, email e address ao repositório', async () => {
      const params = makeParams({
        name: 'Dist XYZ',
        phone: '11999998888',
        email: 'xyz@dist.com',
        address: { street: 'Rua B', city: 'SP' },
      });

      await service.execute(params);

      expect(suppliersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Dist XYZ',
          phone: '11999998888',
          email: 'xyz@dist.com',
          address: { street: 'Rua B', city: 'SP' },
        }),
      );
    });

    it('deve chamar create exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(suppliersRepository.create).toHaveBeenCalledTimes(1);
    });
  });

  // ── CNPJ duplicado ────────────────────────────────────────────────────────────
  describe('quando já existe um fornecedor com o mesmo CNPJ', () => {
    beforeEach(() => {
      vi.spyOn(suppliersRepository, 'findByCNPJ').mockResolvedValue(makeSupplier());
    });

    it('deve lançar ConflictError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(ConflictError);
    });

    it('deve lançar erro com statusCode 409', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 409 });
    });

    it('deve lançar erro com code SUPPLIER_CNPJ_CONFLICT', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({
        code: 'SUPPLIER_CNPJ_CONFLICT',
      });
    });

    it('não deve chamar create quando há conflito de CNPJ', async () => {
      vi.spyOn(suppliersRepository, 'create').mockResolvedValue(makeSupplier());

      await expect(service.execute(makeParams())).rejects.toThrowError(ConflictError);

      expect(suppliersRepository.create).not.toHaveBeenCalled();
    });

    it('deve verificar o CNPJ limpo mesmo quando a entrada tem máscara', async () => {
      await expect(service.execute(makeParams({ cnpj: '12.345.678/0001-95' }))).rejects.toThrowError(
        ConflictError,
      );

      expect(suppliersRepository.findByCNPJ).toHaveBeenCalledWith('12345678000195');
    });
  });

  // ── Limpeza do CNPJ ───────────────────────────────────────────────────────────
  describe('limpeza de caracteres não numéricos do CNPJ', () => {
    beforeEach(() => {
      vi.spyOn(suppliersRepository, 'findByCNPJ').mockResolvedValue(null);
      vi.spyOn(suppliersRepository, 'create').mockResolvedValue(makeSupplier());
    });

    it.each([
      ['12.345.678/0001-95', '12345678000195'],
      ['12345678000195', '12345678000195'],
      ['12 345 678 0001 95', '12345678000195'],
    ])('deve converter "%s" para "%s"', async (cnpjInput, cnpjLimpo) => {
      await service.execute(makeParams({ cnpj: cnpjInput }));

      expect(suppliersRepository.findByCNPJ).toHaveBeenCalledWith(cnpjLimpo);
      expect(suppliersRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ cnpj: cnpjLimpo }),
      );
    });
  });
});
