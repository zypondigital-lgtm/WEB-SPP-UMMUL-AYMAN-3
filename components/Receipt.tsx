
import React, { forwardRef } from 'react';
import { Student, Transaction } from '../types';
import { formatCurrency } from '../utils';

interface ReceiptProps {
  student: Student;
  transaction?: Transaction;
  isInvoice?: boolean; // If true, show as an unpaid bill
  basePrice?: number;
}

export const Receipt = forwardRef<HTMLDivElement, ReceiptProps>(({ student, transaction, isInvoice, basePrice }, ref) => {
  const displayAmount = transaction ? transaction.amount : (basePrice || 0);
  const displayMonth = transaction ? transaction.month : new Date().toLocaleDateString('id-ID', { month: 'long' });
  const displayYear = transaction ? transaction.year : new Date().getFullYear().toString();
  const displayDate = transaction ? transaction.date : new Date().toISOString();
  const status = isInvoice ? 'BELUM BAYAR' : (transaction?.status || 'LUNAS');

  return (
    <div ref={ref} className="p-8 max-w-xl mx-auto bg-white border border-gray-200 text-sm print:border-0 print:p-4">
      <div className="text-center mb-6 border-b-2 border-emerald-800 pb-4">
        <h1 className="font-elegant text-2xl text-emerald-800 uppercase tracking-wider">Dayah Mahasiswa Ummul Ayman III</h1>
        <p className="text-gray-600 mt-1 font-medium">Lembaga Pendidikan & Dakwah Islam</p>
        <p className="text-xs text-gray-400">Jl. Medan-Banda Aceh, Pidie Jaya, Aceh</p>
      </div>

      <div className="flex justify-between mb-6">
        <div>
          <p className="font-bold text-emerald-800 uppercase">{isInvoice ? 'SLIP TAGIHAN SPP' : 'KUITANSI PEMBAYARAN SPP'}</p>
          <p className="text-gray-500 text-xs">No: {transaction?.id || `INV-${Date.now()}`}</p>
        </div>
        <div className="text-right">
          <p>{new Date(displayDate).toLocaleDateString('id-ID', { dateStyle: 'long' })}</p>
        </div>
      </div>

      <div className="space-y-3 mb-8">
        <div className="flex border-b border-gray-100 py-1">
          <span className="w-40 text-gray-500">Nama Santri</span>
          <span className="font-semibold">: {student.name}</span>
        </div>
        <div className="flex border-b border-gray-100 py-1">
          <span className="w-40 text-gray-500">Kelas</span>
          <span className="font-semibold">: {student.class}</span>
        </div>
        <div className="flex border-b border-gray-100 py-1">
          <span className="w-40 text-gray-500">Kategori</span>
          <span className="font-semibold">: {student.category}</span>
        </div>
        <div className="flex border-b border-gray-100 py-1">
          <span className="w-40 text-gray-500">Untuk Periode</span>
          <span className="font-semibold">: SPP Bulan {displayMonth} {displayYear}</span>
        </div>
        <div className="flex border-b border-gray-100 py-1">
          <span className="w-40 text-gray-500">Status</span>
          <span className={`font-bold ${status === 'Lunas' ? 'text-emerald-600' : 'text-amber-600'}`}>
            : {status.toUpperCase()}
          </span>
        </div>
      </div>

      <div className={`${isInvoice ? 'bg-amber-50' : 'bg-emerald-50'} p-4 rounded-lg flex items-center justify-between mb-10`}>
        <span className={`${isInvoice ? 'text-amber-800' : 'text-emerald-800'} font-bold text-lg`}>
          {isInvoice ? 'TOTAL TAGIHAN' : 'TOTAL DIBAYAR'}
        </span>
        <span className={`${isInvoice ? 'text-amber-900' : 'text-emerald-900'} font-black text-2xl`}>
          {formatCurrency(displayAmount)}
        </span>
      </div>

      <div className="flex justify-between items-end mt-12">
        <div className="text-center italic text-gray-400">
          <p>"{isInvoice ? 'Harap melunasi pembayaran tepat waktu' : 'Terima kasih atas partisipasi Anda'}"</p>
        </div>
        <div className="text-center w-48">
          <p className="mb-16">Bendahara,</p>
          <div className="border-b border-black w-full"></div>
          <p className="text-xs text-gray-500 mt-1">(Stempel & Tanda Tangan)</p>
        </div>
      </div>
    </div>
  );
});

Receipt.displayName = 'Receipt';
