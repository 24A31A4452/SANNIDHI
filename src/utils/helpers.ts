import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(num: number): string {
  return new Intl.NumberFormat('en-IN').format(num);
}

export function formatDate(dateString: string): string {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
}

export function exportToCSV(filename: string, rows: Record<string, any>[]): void {
  exportToExcel(filename, rows);
}

export function exportToExcel(filename: string, rows: Record<string, any>[]): void {
  if (!rows || !rows.length) {
    alert('No data available to export.');
    return;
  }

  const separator = ',';
  const keys = Object.keys(rows[0]);
  // Prepend UTF-8 BOM (\uFEFF) for native Excel compatibility
  const csvContent =
    '\uFEFF' +
    keys.join(separator) +
    '\n' +
    rows
      .map((row) => {
        return keys
          .map((k) => {
            let cell = row[k] === null || row[k] === undefined ? '' : row[k];
            cell = cell instanceof Date ? cell.toLocaleString() : cell.toString();
            cell = cell.replace(/"/g, '""');
            if (cell.search(/("|,|\n)/g) >= 0) {
              cell = `"${cell}"`;
            }
            return cell;
          })
          .join(separator);
      })
      .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export function exportToPDF(
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][],
  meta: Record<string, string> = {}
): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    alert('Please allow popups to generate and download the PDF report.');
    return;
  }

  const metaHtml = Object.entries(meta)
    .map(
      ([k, v]) =>
        `<div style="margin-bottom: 4px;"><strong style="color: #475569;">${k}:</strong> <span style="color: #0f172a; font-weight: 600;">${v}</span></div>`
    )
    .join('');

  const tableHeaders = headers
    .map(
      (h) =>
        `<th style="background-color: #1e3a8a; color: #ffffff; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; text-align: left; border: 1px solid #cbd5e1;">${h}</th>`
    )
    .join('');

  const tableRows = rows
    .map(
      (row, idx) =>
        `<tr style="background-color: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
          ${row
            .map(
              (cell) =>
                `<td style="padding: 8px 12px; font-size: 11px; color: #1e293b; border: 1px solid #e2e8f0;">${cell}</td>`
            )
            .join('')}
        </tr>`
    )
    .join('');

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>${title} - Pragati Engineering College</title>
        <style>
          @page { size: landscape; margin: 15mm; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0f172a; margin: 0; padding: 20px; }
          .header { text-align: center; border-bottom: 2px solid #1e3a8a; padding-bottom: 12px; margin-bottom: 16px; }
          .inst-name { font-size: 20px; font-weight: 800; color: #1e3a8a; letter-spacing: 0.5px; text-transform: uppercase; }
          .sub-inst { font-size: 12px; color: #64748b; margin-top: 2px; }
          .report-title { font-size: 16px; font-weight: 700; color: #0f172a; margin-top: 10px; }
          .report-sub { font-size: 12px; color: #475569; }
          .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; font-size: 11px; background: #f1f5f9; padding: 12px; border-radius: 6px; margin-bottom: 16px; border: 1px solid #e2e8f0; }
          table { width: 100%; border-collapse: collapse; margin-top: 10px; }
          .footer { margin-top: 40px; display: flex; justify-content: space-between; font-size: 12px; font-weight: 600; color: #334155; }
          .sig-box { text-align: center; border-top: 1px dashed #94a3b8; width: 160px; padding-top: 6px; }
          @media print {
            body { padding: 0; }
            .no-print { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="inst-name">PRAGATI ENGINEERING COLLEGE (AUTONOMOUS)</div>
          <div class="sub-inst">Approved by AICTE, Permanently Affiliated to JNTUK, Kakinada • ADB Road, Surampalem</div>
          <div class="report-title">${title}</div>
          <div class="report-sub">${subtitle}</div>
        </div>

        ${Object.keys(meta).length > 0 ? `<div class="meta-grid">${metaHtml}</div>` : ''}

        <table>
          <thead>
            <tr>${tableHeaders}</tr>
          </thead>
          <tbody>
            ${tableRows}
          </tbody>
        </table>

        <div class="footer">
          <div class="sig-box">Class Teacher</div>
          <div class="sig-box">Head of Department</div>
          <div class="sig-box">Principal</div>
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
            }, 300);
          };
        </script>
      </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}
