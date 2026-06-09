import { Supplier } from '@/modules/suppliers/entities/Supplier';
import {
  ISuppliersRepository,
  SuppliersRepository,
} from '@/modules/suppliers/repositories/SuppliersRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IDeleteSupplierService } from './IDeleteSupplierService';
import { DeleteSupplierService } from './DeleteSupplierService';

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
  overrides: Partial<IDeleteSupplierService.Params> = {},
): IDeleteSupplierService.Params => ({
  id: 'uuid-supplier-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('DeleteSupplierService', () => {
  let suppliersRepository: ISuppliersRepository;
  let service: IDeleteSupplierService;

  beforeEach(() => {
    vi.restoreAllMocks();
    suppliersRepository = new SuppliersRepository();
    service = new DeleteSupplierService(suppliersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o fornecedor existe', () => {
    beforeEach(() => {
      vi.spyOn(suppliersRepository, 'findById').mockResolvedValue(makeSupplier());
      vi.spyOn(suppliersRepository, 'delete').mockResolvedValue(undefined);
    });

    it('deve concluir sem lançar erros', async () => {
      await expect(service.execute(makeParams())).resolves.not.toThrow();
    });

    it('deve deletar o fornecedor usando o id encontrado', async () => {
      await service.execute(makeParams());

      expect(suppliersRepository.delete).toHaveBeenCalledWith('uuid-supplier-001');
    });

    it('deve usar o id do fornecedor encontrado mesmo que seja diferente do param', async () => {
      vi.spyOn(suppliersRepository, 'findById').mockResolvedValue(
        makeSupplier({ id: 'uuid-supplier-real' }),
      );

      await service.execute(makeParams());

      expect(suppliersRepository.delete).toHaveBeenCalledWith('uuid-supplier-real');
    });

    it('deve chamar delete exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(suppliersRepository.delete).toHaveBeenCalledTimes(1);
    });

    it('deve buscar o fornecedor pelo id informado', async () => {
      await service.execute(makeParams({ id: 'uuid-supplier-abc' }));

      expect(suppliersRepository.findById).toHaveBeenCalledWith('uuid-supplier-abc');
    });
  });

  // ── Fornecedor não encontrado ─────────────────────────────────────────────────
  describe('quando o fornecedor não é encontrado', () => {
    beforeEach(() => {
      vi.spyOn(suppliersRepository, 'findById').mockResolvedValue(null);
    });

    it('deve lançar NotFoundError', async () => {
      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);
    });

    it('deve lançar erro com statusCode 404', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({ statusCode: 404 });
    });

    it('deve lançar erro com code SUPPLIER_NOT_FOUND_NOT_FOUND', async () => {
      await expect(service.execute(makeParams())).rejects.toMatchObject({
        code: 'SUPPLIER_NOT_FOUND_NOT_FOUND',
      });
    });

    it('não deve chamar delete quando o fornecedor não existe', async () => {
      vi.spyOn(suppliersRepository, 'delete').mockResolvedValue(undefined);

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(suppliersRepository.delete).not.toHaveBeenCalled();
    });
  });
});
