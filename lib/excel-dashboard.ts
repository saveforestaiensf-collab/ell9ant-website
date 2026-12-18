import ExcelJS from 'exceljs';
import {open} from 'node:fs/promises';

export async function readExcelDashboard(file: string) {
  const handle = await open(file, 'r');
  try {
    const workbook = new ExcelJS.Workbook();
    const savedAt = (await handle.stat()).mtime.toISOString();
    await workbook.xlsx.read(handle.createReadStream({autoClose:false}));
    const sheet = workbook.getWorksheet('Dashboard');
    if (!sheet) throw new Error('Dashboard worksheet missing');
    function value(address:string) {
      const cell = sheet!.getCell(address);
      return cell.type === ExcelJS.ValueType.Formula ? cell.result : cell.value;
    }
    function number(address:string) {
      const result=value(address);
      if(typeof result !== 'number' || !Number.isFinite(result)) throw new Error('Missing saved dashboard value');
      return result;
    }
    function optional(address:string) { return value(address)==='Pending' ? null : number(address); }
    const months = Array.from({length:12},(_,i)=>{
      const row=i+12;
      const date=value('A'+row);
      if (!(date instanceof Date)) throw new Error('Missing dashboard month');
      return {date:date.toISOString(), approved:number('C'+row), profit:number('E'+row)};
    });
    const inventory=workbook.getWorksheet('Stock')?{purchases:number('A30'),available:number('E30'),settledCosts:number('I30')}:null;
    return {savedAt,inventory,orders:number('A6'),approved:number('D6'),cash:number('G6'),profit:optional('J6'),margin:optional('M6'),months};
  } finally { await handle.close(); }
}

export type ExcelDashboardData = Awaited<ReturnType<typeof readExcelDashboard>>;
