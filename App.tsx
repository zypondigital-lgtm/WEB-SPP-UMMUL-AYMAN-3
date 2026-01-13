
import React, { useState, useEffect, useMemo } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Wallet, 
  Settings as SettingsIcon, 
  Plus, 
  Search, 
  Trash2, 
  CheckCircle, 
  AlertCircle,
  Menu,
  X,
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
  CalendarDays,
  UsersRound,
  Loader2,
  Printer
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
import { supabase } from './lib/supabase';

const App: React.FC = () => {
  // --- AUTH & SECURITY STATE ---
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [security, setSecurity] = useState<SecuritySettings>(INITIAL_SECURITY);
  const [loginInput, setLoginInput] = useState("");
  const [loginError, setLoginError] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  // Forgot Code Flow State
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
  const [generatedOtp, setGeneratedOtp] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState(false);
  const [newCodeInput, setNewCodeInput] = useState("");
  const [showSimulatedEmail, setShowSimulatedEmail] = useState(false);

  // --- APP STATE ---
  const [activeView, setActiveView] = useState<ViewType>('dashboard');
  const [students, setStudents] = useState<Student[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [pricing, setPricing] = useState<PricingSettings>(INITIAL_PRICING);
  
  // Modals & UI State
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<{student: Student, transaction?: Transaction, isInvoice?: boolean} | null>(null);

  // Filters
  const [filterClass, setFilterClass] = useState<SchoolClass | 'All'>('All');
  const [filterGender, setFilterGender] = useState<Gender | 'All'>('All');
  const [filterMonth, setFilterMonth] = useState<string>(getCurrentMonth());
  const [filterYear, setFilterYear] = useState<string>(CURRENT_YEAR);
  const [searchQuery, setSearchQuery] = useState('');

  // --- SUPABASE DATA FETCHING ---
  const fetchData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch Students
      const { data: stdData, error: stdError } = await supabase.from('students').select('*').order('name');
      if (stdError) {
        throw new Error(`Gagal memuat tabel Santri: ${stdError.message}. Pastikan tabel 'students' sudah dibuat di Supabase.`);
      }
      setStudents(stdData || []);

      // 2. Fetch Transactions
      const { data: trxData, error: trxError } = await supabase.from('transactions').select('*').order('date', { ascending: false });
      if (trxError) {
        throw new Error(`Gagal memuat tabel Transaksi: ${trxError.message}. Pastikan tabel 'transactions' sudah dibuat di Supabase.`);
      }
      
      const mappedTrx = (trxData || []).map(t => ({
        ...t,
        studentId: t.student_id
      }));
      setTransactions(mappedTrx);

      // 3. Fetch Settings
      const { data: setData, error: setError } = await supabase.from('settings').select('*');
      if (setError) {
        throw new Error(`Gagal memuat tabel Pengaturan: ${setError.message}. Pastikan tabel 'settings' sudah dibuat di Supabase.`);
      }
      
      // Jika data settings ada, pakai data cloud. Jika tidak, biarkan default (INITIAL_PRICING / INITIAL_SECURITY)
      const pricingSet = setData?.find(s => s.key === 'pricing');
      if (pricingSet) setPricing(pricingSet.value);

      const securitySet = setData?.find(s => s.key === 'security');
      if (securitySet) setSecurity(securitySet.value);

    } catch (err: any) {
      console.error("Supabase Connection Error Detail:", err);
      // Memastikan pesan error adalah string yang bisa dibaca user
      const msg = typeof err === 'string' ? err : (err.message || JSON.stringify(err));
      alert(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const authStatus = localStorage.getItem('spp_auth_active');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
      fetchData();
    }
    setIsCheckingAuth(false);
  }, []);

  // --- AUTH HANDLERS ---
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginInput === security.accessCode) {
      setIsAuthenticated(true);
      localStorage.setItem('spp_auth_active', 'true');
      fetchData();
      setLoginError(false);
    } else {
      setLoginError(true);
      setLoginInput("");
    }
  };

  const handleLogout = () => {
    if (confirm("Apakah Anda yakin ingin keluar?")) {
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

  const resetAccessCode = async () => {
    if (newCodeInput.length < 4) return alert("Kode akses minimal 4 karakter");
    
    setIsLoading(true);
    const newSecurity = { ...security, accessCode: newCodeInput };
    const { error } = await supabase.from('settings').upsert({ key: 'security', value: newSecurity });
    
    if (error) {
      alert("Gagal menyimpan kode baru ke cloud: " + error.message);
    } else {
      setSecurity(newSecurity);
      setShowForgotModal(false);
      setForgotStep(1);
      setNewCodeInput("");
      setLoginInput("");
      alert("Kode akses berhasil diperbarui!");
    }
    setIsLoading(false);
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

  // --- CRUD HANDLERS ---
  const addStudent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const newStudent: Student = {
      id: generateId(),
      name: formData.get('name') as string,
      gender: formData.get('gender') as Gender,
      class: formData.get('class') as SchoolClass,
      category: formData.get('category') as StudentCategory,
    };

    const { error } = await supabase.from('students').insert([newStudent]);
    if (error) {
      alert("Gagal menyimpan santri ke cloud: " + error.message);
    } else {
      setStudents(prev => [...prev, newStudent].sort((a,b) => a.name.localeCompare(b.name)));
      setShowStudentModal(false);
    }
    setIsLoading(false);
  };

  const updateStudent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!studentToEdit) return;
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const updatedStudent: Student = {
      ...studentToEdit,
      name: formData.get('name') as string,
      gender: formData.get('gender') as Gender,
      class: formData.get('class') as SchoolClass,
      category: formData.get('category') as StudentCategory,
    };

    const { error } = await supabase.from('students').update(updatedStudent).eq('id', updatedStudent.id);
    if (error) {
      alert("Gagal memperbarui data di cloud: " + error.message);
    } else {
      setStudents(students.map(s => s.id === updatedStudent.id ? updatedStudent : s));
      setShowEditModal(false);
      setStudentToEdit(null);
    }
    setIsLoading(false);
  };

  const deleteStudent = async (id: string) => {
    if (confirm('Hapus santri ini beserta seluruh riwayat pembayarannya?')) {
      setIsLoading(true);
      const { error } = await supabase.from('students').delete().eq('id', id);
      if (error) {
        alert("Gagal menghapus data dari cloud: " + error.message);
      } else {
        setStudents(students.filter(s => s.id !== id));
        setTransactions(transactions.filter(t => t.studentId !== id));
      }
      setIsLoading(false);
    }
  };

  const processPayment = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedStudent) return;
    setIsLoading(true);
    const formData = new FormData(e.currentTarget);
    const amount = Number(formData.get('amount'));
    const month = formData.get('month') as string;
    const year = formData.get('year') as string;
    const status = formData.get('status') as PaymentStatus;

    const newTransactionPayload = {
      id: `TRX-${Date.now()}`,
      student_id: selectedStudent.id,
      month,
      year,
      status,
      amount,
      date: new Date().toISOString(),
    };

    const { error } = await supabase.from('transactions').insert([newTransactionPayload]);
    if (error) {
      alert("Gagal mencatat transaksi ke cloud: " + error.message);
    } else {
      const mappedTrx: Transaction = { 
        id: newTransactionPayload.id,
        studentId: selectedStudent.id,
        month,
        year,
        status,
        amount,
        date: newTransactionPayload.date
      };
      setTransactions(prev => [mappedTrx, ...prev]);
      setShowPaymentModal(false);
      setSelectedReceipt({ student: selectedStudent, transaction: mappedTrx, isInvoice: false });
    }
    setIsLoading(false);
  };

  const updatePricing = async (category: StudentCategory, value: number) => {
    const newPricing = { ...pricing, [category]: value };
    setPricing(newPricing);
    const { error } = await supabase.from('settings').upsert({ key: 'pricing', value: newPricing });
    if (error) console.error("Error updating pricing in cloud:", error.message);
  };

  const printReceipt = () => window.print();

  const getSelectedPeriodTrx = (studentId: string) => 
    transactions.find(t => t.studentId === studentId && t.month === filterMonth && t.year === filterYear);

  if (isCheckingAuth) return null;

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-emerald-950 flex items-center justify-center p-4">
        {showSimulatedEmail && (
          <div className="fixed top-6 right-6 z-[110] animate-in slide-in-from-right duration-500 max-w-xs w-full">
            <div className="bg-white rounded-2xl shadow-2xl border-l-4 border-emerald-500 overflow-hidden">
              <div className="p-4 bg-emerald-50 flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-700 font-black text-[10px] uppercase tracking-widest">
                  <BellRing size={14} /> Kotak Masuk Email
                </div>
                <button onClick={() => setShowSimulatedEmail(false)} className="text-gray-400 hover:text-gray-600"><X size={14} /></button>
              </div>
              <div className="p-4">
                <p className="text-[10px] text-gray-400 font-bold mb-1">Dari: Cloud Ummul Ayman III</p>
                <p className="text-xs font-bold text-gray-800 mb-2">Kode OTP Pemulihan</p>
                <div className="bg-gray-50 rounded-lg p-3 border border-gray-100 text-center">
                  <span className="text-2xl font-black text-emerald-700 tracking-[0.3em]">{generatedOtp}</span>
                </div>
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
            <p className="text-emerald-700 font-black uppercase tracking-widest text-xs">Ummul Ayman III Cloud</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="relative group">
              <div className="absolute left-5 top-1/2 -translate-y-1/2 text-emerald-600"><KeyRound size={20} /></div>
              <input 
                type="password" 
                value={loginInput}
                onChange={(e) => setLoginInput(e.target.value)}
                className={`w-full pl-14 pr-6 py-4 bg-gray-50 border-2 ${loginError ? 'border-red-200 focus:border-red-500' : 'border-gray-50 focus:border-emerald-500'} rounded-2xl outline-none transition-all font-black tracking-widest text-center text-lg`}
                placeholder="Kode Akses..."
                autoFocus
              />
            </div>
            {loginError && <p className="text-red-500 text-center text-[10px] font-bold">Kode salah. Silakan coba lagi.</p>}
            <button type="submit" disabled={isLoading} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-5 rounded-2xl transition-all shadow-xl uppercase tracking-widest text-sm disabled:opacity-50">
              {isLoading ? <Loader2 className="animate-spin mx-auto" /> : "Masuk"}
            </button>
            <button type="button" onClick={() => setShowForgotModal(true)} className="w-full text-emerald-600 hover:text-emerald-800 text-[10px] font-black uppercase tracking-wider">Lupa Kode Akses?</button>
          </form>
        </div>

        {showForgotModal && (
          <div className="fixed inset-0 z-[100] bg-emerald-950/90 backdrop-blur-xl flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl p-8">
              <div className="flex justify-between items-center mb-6">
                <div className="p-3 bg-emerald-50 text-emerald-600 rounded-2xl"><RefreshCcw size={24} /></div>
                <button onClick={() => setShowForgotModal(false)} className="text-gray-400 hover:text-gray-600"><X size={24} /></button>
              </div>
              {forgotStep === 1 && (
                <div className="space-y-6">
                  <h3 className="text-xl font-black text-gray-900">Pulihkan Akses</h3>
                  <p className="text-xs text-gray-500">OTP akan dikirim ke: <br/><span className="font-bold text-emerald-700">{security.recoveryEmail}</span></p>
                  <button onClick={startRecovery} className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl uppercase tracking-widest text-xs">Kirim OTP</button>
                </div>
              )}
              {forgotStep === 2 && (
                <div className="space-y-6">
                  <h3 className="text-xl font-black text-gray-900">Verifikasi OTP</h3>
                  <input maxLength={4} value={otpInput} onChange={(e) => setOtpInput(e.target.value)} placeholder="0 0 0 0" className="w-full py-4 bg-gray-50 border-2 border-emerald-500 rounded-2xl outline-none text-center font-black text-3xl tracking-[0.5em]" />
                  <button onClick={verifyOtp} className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl uppercase tracking-widest text-xs">Verifikasi</button>
                </div>
              )}
              {forgotStep === 3 && (
                <div className="space-y-6">
                  <h3 className="text-xl font-black text-gray-900">Kode Baru</h3>
                  <input value={newCodeInput} onChange={(e) => setNewCodeInput(e.target.value)} placeholder="Ketik kode baru..." className="w-full py-4 px-6 bg-gray-50 border-2 border-emerald-500 rounded-2xl outline-none font-black text-lg text-center" />
                  <button onClick={resetAccessCode} className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl uppercase tracking-widest text-xs">Simpan</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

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
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-emerald-900 text-white transition-transform duration-300 no-print ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static`}>
        <div className="p-6 h-full flex flex-col">
          <div className="flex items-center gap-3 mb-10">
            <div className="p-2 bg-emerald-800 rounded-lg"><Users className="text-emerald-300" /></div>
            <div>
              <h2 className="font-elegant text-xl leading-tight text-white">Ummul Ayman III</h2>
              <p className="text-xs text-emerald-400 font-medium tracking-widest uppercase italic">Cloud Sync Active</p>
            </div>
          </div>
          <nav className="space-y-2 flex-1">
            <NavItem id="dashboard" icon={LayoutDashboard} label="Dashboard" />
            <NavItem id="students" icon={Users} label="Manajemen Santri" />
            <NavItem id="payments" icon={Wallet} label="Riwayat Pembayaran" />
            <NavItem id="settings" icon={SettingsIcon} label="Pengaturan" />
          </nav>
          <button onClick={handleLogout} className="flex items-center gap-3 px-4 py-3 rounded-lg text-emerald-300 hover:bg-red-900/30 hover:text-red-300 transition-all border border-emerald-800 mt-4">
            <LogOut size={20} /><span className="font-medium">Logout</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col no-print relative">
        {isLoading && (
          <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px] z-[100] flex items-center justify-center">
            <div className="bg-white p-4 rounded-2xl shadow-xl border border-gray-100 flex items-center gap-3">
              <Loader2 className="animate-spin text-emerald-600" />
              <span className="font-bold text-gray-700 text-sm">Menyinkronkan Cloud...</span>
            </div>
          </div>
        )}

        <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-4">
            <button className="lg:hidden p-2 hover:bg-gray-100 rounded-lg" onClick={() => setSidebarOpen(true)}><Menu size={24} /></button>
            <h1 className="text-xl font-bold text-gray-800">Ummul Ayman III SPP</h1>
          </div>
          <div className="flex items-center gap-3">
             <div className="text-right">
                <p className="text-sm font-semibold text-gray-700">Bendahara</p>
                <div className="flex items-center gap-1 text-[9px] text-emerald-600 font-bold uppercase tracking-widest">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div> Online
                </div>
             </div>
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
                    <p className="text-2xl font-bold text-gray-900">{stats.totalStudents}</p>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
                  <div className="p-4 bg-blue-100 text-blue-700 rounded-xl"><CheckCircle size={32} /></div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Lunas Bulan Ini</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.paidCount}</p>
                  </div>
                </div>
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-5">
                  <div className="p-4 bg-amber-100 text-amber-700 rounded-xl"><AlertCircle size={32} /></div>
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">Tunggakan</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.unpaidCount}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeView === 'students' && (
            <div className="space-y-6">
              <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100 flex flex-col md:flex-row gap-4 items-center">
                <div className="flex items-center gap-2 text-emerald-800 font-black uppercase text-[10px] tracking-widest">
                  <CalendarDays size={18} /> Periode Aktif:
                </div>
                <select className="px-4 py-2 bg-white border border-emerald-200 rounded-xl font-bold text-xs" value={filterMonth} onChange={(e) => setFilterMonth(e.target.value)}>
                  {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
                <select className="px-4 py-2 bg-white border border-emerald-200 rounded-xl font-bold text-xs" value={filterYear} onChange={(e) => setFilterYear(e.target.value)}>
                  <option value={CURRENT_YEAR}>{CURRENT_YEAR}</option>
                  <option value={(parseInt(CURRENT_YEAR)+1).toString()}>{(parseInt(CURRENT_YEAR)+1).toString()}</option>
                </select>
              </div>

              <div className="flex flex-col lg:flex-row gap-4 justify-between">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" placeholder="Cari santri..." className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-2xl outline-none" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                  </div>
                  <select className="px-4 py-3 bg-white border border-gray-200 rounded-2xl" value={filterClass} onChange={(e) => setFilterClass(e.target.value as any)}>
                    <option value="All">Semua Kelas</option>
                    {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <button onClick={() => setShowStudentModal(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg">
                  <Plus size={20} /> Santri Baru
                </button>
              </div>

              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">Nama Santri</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">Kategori</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase">Status {filterMonth}</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredStudents.map(student => {
                      const trx = getSelectedPeriodTrx(student.id);
                      return (
                        <tr key={student.id} className="hover:bg-gray-50 group">
                          <td className="px-6 py-4 font-bold">{student.name} <br/><span className="text-[10px] text-gray-400 font-normal uppercase">{student.class} • {student.gender}</span></td>
                          <td className="px-6 py-4"><span className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full text-[10px] font-bold">{student.category}</span></td>
                          <td className="px-6 py-4">
                            {trx?.status === 'Lunas' ? (
                              <span className="text-emerald-600 font-bold text-[10px] flex items-center gap-1"><CheckCircle size={14}/> LUNAS</span>
                            ) : trx ? (
                              <span className="text-amber-600 font-bold text-[10px] flex items-center gap-1"><AlertCircle size={14}/> {trx.status.toUpperCase()}</span>
                            ) : (
                              <span className="text-red-500 font-bold text-[10px] flex items-center gap-1"><AlertCircle size={14}/> BELUM BAYAR</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                             <div className="flex justify-end gap-2">
                                <button onClick={() => { setStudentToEdit(student); setShowEditModal(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"><Edit size={16} /></button>
                                <button onClick={() => deleteStudent(student.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 size={16} /></button>
                                {!trx && <button onClick={() => { setSelectedStudent(student); setShowPaymentModal(true); }} className="bg-emerald-600 text-white px-3 py-1 rounded-lg text-[10px] font-bold">Bayar</button>}
                             </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeView === 'payments' && (
             <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-gray-50 border-b border-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Tanggal</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Santri</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Bulan</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Nominal</th>
                      <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Print</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {transactions.map(trx => {
                       const student = students.find(s => s.id === trx.studentId);
                       return (
                         <tr key={trx.id} className="hover:bg-gray-50">
                           <td className="px-6 py-4 text-xs text-gray-500">{new Date(trx.date).toLocaleDateString('id-ID')}</td>
                           <td className="px-6 py-4 font-bold">{student?.name}</td>
                           <td className="px-6 py-4 text-sm font-medium">{trx.month} {trx.year}</td>
                           <td className="px-6 py-4 font-black text-emerald-700">{formatCurrency(trx.amount)}</td>
                           <td className="px-6 py-4 text-right">
                              <button onClick={() => student && setSelectedReceipt({ student, transaction: trx })} className="p-2 text-emerald-600 hover:bg-emerald-50 border border-emerald-100 rounded-lg"><Printer size={16}/></button>
                           </td>
                         </tr>
                       )
                    })}
                  </tbody>
                </table>
             </div>
          )}

          {activeView === 'settings' && (
            <div className="max-w-2xl mx-auto bg-white rounded-3xl shadow-sm border border-gray-100 p-8 space-y-8">
               <h3 className="font-elegant text-2xl text-emerald-800">Pengaturan Biaya</h3>
               <div className="space-y-6">
                 {CATEGORIES.map(cat => (
                   <div key={cat} className="space-y-1">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Biaya {cat}</label>
                      <input type="number" className="w-full p-4 bg-gray-50 border border-gray-200 rounded-2xl font-bold text-lg" value={pricing[cat]} onChange={(e) => updatePricing(cat, Number(e.target.value))} />
                   </div>
                 ))}
               </div>
            </div>
          )}
        </div>
      </main>

      {showPaymentModal && selectedStudent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-lg rounded-3xl p-8">
            <h3 className="text-xl font-bold mb-6">Input SPP: {selectedStudent.name}</h3>
            <form onSubmit={processPayment} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <select name="month" defaultValue={filterMonth} className="p-4 bg-gray-50 rounded-xl border border-gray-200">{MONTHS.map(m => <option key={m} value={m}>{m}</option>)}</select>
                <select name="year" defaultValue={filterYear} className="p-4 bg-gray-50 rounded-xl border border-gray-200"><option value={CURRENT_YEAR}>{CURRENT_YEAR}</option></select>
              </div>
              <input name="amount" type="number" defaultValue={pricing[selectedStudent.category]} className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 font-bold" />
              <select name="status" className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200 font-bold">
                <option value="Lunas">Lunas</option>
                <option value="Bayar Setengah">Bayar Setengah</option>
              </select>
              <button type="submit" className="w-full bg-emerald-600 text-white p-4 rounded-xl font-bold">Simpan ke Cloud</button>
              <button type="button" onClick={() => setShowPaymentModal(false)} className="w-full text-gray-400">Batal</button>
            </form>
          </div>
        </div>
      )}

      {showStudentModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-lg rounded-3xl p-8">
            <h3 className="text-xl font-bold mb-6">Tambah Santri</h3>
            <form onSubmit={addStudent} className="space-y-4">
              <input required name="name" className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200" placeholder="Nama Lengkap" />
              <div className="grid grid-cols-2 gap-4">
                <select name="gender" className="p-4 bg-gray-50 rounded-xl border border-gray-200"><option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select>
                <select name="class" className="p-4 bg-gray-50 rounded-xl border border-gray-200">{CLASSES.map(c => <option key={c} value={c}>{c}</option>)}</select>
              </div>
              <select name="category" className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200">{CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select>
              <button type="submit" className="w-full bg-emerald-600 text-white p-4 rounded-xl font-bold">Simpan ke Cloud</button>
              <button type="button" onClick={() => setShowStudentModal(false)} className="w-full text-gray-400">Batal</button>
            </form>
          </div>
        </div>
      )}

      {showEditModal && studentToEdit && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-emerald-950/40 backdrop-blur-md">
          <div className="bg-white w-full max-w-lg rounded-3xl p-8">
            <h3 className="text-xl font-bold mb-6">Edit Santri</h3>
            <form onSubmit={updateStudent} className="space-y-4">
              <input required name="name" defaultValue={studentToEdit.name} className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200" placeholder="Nama Lengkap" />
              <div className="grid grid-cols-2 gap-4">
                <select name="gender" defaultValue={studentToEdit.gender} className="p-4 bg-gray-50 rounded-xl border border-gray-200"><option value="Laki-laki">Laki-laki</option><option value="Perempuan">Perempuan</option></select>
                <select name="class" defaultValue={studentToEdit.class} className="p-4 bg-gray-50 rounded-xl border border-gray-200">{CLASSES.map(c => <option key={c} value={c}>{c}</option>)}</select>
              </div>
              <select name="category" defaultValue={studentToEdit.category} className="w-full p-4 bg-gray-50 rounded-xl border border-gray-200">{CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}</select>
              <button type="submit" className="w-full bg-emerald-600 text-white p-4 rounded-xl font-bold">Update Data</button>
              <button type="button" onClick={() => setShowEditModal(false)} className="w-full text-gray-400">Batal</button>
            </form>
          </div>
        </div>
      )}

      {selectedReceipt && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-emerald-950/60 backdrop-blur-xl">
          <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden">
            <Receipt student={selectedReceipt.student} transaction={selectedReceipt.transaction} isInvoice={selectedReceipt.isInvoice} basePrice={pricing[selectedReceipt.student.category]} />
            <div className="p-8 border-t border-gray-100 flex justify-between gap-4 no-print">
              <button onClick={() => setSelectedReceipt(null)} className="px-8 py-3 bg-gray-100 rounded-xl font-bold">Tutup</button>
              <button onClick={printReceipt} className="px-10 py-3 bg-emerald-600 text-white rounded-xl font-bold flex items-center gap-2"><Printer size={18}/> Cetak</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
