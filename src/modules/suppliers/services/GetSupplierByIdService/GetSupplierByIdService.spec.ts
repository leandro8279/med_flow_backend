import { Supplier } from '@/modules/suppliers/entities/Supplier';
import {
  ISuppliersRepository,
  SuppliersRepository,
} from '@/modules/suppliers/repositories/SuppliersRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IGetSupplierByIdService } from './IGetSupplierByIdService';
import { GetSupplierByIdService } from './GetSupplierByIdService';

// ── Factories ────────────────────────────────────────────────────────────────

function makeSupplier(overrides: Partial<Supplier> = {}): Supplier {
  return {
    id: 'uuid-supplier-001',
    name: 'Farmacêutica Ltda',
    cnpj: '12345678000195',
    phone: '11999999999',
    email: 'contato@farmaceutica.com',
    address: { street: 'Rua A', city: 'São Paulo' },
    isActive: true,
    batches: [],
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

const makeParams = (
  overrides: Partial<IGetSupplierByIdService.Params> = {},
): IGetSupplierByIdService.Params => ({
  supplierId: 'uuid-supplier-001',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('GetSupplierByIdService', () => {
  let suppliersRepository: ISuppliersRepository;
  let service: IGetSupplierByIdService;

  beforeEach(() => {
    vi.restoreAllMocks();
    suppliersRepository = new SuppliersRepository();
    service = new GetSupplierByIdService(suppliersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o fornecedor existe', () => {
    beforeEach(() => {
      vi.spyOn(suppliersRepository, 'findById').mockResolvedValue(makeSupplier());
    });

    it('deve retornar o fornecedor encontrado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-supplier-001' });
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const supplier = makeSupplier({ name: 'Distribuidora XYZ' });
      vi.spyOn(suppliersRepository, 'findById').mockResolvedValue(supplier);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(supplier);
    });

    it('deve buscar o fornecedor pelo supplierId informado', async () => {
      await service.execute(makeParams({ supplierId: 'uuid-supplier-999' }));

      expect(suppliersRepository.findById).toHaveBeenCalledWith(
        'uuid-supplier-999',
        expect.anything(),
      );
    });

    it('deve buscar com as relações batches e medication', async () => {
      await service.execute(makeParams());

      expect(suppliersRepository.findById).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ batches: true, medication: true }),
      );
    });

    it('deve chamar findById exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(suppliersRepository.findById).toHaveBeenCalledTimes(1);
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
  });
});
