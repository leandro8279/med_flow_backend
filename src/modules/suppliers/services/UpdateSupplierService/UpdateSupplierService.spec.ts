import { Supplier } from '@/modules/suppliers/entities/Supplier';
import {
  ISuppliersRepository,
  SuppliersRepository,
} from '@/modules/suppliers/repositories/SuppliersRepository';

import { NotFoundError } from '@/shared/errors/AppError';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IUpdateSupplierService } from './IUpdateSupplierService';
import { UpdateSupplierService } from './UpdateSupplierService';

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
  overrides: Partial<IUpdateSupplierService.Params> = {},
): IUpdateSupplierService.Params => ({
  id: 'uuid-supplier-001',
  name: 'Novo Nome Ltda',
  ...overrides,
});

// ── Suite ────────────────────────────────────────────────────────────────────

describe('UpdateSupplierService', () => {
  let suppliersRepository: ISuppliersRepository;
  let service: IUpdateSupplierService;

  beforeEach(() => {
    vi.restoreAllMocks();
    suppliersRepository = new SuppliersRepository();
    service = new UpdateSupplierService(suppliersRepository);
  });

  // ── Caso feliz ───────────────────────────────────────────────────────────────
  describe('quando o fornecedor existe', () => {
    beforeEach(() => {
      vi.spyOn(suppliersRepository, 'findById').mockResolvedValue(makeSupplier());
      vi.spyOn(suppliersRepository, 'update').mockResolvedValue(
        makeSupplier({ name: 'Novo Nome Ltda' }),
      );
    });

    it('deve retornar o fornecedor atualizado', async () => {
      const result = await service.execute(makeParams());

      expect(result).toMatchObject({ id: 'uuid-supplier-001' });
    });

    it('deve retornar o resultado do repositório sem transformação', async () => {
      const updated = makeSupplier({ name: 'Novo Nome Ltda', email: 'novo@email.com' });
      vi.spyOn(suppliersRepository, 'update').mockResolvedValue(updated);

      const result = await service.execute(makeParams());

      expect(result).toStrictEqual(updated);
    });

    it('deve chamar update com o id do fornecedor encontrado', async () => {
      await service.execute(makeParams());

      expect(suppliersRepository.update).toHaveBeenCalledWith('uuid-supplier-001', expect.anything());
    });

    it('deve usar o id do fornecedor encontrado mesmo que seja diferente do param', async () => {
      vi.spyOn(suppliersRepository, 'findById').mockResolvedValue(
        makeSupplier({ id: 'uuid-supplier-real' }),
      );

      await service.execute(makeParams());

      expect(suppliersRepository.update).toHaveBeenCalledWith('uuid-supplier-real', expect.anything());
    });

    it('deve repassar os campos de atualização ao repositório', async () => {
      const params = makeParams({ name: 'Distribuidora XYZ', phone: '11999998888', email: 'xyz@dist.com' });

      await service.execute(params);

      expect(suppliersRepository.update).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ name: 'Distribuidora XYZ', phone: '11999998888', email: 'xyz@dist.com' }),
      );
    });

    it('deve chamar findById pelo id informado nos params', async () => {
      await service.execute(makeParams({ id: 'uuid-supplier-abc' }));

      expect(suppliersRepository.findById).toHaveBeenCalledWith('uuid-supplier-abc');
    });

    it('deve chamar update exatamente uma vez', async () => {
      await service.execute(makeParams());

      expect(suppliersRepository.update).toHaveBeenCalledTimes(1);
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

    it('não deve chamar update quando o fornecedor não existe', async () => {
      vi.spyOn(suppliersRepository, 'update').mockResolvedValue(makeSupplier());

      await expect(service.execute(makeParams())).rejects.toThrowError(NotFoundError);

      expect(suppliersRepository.update).not.toHaveBeenCalled();
    });
  });
});
