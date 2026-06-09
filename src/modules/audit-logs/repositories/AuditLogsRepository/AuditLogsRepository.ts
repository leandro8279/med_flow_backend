import { AuditLog } from '@/modules/audit-logs/entities/AuditLog';

import { appDataSource } from '@/shared/infra/database/typeorm';

import { ILike, Repository, SelectQueryBuilder } from 'typeorm';

import { IAuditLogsRepository } from './IAuditLogsRepository';

export class AuditLogsRepository implements IAuditLogsRepository {
  private readonly repository: Repository<AuditLog>;

  constructor() {
    this.repository = appDataSource.getRepository(AuditLog);
  }

  public async create(params: IAuditLogsRepository.CreateParams): Promise<void> {
    await this.repository.save(this.repository.create(params));
  }

  public async list(params: IAuditLogsRepository.ListParams): Promise<IAuditLogsRepository.ListResult> {
    const qb = this.repository
      .createQueryBuilder('audit')
      .orderBy('audit.createdAt', 'DESC')
      .skip((params.page - 1) * params.limit)
      .take(params.limit);

    if (params.actorId) {
      qb.andWhere('audit.actorId = :actorId', {
        actorId: params.actorId,
      });
    }

    if (params.resource) {
      qb.andWhere('audit.resource ILIKE :resource', {
        resource: `%${params.resource}%`,
      });
    }

    if (params.resourceId) {
      qb.andWhere('audit.resourceId = :resourceId', {
        resourceId: params.resourceId,
      });
    }

    if (params.action) {
      qb.andWhere('audit.action ILIKE :action', {
        action: `%${params.action}%`,
      });
    }

    if (params.ip) {
      qb.andWhere('audit.ipAddress ILIKE :ip', {
        ip: `%${params.ip}%`,
      });
    }

    if (params.statusCode !== undefined) {
      qb.andWhere("audit.details->>'statusCode' = :statusCode", {
        statusCode: String(params.statusCode),
      });
    }

    if (params.from) {
      qb.andWhere('audit.createdAt >= :from', {
        from: new Date(params.from),
      });
    }

    if (params.to) {
      qb.andWhere('audit.createdAt <= :to', {
        to: new Date(params.to),
      });
    }

    const [logs, total] = await qb.getManyAndCount();

    return { logs, total };
  }

  private applyDateFilter = <T>(qb: SelectQueryBuilder<T>, from?: Date, to?: Date) => {
    if (from) {
      qb.andWhere('audit.createdAt >= :from', { from });
    }

    if (to) {
      qb.andWhere('audit.createdAt <= :to', { to });
    }

    return qb;
  };

  public async getAuditStatistics(params: { from?: Date; to?: Date }): Promise<IAuditLogsRepository.AuditStatistics> {
    const { from, to } = params;
    const [byResource, byAction, byActor, deniedCount, totalCount] = await Promise.all([
      this.applyDateFilter(
        this.repository
          .createQueryBuilder('audit')
          .select('audit.resource', 'resource')
          .addSelect('COUNT(*)', 'count')
          .groupBy('audit.resource')
          .orderBy('count', 'DESC'),
        from,
        to,
      ).getRawMany(),

      this.applyDateFilter(
        this.repository
          .createQueryBuilder('audit')
          .select('audit.action', 'action')
          .addSelect('COUNT(*)', 'count')
          .groupBy('audit.action')
          .orderBy('count', 'DESC'),
        from,
        to,
      ).getRawMany(),

      this.applyDateFilter(
        this.repository
          .createQueryBuilder('audit')
          .select('audit.actorId', 'actorId')
          .addSelect('COUNT(*)', 'count')
          .where('audit.actorId IS NOT NULL')
          .groupBy('audit.actorId')
          .orderBy('count', 'DESC')
          .limit(10),
        from,
        to,
      ).getRawMany(),

      this.applyDateFilter(
        this.repository.createQueryBuilder('audit').where("audit.details->>'denied' = 'true'"),
        from,
        to,
      ).getCount(),

      this.applyDateFilter(this.repository.createQueryBuilder('audit'), from, to).getCount(),
    ]);

    return { byResource, byAction, byActor, deniedCount, totalCount };
  }

  public async findById(id: string): Promise<IAuditLogsRepository.Result | null> {
    return this.repository.findOne({
      where: { id },
      select: { actor: { id: true, name: true, role: true, email: true } },
    });
  }
}
