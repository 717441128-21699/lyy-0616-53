import fs from 'fs';
import path from 'path';

interface DatabaseData {
  [table: string]: any[];
}

class JsonDatabase {
  private dataPath: string;
  private data: DatabaseData;
  private counters: { [table: string]: number } = {};

  constructor(dataDir: string) {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.dataPath = path.join(dataDir, 'db.json');
    this.data = {};
    this.load();
  }

  private load() {
    if (fs.existsSync(this.dataPath)) {
      try {
        const raw = fs.readFileSync(this.dataPath, 'utf-8');
        const parsed = JSON.parse(raw);
        this.data = parsed.data || {};
        this.counters = parsed.counters || {};
      } catch {
        this.data = {};
        this.counters = {};
      }
    }
  }

  private save() {
    fs.writeFileSync(this.dataPath, JSON.stringify({ data: this.data, counters: this.counters }, null, 2));
  }

  private getNextId(table: string): number {
    if (!this.counters[table]) {
      const existing = this.data[table] || [];
      this.counters[table] = existing.length > 0 ? Math.max(...existing.map((r: any) => r.id)) : 0;
    }
    this.counters[table]++;
    return this.counters[table];
  }

  createTable(name: string) {
    if (!this.data[name]) {
      this.data[name] = [];
    }
  }

  prepare(sql: string): Statement {
    return new Statement(this, sql);
  }

  exec(sql: string) {
    const statements = sql.split(';').map(s => s.trim()).filter(Boolean);
    for (const stmt of statements) {
      if (stmt.toUpperCase().startsWith('CREATE TABLE')) {
        const match = stmt.match(/CREATE TABLE(?: IF NOT EXISTS)?\s+(\w+)/i);
        if (match) {
          this.createTable(match[1]);
        }
      }
    }
  }

  getTable(name: string): any[] {
    return this.data[name] || [];
  }

  insert(table: string, row: any): { lastInsertRowid: number; changes: number } {
    if (!this.data[table]) this.data[table] = [];
    const id = row.id ?? this.getNextId(table);
    const newRow = { ...row, id };
    this.data[table].push(newRow);
    this.save();
    return { lastInsertRowid: id, changes: 1 };
  }

  update(table: string, matcher: (row: any) => boolean, updater: (row: any) => any): number {
    if (!this.data[table]) return 0;
    let changes = 0;
    this.data[table] = this.data[table].map(row => {
      if (matcher(row)) {
        changes++;
        return updater(row);
      }
      return row;
    });
    if (changes > 0) this.save();
    return changes;
  }

  delete(table: string, matcher: (row: any) => boolean): number {
    if (!this.data[table]) return 0;
    const before = this.data[table].length;
    this.data[table] = this.data[table].filter(row => !matcher(row));
    const changes = before - this.data[table].length;
    if (changes > 0) this.save();
    return changes;
  }

  transaction<T extends (...args: any[]) => any>(fn: T): T {
    return ((...args: any[]) => fn(...args)) as T;
  }
}

class Statement {
  private db: JsonDatabase;
  private sql: string;

  constructor(db: JsonDatabase, sql: string) {
    this.db = db;
    this.sql = sql.trim();
  }

  private getParams(params: any[]): any[] {
    return params;
  }

  run(...params: any[]): { lastInsertRowid: number; changes: number } {
    const sql = this.sql;
    const upper = sql.toUpperCase();

    if (upper.startsWith('INSERT')) {
      const tableMatch = sql.match(/INTO\s+(\w+)/i);
      const table = tableMatch ? tableMatch[1] : '';
      const colMatch = sql.match(/\(([^)]+)\)\s*VALUES/i);
      const columns = colMatch ? colMatch[1].split(',').map(s => s.trim()) : [];
      const row: any = {};
      columns.forEach((col, idx) => {
        row[col] = params[idx];
      });
      return this.db.insert(table, row);
    }

    if (upper.startsWith('UPDATE')) {
      const tableMatch = sql.match(/UPDATE\s+(\w+)/i);
      const table = tableMatch ? tableMatch[1] : '';
      const setMatch = sql.match(/SET\s+(.+?)(?:\s+WHERE|$)/i);
      const whereMatch = sql.match(/WHERE\s+(.+)$/i);

      const setClauses = setMatch ? setMatch[1].split(',').map(s => s.trim()) : [];
      const updaters: Array<{ col: string; value: any; isCol: boolean }> = [];
      let paramIdx = 0;

      for (const clause of setClauses) {
        const m = clause.match(/(\w+)\s*=\s*(.+)/);
        if (m) {
          const val = m[2].trim();
          if (val === '?') {
            updaters.push({ col: m[1], value: params[paramIdx++], isCol: false });
          } else if (val.toUpperCase() === 'CURRENT_TIMESTAMP') {
            updaters.push({ col: m[1], value: new Date().toISOString(), isCol: false });
          } else if (val.startsWith('MAX(') || val.startsWith('COALESCE(')) {
            updaters.push({ col: m[1], value: params[paramIdx++], isCol: false });
          } else {
            updaters.push({ col: m[1], value: val.replace(/['"]/g, ''), isCol: false });
          }
        }
      }

      let matcher: (row: any) => boolean = () => true;
      if (whereMatch) {
        const whereStr = whereMatch[1].trim();
        const conditions = this.parseWhere(whereStr, params.slice(paramIdx));
        matcher = (row: any) => conditions.every(cond => this.evalCondition(row, cond));
      }

      const changes = this.db.update(table, matcher, (row) => {
        const newRow = { ...row };
        for (const u of updaters) {
          if (u.value === undefined && u.col) {
          } else {
            newRow[u.col] = u.value;
          }
        }
        return newRow;
      });

      return { lastInsertRowid: 0, changes };
    }

    if (upper.startsWith('DELETE')) {
      const tableMatch = sql.match(/FROM\s+(\w+)/i);
      const table = tableMatch ? tableMatch[1] : '';
      const whereMatch = sql.match(/WHERE\s+(.+)$/i);

      let matcher: (row: any) => boolean = () => true;
      if (whereMatch) {
        const conditions = this.parseWhere(whereMatch[1].trim(), params);
        matcher = (row: any) => conditions.every(cond => this.evalCondition(row, cond));
      }

      const changes = this.db.delete(table, matcher);
      return { lastInsertRowid: 0, changes };
    }

    return { lastInsertRowid: 0, changes: 0 };
  }

  private parseWhere(whereStr: string, params: any[]): Array<{ field: string; op: string; value: any }> {
    const conditions: Array<{ field: string; op: string; value: any }> = [];
    const parts = whereStr.split(/\s+AND\s+/i);
    let paramIdx = 0;

    for (const part of parts) {
      const trimmed = part.trim().replace(/^\(+|\)+$/g, '').trim();
      const m = trimmed.match(/(\w+)\s*(=|!=|<>|>|<|>=|<=|IN|LIKE|IS)\s*(.+)/i);
      if (m) {
        let val = m[3].trim();
        if (val === '?') {
          val = params[paramIdx++];
        } else if (val.toUpperCase() === 'NOT NULL') {
          conditions.push({ field: m[1], op: 'IS NOT NULL', value: null });
          continue;
        } else if (val.toUpperCase() === 'NULL') {
          conditions.push({ field: m[1], op: 'IS NULL', value: null });
          continue;
        } else if (val.startsWith("'") && val.endsWith("'")) {
          val = val.slice(1, -1);
        }
        conditions.push({ field: m[1], op: m[2].toUpperCase(), value: val });
      }
    }
    return conditions;
  }

  private evalCondition(row: any, cond: { field: string; op: string; value: any }): boolean {
    const val = row[cond.field];
    switch (cond.op) {
      case '=': return val == cond.value;
      case '!=':
      case '<>': return val != cond.value;
      case '>': return val > cond.value;
      case '<': return val < cond.value;
      case '>=': return val >= cond.value;
      case '<=': return val <= cond.value;
      case 'IS NULL': return val === null || val === undefined;
      case 'IS NOT NULL': return val !== null && val !== undefined;
      case 'IN': return Array.isArray(cond.value) && cond.value.includes(val);
      case 'LIKE': {
        const pattern = String(cond.value).replace(/%/g, '.*');
        return new RegExp(pattern, 'i').test(String(val));
      }
      default: return true;
    }
  }

  get(...params: any[]): any | undefined {
    const sql = this.sql;
    const upper = sql.toUpperCase();

    const tableMatch = sql.match(/FROM\s+(\w+)/i) || sql.match(/UPDATE\s+(\w+)/i);
    const table = tableMatch ? tableMatch[1] : '';

    const isCount = upper.includes('COUNT(*)') || upper.includes('COUNT(');
    const isSum = upper.includes('SUM(');
    const isAvg = upper.includes('AVG(');
    const isAggregate = isCount || isSum || isAvg || upper.includes('MAX(') || upper.includes('MIN(');

    const whereMatch = sql.match(/WHERE\s+(.+?)(?:\s+GROUP|$)/i);
    let rows = this.db.getTable(table);

    if (whereMatch) {
      const conditions = this.parseWhere(whereMatch[1].trim(), params);
      rows = rows.filter(row => conditions.every(cond => this.evalCondition(row, cond)));
    }

    if (isAggregate) {
      const result: any = {};
      if (isCount) {
        const asMatch = sql.match(/COUNT\([^)]+\)\s+AS\s+(\w+)/i) || sql.match(/COUNT\([^)]+\)/i);
        const key = asMatch && asMatch[1] ? asMatch[1] : 'count';
        result[key] = rows.length;
      }
      if (isSum) {
        const fieldMatch = sql.match(/SUM\((\w+)\)/i);
        const asMatch = sql.match(/SUM\([^)]+\)\s+AS\s+(\w+)/i);
        if (fieldMatch) {
          const sum = rows.reduce((acc, r) => acc + (Number(r[fieldMatch[1]]) || 0), 0);
          result[asMatch ? asMatch[1] : `sum_${fieldMatch[1]}`] = sum;
        }
      }
      if (isAvg) {
        const fieldMatch = sql.match(/AVG\((\w+)\)/i);
        const asMatch = sql.match(/AVG\([^)]+\)\s+AS\s+(\w+)/i);
        if (fieldMatch) {
          const avg = rows.length > 0 ? rows.reduce((acc, r) => acc + (Number(r[fieldMatch[1]]) || 0), 0) / rows.length : 0;
          result[asMatch ? asMatch[1] : `avg_${fieldMatch[1]}`] = avg;
        }
      }
      return result;
    }

    return rows[0];
  }

  all(...params: any[]): any[] {
    const sql = this.sql;
    const upper = sql.toUpperCase();

    if (upper.startsWith('SELECT DISTINCT')) {
      const fieldMatch = sql.match(/SELECT DISTINCT\s+(\w+)/i);
      const tableMatch = sql.match(/FROM\s+(\w+)/i);
      const table = tableMatch ? tableMatch[1] : '';
      let rows = this.db.getTable(table);

      const whereMatch = sql.match(/WHERE\s+(.+?)(?:\s+ORDER|$)/i);
      if (whereMatch) {
        const conditions = this.parseWhere(whereMatch[1].trim(), params);
        rows = rows.filter(row => conditions.every(cond => this.evalCondition(row, cond)));
      }

      const field = fieldMatch ? fieldMatch[1] : '';
      const distinct = [...new Set(rows.map(r => r[field]).filter(v => v !== null && v !== undefined && v !== ''))];
      return distinct.map(v => ({ [field]: v }));
    }

    const tableMatch = sql.match(/FROM\s+(\w+)/i);
    const table = tableMatch ? tableMatch[1] : '';
    let rows = this.db.getTable(table);

    const joinMatch = sql.match(/LEFT JOIN\s+(\w+)\s+(\w+)\s+ON\s+(\w+)\.(\w+)\s*=\s*(\w+)\.(\w+)/i);
    if (joinMatch) {
      const joinTable = joinMatch[1];
      const joinAlias = joinMatch[2];
      const leftField = joinMatch[4];
      const rightField = joinMatch[6];
      const joinRows = this.db.getTable(joinTable);
      rows = rows.map(row => {
        const joined = joinRows.find(jr => jr[rightField] === row[leftField]);
        return { ...row, ...(joined || {}) };
      });
    }

    const innerJoinMatch = sql.match(/INNER JOIN\s+(\w+)\s+(?:AS\s+)?(\w+)?\s*ON\s+(\w+)\.(\w+)\s*=\s*(\w+)\.(\w+)/i);
    if (innerJoinMatch) {
      const joinTable = innerJoinMatch[1];
      const leftField = innerJoinMatch[4];
      const rightField = innerJoinMatch[6];
      const joinRows = this.db.getTable(joinTable);
      rows = rows
        .map(row => {
          const joined = joinRows.find(jr => jr[rightField] === row[leftField]);
          return joined ? { ...row, ...joined } : null;
        })
        .filter(Boolean) as any[];
    }

    const whereMatch = sql.match(/WHERE\s+(.+?)(?:\s+GROUP|\s+ORDER|\s+LIMIT|$)/i);
    if (whereMatch) {
      const whereStr = whereMatch[1].trim();
      const parts = whereStr.split(/\s+AND\s+/i);
      
      const processedParts: string[] = [];
      let paramIdx = 0;
      for (let i = 0; i < parts.length; i++) {
        let part = parts[i];
        if (part.includes('1=1')) continue;
        while (part.includes('?')) {
          const p = params[paramIdx++];
          if (typeof p === 'string') {
            part = part.replace('?', `'${p.replace(/'/g, "''")}'`);
          } else if (p === null || p === undefined) {
            part = part.replace('?', 'NULL');
          } else {
            part = part.replace('?', String(p));
          }
        }
        processedParts.push(part);
      }

      const finalWhere = processedParts.join(' AND ');
      if (finalWhere) {
        const conditions = this.parseWhere(finalWhere, []);
        rows = rows.filter(row => conditions.every(cond => this.evalCondition(row, cond)));
      }
    }

    const groupByMatch = sql.match(/GROUP BY\s+(.+?)(?:\s+HAVING|\s+ORDER|\s+LIMIT|$)/i);
    if (groupByMatch) {
      const groupField = groupByMatch[1].trim();
      const groups: { [key: string]: any[] } = {};
      for (const row of rows) {
        let key: any;
        if (groupField.startsWith('strftime')) {
          const fmtMatch = groupField.match(/strftime\('([^']+)',\s*(\w+)\)/i);
          if (fmtMatch) {
            const [format, dateField] = [fmtMatch[1], fmtMatch[2]];
            const dt = new Date(row[dateField]);
            key = format
              .replace('%Y', String(dt.getFullYear()))
              .replace('%m', String(dt.getMonth() + 1).padStart(2, '0'))
              .replace('%d', String(dt.getDate()).padStart(2, '0'))
              .replace('%W', String(Math.floor((dt.getTime() - new Date(dt.getFullYear(), 0, 1).getTime()) / (7 * 24 * 60 * 60 * 1000))).padStart(2, '0'));
          }
        } else {
          key = row[groupField];
        }
        const k = String(key);
        if (!groups[k]) groups[k] = [];
        groups[k].push(row);
      }

      const selectMatch = sql.match(/SELECT\s+(.+?)\s+FROM/i);
      const aggResult: any[] = [];
      for (const [key, groupRows] of Object.entries(groups)) {
        const aggRow: any = {};
        if (selectMatch) {
          const fields = selectMatch[1].split(',').map(s => s.trim());
          for (const field of fields) {
            const countMatch = field.match(/COUNT\([^)]+\)\s+(?:AS\s+)?(\w+)?/i);
            const sumMatch = field.match(/SUM\((\w+)\)\s+(?:AS\s+)?(\w+)?/i);
            const avgMatch = field.match(/AVG\((\w+)\)\s+(?:AS\s+)?(\w+)?/i);
            const sfrMatch = field.match(/strftime\('([^']+)',\s*(\w+)\)\s+(?:AS\s+)?(\w+)?/i);

            if (countMatch) {
              aggRow[countMatch[1] || 'count'] = groupRows.length;
            } else if (sumMatch) {
              aggRow[sumMatch[2] || `sum_${sumMatch[1]}`] = groupRows.reduce((acc, r) => acc + (Number(r[sumMatch[1]]) || 0), 0);
            } else if (avgMatch) {
              aggRow[avgMatch[2] || `avg_${avgMatch[1]}`] = groupRows.length > 0
                ? groupRows.reduce((acc, r) => acc + (Number(r[avgMatch[1]]) || 0), 0) / groupRows.length
                : 0;
            } else if (sfrMatch) {
              aggRow[sfrMatch[3] || 'period'] = key;
            } else if (field === groupField || field.includes(groupField)) {
              aggRow[groupField] = key;
              aggRow.period = key;
            }
          }
        }
        if (!aggRow.period) aggRow.period = key;
        aggResult.push(aggRow);
      }
      rows = aggResult;
    }

    const orderMatch = sql.match(/ORDER BY\s+(.+?)(?:\s+LIMIT|$)/i);
    if (orderMatch) {
      const orderParts = orderMatch[1].split(',').map(s => s.trim());
      rows.sort((a, b) => {
        for (const part of orderParts) {
          const [field, dir] = part.split(/\s+/);
          const av = a[field];
          const bv = b[field];
          if (av !== bv) {
            const cmp = av < bv ? -1 : 1;
            return dir?.toUpperCase() === 'DESC' ? -cmp : cmp;
          }
        }
        return 0;
      });
    }

    const limitMatch = sql.match(/LIMIT\s+(\d+)(?:\s+OFFSET\s+(\d+))?/i);
    if (limitMatch) {
      const limit = parseInt(limitMatch[1]);
      const offset = limitMatch[2] ? parseInt(limitMatch[2]) : 0;
      let actualParams = params;
      if (whereMatch && !whereMatch[1].includes('?')) {
        actualParams = [];
      }
      rows = rows.slice(offset, offset + limit);
    }

    return rows;
  }
}

const dbDir = path.join(__dirname, '..', 'data');
const db = new JsonDatabase(dbDir);

const pragma = () => {};
(db as any).pragma = pragma;

export default db as any;
