import { paginationConfig } from '@/config/pagination';

export interface PaginationParams {
  page?: number;
  limit?: number;
  cursor?: string;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    hasNext: boolean;
    hasPrev: boolean;
    totalPages: number;
  };
}

export interface CursorPaginatedResult<T> {
  data: T[];
  meta: {
    limit: number;
    nextCursor: string | null;
    hasNext: boolean;
  };
}

export function parsePagination(query: Record<string, unknown>): {
  skip: number;
  take: number;
  page: number;
  limit: number;
} {
  const page = Math.max(1, parseInt(String(query['page'] ?? '1'), 10) || 1);
  const limit = Math.min(
    paginationConfig.MAX_LIMIT,
    Math.max(
      1,
      parseInt(String(query['limit'] ?? String(paginationConfig.DEFAULT_LIMIT)), 10) || paginationConfig.DEFAULT_LIMIT,
    ),
  );
  return { skip: (page - 1) * limit, take: limit, page, limit };
}

export function buildPaginatedResult<T>(data: T[], total: number, page: number, limit: number): PaginatedResult<T> {
  const totalPages = Math.ceil(total / limit);
  return {
    data,
    meta: {
      total,
      page,
      limit,
      hasNext: page < totalPages,
      hasPrev: page > 1,
      totalPages,
    },
  };
}

export function parseSort(sort?: string, allowedFields?: Set<string>): Record<string, 'ASC' | 'DESC'> {
  if (!sort) return {};
  return sort.split(',').reduce<Record<string, 'ASC' | 'DESC'>>((acc, s) => {
    const [field, dir] = s.split(':');
    if (!field) return acc;
    if (allowedFields && !allowedFields.has(field)) return acc;
    acc[field] = dir === 'desc' ? 'DESC' : 'ASC';
    return acc;
  }, {});
}

export function parseBoolean(value?: string): boolean | undefined {
  if (value === undefined) return undefined;
  return value === 'true';
}
