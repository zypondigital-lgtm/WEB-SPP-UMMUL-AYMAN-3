
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Wallet, 
  Settings as SettingsIcon, 
  Plus, 
  Search, 
  Filter, 
  Printer, 
  Trash2, 
  CheckCircle, 
  AlertCircle,
  ChevronRight,
  Menu,
  X,
  CreditCard,
  FileText,
  Lock,
  LogOut,
  KeyRound,
  ShieldCheck,
  Mail,
  RefreshCcw,
  BellRing,
  Edit,
  Check,
  ArrowRight,
  CalendarDays,
  UsersRound
} from 'lucide-react';
import { 
  Student, 
  Transaction, 
  PricingSettings, 
  SecuritySettings,
  ViewType, 
  SchoolClass, 
  Gender, 
  StudentCategory, 
  PaymentStatus 
} from './types';
import { 
  CLASSES, 
  CATEGORIES, 
  MONTHS, 
  INITIAL_PRICING, 
  INITIAL_SECURITY,
  GENDERS, 
  CURRENT_YEAR 
} from './constants';
import { formatCurrency, generateId, getCurrentMonth } from './utils';
import { Receipt } from './components/Receipt';

const App: React.FC = () => {
  // --- AUTH & SECURITY STATE ---
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [security, setSecurity] = useState<SecuritySettings>(INITIAL_SECURITY);
  const [loginInput, setLoginInput] = useState("");
  const [loginError, setLoginError] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  // Forgot Code Flow State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1); // 1: Send, 2: OTP, 3: Reset
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState(false);
  const [newCodeInput, setNewCodeInput] = useState("");
  const [showSimulatedEmail, setShowSimulatedEmail] = useState(false);

  // --- APP STATE ---
  const [activeView, setActiveView] = useState<ViewType>('dashboard');
  const [settingsTab, setSettingsTab] = useState<'biaya' | 'keamanan'>('biaya');
  const [students, setStudents] = useState<Student[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pricing, setPricing] = useState<PricingSettings>(INITIAL_PRICING);
  
  // Modals & UI State
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showTrxEditModal, setShowTrxEditModal] = useState(false);
  const [showLunaskanModal, setShowLunaskanModal] = useState(false);
  
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const [trxToEdit, setTrxToEdit] = useState<Transaction | null>(null);
  const [trxToLunaskan, setTrxToLunaskan] = useState<Transaction | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<{student: Student, transaction?: Transaction, isInvoice?: boolean} | null>(null);

  // Filters
  const [filterClass, setFilterClass] = useState<SchoolClass | 'All'>('All');
  const [filterGender, setFilterGender] = useState<Gender | 'All'>('All');
  const [filterMonth, setFilterMonth] = useState<string>(getCurrentMonth());
  const [filterYear, setFilterYear] = useState<string>(CURRENT_YEAR);
  const [searchQuery, setSearchQuery] = useState('');

  // --- PERSISTENCE & AUTH CHECK ---
  useEffect(() => {
    const authStatus = localStorage.getItem('spp_auth_active');
    if (authStatus === 'true') setIsAuthenticated(true);
    
    const savedSecurity = localStorage.getItem('spp_security');
    if (savedSecurity) setSecurity(JSON.parse(savedSecurity));

    const savedStudents = localStorage.getItem('spp_students');
    const savedTransactions = localStorage.getItem('spp_transactions');
    const savedPricing = localStorage.getItem('spp_pricing');

    if (savedStudents) setStudents(JSON.parse(savedStudents));
    if (savedTransactions) setTransactions(JSON.parse(savedTransactions));
    if (savedPricing) setPricing(JSON.parse(savedPricing));
    
    setIsCheckingAuth(false);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      localStorage.setItem('spp_students', JSON.stringify(students));
      localStorage.setItem('spp_transactions', JSON.stringify(transactions));
      localStorage.setItem('spp_pricing', JSON.stringify(pricing));
      localStorage.setItem('spp_security', JSON.stringify(security));
    }
  }, [students, transactions, pricing, security, isAuthenticated]);

  // --- AUTH HANDLERS ---
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginInput === security.accessCode) {
      setIsAuthenticated(true);
      localStorage.setItem('spp_auth_active', 'true');
      setLoginError(false);
    } else {
      setLoginError(true);
      setLoginInput("");
    }
  };

  const handleLogout = () => {
    if (confirm("Apakah Anda yakin ingin keluar dari sistem?")) {
      setIsAuthenticated(false);
      localStorage.removeItem('spp_auth_active');
    }
  };

  // --- FORGOT CODE HANDLERS ---
  const startRecovery = () => {
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    setGeneratedOtp(otp);
    setForgotStep(2);
    setOtpInput("");
    setShowSimulatedEmail(true);
  };

  const verifyOtp = () => {
    if (otpInput === generatedOtp) {
      setForgotStep(3);
      setOtpError(false);
      setShowSimulatedEmail(false);
    } else {
      setOtpError(true);
    }
  };

  const resetAccessCode = () => {
    if (newCodeInput.length < 4) return alert("Kode akses minimal 4 karakter");
    setSecurity(prev => ({ ...prev, accessCode: newCodeInput }));
    setShowForgotModal(false);
    setForgotStep(1);
    setNewCodeInput("");
    setLoginInput("");
    alert("Kode akses berhasil diperbarui! Silakan login dengan kode baru.");
  };

  // --- COMPUTED DATA ---
  const stats = useMemo(() => {
    const currentMonth = getCurrentMonth();
    const currentMonthPayments = transactions.filter(t => t.month === currentMonth && t.year === CURRENT_YEAR);
    const totalIncomeThisMonth = currentMonthPayments.reduce((sum, t) => sum + t.amount, 0);
    const paidStudentIds = new Set(currentMonthPayments.filter(t => t.status === 'Lunas').map(t => t.studentId));
    return { 
      totalIncomeThisMonth, 
      paidCount: paidStudentIds.size, 
      unpaidCount: students.length - paidStudentIds.size,
      totalStudents: students.length
    };
  }, [transactions, students]);

  const filteredStudents = useMemo(() => {
    return students.filter(s => {
      const matchClass = filterClass === 'All' || s.class === filterClass;
      const matchGender = filterGender === 'All' || s.gender === filterGender;
      const matchSearch = s.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchClass && matchGender && matchSearch;
    });
  }, [students, filterClass, filterGender, searchQuery]);

  // --- HANDLERS ---
  const addStudent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const newStudent: Student = {
      id: generateId(),
      name: formData.get('name') as string,
      gender: formData.get('gender') as Gender,
      class: formData.get('class') as SchoolClass,
      category: formData.get('category') as StudentCategory,
    };
    setStudents([...students, newStudent]);
    setShowStudentModal(false);
  };

  const updateStudent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!studentToEdit) return;
    const formData = new FormData(e.currentTarget);
    const updatedStudent: Student = {
      ...studentToEdit,
      name: formData.get('name') as string,
      gender: formData.get('gender') as Gender,
      class: formData.get('class') as SchoolClass,
      category: formData.get('category') as StudentCategory,
    };
    setStudents(students.map(s => s.id === updatedStudent.id ? updatedStudent : s));
    setShowEditModal(false);
    setStudentToEdit(null);
  };

  const deleteStudent = (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus santri ini beserta seluruh riwayat pembayarannya?')) {
      setStudents(students.filter(s => s.id !== id));
      setTransactions(transactions.filter(t => t.studentId !== id));
    }
  };

  const processPayment = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedStudent) return;
    const formData = new FormData(e.currentTarget);
    const newTransaction: Transaction = {
      id: `TRX-${Date.now()}`,
      studentId: selectedStudent.id,
      month: formData.get('month') as string,
      year: formData.get('year') as string,
      status: formData.get('status') as PaymentStatus,
      amount: Number(formData.get('amount')),
      date: new Date().toISOString(),
    };
    setTransactions([...transactions, newTransaction]);
    setShowPaymentModal(false);
    setSelectedReceipt({ student: selectedStudent, transaction: newTransaction, isInvoice: false });
  };

  const openLunaskanModal = (id: string) => {
    const trx = transactions.find(t => t.id === id);
    if (!trx) return;
    setTrxToLunaskan(trx);
    setShowLunaskanModal(true);
  };

  const handleConfirmLunaskan = () => {
    if (!trxToLunaskan) return;
    const student = students.find(s => s.id === trxToLunaskan.studentId);
    if (!student) return;

    setTransactions(transactions.map(t => 
      t.id === trxToLunaskan.id ? { 
        ...t, 
        status: 'Lunas', 
        amount: pricing[student.category],
        date: new Date().toISOString()
      } : t
    ));
    
    setShowLunaskanModal(false);
    setTrxToLunaskan(null);
    
    const updatedTrx = { 
      ...trxToLunaskan, 
      status: 'Lunas' as PaymentStatus, 
      amount: pricing[student.category] 
    };
    setSelectedReceipt({ student, transaction: updatedTrx, isInvoice: false });
  };

  const updateTransaction = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!trxToEdit) return;
    const formData = new FormData(e.currentTarget);
    const updatedTrx: Transaction = {
      ...trxToEdit,
      month: formData.get('month') as string,
      year: formData.get('year') as string,
      amount: Number(formData.get('amount')),
      status: formData.get('status') as PaymentStatus,
    };
    setTransactions(transactions.map(t => t.id === updatedTrx.id ? updatedTrx : t));
    setShowTrxEditModal(false);
    setTrxToEdit(null);
  };

  const deleteTransaction = (id: string) => {
    if (confirm('Hapus data transaksi ini?')) {
      setTransactions(transactions.filter(t => t.id !== id));
    }
  };

  const updatePricing = (category: StudentCategory, value: number) => setPricing(prev => ({ ...prev, [category]: value }));
  const updateSecurity = (field: keyof SecuritySettings, value: string) => setSecurity(prev => ({ ...prev, [field]: value }));
  const printReceipt = () => window.print();

  // Helper for Table Views
  const getSelectedPeriodTrx = (studentId: string) => 
    transactions.find(t => t.studentId === studentId && t.month === filterMonth && t.year === filterYear);

  // --- LOGIN VIEW ---
  if (isCheckingAuth) return null;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-emerald-950 flex items-center justify-center p-4">
        {showSimulatedEmail && (
          <div className="fixed top-6 right-6 z-[110] animate-in slide-in-from-right duration-500 max-w-xs w-full">
            <div className="bg-white rounded-2xl shadow-2xl border-l-4 border-emerald-500 overflow-hidden">
              <div className="p-4 bg-emerald-50 flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-700 font-black text-[10px] uppercase tracking-widest">
                  <BellRing size={14} /> Baru: Kotak Masuk Email
                </div>
                <button onClick={() => setShowSimulatedEmail(false)} className="text-gray-400 hover:text-gray-600"><X size={14} /></button>
              </div>
              <div className="p-4">
                <p className="text-[10px] text-gray-400 font-bold mb-1">Dari: Sistem Ummul Ayman III</p>
                <p className="text-xs font-bold text-gray-800 mb-2">Kode OTP Pemulihan Anda</p>
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-2xl font-black text-emerald-700 tracking-[0.3em]">{generatedOtp}</span>
                </div>
                <p className="text-[9px] text-gray-500 mt-2 italic">* Gunakan kode ini untuk mereset akses bendahara.</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden p-10 animate-in fade-in zoom-in duration-300">
          <div className="text-center mb-10">
            <div className="w-20 h-20 bg-emerald-100 text-emerald-700 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-emerald-900/10">
              <Lock size={40} />
            </div>
            <h1 className="font-elegant text-3xl text-gray-900 mb-2">Sistem SPP</h1>
            <p className="text-emerald-700 font-black uppercase tracking-widest text-xs">Ummul Ayman III</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-2 px-1">Kode Akses Bendahara</label>
              <div className="relative group">
                <div className="absolute left-5 top-1/2 -translate-y-1/2 text-emerald-600"><KeyRound size={20} /></div>
                <input 
                  type="password" 
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  className={`w-full pl-14 pr-6 py-4 bg-gray-50 border-2 ${loginError ? 'border-red-200 focus:border-red-500' : 'border-gray-50 focus:border-emerald-500'} rounded-2xl outline-none transition-all font-black tracking-widest text-center text-lg`}
                  placeholder="Ketik kode akses..."
                  autoFocus
                />
              </div>
              <div className="flex justify-between items-center mt-2 px-1">
                {loginError ? <p className="text-red-500 text-[10px] font-bold flex items-center gap-1"><AlertCircle size={12} /> Kode salah.</p> : <div />}
                <button type="button" onClick={() => setShowForgotModal(true)} className="text-emerald-600 hover:text-emerald-800 text-[10px] font-black uppercase tracking-wider transition-colors">Lupa Kode?</button>
              </div>
            </div>
            <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-5 rounded-2xl transition-all shadow-xl shadow-emerald-200 uppercase tracking-widest text-sm">Masuk ke Dashboard</button>
          </form>
          <p className="mt-8 text-center text-gray-400 text-[10px] font-medium leading-relaxed">Hanya personil bendahara Dayah Ummul Ayman III yang diizinkan mengakses sistem ini.</p>
        </div>

        {/* Forgot Code Modal */}
        {showForgotModal && (
          <div className="fixed inset-0 z-[100] bg-emerald-950/90 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl p-8 animate-in slide-in-from-bottom duration-300">
              <div className="flex justify-between items-center mb-6">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><RefreshCcw size={24} /></div>
                <button onClick={() => { setShowForgotModal(false); setShowSimulatedEmail(false); }} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
              </div>

              {forgotStep === 1 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-gray-900 mb-1">Pulihkan Akses</h3>
                    <p className="text-xs text-gray-500 leading-relaxed font-medium">OTP akan dikirim ke email pemulihan terdaftar:</p>
                    <p className="mt-2 font-bold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl text-sm border border-emerald-100">{security.recoveryEmail}</p>
                  </div>
                  <button onClick={startRecovery} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl transition-all shadow-lg uppercase tracking-widest text-xs">Kirim Kode OTP</button>
                </div>
              )}

              {forgotStep === 2 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-gray-900 mb-1">Verifikasi OTP</h3>
                    <p className="text-xs text-gray-500 leading-relaxed font-medium">Masukkan 4 digit kode yang muncul di notifikasi email (pojok kanan atas).</p>
                  </div>
                  <div>
                    <input 
                      type="text" 
                      maxLength={4}
                      value={otpInput}
                      onChange={(e) => setOtpInput(e.target.value)}
                      placeholder="0 0 0 0"
                      className={`w-full py-4 bg-gray-50 border-2 rounded-2xl outline-none text-center font-black text-3xl tracking-[0.5em] ${otpError ? 'border-red-500' : 'border-emerald-500'}`}
                    />
                    {otpError && <p className="text-red-500 text-[10px] font-bold mt-2 text-center">Kode OTP tidak valid!</p>}
                  </div>
                  <button onClick={verifyOtp} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl transition-all shadow-lg uppercase tracking-widest text-xs">Verifikasi</button>
                  <button onClick={startRecovery} className="w-full text-emerald-600 font-black text-[10px] uppercase tracking-widest">Kirim Ulang Kode</button>
                </div>
              )}

              {forgotStep === 3 && (
                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-black text-gray-900 mb-1">Kode Akses Baru</h3>
                    <p className="text-xs text-gray-500 leading-relaxed font-medium">Verifikasi berhasil. Silakan buat kode akses baru.</p>
                  </div>
                  <input 
                    type="text" 
                    value={newCodeInput}
                    onChange={(e) => setNewCodeInput(e.target.value)}
                    placeholder="Ketik kode baru..."
                    className="w-full py-4 px-6 bg-gray-50 border-2 border-emerald-500 rounded-2xl outline-none font-black text-lg text-center"
                  />
                  <button onClick={resetAccessCode} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl transition-all shadow-lg uppercase tracking-widest text-xs">Simpan Kode Baru</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- MAIN APP UI ---
  const NavItem = ({ id, icon: Icon, label }: { id: ViewType, icon: any, label: string }) => (
    <button
      onClick={() => setActiveView(id)}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${activeView === id ? 'bg-emerald-700 text-white shadow-lg' : 'text-emerald-100 hover:bg-emerald-800'}`}
    >
      <Icon size={20} />
      <span className="font-medium">{label}</span>
    </button>
  );

  return (
    <div className="min-h-screen flex bg-gray-50 overflow-x-hidden">
      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-emerald-900 text-white transition-transform duration-300 no-print ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static`}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex items-center gap-3 mb-10">
            <div className="p-2 bg-emerald-800 rounded-lg"><Users className="text-emerald-300" /></div>
            <div>
              <h2 className="font-elegant text-xl leading-tight text-white">Ummul Ayman III</h2>
              <p className="text-xs text-emerald-400 font-medium tracking-widest uppercase">SPP Manager</p>
            </div>
            <button className="lg:hidden ml-auto" onClick={() => setSidebarOpen(false)}><X size={24} /></button>
          </div>
          <nav className="space-y-2 flex-1">
            <NavItem id="dashboard" icon={LayoutDashboard} label="Dashboard" />
            <NavItem id="students" icon={Users} label="Manajemen Santri" />
            <NavItem id="payments" icon={Wallet} label="Riwayat Pembayaran" />
            <NavItem id="settings" icon={SettingsIcon} label="Pengaturan Sistem" />
          </nav>
          <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-lg text-emerald-300 hover:bg-red-900/30 hover:text-red-300 transition-all border border-emerald-800 mt-4">
            <LogOut size={20} /><span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 flex flex-col no-print">
        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button className="lg:hidden p-2 hover:bg-gray-100 rounded-lg" onClick={() => setSidebarOpen(true)}><Menu size={24} /></button>
            <h1 className="text-xl font-bold text-gray-800 capitalize">
              {activeView === 'dashboard' && 'Ringkasan Utama'}
              {activeView === 'students' && 'Daftar Santri & Penagihan'}
              {activeView === 'payments' && 'Laporan Kuitansi'}
              {activeView === 'settings' && 'Konfigurasi Sistem'}
            </h1>
          </div>
          <div className="flex items-center gap-3">
             <div className="hidden md:block text-right">
                <p className="text-sm font-semibold text-gray-700">Bendahara Aktif</p>
                <p className="text-xs text-emerald-600 font-medium tracking-widest uppercase">UA3-ADMIN</p>
             </div>
             <div className="w-10 h-10 bg-emerald-600 rounded-full flex items-center justify-center text-white font-bold border-2 border-emerald-100">UA</div>
          </div>
        </header>

        <div className="p-6 overflow-auto">
          {activeView === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
                  <div className="p-4 bg-emerald-100 text-emerald-700 rounded-xl"><Wallet size={32} /></div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Pemasukan {getCurrentMonth()}</p>
                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.totalIncomeThisMonth)}</p>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
                  <div className="p-4 bg-purple-100 text-purple-700 rounded-xl"><UsersRound size={32} /></div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Total Santri</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.totalStudents} Orang</p>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
                  <div className="p-4 bg-blue-100 text-blue-700 rounded-xl"><CheckCircle size={32} /></div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Lunas Bulan Ini</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.paidCount} Santri</p>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
                  <div className="p-4 bg-amber-100 text-amber-700 rounded-xl"><AlertCircle size={32} /></div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Belum Lunas</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.unpaidCount} Santri</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeView === 'students' && (
            <div className="space-y-6">
              <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 flex flex-col md:flex-row gap-4 items-center">
                <div className="flex items-center gap-2 text-emerald-800 font-black uppercase text-[10px] tracking-widest">
                  <CalendarDays size={18} /> Periode Penagihan Aktif:
                </div>
                <div className="flex gap-2 w-full md:w-auto">
                  <select 
                    className="flex-1 md:flex-none px-4 py-2 bg-white border border-emerald-200 rounded-xl outline-none font-bold text-xs shadow-sm focus:ring-2 focus:ring-emerald-500 transition-all"
                    value={filterMonth}
                    onChange={(e) => setFilterMonth(e.target.value)}
                  >
                    {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                  <select 
                    className="flex-1 md:flex-none px-4 py-2 bg-white border border-emerald-200 rounded-xl outline-none font-bold text-xs shadow-sm focus:ring-2 focus:ring-emerald-500 transition-all"
                    value={filterYear}
                    onChange={(e) => setFilterYear(e.target.value)}
                  >
                    <option value={CURRENT_YEAR}>{CURRENT_YEAR}</option>
                    <option value={(parseInt(CURRENT_YEAR) + 1).toString()}>{(parseInt(CURRENT_YEAR) + 1).toString()}</option>
                  </select>
                </div>
                <div className="ml-auto text-[10px] text-emerald-600 font-bold italic">
                  * Menampilkan status pembayaran untuk bulan {filterMonth} {filterYear}
                </div>
              </div>

              <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
                <div className="flex flex-col md:flex-row gap-3 w-full lg:w-auto">
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="Cari nama santri..."
                      className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all shadow-sm"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <select className="px-4 py-3 bg-white border border-gray-200 rounded-2xl outline-none shadow-sm font-medium text-sm transition-all focus:ring-2 focus:ring-emerald-500" value={filterClass} onChange={(e) => setFilterClass(e.target.value as any)}>
                    <option value="All">Semua Kelas</option>
                    {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select className="px-4 py-3 bg-white border border-gray-200 rounded-2xl outline-none shadow-sm font-medium text-sm transition-all focus:ring-2 focus:ring-emerald-500" value={filterGender} onChange={(e) => setFilterGender(e.target.value as any)}>
                    <option value="All">Semua Gender</option>
                    {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <button onClick={() => setShowStudentModal(true)} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl transition-all font-bold shadow-lg shadow-emerald-200 whitespace-nowrap">
                  <Plus size={20} />Santri Baru
                </button>
              </div>

              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-gray-50/50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Info Santri</th>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Kategori</th>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Status {filterMonth}</th>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredStudents.length > 0 ? filteredStudents.map(student => {
                      const selectedPeriodTrx = getSelectedPeriodTrx(student.id);
                      const hasPaidLunas = selectedPeriodTrx?.status === 'Lunas';
                      
                      return (
                        <tr key={student.id} className="hover:bg-gray-50 transition-colors group">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                               <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${student.gender === 'Laki-laki' ? 'bg-blue-50 text-blue-600' : 'bg-pink-50 text-pink-600'}`}>{student.name.charAt(0)}</div>
                               <div><p className="font-bold text-gray-800">{student.name}</p><p className="text-xs text-gray-500">{student.class} • {student.gender}</p></div>
                            </div>
                          </td>
                          <td className="px-6 py-4"><span className={`px-3 py-1 rounded-full text-xs font-bold ${student.category === 'Non Yatim' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{student.category}</span></td>
                          <td className="px-6 py-4">
                            {hasPaidLunas ? (
                              <div className="text-emerald-600 flex items-center gap-1.5"><CheckCircle size={16} /><span className="text-xs font-bold uppercase">Lunas</span></div>
                            ) : selectedPeriodTrx ? (
                              <div className="text-amber-600 flex items-center gap-1.5"><AlertCircle size={16} /><span className="text-xs font-bold uppercase">{selectedPeriodTrx.status}</span></div>
                            ) : (
                              <div className="text-red-600 flex items-center gap-1.5"><AlertCircle size={16} /><span className="text-xs font-bold uppercase tracking-wide">Belum Bayar</span></div>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                             <div className="flex justify-end gap-1.5">
                                <button onClick={() => { setStudentToEdit(student); setShowEditModal(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Edit Santri"><Edit size={16} /></button>
                                <button onClick={() => deleteStudent(student.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Hapus Santri"><Trash2 size={16} /></button>
                                
                                {!hasPaidLunas && selectedPeriodTrx && selectedPeriodTrx.status !== 'Lunas' && (
                                  <button onClick={() => openLunaskanModal(selectedPeriodTrx.id)} className="bg-emerald-100 text-emerald-700 px-3 py-1.5 rounded-lg font-bold text-[10px] uppercase hover:bg-emerald-200 transition-all flex items-center gap-1 shadow-sm border border-emerald-200" title="Lunaskan Sekarang"><Check size={14} /> Lunaskan</button>
                                )}
                                
                                {!hasPaidLunas && !selectedPeriodTrx && <button onClick={() => setSelectedReceipt({ student, isInvoice: true })} className="bg-amber-50 text-amber-700 p-2 rounded-lg hover:bg-amber-100 transition-colors" title="Cetak Tagihan"><FileText size={16} /></button>}
                                
                                {!hasPaidLunas && !selectedPeriodTrx && (
                                  <button onClick={() => { setSelectedStudent(student); setShowPaymentModal(true); }} className="px-3 py-1.5 rounded-lg font-bold text-xs shadow-sm transition-all bg-emerald-600 text-white hover:bg-emerald-700">Input Bayar</button>
                                )}
                             </div>
                          </td>
                        </tr>
                      );
                    }) : (
                      <tr><td colSpan={4} className="px-6 py-12 text-center text-gray-400 font-medium italic">Data santri tidak ditemukan.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeView === 'payments' && (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-gray-50/50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Tanggal</th>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Nama Santri</th>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Periode</th>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Status</th>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider">Nominal</th>
                      <th className="px-6 py-4 font-bold text-gray-500 uppercase text-xs tracking-wider text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {transactions.length > 0 ? transactions.slice().reverse().map(trx => {
                      const student = students.find(s => s.id === trx.studentId);
                      return (
                        <tr key={trx.id} className="hover:bg-gray-50 transition-colors group">
                          <td className="px-6 py-4 text-gray-500 text-sm">{new Date(trx.date).toLocaleDateString('id-ID')}</td>
                          <td className="px-6 py-4 font-bold text-gray-800">{student?.name || 'Unknown'}</td>
                          <td className="px-6 py-4 font-medium">{trx.month} {trx.year}</td>
                          <td className="px-6 py-4">
                             <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase ${
                               trx.status === 'Lunas' ? 'bg-emerald-50 text-emerald-700' : 
                               trx.status === 'Bayar Setengah' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                             }`}>
                               {trx.status}
                             </span>
                          </td>
                          <td className="px-6 py-4 font-black text-emerald-700">{formatCurrency(trx.amount)}</td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              {trx.status !== 'Lunas' && (
                                <button onClick={() => openLunaskanModal(trx.id)} className="bg-emerald-600 text-white px-3 py-1 rounded-lg font-black text-[10px] uppercase hover:bg-emerald-700 transition-all flex items-center gap-1" title="Lunaskan Sekarang"><Check size={14} /> Lunaskan</button>
                              )}
                              <button onClick={() => { setTrxToEdit(trx); setShowTrxEditModal(true); }} className="p-2 text-blue-600 border border-blue-100 rounded-lg hover:bg-blue-50" title="Edit Transaksi"><Edit size={16} /></button>
                              <button onClick={() => student && setSelectedReceipt({ student, transaction: trx, isInvoice: false })} className="p-2 text-emerald-600 border border-emerald-100 rounded-lg hover:bg-emerald-50" title="Cetak Kuitansi"><Printer size={16} /></button>
                              <button onClick={() => deleteTransaction(trx.id)} className="p-2 text-red-500 border border-red-100 rounded-lg hover:bg-red-50" title="Hapus"><Trash2 size={16} /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    }) : (
                      <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-400 font-medium italic">Belum ada riwayat pembayaran.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeView === 'settings' && (
            <div className="max-w-3xl mx-auto space-y-6">
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col md:flex-row">
                 <div className="w-full md:w-64 bg-gray-50 p-6 flex flex-col gap-2 border-r border-gray-100">
                    <button onClick={() => setSettingsTab('biaya')} className={`p-4 rounded-2xl flex items-center gap-3 font-bold text-sm transition-all ${settingsTab === 'biaya' ? 'bg-white shadow-sm text-emerald-700 border border-emerald-100' : 'text-gray-500 hover:bg-gray-100'}`}><Wallet size={18} /> Biaya SPP</button>
                    <button onClick={() => setSettingsTab('keamanan')} className={`p-4 rounded-2xl flex items-center gap-3 font-bold text-sm transition-all ${settingsTab === 'keamanan' ? 'bg-white shadow-sm text-emerald-700 border border-emerald-100' : 'text-gray-500 hover:bg-gray-100'}`}><ShieldCheck size={18} /> Keamanan & Akses</button>
                 </div>
                 <div className="flex-1 p-8">
                    {settingsTab === 'biaya' ? (
                      <div className="space-y-6 animate-in fade-in duration-300">
                        {CATEGORIES.map(category => (
                          <div key={category} className="space-y-1.5">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Biaya: {category}</label>
                            <div className="relative"><span className="absolute left-5 top-1/2 -translate-y-1/2 text-emerald-800 font-black">Rp</span><input type="number" className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:border-emerald-500 outline-none font-bold text-lg" value={pricing[category]} onChange={(e) => updatePricing(category, Number(e.target.value))} /></div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-8 animate-in fade-in duration-300">
                        <div className="space-y-4">
                           <div className="space-y-1.5">
                              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Kode Akses Bendahara</label>
                              <div className="relative"><KeyRound className="absolute left-5 top-1/2 -translate-y-1/2 text-emerald-600" size={20} /><input type="text" className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-black tracking-widest" value={security.accessCode} onChange={(e) => updateSecurity('accessCode', e.target.value)} /></div>
                           </div>
                           <div className="space-y-1.5">
                              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-1">Email Pemulihan OTP</label>
                              <div className="relative"><Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-emerald-600" size={20} /><input type="email" className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-bold" value={security.recoveryEmail} onChange={(e) => updateSecurity('recoveryEmail', e.target.value)} /></div>
                           </div>
                        </div>
                        <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 flex gap-3 items-start"><AlertCircle className="text-amber-600 mt-1 shrink-0" size={20} /><p className="text-xs text-amber-800 leading-relaxed font-medium">OTP akan muncul di notifikasi layar jika Anda menggunakan fitur 'Lupa Kode' di halaman login.</p></div>
                      </div>
                    )}
                 </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* --- MODALS --- */}

      {/* Lunaskan Modal */}
      {showLunaskanModal && trxToLunaskan && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-emerald-900 text-white p-8">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-2xl font-black font-elegant">Pelunasan SPP</h3>
                  <p className="text-xs text-emerald-400 font-bold uppercase mt-1">Konfirmasi Sisa Tagihan</p>
                </div>
                <button onClick={() => { setShowLunaskanModal(false); setTrxToLunaskan(null); }} className="bg-emerald-800 p-2 rounded-full"><X size={20} /></button>
              </div>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                  <span className="text-gray-500 font-medium text-sm">Santri</span>
                  <span className="font-bold text-gray-900">{students.find(s => s.id === trxToLunaskan.studentId)?.name}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                  <span className="text-gray-500 font-medium text-sm">Periode</span>
                  <span className="font-bold text-gray-900">{trxToLunaskan.month} {trxToLunaskan.year}</span>
                </div>
                <div className="flex justify-between items-center pb-3 border-b border-gray-100">
                  <span className="text-gray-500 font-medium text-sm">Sudah Dibayar</span>
                  <span className="font-bold text-amber-600">{formatCurrency(trxToLunaskan.amount)}</span>
                </div>
                
                <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
                  <div className="flex justify-between items-center">
                    <span className="text-emerald-800 font-black text-sm uppercase tracking-wider">Sisa Tagihan</span>
                    <span className="text-emerald-900 font-black text-xl">
                      {formatCurrency(pricing[students.find(s => s.id === trxToLunaskan.studentId)?.category || 'Non Yatim'] - trxToLunaskan.amount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button 
                  onClick={handleConfirmLunaskan} 
                  className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl shadow-xl shadow-emerald-200 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 uppercase text-sm tracking-widest"
                >
                  <CheckCircle size={20} /> Lunaskan Sekarang
                </button>
                <button 
                  onClick={() => { setShowLunaskanModal(false); setTrxToLunaskan(null); }} 
                  className="w-full bg-gray-100 text-gray-600 font-bold py-4 rounded-2xl hover:bg-gray-200 transition-all uppercase text-xs tracking-widest"
                >
                  Batal
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Input Payment Modal */}
      {showPaymentModal && selectedStudent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-emerald-900 text-white p-8 flex justify-between items-center">
              <div><h3 className="text-2xl font-black font-elegant">Input SPP</h3><p className="text-xs text-emerald-400 font-bold uppercase mt-1">Santri: {selectedStudent.name}</p></div>
              <button onClick={() => setShowPaymentModal(false)} className="bg-emerald-800 p-2 rounded-full"><X size={20} /></button>
            </div>
            <form onSubmit={processPayment} className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <select 
                  required 
                  name="month" 
                  defaultValue={filterMonth} 
                  className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 outline-none font-bold focus:border-emerald-500"
                >
                  {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <select 
                  required 
                  name="year" 
                  defaultValue={filterYear} 
                  className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 outline-none font-bold focus:border-emerald-500"
                >
                  <option value={CURRENT_YEAR}>{CURRENT_YEAR}</option>
                  <option value={(parseInt(CURRENT_YEAR) + 1).toString()}>{(parseInt(CURRENT_YEAR) + 1).toString()}</option>
                </select>
              </div>
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-emerald-800 font-black">Rp</span>
                <input required name="amount" type="number" defaultValue={pricing[selectedStudent.category]} className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-black text-xl text-emerald-900 focus:border-emerald-500" />
              </div>
              <div className="flex flex-col gap-3">
                 <label className="flex items-center gap-3 cursor-pointer p-4 border-2 border-gray-100 rounded-2xl has-[:checked]:border-emerald-500 has-[:checked]:bg-emerald-50 group transition-all">
                    <input type="radio" name="status" value="Lunas" className="w-4 h-4 text-emerald-600 border-gray-300 focus:ring-emerald-500" defaultChecked />
                    <span className="font-black uppercase text-xs text-gray-600 group-has-[:checked]:text-emerald-700">Lunas (Penuh)</span>
                 </label>
                 <label className="flex items-center gap-3 cursor-pointer p-4 border-2 border-gray-100 rounded-2xl has-[:checked]:border-amber-500 has-[:checked]:bg-amber-50 group transition-all">
                    <input type="radio" name="status" value="Bayar Setengah" className="w-4 h-4 text-amber-600 border-gray-300 focus:ring-amber-500" />
                    <span className="font-black uppercase text-xs text-gray-600 group-has-[:checked]:text-amber-700">Bayar Setengah</span>
                 </label>
                 <label className="flex items-center gap-3 cursor-pointer p-4 border-2 border-gray-100 rounded-2xl has-[:checked]:border-red-500 has-[:checked]:bg-red-50 group transition-all">
                    <input type="radio" name="status" value="Belum Lunas" className="w-4 h-4 text-red-600 border-gray-300 focus:ring-red-500" />
                    <span className="font-black uppercase text-xs text-gray-600 group-has-[:checked]:text-red-700">Belum Lunas</span>
                 </label>
              </div>
              <button type="submit" className="w-full bg-emerald-600 text-white font-black py-5 rounded-2xl shadow-xl hover:bg-emerald-700 transition-all uppercase tracking-widest text-sm">Simpan & Cetak Slip</button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Transaction Modal */}
      {showTrxEditModal && trxToEdit && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-blue-900 text-white p-8 flex justify-between items-center">
              <div><h3 className="text-2xl font-black font-elegant">Edit Transaksi</h3><p className="text-xs text-blue-300 font-bold tracking-widest uppercase mt-1">Siswa: {students.find(s => s.id === trxToEdit.studentId)?.name}</p></div>
              <button onClick={() => { setShowTrxEditModal(false); setTrxToEdit(null); }} className="bg-blue-800 p-2 rounded-full"><X size={20} /></button>
            </div>
            <form onSubmit={updateTransaction} className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <select name="month" defaultValue={trxToEdit.month} className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:border-blue-500 font-bold">{MONTHS.map(m => <option key={m} value={m}>{m}</option>)}</select>
                <select name="year" defaultValue={trxToEdit.year} className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:border-blue-500 font-bold"><option value={CURRENT_YEAR}>{CURRENT_YEAR}</option></select>
              </div>
              <div className="relative">
                <span className="absolute left-5 top-1/2 -translate-y-1/2 text-blue-800 font-black">Rp</span>
                <input required name="amount" type="number" defaultValue={trxToEdit.amount} className="w-full pl-14 pr-6 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-black text-xl text-blue-900 focus:border-blue-500" />
              </div>
              <div className="space-y-1">
                 <label className="text-xs font-bold text-gray-500 uppercase tracking-widest px-1">Status Pembayaran</label>
                 <select name="status" defaultValue={trxToEdit.status} className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none focus:border-blue-500 font-bold">
                    <option value="Lunas">Lunas</option>
                    <option value="Bayar Setengah">Bayar Setengah</option>
                    <option value="Belum Lunas">Belum Lunas</option>
                 </select>
              </div>
              <button type="submit" className="w-full bg-blue-600 text-white font-black py-5 rounded-2xl shadow-xl hover:bg-blue-700 transition-all uppercase tracking-widest text-sm">Update Transaksi</button>
            </form>
          </div>
        </div>
      )}

      {/* Tambah Santri Modal */}
      {showStudentModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-emerald-900 text-white p-8 flex justify-between items-center">
              <div><h3 className="text-2xl font-black font-elegant">Santri Baru</h3></div>
              <button onClick={() => setShowStudentModal(false)} className="bg-emerald-800 p-2 rounded-full"><X size={20} /></button>
            </div>
            <form onSubmit={addStudent} className="p-8 space-y-6">
              <input required name="name" type="text" className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-medium focus:border-emerald-500" placeholder="Nama Lengkap" />
              <div className="grid grid-cols-2 gap-4">
                <select required name="gender" className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 outline-none focus:border-emerald-500"><option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select>
                <select required name="class" className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 outline-none focus:border-emerald-500">{CLASSES.map(c => <option key={c} value={c}>{c}</option>)}</select>
              </div>
              <select required name="category" className="w-full px-5 py-4 bg-gray-50 rounded-2xl border border-gray-200 outline-none focus:border-emerald-500">{CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select>
              <button type="submit" className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl shadow-xl hover:bg-emerald-700 transition-all">Simpan Santri</button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Santri Modal */}
      {showEditModal && studentToEdit && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-blue-900 text-white p-8 flex justify-between items-center">
              <div><h3 className="text-2xl font-black font-elegant">Edit Data Santri</h3></div>
              <button onClick={() => { setShowEditModal(false); setStudentToEdit(null); }} className="bg-blue-800 p-2 rounded-full"><X size={20} /></button>
            </div>
            <form onSubmit={updateStudent} className="p-8 space-y-6">
              <input required name="name" type="text" defaultValue={studentToEdit.name} className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl outline-none font-medium focus:border-blue-500" />
              <div className="grid grid-cols-2 gap-4">
                <select required name="gender" defaultValue={studentToEdit.gender} className="w-full px-5 py-4 bg-gray-50 rounded-2xl outline-none border border-gray-200 focus:border-blue-500"><option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select>
                <select required name="class" defaultValue={studentToEdit.class} className="w-full px-5 py-4 bg-gray-50 rounded-2xl outline-none border border-gray-200 focus:border-blue-500">{CLASSES.map(c => <option key={c} value={c}>{c}</option>)}</select>
              </div>
              <select required name="category" defaultValue={studentToEdit.category} className="w-full px-5 py-4 bg-gray-50 rounded-2xl outline-none border border-gray-200 focus:border-blue-500">{CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select>
              <button type="submit" className="w-full bg-blue-600 text-white font-black py-4 rounded-2xl shadow-xl hover:bg-blue-700 transition-all uppercase tracking-widest text-sm">Simpan Perubahan</button>
            </form>
          </div>
        </div>
      )}

      {/* Receipt Preview Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-emerald-950/60 backdrop-blur-xl overflow-auto">
          <div className="relative w-full max-w-2xl animate-in slide-in-from-bottom duration-300">
            <div className="bg-white rounded-t-3xl shadow-xl overflow-hidden print:shadow-none min-h-[500px] flex items-center"><Receipt student={selectedReceipt.student} transaction={selectedReceipt.transaction} isInvoice={selectedReceipt.isInvoice} basePrice={pricing[selectedReceipt.student.category]} /></div>
            <div className="bg-white rounded-b-3xl shadow-2xl p-8 border-t border-gray-100 flex flex-col sm:flex-row justify-between items-center gap-4 no-print">
              <div className="text-center sm:text-left"><p className="font-black text-gray-800 uppercase tracking-wider text-sm">{selectedReceipt.isInvoice ? 'Konfirmasi Tagihan' : 'Pembayaran Berhasil'}</p></div>
              <div className="flex gap-3 w-full sm:w-auto">
                <button onClick={() => setSelectedReceipt(null)} className="flex-1 sm:flex-none bg-gray-100 px-8 py-3.5 rounded-2xl font-black text-xs tracking-widest hover:bg-gray-200 transition-all">TUTUP</button>
                <button onClick={printReceipt} className="flex-1 sm:flex-none bg-emerald-600 text-white px-10 py-3.5 rounded-2xl flex items-center justify-center gap-2 font-black shadow-xl shadow-emerald-200 text-xs tracking-widest hover:bg-emerald-700 transition-all"><Printer size={18} /> CETAK SEKARANG</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
