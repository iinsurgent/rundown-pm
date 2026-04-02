import type { Workbook, Worksheet } from 'exceljs';

import type { GeneratorOutput, RundownItem, SessionSummary } from './types';

const SUMMARY_SHEET_NAME = '场次摘要';
const RUNDOWN_SHEET_NAME = 'Rundown 明细';
const EXCEL_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const summaryBlockBorder = {
  top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
  right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
} as const;

const detailCellBorder = {
  top: { style: 'thin', color: { argb: 'FFE5E7EB' } },
  left: { style: 'thin', color: { argb: 'FFE5E7EB' } },
  bottom: { style: 'thin', color: { argb: 'FFE5E7EB' } },
  right: { style: 'thin', color: { argb: 'FFE5E7EB' } },
} as const;

const statusStyleMap = {
  已确认: {
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCFCE7' } },
    font: { color: { argb: 'FF166534' }, bold: true },
  },
  待确认: {
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEF3C7' } },
    font: { color: { argb: 'FF92400E' }, bold: true },
  },
  AI建议: {
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } },
    font: { color: { argb: 'FF334155' }, bold: true },
  },
} as const;

const RUNDOWN_COLUMNS = [
  { header: '序号', key: 'row_no', width: 8, horizontal: 'center' as const },
  { header: '开始时间', key: 'start_time', width: 11, horizontal: 'center' as const },
  { header: '结束时间', key: 'end_time', width: 11, horizontal: 'center' as const },
  { header: '时长（分钟）', key: 'duration_minutes', width: 12, horizontal: 'center' as const },
  { header: '环节名称', key: 'segment_name', width: 18, horizontal: 'left' as const },
  { header: '环节目标', key: 'segment_goal', width: 24, horizontal: 'left' as const },
  { header: '负责人', key: 'owner', width: 20, horizontal: 'left' as const },
  { header: '话术方向', key: 'script_direction', width: 36, horizontal: 'left' as const },
  { header: '关联内容 / 产品', key: 'related_products', width: 20, horizontal: 'left' as const },
  { header: '核心卖点', key: 'selling_points', width: 20, horizontal: 'left' as const },
  { header: '互动节点', key: 'interaction_nodes', width: 20, horizontal: 'left' as const },
  { header: '转化动作', key: 'conversion_action', width: 24, horizontal: 'left' as const },
  { header: '运营备注', key: 'operation_notes', width: 24, horizontal: 'left' as const },
  { header: '备注', key: 'remark', width: 28, horizontal: 'left' as const },
  { header: '信息状态', key: 'info_status', width: 12, horizontal: 'center' as const },
] as const;

const joinCellLines = (items: string[]) => items.filter(Boolean).join('\n');

const sanitizeFilenamePart = (value: string) =>
  value
    .trim()
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .slice(0, 60) || '直播主题';

const formatDateForFilename = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const estimateLineCount = (value: string, charsPerLine: number) =>
  value
    .split('\n')
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(Math.max(line.length, 1) / charsPerLine)), 0);

const getReadableRowHeight = (value: string, charsPerLine: number, minHeight: number, maxHeight: number) => {
  const lineCount = estimateLineCount(value || '', charsPerLine);
  return Math.min(maxHeight, Math.max(minHeight, 10 + (lineCount * 16)));
};

const applyBlockRangeStyle = (
  worksheet: Worksheet,
  startRow: number,
  endRow: number,
  startCol: number,
  endCol: number,
) => {
  for (let rowIndex = startRow; rowIndex <= endRow; rowIndex += 1) {
    const row = worksheet.getRow(rowIndex);

    for (let colIndex = startCol; colIndex <= endCol; colIndex += 1) {
      row.getCell(colIndex).border = summaryBlockBorder;
      row.getCell(colIndex).font = { name: 'Microsoft YaHei', size: 11, color: { argb: 'FF0F172A' } };
      row.getCell(colIndex).alignment = {
        vertical: 'middle',
        horizontal: colIndex === startCol ? 'left' : 'left',
        wrapText: true,
      };
    }
  }
};

const setSummaryLabelCell = (worksheet: Worksheet, address: string, label: string) => {
  const cell = worksheet.getCell(address);
  cell.value = label;
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  cell.font = { name: 'Microsoft YaHei', size: 10, bold: true, color: { argb: 'FF475569' } };
  cell.alignment = { vertical: 'middle', horizontal: 'left' };
};

const setSummaryValueCell = (
  worksheet: Worksheet,
  address: string,
  value: string | number,
  options?: { emphasized?: boolean; warning?: boolean; height?: number; rowNumber?: number },
) => {
  const cell = worksheet.getCell(address);
  cell.value = value;
  cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };
  cell.font = options?.emphasized
    ? { name: 'Microsoft YaHei', size: 12, bold: true, color: { argb: 'FF0F172A' } }
    : { name: 'Microsoft YaHei', size: 11, color: { argb: 'FF111827' } };
  cell.fill = options?.warning
    ? { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } }
    : { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };

  if (options?.height && options.rowNumber) {
    worksheet.getRow(options.rowNumber).height = options.height;
  }
};

const buildSessionSummaryWorksheet = (worksheet: Worksheet, summary: SessionSummary) => {
  worksheet.columns = [
    { width: 16 },
    { width: 18 },
    { width: 18 },
    { width: 16 },
    { width: 18 },
    { width: 18 },
  ];
  worksheet.views = [{ showGridLines: false }];
  worksheet.properties.defaultRowHeight = 24;

  worksheet.mergeCells('A1:F1');
  worksheet.getCell('A1').value = '直播场次摘要';
  worksheet.getCell('A1').font = { name: 'Microsoft YaHei', size: 16, bold: true, color: { argb: 'FF0F172A' } };
  worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };
  worksheet.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
  worksheet.getRow(1).height = 30;

  worksheet.mergeCells('A3:F3');
  worksheet.getCell('A3').value = '核心信息';
  worksheet.getCell('A3').font = { name: 'Microsoft YaHei', size: 11, bold: true, color: { argb: 'FF334155' } };
  worksheet.getCell('A3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
  worksheet.getCell('A3').alignment = { horizontal: 'left', vertical: 'middle' };

  worksheet.mergeCells('B4:F4');
  worksheet.mergeCells('B5:C5');
  worksheet.mergeCells('E5:F5');
  worksheet.mergeCells('B6:C6');
  worksheet.mergeCells('E6:F6');
  applyBlockRangeStyle(worksheet, 4, 6, 1, 6);

  setSummaryLabelCell(worksheet, 'A4', '摘要标题');
  setSummaryValueCell(
    worksheet,
    'B4',
    summary.summary_title,
    {
      emphasized: true,
      height: getReadableRowHeight(summary.summary_title, 44, 28, 56),
      rowNumber: 4,
    },
  );

  setSummaryLabelCell(worksheet, 'A5', '直播类型');
  setSummaryValueCell(worksheet, 'B5', summary.live_type, { emphasized: true, height: 24, rowNumber: 5 });
  setSummaryLabelCell(worksheet, 'D5', '直播平台');
  setSummaryValueCell(worksheet, 'E5', summary.live_platform, { emphasized: true, height: 24, rowNumber: 5 });

  setSummaryLabelCell(worksheet, 'A6', '总时长（分钟）');
  setSummaryValueCell(worksheet, 'B6', summary.total_duration_minutes, { emphasized: true, height: 24, rowNumber: 6 });
  setSummaryLabelCell(worksheet, 'D6', '本场主目标');
  setSummaryValueCell(worksheet, 'E6', summary.primary_goal, { emphasized: true, height: 24, rowNumber: 6 });

  worksheet.mergeCells('A8:F8');
  worksheet.getCell('A8').value = '策略与节奏';
  worksheet.getCell('A8').font = { name: 'Microsoft YaHei', size: 11, bold: true, color: { argb: 'FF334155' } };
  worksheet.getCell('A8').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
  worksheet.getCell('A8').alignment = { horizontal: 'left', vertical: 'middle' };

  worksheet.mergeCells('B9:F9');
  worksheet.mergeCells('B10:F10');
  applyBlockRangeStyle(worksheet, 9, 10, 1, 6);

  setSummaryLabelCell(worksheet, 'A9', '整体策略');
  setSummaryValueCell(
    worksheet,
    'B9',
    summary.overall_strategy,
    {
      height: getReadableRowHeight(summary.overall_strategy, 58, 42, 96),
      rowNumber: 9,
    },
  );
  setSummaryLabelCell(worksheet, 'A10', '节奏概览');
  setSummaryValueCell(
    worksheet,
    'B10',
    summary.rhythm_overview,
    {
      height: getReadableRowHeight(summary.rhythm_overview, 58, 30, 72),
      rowNumber: 10,
    },
  );

  worksheet.mergeCells('A12:F12');
  worksheet.getCell('A12').value = '重点内容';
  worksheet.getCell('A12').font = { name: 'Microsoft YaHei', size: 11, bold: true, color: { argb: 'FF334155' } };
  worksheet.getCell('A12').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
  worksheet.getCell('A12').alignment = { horizontal: 'left', vertical: 'middle' };

  worksheet.mergeCells('B13:F13');
  worksheet.mergeCells('B14:F14');
  applyBlockRangeStyle(worksheet, 13, 14, 1, 6);

  const productOrderText = joinCellLines(summary.key_product_order) || '当前未生成主推顺序';
  const interactionPointsText = joinCellLines(summary.key_interaction_points) || '当前未生成关键互动节点';

  setSummaryLabelCell(worksheet, 'A13', '主推顺序');
  setSummaryValueCell(
    worksheet,
    'B13',
    productOrderText,
    {
      height: getReadableRowHeight(productOrderText, 58, 34, 84),
      rowNumber: 13,
    },
  );
  setSummaryLabelCell(worksheet, 'A14', '关键互动节点');
  setSummaryValueCell(
    worksheet,
    'B14',
    interactionPointsText,
    {
      height: getReadableRowHeight(interactionPointsText, 58, 42, 96),
      rowNumber: 14,
    },
  );

  worksheet.mergeCells('A16:F16');
  worksheet.getCell('A16').value = '待确认项';
  worksheet.getCell('A16').font = { name: 'Microsoft YaHei', size: 11, bold: true, color: { argb: 'FF9A3412' } };
  worksheet.getCell('A16').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFEDD5' } };
  worksheet.getCell('A16').alignment = { horizontal: 'left', vertical: 'middle' };

  worksheet.mergeCells('B17:F17');
  applyBlockRangeStyle(worksheet, 17, 17, 1, 6);
  setSummaryLabelCell(worksheet, 'A17', '待确认项');

  const pendingItemsText = joinCellLines(summary.pending_items) || '当前没有额外待确认项';
  setSummaryValueCell(
    worksheet,
    'B17',
    pendingItemsText,
    {
      warning: true,
      height: getReadableRowHeight(pendingItemsText, 58, 48, 120),
      rowNumber: 17,
    },
  );

  worksheet.getCell('A17').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF7ED' } };
  worksheet.getCell('A17').font = { name: 'Microsoft YaHei', size: 10, bold: true, color: { argb: 'FF9A3412' } };
  worksheet.getCell('B17').font = { name: 'Microsoft YaHei', size: 11, color: { argb: 'FF9A3412' } };
};

const buildRundownRows = (items: RundownItem[]) =>
  items.map(item => ({
    row_no: item.row_no,
    start_time: item.start_time,
    end_time: item.end_time,
    duration_minutes: item.duration_minutes,
    segment_name: item.segment_name,
    segment_goal: item.segment_goal,
    owner: item.owner,
    script_direction: item.script_direction,
    related_products: joinCellLines(item.related_products),
    selling_points: joinCellLines(item.selling_points),
    interaction_nodes: joinCellLines(item.interaction_nodes),
    conversion_action: item.conversion_action,
    operation_notes: joinCellLines(item.operation_notes),
    remark: item.remark,
    info_status: item.info_status,
  }));

const buildRundownWorksheet = (worksheet: Worksheet, items: RundownItem[]) => {
  worksheet.columns = RUNDOWN_COLUMNS.map(column => ({
    header: column.header,
    key: column.key,
    width: column.width,
  }));
  worksheet.views = [{ state: 'frozen', ySplit: 1, showGridLines: false }];
  worksheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: RUNDOWN_COLUMNS.length },
  };
  worksheet.properties.defaultRowHeight = 24;
  worksheet.pageSetup = { orientation: 'landscape', fitToPage: true, fitToWidth: 1 };

  const headerRow = worksheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { name: 'Microsoft YaHei', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = detailCellBorder;
  });

  buildRundownRows(items).forEach((item) => {
    worksheet.addRow(item);
  });

  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber === 1) {
      return;
    }

    const zebraFill = rowNumber % 2 === 0
      ? ({ type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFCFCFD' } } as const)
      : undefined;

    row.eachCell((cell, columnNumber) => {
      cell.font = { name: 'Microsoft YaHei', size: 10, color: { argb: 'FF111827' } };
      cell.border = detailCellBorder;
      cell.alignment = {
        vertical: 'top',
        horizontal: RUNDOWN_COLUMNS[columnNumber - 1]?.horizontal || 'left',
        wrapText: true,
      };

      if (zebraFill && columnNumber !== 15) {
        cell.fill = zebraFill;
      }
    });

    const rowValues = [
      String(row.getCell(8).value || ''),
      String(row.getCell(9).value || ''),
      String(row.getCell(10).value || ''),
      String(row.getCell(11).value || ''),
      String(row.getCell(12).value || ''),
      String(row.getCell(13).value || ''),
      String(row.getCell(14).value || ''),
    ];
    const longestCellText = rowValues.sort((a, b) => b.length - a.length)[0] || '';
    const rowHeight = getReadableRowHeight(longestCellText, 34, 28, 88);
    row.height = rowHeight;

    const statusValue = String(row.getCell(15).value || '') as RundownItem['info_status'];
    const statusStyle = statusStyleMap[statusValue];
    if (statusStyle) {
      row.getCell(15).fill = statusStyle.fill;
      row.getCell(15).font = { name: 'Microsoft YaHei', size: 10, ...statusStyle.font };
      row.getCell(15).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    }
  });
};

const downloadWorkbookBuffer = (buffer: ArrayBuffer, filename: string) => {
  if (typeof window === 'undefined') {
    throw new TypeError('当前环境不支持浏览器下载。');
  }

  const blob = new Blob([buffer], { type: EXCEL_MIME_TYPE });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(url);
  }, 1000);
};

export const buildRundownExportFilename = (sessionTitle: string, date = new Date()) =>
  `${sanitizeFilenamePart(sessionTitle)}-${formatDateForFilename(date)}.xlsx`;

export const buildRundownWorkbook = async (output: GeneratorOutput): Promise<Workbook> => {
  const ExcelJS = await import('exceljs');
  const workbook = new ExcelJS.Workbook();

  workbook.creator = 'AI 直播 Rundown';
  workbook.lastModifiedBy = 'AI 直播 Rundown';
  workbook.created = new Date();
  workbook.modified = new Date();

  const sessionSummarySheet = workbook.addWorksheet(SUMMARY_SHEET_NAME);
  buildSessionSummaryWorksheet(sessionSummarySheet, output.session_summary);

  const rundownSheet = workbook.addWorksheet(RUNDOWN_SHEET_NAME);
  buildRundownWorksheet(rundownSheet, output.rundown_items);

  return workbook;
};

export const exportRundownToExcel = async (
  sessionTitle: string,
  output: GeneratorOutput,
) => {
  const workbook = await buildRundownWorkbook(output);
  const buffer = await workbook.xlsx.writeBuffer();

  downloadWorkbookBuffer(buffer as ArrayBuffer, buildRundownExportFilename(sessionTitle));
};
