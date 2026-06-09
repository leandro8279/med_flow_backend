import { IAuditLogsRepository } from '@/modules/audit-logs/repositories';
import { IUsersRepository } from '@/modules/users/repositories';

import { IGetAuditLogSummaryService } from './IGetAuditLogSummaryService';

export class GetAuditLogSummaryService implements IGetAuditLogSummaryService {
  constructor(
    private readonly auditLogsRepository: IAuditLogsRepository,
    private readonly usersRepository: IUsersRepository,
  ) {}

  public async execute(params: IGetAuditLogSummaryService.Params): Promise<IGetAuditLogSummaryService.Response> {
    const { byResource, byAction, byActor, deniedCount, totalCount } =
      await this.auditLogsRepository.getAuditStatistics(params);

    const actorIds = byActor.map((a) => a.actorId).filter((id): id is string => id !== null);
    const actors = await this.usersRepository.listByIds(actorIds);

    const actorMap = Object.fromEntries(actors.map((a) => [a.id, a]));

    return {
      totalEvents: totalCount,
      deniedEvents: deniedCount,
      byResource: byResource.map((r) => ({ resource: r.resource, count: r._count._all })),
      byAction: byAction.map((a) => ({ action: a.action, count: a._count._all })),
      topActors: byActor.map((a) => ({
        actor: actorMap[a.actorId!] ?? { id: a.actorId },
        count: a._count._all,
      })),
    };
  }
}
