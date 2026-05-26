import { sql } from './db-sql';
import { Request, Response as ExpressResponse } from 'express';

// Cast values to appropriate types for SQL query bindings
function castFilterValue(val: any, op?: string) {
  if (typeof val === 'string') {
    if (op === 'ilike' || op === 'like') {
      return val;
    }
    if (/^-?\d+$/.test(val)) {
      return parseInt(val, 10);
    }
    if (/^-?\d+\.\d+$/.test(val)) {
      return parseFloat(val);
    }
    if (val.toLowerCase() === 'true') return true;
    if (val.toLowerCase() === 'false') return false;
    if (val === 'null') return null;
  }
  return val;
}

// Local mock for Response object to satisfy global.fetch signature
class LocalResponse {
  status: number;
  ok: boolean;
  headers: Headers;
  private data: any;

  constructor(status: number, data: any, headersObj: Record<string, string> = {}) {
    this.status = status;
    this.ok = status >= 200 && status < 300;
    this.data = data;
    this.headers = new Headers({
      'content-type': 'application/json',
      ...headersObj
    });
  }

  async json() {
    return this.data;
  }

  async text() {
    return typeof this.data === 'string' ? this.data : JSON.stringify(this.data);
  }
}

/**
 * Intercepts PostgREST style fetch requests, parses filters, and runs actual SQL.
 */
export async function localPostgrestHandler(urlStr: string, init?: RequestInit): Promise<Response> {
  const method = init?.method?.toUpperCase() || 'GET';
  const rawHeaders = init?.headers;
  
  // Normalise headers key access
  const headers: Record<string, string> = {};
  if (rawHeaders) {
    if (typeof (rawHeaders as any).forEach === 'function') {
      (rawHeaders as any).forEach((value: string, key: string) => {
        headers[key.toLowerCase()] = value;
      });
    } else {
      const headersObj = rawHeaders as Record<string, string>;
      for (const k of Object.keys(headersObj)) {
        headers[k.toLowerCase()] = headersObj[k];
      }
    }
  }

  const acceptHeader = headers['accept'] || '';
  const isSingle = acceptHeader.includes('vnd.pgrst.object+json');

  // Parse body if any
  let body: any = null;
  if (init?.body) {
    try {
      body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
    } catch (e) {
      body = init.body;
    }
  }

  try {
    const parsedUrl = new URL(urlStr, 'http://localhost');
    const pathParts = parsedUrl.pathname.split('/').filter(Boolean);
    const tableName = (pathParts[pathParts.length - 1] || '').toLowerCase();

    if (!tableName) {
      console.warn('⚠️ Supabase Proxy: No table name in URL:', urlStr);
      return new LocalResponse(400, { error: 'Invalid URL. Table name is required.' }) as any;
    }

    console.log(`🔌 Supabase Local Proxy [${method}] on table "${tableName}"`);
    
    // Parse pagination, ordering, selecting and filtering from search params
    const searchParams = parsedUrl.searchParams;
    let selectCols = '*';
    let limit: number | null = null;
    let offset: number | null = null;
    const orderBy: { column: string; ascending: boolean }[] = [];
    const filters: { column?: string; operator: string; value: any; isOr?: boolean; orConditions?: any[] }[] = [];

    // Check pagination headers
    const rangeHeader = headers['range'] || headers['range-unit'];
    if (rangeHeader) {
      const match = rangeHeader.match(/(\d+)-(\d+)/);
      if (match) {
        const from = parseInt(match[1], 10);
        const to = parseInt(match[2], 10);
        offset = from;
        limit = to - from + 1;
      }
    }

    searchParams.forEach((val, key) => {
      if (key === 'select') {
        selectCols = val;
      } else if (key === 'limit') {
        limit = parseInt(val, 10);
      } else if (key === 'offset') {
        offset = parseInt(val, 10);
      } else if (key === 'order') {
        // e.g. order=timestamp.asc or order=updated_at.desc.nullslast
        const parts = val.split('.');
        if (parts.length >= 2) {
          orderBy.push({
            column: parts[0],
            ascending: parts[1].toLowerCase() === 'asc'
          });
        }
      } else if (key === 'or') {
        // e.g. or=(projectname.ilike.%term%,buildername.ilike.%term%)
        const match = val.match(/^\((.*)\)$/);
        if (match) {
          const conditionsStr = match[1];
          const condParts = conditionsStr.split(',');
          const orConditions = condParts.map((part: string) => {
            const dotParts = part.split('.');
            const col = dotParts[0];
            const op = dotParts[1];
            let v = dotParts.slice(2).join('.');
            if (op === 'ilike' || op === 'like') {
              v = v.replace(/^%/, '').replace(/%$/, '');
            }
            return { column: col, operator: op, value: v };
          });
          filters.push({ operator: 'or', value: null, isOr: true, orConditions });
        }
      } else {
        // Standard column filter e.g. status=eq.published
        const dotIndex = val.indexOf('.');
        if (dotIndex !== -1) {
          const op = val.substring(0, dotIndex);
          const rawVal = val.substring(dotIndex + 1);

          if (op === 'in') {
            const inMatch = rawVal.match(/^\((.*)\)$/);
            if (inMatch) {
              const vals = inMatch[1].split(',').map((s: string) => s.replace(/^"|"$/g, ''));
              filters.push({ column: key, operator: 'in', value: vals });
            }
          } else if (op === 'is') {
            filters.push({ column: key, operator: 'is', value: rawVal });
          } else {
            let v = rawVal;
            if (op === 'ilike' || op === 'like') {
              v = v.replace(/^%/, '').replace(/%$/, '');
            }
            filters.push({ column: key, operator: op, value: v });
          }
        }
      }
    });

    let query = '';
    const params: any[] = [];
    let paramIdx = 1;

    // Direct SQL routing
    if (method === 'GET') {
      if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
        throw new Error(`Forbidden table name pattern: ${tableName}`);
      }

      // Column selection
      let selectClause = '*';
      if (selectCols && selectCols !== '*' && !selectCols.includes('count')) {
        const cols = selectCols.split(',').map(c => c.trim()).filter(c => /^[a-zA-Z0-9_]+$/.test(c));
        if (cols.length > 0) {
          selectClause = cols.map(c => `"${c}"`).join(', ');
        }
      }

      query = `SELECT ${selectClause} FROM "${tableName}"`;
      const whereClauses: string[] = [];

      for (const f of filters) {
        if (f.isOr && f.orConditions) {
          const orClauses: string[] = [];
          for (const cond of f.orConditions) {
            if (!/^[a-zA-Z0-9_]+$/.test(cond.column)) continue;
            if (cond.operator === 'ilike') {
              orClauses.push(`"${cond.column}" ILIKE $${paramIdx++}`);
              params.push(`%${cond.value}%`);
            } else if (cond.operator === 'like') {
              orClauses.push(`"${cond.column}" LIKE $${paramIdx++}`);
              params.push(`%${cond.value}%`);
            } else if (cond.operator === 'eq') {
              orClauses.push(`"${cond.column}" = $${paramIdx++}`);
              params.push(castFilterValue(cond.value));
            } else if (cond.operator === 'neq') {
              orClauses.push(`"${cond.column}" != $${paramIdx++}`);
              params.push(castFilterValue(cond.value));
            }
          }
          if (orClauses.length > 0) {
            whereClauses.push(`(${orClauses.join(' OR ')})`);
          }
        } else {
          const col = f.column;
          if (!col || !/^[a-zA-Z0-9_]+$/.test(col)) continue;

          if (f.operator === 'eq') {
            whereClauses.push(`"${col}" = $${paramIdx++}`);
            params.push(castFilterValue(f.value));
          } else if (f.operator === 'neq') {
            whereClauses.push(`"${col}" != $${paramIdx++}`);
            params.push(castFilterValue(f.value));
          } else if (f.operator === 'gt') {
            whereClauses.push(`"${col}" > $${paramIdx++}`);
            params.push(castFilterValue(f.value));
          } else if (f.operator === 'lt') {
            whereClauses.push(`"${col}" < $${paramIdx++}`);
            params.push(castFilterValue(f.value));
          } else if (f.operator === 'gte') {
            whereClauses.push(`"${col}" >= $${paramIdx++}`);
            params.push(castFilterValue(f.value));
          } else if (f.operator === 'lte') {
            whereClauses.push(`"${col}" <= $${paramIdx++}`);
            params.push(castFilterValue(f.value));
          } else if (f.operator === 'ilike') {
            whereClauses.push(`"${col}" ILIKE $${paramIdx++}`);
            params.push(`%${f.value}%`);
          } else if (f.operator === 'like') {
            whereClauses.push(`"${col}" LIKE $${paramIdx++}`);
            params.push(`%${f.value}%`);
          } else if (f.operator === 'in') {
            if (f.value.length > 0) {
              const placeholders = f.value.map(() => `$${paramIdx++}`).join(', ');
              whereClauses.push(`"${col}" IN (${placeholders})`);
              params.push(...f.value.map((v: any) => castFilterValue(v)));
            } else {
              whereClauses.push('FALSE');
            }
          } else if (f.operator === 'is') {
            if (f.value === 'null') {
              whereClauses.push(`"${col}" IS NULL`);
            } else if (f.value === 'not.null') {
              whereClauses.push(`"${col}" IS NOT NULL`);
            }
          }
        }
      }

      if (whereClauses.length > 0) {
        query += ` WHERE ${whereClauses.join(' AND ')}`;
      }

      if (orderBy.length > 0) {
        const orderStrings = orderBy
          .filter(o => /^[a-zA-Z0-9_]+$/.test(o.column))
          .map(o => `"${o.column}" ${o.ascending ? 'ASC' : 'DESC'}`);
        query += ` ORDER BY ${orderStrings.join(', ')}`;
      }

      if (limit !== null) {
        query += ` LIMIT $${paramIdx++}`;
        params.push(limit);
      }

      if (offset !== null) {
        query += ` OFFSET $${paramIdx++}`;
        params.push(offset);
      }

      console.log(`   SQL: ${query} | Params:`, params);
      const rows = await sql.unsafe(query, params);

      // Support exact count logic
      const prefer = headers['prefer'] || '';
      let count: number | null = null;
      if (prefer.includes('count=exact')) {
        let countQuery = `SELECT COUNT(*) FROM "${tableName}"`;
        if (whereClauses.length > 0) {
          countQuery += ` WHERE ${whereClauses.join(' AND ')}`;
        }
        // Slice params for limit and offset out
        const countParams = params.slice(0, paramIdx - 1 - (limit !== null ? 1 : 0) - (offset !== null ? 1 : 0));
        const countRes = await sql.unsafe(countQuery, countParams);
        count = parseInt(countRes[0].count, 10);
      }

      const rangeStart = offset || 0;
      const rangeEnd = rangeStart + (rows.length > 0 ? rows.length - 1 : 0);
      const headersObj: Record<string, string> = {};
      if (count !== null) {
        headersObj['Content-Range'] = `${rangeStart}-${rangeEnd}/${count}`;
      }

      if (isSingle) {
        if (rows.length === 0) {
          return new LocalResponse(406, {
            code: 'PGRST116',
            message: 'JSON object requested, multiple rows or no rows returned',
            details: null,
            hint: null
          }, headersObj) as any;
        }
        if (rows.length > 1) {
          return new LocalResponse(406, {
            code: 'PGRST116',
            message: 'JSON object requested, multiple rows or no rows returned',
            details: `Results contain ${rows.length} rows`,
            hint: null
          }, headersObj) as any;
        }
        return new LocalResponse(200, rows[0], headersObj) as any;
      }

      return new LocalResponse(200, rows, headersObj) as any;
    } 
    
    if (method === 'POST') {
      if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
        throw new Error(`Forbidden table name pattern: ${tableName}`);
      }

      const rowsToInsert = Array.isArray(body) ? body : [body];
      if (rowsToInsert.length === 0) {
        return new LocalResponse(201, []) as any;
      }

      const keys = Object.keys(rowsToInsert[0]).filter(k => /^[a-zA-Z0-9_]+$/.test(k));
      const cols = keys.map(k => `"${k}"`).join(', ');

      const rowValues: string[] = [];
      for (const r of rowsToInsert) {
        const placeholders = keys.map(k => {
          params.push(r[k]);
          return `$${paramIdx++}`;
        }).join(', ');
        rowValues.push(`(${placeholders})`);
      }

      query = `INSERT INTO "${tableName}" (${cols}) VALUES ${rowValues.join(', ')} RETURNING *`;
      console.log(`   SQL: ${query} | Params:`, params);
      const results = await sql.unsafe(query, params);
      
      if (isSingle) {
        if (results.length === 0) {
          return new LocalResponse(406, {
            code: 'PGRST116',
            message: 'JSON object requested, multiple rows or no rows returned',
            details: null,
            hint: null
          }) as any;
        }
        if (results.length > 1) {
          return new LocalResponse(406, {
            code: 'PGRST116',
            message: 'JSON object requested, multiple rows or no rows returned',
            details: `Results contain ${results.length} rows`,
            hint: null
          }) as any;
        }
        return new LocalResponse(201, results[0]) as any;
      }
      
      return new LocalResponse(201, results) as any;
    }

    if (method === 'PATCH') {
      if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
        throw new Error(`Forbidden table name pattern: ${tableName}`);
      }

      const keys = Object.keys(body).filter(k => /^[a-zA-Z0-9_]+$/.test(k));
      const setList = keys.map(k => {
        params.push(body[k]);
        return `"${k}" = $${paramIdx++}`;
      }).join(', ');

      query = `UPDATE "${tableName}" SET ${setList}`;

      const whereClauses: string[] = [];
      for (const f of filters) {
        const col = f.column;
        if (!col || !/^[a-zA-Z0-9_]+$/.test(col)) continue;
        if (f.operator === 'eq') {
          whereClauses.push(`"${col}" = $${paramIdx++}`);
          params.push(castFilterValue(f.value));
        }
      }

      if (whereClauses.length > 0) {
        query += ` WHERE ${whereClauses.join(' AND ')}`;
      }
      query += ` RETURNING *`;

      console.log(`   SQL: ${query} | Params:`, params);
      const results = await sql.unsafe(query, params);
      
      if (isSingle) {
        if (results.length === 0) {
          return new LocalResponse(406, {
            code: 'PGRST116',
            message: 'JSON object requested, multiple rows or no rows returned',
            details: null,
            hint: null
          }) as any;
        }
        if (results.length > 1) {
          return new LocalResponse(406, {
            code: 'PGRST116',
            message: 'JSON object requested, multiple rows or no rows returned',
            details: `Results contain ${results.length} rows`,
            hint: null
          }) as any;
        }
        return new LocalResponse(200, results[0]) as any;
      }
      
      return new LocalResponse(200, results) as any;
    }

    if (method === 'DELETE') {
      if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
        throw new Error(`Forbidden table name pattern: ${tableName}`);
      }

      query = `DELETE FROM "${tableName}"`;

      const whereClauses: string[] = [];
      for (const f of filters) {
        const col = f.column;
        if (!col || !/^[a-zA-Z0-9_]+$/.test(col)) continue;
        if (f.operator === 'eq') {
          whereClauses.push(`"${col}" = $${paramIdx++}`);
          params.push(castFilterValue(f.value));
        }
      }

      if (whereClauses.length > 0) {
        query += ` WHERE ${whereClauses.join(' AND ')}`;
      }
      query += ` RETURNING *`;

      console.log(`   SQL: ${query} | Params:`, params);
      const results = await sql.unsafe(query, params);
      
      if (isSingle) {
        if (results.length === 0) {
          return new LocalResponse(406, {
            code: 'PGRST116',
            message: 'JSON object requested, multiple rows or no rows returned',
            details: null,
            hint: null
          }) as any;
        }
        if (results.length > 1) {
          return new LocalResponse(406, {
            code: 'PGRST116',
            message: 'JSON object requested, multiple rows or no rows returned',
            details: `Results contain ${results.length} rows`,
            hint: null
          }) as any;
        }
        return new LocalResponse(200, results[0]) as any;
      }
      
      return new LocalResponse(200, results) as any;
    }

    throw new Error(`Unsupported HTTP method: ${method}`);
  } catch (error: any) {
    console.error('❌ Supabase Local Proxy error:', error);
    return new LocalResponse(500, {
      message: 'Database execution failed in local proxy',
      error: error.message || 'Unknown error'
    }) as any;
  }
}

/**
 * Express middleware handler that routes client-side API requests to our local SQL proxy.
 */
export async function supabaseProxyHandler(req: Request, res: ExpressResponse) {
  const tableName = req.params.tableName;
  
  // Reconstruct full query string for the handler
  const queryString = req.url.includes('?') ? req.url.substring(req.url.indexOf('?')) : '';
  const baseDbUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://ihraowxbduhlichzszgk.supabase.co';
  const fullUrl = `${baseDbUrl}/rest/v1/${tableName}${queryString}`;

  const requestInit: RequestInit = {
    method: req.method,
    headers: req.headers as Record<string, string>,
  };

  if (['POST', 'PATCH', 'PUT'].includes(req.method)) {
    requestInit.body = JSON.stringify(req.body);
  }

  try {
    const localRes = await localPostgrestHandler(fullUrl, requestInit);
    
    // Copy status and headers from MockResponse
    res.status(localRes.status);
    
    localRes.headers.forEach((value, key) => {
      res.setHeader(key, value);
    });

    const jsonData = await localRes.json();
    res.json(jsonData);
  } catch (e: any) {
    console.error('❌ Express Supabase Proxy middleware failed:', e);
    res.status(500).json({ error: e.message || 'Internal proxy error' });
  }
}
