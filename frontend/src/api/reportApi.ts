import apiClient from '@/api/axiosClient';

import type { DailyClosingReportResponse } from '@/types/report';
import type { Shift } from '@/types/common';

export async function getDailyClosingReport(
  date: string,
  shift?: Shift
): Promise<DailyClosingReportResponse> {
  const { data } = await apiClient.get<DailyClosingReportResponse>('/reports/daily-closing', {
    params: { date, shift },
  });
  return data;
}

function extractFilename(contentDisposition?: string): string {
  if (contentDisposition) {
    const match = /filename="?([^";]+)"?/i.exec(contentDisposition);
    if (match?.[1]) {
      return match[1];
    }
  }
  const today = new Date().toISOString().slice(0, 10);
  return `STOCK_MP_${today}.xlsx`;
}

export async function downloadInventoryExcel(): Promise<void> {
  const response = await apiClient.get<Blob>('/reports/inventory-export', {
    responseType: 'blob',
  });

  const filename = extractFilename(response.headers['content-disposition']);
  const blobUrl = window.URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}