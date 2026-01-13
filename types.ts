
export type Gender = 'Laki-laki' | 'Perempuan';

export type StudentCategory = 'Non Yatim' | 'Yatim' | 'Miskin';

export type SchoolClass = 'Kelas 1' | 'Kelas 2' | 'Kelas 3' | 'Kelas 4' | 'Kelas 5' | 'Kelas 6' | 'Khusus Mahasiswa';

export type PaymentStatus = 'Lunas' | 'Bayar Setengah' | 'Belum Lunas';

export interface PricingSettings {
  'Non Yatim': number;
  'Yatim': number;
  'Miskin': number;
}

export interface SecuritySettings {
  accessCode: string;
  recoveryEmail: string;
}

export interface Student {
  id: string;
  name: string;
  gender: Gender;
  class: SchoolClass;
  category: StudentCategory;
}

export interface Transaction {
  id: string;
  studentId: string;
  month: string;
  year: string;
  status: PaymentStatus;
  amount: number;
  date: string;
  note?: string;
}

export type ViewType = 'dashboard' | 'students' | 'payments' | 'settings';
