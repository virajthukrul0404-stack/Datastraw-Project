import type { Process, PublicHoliday } from './types';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function getMonthDates(month: string): string[] {
  const [yearStr, monthStr] = month.split('-');
  const year = Number(yearStr);
  const monthIdx = Number(monthStr) - 1;
  if (!Number.isFinite(year) || !Number.isFinite(monthIdx) || monthIdx < 0 || monthIdx > 11) return [];
  const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const dates: string[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    dates.push(`${yearStr}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`);
  }
  return dates;
}
export function getDayOfWeek(isoDate: string): number {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
export function getDayName(dayOfWeek: number): string {
  return SHORT_DAYS[((dayOfWeek % 7) + 7) % 7];
}
export function formatShortDate(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${SHORT_MONTHS[m - 1] ?? ''}`;
}
export function formatMonthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return `${SHORT_MONTHS[(m - 1) % 12] ?? ''} ${y}`;
}
export function isPublicHoliday(isoDate: string, holidays: PublicHoliday[]): PublicHoliday | undefined {
  return holidays.find((h) => h.date === isoDate);
}
export function isProcessOperatingDay(process: Process, isoDate: string, holidays: PublicHoliday[]): boolean {
  if (process.calendarType === 'ALL_365') return true;
  const holiday = isPublicHoliday(isoDate, holidays);
  if (process.calendarType === 'ALL_EXCEPT_HOLIDAYS') return !holiday;
  if (getDayOfWeek(isoDate) === 0) return false;
  return !holiday;
}
export function getProcessMinStaff(process: Process, isoDate: string): number {
  if (Object.prototype.hasOwnProperty.call(process.minStaffOverrides, isoDate)) return process.minStaffOverrides[isoDate];
  return process.minStaffDefault;
}
export function chunkIntoSevenDayWindows(dates: string[]): string[][] {
  const windows: string[][] = [];
  for (let i = 0; i < dates.length; i += 7) windows.push(dates.slice(i, i + 7));
  return windows;
}
