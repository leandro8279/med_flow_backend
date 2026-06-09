import type { Logger as TypeORMLoggerInterface, QueryRunner } from 'typeorm';

const C = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  // query keywords
  keyword: '\x1b[35m',   // magenta  — SELECT, INSERT, UPDATE…
  table: '\x1b[36m',     // cyan     — table names after FROM/JOIN/INTO
  clause: '\x1b[33m',    // yellow   — WHERE, ORDER BY, LIMIT…
  string: '\x1b[32m',    // green    — string literals
  number: '\x1b[94m',    // bright blue — numbers / params
  // levels
  info: '\x1b[34m',      // blue
  warn: '\x1b[33m',      // yellow
  error: '\x1b[31m',     // red
  slow: '\x1b[91m',      // bright red
  schema: '\x1b[96m',    // bright cyan
  migration: '\x1b[95m', // bright magenta
};

const KEYWORDS = [
  'SELECT', 'INSERT', 'UPDATE', 'DELETE', 'FROM', 'INTO', 'VALUES',
  'SET', 'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'OUTER JOIN',
  'FULL JOIN', 'CROSS JOIN', 'ON', 'AS', 'DISTINCT', 'ALL',
  'WHERE', 'AND', 'OR', 'NOT', 'IN', 'BETWEEN', 'LIKE', 'IS', 'NULL',
  'ORDER BY', 'GROUP BY', 'HAVING', 'LIMIT', 'OFFSET',
  'RETURNING', 'BEGIN', 'COMMIT', 'ROLLBACK',
  'CREATE', 'ALTER', 'DROP', 'TABLE', 'INDEX', 'CONSTRAINT',
  'PRIMARY KEY', 'FOREIGN KEY', 'REFERENCES', 'UNIQUE', 'DEFAULT',
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'COALESCE', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
];

const CLAUSE_KEYWORDS = new Set([
  'WHERE', 'AND', 'OR', 'NOT', 'ORDER BY', 'GROUP BY', 'HAVING',
  'LIMIT', 'OFFSET', 'ON', 'IN', 'BETWEEN', 'LIKE', 'IS', 'NULL',
]);

function colorizeSQL(sql: string): string {
  let result = sql;

  const sortedKeywords = [...KEYWORDS].sort((a, b) => b.length - a.length);

  for (const kw of sortedKeywords) {
    const color = CLAUSE_KEYWORDS.has(kw) ? C.clause : C.keyword;
    const regex = new RegExp(`\\b(${kw})\\b`, 'gi');
    result = result.replace(regex, `${color}${C.bold}$1${C.reset}`);
  }

  result = result.replace(/"([^"]+)"/g, `${C.table}"$1"${C.reset}`);
  result = result.replace(/'([^']*)'/g, `${C.string}'$1'${C.reset}`);
  result = result.replace(/\$(\d+)/g, `${C.number}$$$1${C.reset}`);

  return result;
}

function formatParams(params?: unknown[]): string {
  if (!params?.length) return '';
  const formatted = params
    .map((p, i) => `${C.dim}$${i + 1}${C.reset} = ${C.number}${JSON.stringify(p)}${C.reset}`)
    .join(`${C.dim}, ${C.reset}`);
  return `\n  ${C.dim}┗${C.reset} ${formatted}`;
}

function prefix(color: string, label: string): string {
  return `${color}${C.bold}[TypeORM]${C.reset} ${color}${label}${C.reset}`;
}

export class TypeORMLogger implements TypeORMLoggerInterface {
  private readonly slowQueryThresholdMs: number;

  constructor(slowQueryThresholdMs = 300) {
    this.slowQueryThresholdMs = slowQueryThresholdMs;
  }

  logQuery(query: string, parameters?: unknown[], _queryRunner?: QueryRunner): void {
    if (process.env.LOG_QUERIES !== 'true') return;

    const colored = colorizeSQL(query);
    const params = formatParams(parameters);
    console.log(`${prefix(C.info, '▶ query')} ${colored}${params}`);
  }

  logQueryError(
    error: string | Error,
    query: string,
    parameters?: unknown[],
    _queryRunner?: QueryRunner,
  ): void {
    const message = error instanceof Error ? error.message : error;
    const colored = colorizeSQL(query);
    const params = formatParams(parameters);
    console.error(
      `${prefix(C.error, '✖ error')} ${C.error}${message}${C.reset}\n  ${colored}${params}`,
    );
  }

  logQuerySlow(
    time: number,
    query: string,
    parameters?: unknown[],
    _queryRunner?: QueryRunner,
  ): void {
    const colored = colorizeSQL(query);
    const params = formatParams(parameters);
    console.warn(
      `${prefix(C.slow, `⚠ slow (${time}ms > ${this.slowQueryThresholdMs}ms)`)} ${colored}${params}`,
    );
  }

  logSchemaBuild(message: string, _queryRunner?: QueryRunner): void {
    console.log(`${prefix(C.schema, '⚙ schema')} ${C.dim}${message}${C.reset}`);
  }

  logMigration(message: string, _queryRunner?: QueryRunner): void {
    console.log(`${prefix(C.migration, '⬆ migration')} ${message}`);
  }

  log(level: 'log' | 'info' | 'warn', message: unknown, _queryRunner?: QueryRunner): void {
    switch (level) {
      case 'warn':
        console.warn(`${prefix(C.warn, '! warn')} ${C.warn}${message}${C.reset}`);
        break;
      case 'info':
      case 'log':
        console.log(`${prefix(C.info, 'ℹ info')} ${C.dim}${message}${C.reset}`);
        break;
    }
  }
}
