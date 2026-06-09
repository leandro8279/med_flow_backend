import { Supplier } from '@/modules/suppliers/entities/Supplier';
import {
  ISuppliersRepository,
  SuppliersRepository,
} from '@/modules/suppliers/repositories/SuppliersRepository';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IListSupplierService } from './IListSupplierService';
import { ListSupplierService } from './ListSupplierService';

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
  overrides: Partial<IListSupplierService.Params> = {},
): IListSupplierService.Params => ({
  page: 1,
  limit: 10,
  search: '',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('ListSupplierService', () => {
  let suppliersRepository: ISuppliersRepository;
  let service: IListSupplierService;

  beforeEach(() => {
    vi.restoreAllMocks();
    suppliersRepository = new SuppliersRepository();
    service = new ListSupplierService(suppliersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando existem fornecedores', () => {
    beforeEach(() => {
      vi.spyOn(suppliersRepository, 'list').mockResolvedValue({
        suppliers: [
          makeSupplier(),
          makeSupplier({ id: 'uuid-supplier-002', name: 'Distribuidora ABC' }),
        ],
        total: 2,
      });
    });

    it('deve retornar a lista e o total', async () => {
      const result = await service.execute(makeParams());

      expect(result.suppliers).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const repoResult = { suppliers: [makeSupplier()], total: 1 };
      vi.spyOn(suppliersRepository, 'list').mockResolvedValue(repoResult);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(repoResult);
    });

    it('deve repassar os params ao repositório sem transformação', async () => {
      const params = makeParams({ page: 2, limit: 5, search: 'farma' });

      await service.execute(params);

      expect(suppliersRepository.list).toHaveBeenCalledWith(params);
    });

    it('deve chamar list exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(suppliersRepository.list).toHaveBeenCalledTimes(1);
    });
  });

  // ── Lista vazia ───────────────────────────────────────────────────────────────
  describe('quando não existem fornecedores', () => {
    it('deve retornar lista vazia e total zero', async () => {
      vi.spyOn(suppliersRepository, 'list').mockResolvedValue({ suppliers: [], total: 0 });

      const result = await service.execute(makeParams());

      expect(result.suppliers).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  // ── Filtros e paginação ───────────────────────────────────────────────────────
  describe('filtros e paginação', () => {
    beforeEach(() => {
      vi.spyOn(suppliersRepository, 'list').mockResolvedValue({ suppliers: [], total: 0 });
    });

    it.each([
      [1, 10],
      [2, 25],
      [3, 5],
    ])('deve repassar page %i e limit %i ao repositório', async (page, limit) => {
      await service.execute(makeParams({ page, limit }));

      expect(suppliersRepository.list).toHaveBeenCalledWith(expect.objectContaining({ page, limit }));
    });

    it('deve repassar o termo de busca ao repositório', async () => {
      await service.execute(makeParams({ search: 'distribuidora' }));

      expect(suppliersRepository.list).toHaveBeenCalledWith(
        expect.objectContaining({ search: 'distribuidora' }),
      );
    });
  });
});
