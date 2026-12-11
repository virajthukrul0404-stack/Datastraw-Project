import type { Absence, Assignment, Brand, Employee, EngineContext, Pod, Process, PublicHoliday } from '../engine/types';

export const DEMO_MONTH = '2026-03';

export const SAMPLE_PODS: Pod[] = [
  { id: 'pod-alpha', name: 'Pod Alpha', leadEmployeeId: 'emp-01' },
  { id: 'pod-beta', name: 'Pod Beta', leadEmployeeId: 'emp-08' },
  { id: 'pod-gamma', name: 'Pod Gamma', leadEmployeeId: 'emp-15' },
  { id: 'pod-delta', name: 'Pod Delta', leadEmployeeId: 'emp-22' },
  { id: 'pod-epsilon', name: 'Pod Epsilon', leadEmployeeId: 'emp-29' },
];

export const SAMPLE_EMPLOYEES: Employee[] = [
  { id: 'emp-01', name: 'Aarav Mehta', podId: 'pod-alpha', role: 'LEAD', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-02', name: 'Diya Nair', podId: 'pod-alpha', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-03', name: 'Kabir Sharma', podId: 'pod-alpha', role: 'SPECIALIST', preferredWeeklyOffDays: [6], active: true },
  { id: 'emp-04', name: 'Meera Iyer', podId: 'pod-alpha', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-05', name: 'Rohan Kulkarni', podId: 'pod-alpha', role: 'SPECIALIST', preferredWeeklyOffDays: [3], active: true },
  { id: 'emp-06', name: 'Ananya Verma', podId: 'pod-alpha', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-07', name: 'Vikram Joshi', podId: 'pod-alpha', role: 'FLOATER', preferredWeeklyOffDays: [2], active: true },
  { id: 'emp-08', name: 'Ishaan Gupta', podId: 'pod-beta', role: 'LEAD', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-09', name: 'Sanya Kapoor', podId: 'pod-beta', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-10', name: 'Arjun Reddy', podId: 'pod-beta', role: 'SPECIALIST', preferredWeeklyOffDays: [5], active: true },
  { id: 'emp-11', name: 'Tara Menon', podId: 'pod-beta', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-12', name: 'Devansh Patel', podId: 'pod-beta', role: 'SPECIALIST', preferredWeeklyOffDays: [6], active: true },
  { id: 'emp-13', name: 'Neha Bansal', podId: 'pod-beta', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-14', name: 'Karan Malhotra', podId: 'pod-beta', role: 'FLOATER', preferredWeeklyOffDays: [1], active: true },
  { id: 'emp-15', name: 'Priya Krishnan', podId: 'pod-gamma', role: 'LEAD', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-16', name: 'Siddharth Rao', podId: 'pod-gamma', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-17', name: 'Riya Chatterjee', podId: 'pod-gamma', role: 'SPECIALIST', preferredWeeklyOffDays: [4], active: true },
  { id: 'emp-18', name: 'Aditya Deshmukh', podId: 'pod-gamma', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-19', name: 'Kavya Hegde', podId: 'pod-gamma', role: 'SPECIALIST', preferredWeeklyOffDays: [6], active: true },
  { id: 'emp-20', name: 'Nikhil Sinha', podId: 'pod-gamma', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-21', name: 'Pooja Bhat', podId: 'pod-gamma', role: 'FLOATER', preferredWeeklyOffDays: [2], active: true },
  { id: 'emp-22', name: 'Rahul Saxena', podId: 'pod-delta', role: 'LEAD', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-23', name: 'Shruti Agarwal', podId: 'pod-delta', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-24', name: 'Manish Tiwari', podId: 'pod-delta', role: 'SPECIALIST', preferredWeeklyOffDays: [3], active: true },
  { id: 'emp-25', name: 'Nandini Bose', podId: 'pod-delta', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-26', name: 'Yashwant Gowda', podId: 'pod-delta', role: 'SPECIALIST', preferredWeeklyOffDays: [6], active: true },
  { id: 'emp-27', name: 'Aishwarya Pillai', podId: 'pod-delta', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-28', name: 'Gaurav Chauhan', podId: 'pod-delta', role: 'FLOATER', preferredWeeklyOffDays: [4], active: true },
  { id: 'emp-29', name: 'Sneha Sundaram', podId: 'pod-epsilon', role: 'LEAD', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-30', name: 'Varun Khanna', podId: 'pod-epsilon', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-31', name: 'Zoya Merchant', podId: 'pod-epsilon', role: 'SPECIALIST', preferredWeeklyOffDays: [5], active: true },
  { id: 'emp-32', name: 'Pranav Gokhale', podId: 'pod-epsilon', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
  { id: 'emp-33', name: 'Kritika Sen', podId: 'pod-epsilon', role: 'SPECIALIST', preferredWeeklyOffDays: [6], active: true },
  { id: 'emp-34', name: 'Harshvardhan Roy', podId: 'pod-epsilon', role: 'SPECIALIST', preferredWeeklyOffDays: [0], active: true },
];

export const SAMPLE_BRANDS: Brand[] = [
  { id: 'brand-kora', name: 'Kora' }, { id: 'brand-veda', name: 'Veda Botanicals' },
  { id: 'brand-noor', name: 'Noor Studio' }, { id: 'brand-sora', name: 'Sora Sleep' },
  { id: 'brand-tala', name: 'Tala Ceramics' }, { id: 'brand-mira', name: 'Mira Active' },
  { id: 'brand-zest', name: 'Zest Pantry' }, { id: 'brand-aranya', name: 'Aranya' },
  { id: 'brand-lumen', name: 'Lumen Home' }, { id: 'brand-kavi', name: 'Kavi Roasters' },
  { id: 'brand-plume', name: 'Plume Care' }, { id: 'brand-solis', name: 'Solis Eyewear' },
  { id: 'brand-taru', name: 'Taru Foods' }, { id: 'brand-reva', name: 'Reva Linen' },
  { id: 'brand-morn', name: 'Morn Nutrition' }, { id: 'brand-oaks', name: 'Oaks Leather' },
  { id: 'brand-nyra', name: 'Nyra Cosmetics' }, { id: 'brand-kinetik', name: 'Kinetik Gear' },
  { id: 'brand-aurum', name: 'Aurum Tea' }, { id: 'brand-drift', name: 'Drift Audio' },
];

export const SAMPLE_PROCESSES: Process[] = [
  { id: 'proc-kora-cs', brandId: 'brand-kora', name: 'Customer Support', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-kora-ndr', brandId: 'brand-kora', name: 'NDR', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-veda-cs', brandId: 'brand-veda', name: 'Customer Support', calendarType: 'ALL_EXCEPT_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-noor-cs', brandId: 'brand-noor', name: 'Customer Support', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-sora-cart', brandId: 'brand-sora', name: 'Abandoned Cart', calendarType: 'ALL_EXCEPT_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-tala-cs', brandId: 'brand-tala', name: 'Customer Support', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-mira-ret', brandId: 'brand-mira', name: 'Retention', calendarType: 'ALL_EXCEPT_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-zest-cs', brandId: 'brand-zest', name: 'Customer Support', calendarType: 'ALL_365', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-aranya-cs', brandId: 'brand-aranya', name: 'Customer Support', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-lumen-ndr', brandId: 'brand-lumen', name: 'NDR', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-kavi-cart', brandId: 'brand-kavi', name: 'Abandoned Cart', calendarType: 'ALL_EXCEPT_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-plume-cs', brandId: 'brand-plume', name: 'Customer Support', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-solis-cs', brandId: 'brand-solis', name: 'Customer Support', calendarType: 'ALL_EXCEPT_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-taru-ret', brandId: 'brand-taru', name: 'Retention', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-reva-cs', brandId: 'brand-reva', name: 'Customer Support', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-morn-cart', brandId: 'brand-morn', name: 'Abandoned Cart', calendarType: 'ALL_EXCEPT_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-oaks-cs', brandId: 'brand-oaks', name: 'Customer Support', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-nyra-cs', brandId: 'brand-nyra', name: 'Customer Support', calendarType: 'ALL_365', minStaffDefault: 2, minStaffOverrides: {} },
  { id: 'proc-nyra-cart', brandId: 'brand-nyra', name: 'Abandoned Cart', calendarType: 'ALL_EXCEPT_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-kinetik-cs', brandId: 'brand-kinetik', name: 'Customer Support', calendarType: 'ALL_365', minStaffDefault: 2, minStaffOverrides: {} },
  { id: 'proc-kinetik-ndr', brandId: 'brand-kinetik', name: 'NDR', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-aurum-cs', brandId: 'brand-aurum', name: 'Customer Support', calendarType: 'ALL_EXCEPT_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-aurum-ret', brandId: 'brand-aurum', name: 'Retention', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
  { id: 'proc-drift-cs', brandId: 'brand-drift', name: 'Customer Support', calendarType: 'ALL_365', minStaffDefault: 2, minStaffOverrides: {} },
  { id: 'proc-drift-ret', brandId: 'brand-drift', name: 'Retention', calendarType: 'OFF_SUNDAY_AND_HOLIDAYS', minStaffDefault: 1, minStaffOverrides: {} },
];

export const SAMPLE_ASSIGNMENTS: Assignment[] = [
  { employeeId: 'emp-02', processId: 'proc-kora-cs' }, { employeeId: 'emp-02', processId: 'proc-kora-ndr' },
  { employeeId: 'emp-03', processId: 'proc-veda-cs' }, { employeeId: 'emp-04', processId: 'proc-noor-cs' },
  { employeeId: 'emp-05', processId: 'proc-sora-cart' }, { employeeId: 'emp-06', processId: 'proc-tala-cs' },
  { employeeId: 'emp-09', processId: 'proc-mira-ret' }, { employeeId: 'emp-10', processId: 'proc-zest-cs' },
  { employeeId: 'emp-11', processId: 'proc-aranya-cs' }, { employeeId: 'emp-12', processId: 'proc-lumen-ndr' },
  { employeeId: 'emp-13', processId: 'proc-kavi-cart' }, { employeeId: 'emp-16', processId: 'proc-plume-cs' },
  { employeeId: 'emp-17', processId: 'proc-solis-cs' }, { employeeId: 'emp-18', processId: 'proc-taru-ret' },
  { employeeId: 'emp-19', processId: 'proc-reva-cs' }, { employeeId: 'emp-20', processId: 'proc-morn-cart' },
  { employeeId: 'emp-23', processId: 'proc-oaks-cs' },
  { employeeId: 'emp-24', processId: 'proc-nyra-cs' }, { employeeId: 'emp-25', processId: 'proc-nyra-cs' },
  { employeeId: 'emp-26', processId: 'proc-nyra-cs' }, { employeeId: 'emp-27', processId: 'proc-nyra-cart' },
  { employeeId: 'emp-30', processId: 'proc-kinetik-cs' }, { employeeId: 'emp-31', processId: 'proc-kinetik-cs' },
  { employeeId: 'emp-32', processId: 'proc-kinetik-cs' }, { employeeId: 'emp-32', processId: 'proc-kinetik-ndr' },
  { employeeId: 'emp-33', processId: 'proc-aurum-cs' }, { employeeId: 'emp-34', processId: 'proc-aurum-ret' },
  { employeeId: 'emp-01', processId: 'proc-drift-cs' }, { employeeId: 'emp-08', processId: 'proc-drift-cs' },
  { employeeId: 'emp-15', processId: 'proc-drift-cs' }, { employeeId: 'emp-22', processId: 'proc-drift-ret' },
  { employeeId: 'emp-29', processId: 'proc-drift-ret' }, { employeeId: 'emp-07', processId: 'proc-nyra-cart' },
  { employeeId: 'emp-14', processId: 'proc-aurum-cs' }, { employeeId: 'emp-21', processId: 'proc-veda-cs' },
  { employeeId: 'emp-28', processId: 'proc-solis-cs' },
];

export const SAMPLE_HOLIDAYS: PublicHoliday[] = [
  { date: '2026-03-04', name: 'Holi' },
  { date: '2026-03-20', name: 'Id-ul-Fitr' },
  { date: '2026-03-26', name: 'Ram Navami' },
];

export const SAMPLE_ABSENCES: Absence[] = [
  { id: 'abs-01', employeeId: 'emp-02', date: '2026-03-14', type: 'LEAVE', status: 'approved', note: 'Family function' },
  { id: 'abs-02', employeeId: 'emp-24', date: '2026-03-11', type: 'LEAVE', status: 'approved', note: 'Medical appointment' },
  { id: 'abs-03', employeeId: 'emp-30', date: '2026-03-18', type: 'LEAVE', status: 'approved', note: 'Personal leave' },
  { id: 'abs-04', employeeId: 'emp-11', date: '2026-03-09', type: 'LEAVE', status: 'approved', note: 'Out of station' },
  { id: 'abs-05', employeeId: 'emp-16', date: '2026-03-23', type: 'LEAVE', status: 'approved', note: 'Planned leave' },
  { id: 'abs-06', employeeId: 'emp-33', date: '2026-03-16', type: 'LEAVE', status: 'approved', note: 'Personal' },
  { id: 'abs-07', employeeId: 'emp-01', date: '2026-03-12', type: 'COMP_OFF', status: 'approved', note: 'Weekend coverage comp-off' },
  { id: 'abs-08', employeeId: 'emp-25', date: '2026-03-24', type: 'COMP_OFF', status: 'approved', note: 'Holiday coverage comp-off' },
  { id: 'abs-09', employeeId: 'emp-04', date: '2026-03-17', type: 'LEAVE', status: 'pending', note: 'Requested leave' },
  { id: 'abs-10', employeeId: 'emp-10', date: '2026-03-21', type: 'LEAVE', status: 'pending', note: 'Requested leave' },
];

export function createSampleContext(): EngineContext {
  return {
    pods: SAMPLE_PODS.map((p) => ({ ...p })),
    employees: SAMPLE_EMPLOYEES.map((e) => ({ ...e, preferredWeeklyOffDays: [...e.preferredWeeklyOffDays] })),
    brands: SAMPLE_BRANDS.map((b) => ({ ...b })),
    processes: SAMPLE_PROCESSES.map((p) => ({ ...p, minStaffOverrides: { ...p.minStaffOverrides } })),
    assignments: SAMPLE_ASSIGNMENTS.map((a) => ({ ...a })),
    absences: SAMPLE_ABSENCES.map((a) => ({ ...a })),
    holidays: SAMPLE_HOLIDAYS.map((h) => ({ ...h })),
  };
}
