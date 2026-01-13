
import { SchoolClass, StudentCategory, PricingSettings, SecuritySettings } from './types';

export const CLASSES: SchoolClass[] = [
  'Kelas 1', 'Kelas 2', 'Kelas 3', 'Kelas 4', 'Kelas 5', 'Kelas 6', 'Khusus Mahasiswa'
];

export const CATEGORIES: StudentCategory[] = ['Non Yatim', 'Yatim', 'Miskin'];

export const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export const INITIAL_PRICING: PricingSettings = {
  'Non Yatim': 750000,
  'Yatim': 450000,
  'Miskin': 450000
};

export const INITIAL_SECURITY: SecuritySettings = {
  accessCode: "bendaharadayahummulayman3",
  recoveryEmail: "ariskaaffa@gmail.com"
};

export const GENDERS = ['Laki-laki', 'Perempuan'];

export const CURRENT_YEAR = new Date().getFullYear().toString();
