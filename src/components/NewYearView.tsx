import React, { useState, useEffect, useMemo } from 'react';
import {
  Sparkles,
  Calendar,
  MapPin,
  Clock,
  Users,
  HeartHandshake,
  Receipt,
  FileText,
  Plus,
  Pencil,
  Trash2,
  Copy,
  Check,
  Printer,
  Share2,
  ShoppingBag,
  UtensilsCrossed,
  Landmark,
  Home,
  Info,
  Package,
  Wallet,
  X,
  Image as ImageIcon,
} from 'lucide-react';
import {
  NewYearRsvp,
  NewYearRsvpStatus,
  NewYearDonor,
  NewYearExpense,
  NewYearShoppingDay,
  NewYearScheduleItem,
  NewYearSchedulePhase,
} from '../types';
import { NEW_YEAR_EVENT_INFO } from '../data/initialData';
import { formatRupiah, copyTextToClipboard } from '../utils/mediaUtils';
import { AdminConfirmationModal } from './AdminConfirmationModal';
import {
  NewYearRsvpModal,
  NewYearDonorModal,
  NewYearExpenseModal,
  NewYearScheduleModal,
} from './NewYearModals';

export type NewYearSubTab =
  | 'overview'
  | 'schedule'
  | 'rsvp'
  | 'donors'
  | 'expenses'
  | 'report';

interface NewYearViewProps {
  rsvps: NewYearRsvp[];
  donors: NewYearDonor[];
  expenses: NewYearExpense[];
  schedule: NewYearScheduleItem[];
  onSaveRsvp: (rsvp: NewYearRsvp) => void;
  onDeleteRsvp: (id: string) => void;
  onSaveDonor: (donor: NewYearDonor) => void;
  onDeleteDonor: (id: string) => void;
  onSaveExpense: (expense: NewYearExpense) => void;
  onDeleteExpense: (id: string) => void;
  onSaveScheduleItem: (item: NewYearScheduleItem) => void;
  onDeleteScheduleItem: (id: string) => void;
}

interface CountdownState {
  label: string;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
}

function computeCountdown(): CountdownState {
  const now = Date.now();
  const startMs = new Date(NEW_YEAR_EVENT_INFO.startIso).getTime();
  const midnightMs = new Date(NEW_YEAR_EVENT_INFO.midnightIso).getTime();

  let targetMs = startMs;
  let label = 'Menuju Kumpul Santai (31 Des, 20.00 WIB)';
  if (now >= startMs && now < midnightMs) {
    targetMs = midnightMs;
    label = 'Menuju Tahun Baru 2027 (00.00 WIB)';
  } else if (now >= midnightMs) {
    return {
      label: 'Selamat Tahun Baru 2027!',
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      done: true,
    };
  }

  const diff = Math.max(0, targetMs - now);
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { label, days, hours, minutes, seconds, done: false };
}

export const NewYearView: React.FC<NewYearViewProps> = ({
  rsvps,
  donors,
  expenses,
  schedule,
  onSaveRsvp,
  onDeleteRsvp,
  onSaveDonor,
  onDeleteDonor,
  onSaveExpense,
  onDeleteExpense,
  onSaveScheduleItem,
  onDeleteScheduleItem,
}) => {
  const [subTab, setSubTab] = useState<NewYearSubTab>('overview');
  const [countdown, setCountdown] = useState<CountdownState>(() => computeCountdown());

  // Filters
  const [rsvpFilter, setRsvpFilter] = useState<NewYearRsvpStatus | 'Semua'>('Semua');
  const [shoppingFilter, setShoppingFilter] = useState<NewYearShoppingDay | 'Semua'>('Semua');

  // Copy feedback states
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Modals
  const [isRsvpModalOpen, setIsRsvpModalOpen] = useState(false);
  const [rsvpToEdit, setRsvpToEdit] = useState<NewYearRsvp | null>(null);

  const [isDonorModalOpen, setIsDonorModalOpen] = useState(false);
  const [donorToEdit, setDonorToEdit] = useState<NewYearDonor | null>(null);

  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseToEdit, setExpenseToEdit] = useState<NewYearExpense | null>(null);

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleToEdit, setScheduleToEdit] = useState<NewYearScheduleItem | null>(null);

  // Admin delete confirmation modal
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    itemName: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    itemName: '',
    onConfirm: () => {},
  });

  const [manualCopyModal, setManualCopyModal] = useState<{ title: string; text: string } | null>(
    null
  );
  const [proofPreview, setProofPreview] = useState<{
    name: string;
    blockHouse: string;
    imageUrl: string;
    amountLabel: string;
    date: string;
  } | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setCountdown(computeCountdown()), 1000);
    return () => clearInterval(timer);
  }, []);

  const copyText = async (key: string, text: string, fallbackTitle = 'Salin Teks Manual') => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } else {
      setManualCopyModal({ title: fallbackTitle, text });
    }
  };

  // ==================== AGGREGATED METRICS ====================
  const stats = useMemo(() => {
    const attending = rsvps.filter((r) => r.status === 'Ikut Hadir');
    const maybe = rsvps.filter((r) => r.status === 'Belum Pasti');
    const away = rsvps.filter((r) => r.status === 'Liburan / Mudik');

    const adults = attending.reduce((acc, r) => acc + (r.adultsCount || 0), 0);
    const kids = attending.reduce((acc, r) => acc + (r.kidsCount || 0), 0);
    const potluckList = attending.filter(
      (r) => r.potluckCategory && r.potluckCategory !== 'Cukup Hadir' && r.potluckItem?.trim()
    );

    const cashDonations = donors
      .filter((d) => d.type === 'Uang' && d.paymentMethod === 'Tunai (Antar ke D3)')
      .reduce((acc, d) => acc + (d.amount || 0), 0);
    const transferDonations = donors
      .filter((d) => d.type === 'Uang' && d.paymentMethod === 'Transfer Bank Mandiri')
      .reduce((acc, d) => acc + (d.amount || 0), 0);
    const totalMoneyDonations = donors
      .filter((d) => d.type === 'Uang')
      .reduce((acc, d) => acc + (d.amount || 0), 0);
    const goodsDonationsCount = donors.filter((d) => d.type === 'Barang / Konsumsi').length;

    const totalExpenses = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
    const day30Expenses = expenses
      .filter((e) => e.shoppingDay === '30 Desember 2026')
      .reduce((acc, e) => acc + (e.amount || 0), 0);
    const day31Expenses = expenses
      .filter((e) => e.shoppingDay === '31 Desember 2026')
      .reduce((acc, e) => acc + (e.amount || 0), 0);

    const balance = totalMoneyDonations - totalExpenses;

    return {
      attendingCount: attending.length,
      maybeCount: maybe.length,
      awayCount: away.length,
      adults,
      kids,
      totalPeople: adults + kids,
      potluckList,
      cashDonations,
      transferDonations,
      totalMoneyDonations,
      goodsDonationsCount,
      totalExpenses,
      day30Expenses,
      day31Expenses,
      balance,
    };
  }, [rsvps, donors, expenses]);

  const filteredRsvps = useMemo(
    () => (rsvpFilter === 'Semua' ? rsvps : rsvps.filter((r) => r.status === rsvpFilter)),
    [rsvps, rsvpFilter]
  );

  const filteredExpenses = useMemo(
    () =>
      shoppingFilter === 'Semua'
        ? expenses
        : expenses.filter((e) => e.shoppingDay === shoppingFilter),
    [expenses, shoppingFilter]
  );

  const expenseByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + e.amount;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [expenses]);

  const phases: NewYearSchedulePhase[] = [
    'Persiapan & Belanja',
    'Malam Kumpul',
    'Pergantian Tahun',
  ];

  // ==================== WHATSAPP TEXT BUILDERS ====================
  const invitationWaText = `✨ *${NEW_YEAR_EVENT_INFO.title.toUpperCase()}* ✨
_${NEW_YEAR_EVENT_INFO.tagline}_

Assalamu'alaikum / Salam hangat Bapak/Ibu warga *Green Bussan Village* 🏡

Yuk kumpul santai bareng di malam pergantian tahun untuk mempererat silaturahmi antar tetangga!

📅 *Hari/Tgl:* ${NEW_YEAR_EVENT_INFO.dateDisplay}
🕗 *Waktu:* ${NEW_YEAR_EVENT_INFO.timeDisplay}
📍 *Lokasi:* ${NEW_YEAR_EVENT_INFO.location}
🛒 *Jadwal Belanja:* ${NEW_YEAR_EVENT_INFO.shoppingDates}

ℹ️ *Konsep Acara:*
• Santai & bebas (bakar-bakar bareng, ngobrol akrab, yang mau main gaple silakan, anak-anak bermain bebas)
• *Tidak wajib ikut / sukarela* — bagi warga yang mudik atau liburan tetap aman & selamat berlibur 🙏

💰 *Partisipasi / Donasi Sukarela (nominal berapapun):*
🏦 *${NEW_YEAR_EVENT_INFO.bankName}:* ${NEW_YEAR_EVENT_INFO.accountNumber}
a.n. *${NEW_YEAR_EVENT_INFO.accountHolder}*
atau antar langsung ke *${NEW_YEAR_EVENT_INFO.cashDropLocation}*.

📲 *Pantau Progres & Konfirmasi di Portal Warga:*
${NEW_YEAR_EVENT_INFO.portalUrl}
Buka menu *Tahun Baru 2027* untuk:
• Isi *Konfirmasi Hadir / Potluck*
• Lihat *progres kas & belanja* secara langsung
• *Unggah bukti transfer* jika sudah berdonasi

Terima kasih atas kebersamaan dan partisipasi keluarga besar Green Bussan Village 🙏✨`;

  const reportWaText = `📊 *LAPORAN KAS — ${NEW_YEAR_EVENT_INFO.title.toUpperCase()}*
📍 ${NEW_YEAR_EVENT_INFO.location}
📅 ${NEW_YEAR_EVENT_INFO.dateDisplay}

1️⃣ *KEHADIRAN WARGA (RSVP)*
• Ikut Hadir: ${stats.attendingCount} rumah (± ${stats.totalPeople} orang: ${stats.adults} dewasa, ${stats.kids} anak)
• Belum Pasti: ${stats.maybeCount} rumah
• Liburan / Mudik: ${stats.awayCount} rumah

2️⃣ *PEMASUKAN (PATUNGAN & DONASI SUKARELA)*
• Transfer Bank Mandiri: ${formatRupiah(stats.transferDonations)}
• Tunai (Blok D3): ${formatRupiah(stats.cashDonations)}
• Total Uang Masuk: *${formatRupiah(stats.totalMoneyDonations)}*
• Sumbangan Barang/Konsumsi: ${stats.goodsDonationsCount} donatur
${
  donors.length > 0
    ? donors
        .map((d, idx) =>
          d.type === 'Uang'
            ? `   ${idx + 1}. ${d.name} (${d.blockHouse}) — ${formatRupiah(d.amount)} [${d.paymentMethod}]`
            : `   ${idx + 1}. ${d.name} (${d.blockHouse}) — Barang: ${d.itemDescription}`
        )
        .join('\n')
    : '   (Belum ada catatan donatur masuk)'
}

3️⃣ *PENGELUARAN BELANJA (30 & 31 DES 2026)*
• Belanja 30 Des: ${formatRupiah(stats.day30Expenses)}
• Belanja 31 Des: ${formatRupiah(stats.day31Expenses)}
• Total Pengeluaran: *${formatRupiah(stats.totalExpenses)}*
${
  expenses.length > 0
    ? expenses
        .map(
          (e, idx) =>
            `   ${idx + 1}. ${e.title} (${e.date}) — ${formatRupiah(e.amount)}`
        )
        .join('\n')
    : '   (Belum ada catatan pengeluaran belanja)'
}

4️⃣ *SALDO SAAT INI*
*${formatRupiah(stats.balance)}*

📲 Pantau update & unggah bukti transfer di:
${NEW_YEAR_EVENT_INFO.portalUrl} *(menu Tahun Baru 2027)*

Terima kasih atas partisipasi dan kebersamaan keluarga besar Green Bussan Village 🙏✨`;

  const handlePrintReport = () => {
    const printWindow = window.open('', '_blank', 'width=900,height=700');
    if (!printWindow) return;
    const donorRows =
      donors.length > 0
        ? donors
            .map(
              (d, i) => `
          <tr>
            <td>${i + 1}</td>
            <td>${d.name}</td>
            <td>${d.blockHouse}</td>
            <td>${d.type === 'Uang' ? d.paymentMethod : 'Barang / Konsumsi'}</td>
            <td>${d.date}</td>
            <td style="text-align:right">${
              d.type === 'Uang' ? formatRupiah(d.amount) : d.itemDescription || '-'
            }</td>
          </tr>`
            )
            .join('')
        : '<tr><td colspan="6" style="text-align:center;color:#64748b">Belum ada catatan donatur</td></tr>';

    const expenseRows =
      expenses.length > 0
        ? expenses
            .map(
              (e, i) => `
          <tr>
            <td>${i + 1}</td>
            <td>${e.title}</td>
            <td>${e.category}</td>
            <td>${e.date}</td>
            <td>${e.pic}</td>
            <td style="text-align:right">${formatRupiah(e.amount)}</td>
          </tr>`
            )
            .join('')
        : '<tr><td colspan="6" style="text-align:center;color:#64748b">Belum ada catatan pengeluaran belanja</td></tr>';

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Laporan Kas — ${NEW_YEAR_EVENT_INFO.title}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 24px; font-size: 12px; }
          h1 { margin: 0 0 4px; font-size: 20px; color: #0f172a; }
          .sub { color: #475569; margin-bottom: 16px; }
          .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0 24px; }
          .card { border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; background: #f8fafc; }
          .card .lbl { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: bold; }
          .card .val { font-size: 16px; font-weight: bold; margin-top: 4px; }
          h2 { font-size: 14px; margin: 20px 0 8px; border-bottom: 2px solid #0f172a; padding-bottom: 4px; }
          table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
          th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
          th { background: #0f172a; color: #fbbf24; font-size: 11px; }
          .footer { margin-top: 28px; font-size: 11px; color: #475569; display: flex; justify-content: space-between; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <h1>${NEW_YEAR_EVENT_INFO.title}</h1>
        <div class="sub">${NEW_YEAR_EVENT_INFO.tagline} • ${NEW_YEAR_EVENT_INFO.dateDisplay}, ${NEW_YEAR_EVENT_INFO.timeDisplay} • ${NEW_YEAR_EVENT_INFO.location}</div>
        <div class="summary">
          <div class="card"><div class="lbl">Total Donasi Uang</div><div class="val">${formatRupiah(stats.totalMoneyDonations)}</div></div>
          <div class="card"><div class="lbl">Total Pengeluaran</div><div class="val">${formatRupiah(stats.totalExpenses)}</div></div>
          <div class="card"><div class="lbl">Saldo Tersisa</div><div class="val">${formatRupiah(stats.balance)}</div></div>
        </div>
        <h2>Rincian Patungan & Donatur</h2>
        <table>
          <thead><tr><th>No</th><th>Nama</th><th>Blok</th><th>Metode</th><th>Tanggal</th><th style="text-align:right">Nominal / Barang</th></tr></thead>
          <tbody>${donorRows}</tbody>
        </table>
        <h2>Rincian Pengeluaran Belanja (30 & 31 Desember 2026)</h2>
        <table>
          <thead><tr><th>No</th><th>Uraian Belanja</th><th>Kategori</th><th>Tanggal</th><th>PIC</th><th style="text-align:right">Nominal</th></tr></thead>
          <tbody>${expenseRows}</tbody>
        </table>
        <div class="footer">
          <div>Rekening Donasi: ${NEW_YEAR_EVENT_INFO.bankName} ${NEW_YEAR_EVENT_INFO.accountNumber} a.n. ${NEW_YEAR_EVENT_INFO.accountHolder} / ${NEW_YEAR_EVENT_INFO.cashDropLocation}</div>
          <div>Dicetak: ${new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
        <script>window.onload = () => window.print();</script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  const navItems: { id: NewYearSubTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Ringkasan', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'schedule', label: 'Jadwal & Persiapan', icon: <Calendar className="w-4 h-4" />, count: schedule.length },
    { id: 'rsvp', label: 'RSVP & Potluck', icon: <Users className="w-4 h-4" />, count: rsvps.length },
    { id: 'donors', label: 'Patungan & Donatur', icon: <HeartHandshake className="w-4 h-4" />, count: donors.length },
    { id: 'expenses', label: 'Pengeluaran Belanja', icon: <Receipt className="w-4 h-4" />, count: expenses.length },
    { id: 'report', label: 'Laporan Kas & WA', icon: <FileText className="w-4 h-4" /> },
  ];

  const requestDelete = (title: string, message: string, itemName: string, action: () => void) => {
    setDeleteDialog({
      isOpen: true,
      title,
      message,
      itemName,
      onConfirm: action,
    });
  };

  // ==================== DONATION CARD REUSABLE ====================
  const DonationBannerCard = (
    <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-5 text-white border border-amber-400/30 shadow-lg">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Landmark className="w-3.5 h-3.5" />
            Donasi / Patungan Sukarela (Nominal Berapapun)
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-sm font-semibold text-slate-200">
              {NEW_YEAR_EVENT_INFO.bankName}
            </span>
            <span className="font-mono text-xl sm:text-2xl font-extrabold text-amber-300 tracking-wider">
              {NEW_YEAR_EVENT_INFO.accountNumber}
            </span>
            <span className="text-xs text-slate-300">
              a.n. <strong className="text-white">{NEW_YEAR_EVENT_INFO.accountHolder}</strong>
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Home className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              Atau hantar langsung secara tunai ke{' '}
              <strong className="text-white">{NEW_YEAR_EVENT_INFO.cashDropLocation}</strong>
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={() => copyText('rek', NEW_YEAR_EVENT_INFO.accountNumber, 'Salin No. Rekening Mandiri')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shadow-md transition-all"
          >
            {copiedKey === 'rek' ? (
              <>
                <Check className="w-4 h-4" />
                No. Rekening Tersalin!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Salin No. Rekening
              </>
            )}
          </button>
          <button
            onClick={() => {
              setDonorToEdit(null);
              setIsDonorModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs transition-all"
          >
            <Plus className="w-4 h-4 text-amber-300" />
            Catat Donasi
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 pb-16">
      {/* ==================== HERO BANNER ==================== */}
      <div className="bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-2xl border border-amber-400/20 relative overflow-hidden">
        {/* Subtle decorative ambient glow */}
        <div className="absolute -right-20 -top-20 w-80 h-80 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-24 -bottom-24 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[11px] font-bold px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Edisi Spesial Akhir Tahun
              </span>
              <span className="inline-flex items-center gap-1 bg-white/10 border border-white/15 text-slate-200 text-[11px] font-semibold px-3 py-1 rounded-full">
                Sukarela • Tidak Wajib Ikut
              </span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              {NEW_YEAR_EVENT_INFO.title}
            </h1>
            <p className="text-amber-200/95 text-sm sm:text-base font-medium">
              {NEW_YEAR_EVENT_INFO.tagline}
            </p>

            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-200 pt-1">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{NEW_YEAR_EVENT_INFO.dateDisplay}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{NEW_YEAR_EVENT_INFO.timeDisplay}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                <span>{NEW_YEAR_EVENT_INFO.location}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                onClick={() => {
                  setRsvpToEdit(null);
                  setIsRsvpModalOpen(true);
                }}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm px-5 py-2.5 rounded-2xl shadow-lg transition-all flex items-center gap-2"
              >
                <Users className="w-4 h-4" />
                Konfirmasi Hadir / Potluck
              </button>
              <button
                onClick={() => copyText('invite', invitationWaText, 'Salin Ajakan WhatsApp')}
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs sm:text-sm px-4 py-2.5 rounded-2xl transition-all flex items-center gap-2"
              >
                {copiedKey === 'invite' ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    Undangan WA Tersalin!
                  </>
                ) : (
                  <>
                    <Share2 className="w-4 h-4 text-amber-300" />
                    Salin Ajakan WA
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Live Countdown Box */}
          <div className="bg-slate-950/70 backdrop-blur-md border border-amber-400/30 rounded-2xl p-4 sm:p-5 w-full sm:w-auto sm:min-w-[290px] self-stretch sm:self-start lg:self-center shadow-xl">
            <div className="text-[11px] font-bold text-amber-300 uppercase tracking-wider text-center mb-3">
              {countdown.label}
            </div>
            {countdown.done ? (
              <div className="text-center py-2">
                <div className="text-2xl font-extrabold text-amber-300">2027 🎉</div>
                <p className="text-xs text-slate-300 mt-1">
                  Semoga makin guyub, sehat, dan berkah selalu!
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-4 gap-2 text-center">
                {[
                  { val: countdown.days, lbl: 'Hari' },
                  { val: countdown.hours, lbl: 'Jam' },
                  { val: countdown.minutes, lbl: 'Menit' },
                  { val: countdown.seconds, lbl: 'Detik' },
                ].map((unit) => (
                  <div
                    key={unit.lbl}
                    className="bg-indigo-950/80 border border-indigo-400/20 rounded-xl py-2.5 px-1"
                  >
                    <div className="text-xl sm:text-2xl font-mono font-extrabold text-white leading-none">
                      {String(unit.val).padStart(2, '0')}
                    </div>
                    <div className="text-[10px] font-semibold text-amber-300/90 mt-1 uppercase">
                      {unit.lbl}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-3 pt-2.5 border-t border-white/10 text-[11px] text-slate-300 text-center">
              Belanja persiapan: <strong className="text-white">{NEW_YEAR_EVENT_INFO.shoppingDates}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* ==================== SUB TAB NAVIGATION ==================== */}
      <div className="bg-white rounded-2xl p-2 border border-slate-200 shadow-sm overflow-x-auto scrollbar-thin">
        <div className="flex items-center space-x-1 min-w-max">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setSubTab(item.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                subTab === item.id
                  ? 'bg-slate-900 text-amber-300 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
                    subTab === item.id
                      ? 'bg-amber-400/20 text-amber-300'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ==================== TAB CONTENT ==================== */}

      {/* 1. RINGKASAN */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          {/* 4 Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <button
              onClick={() => setSubTab('rsvp')}
              className="text-left bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm hover:border-amber-400 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Ikut Hadir
                </span>
                <Users className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1.5">
                {stats.attendingCount}{' '}
                <span className="text-xs font-semibold text-slate-500">rumah</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {stats.totalPeople} orang ({stats.adults} dws • {stats.kids} anak)
              </div>
            </button>

            <button
              onClick={() => setSubTab('donors')}
              className="text-left bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm hover:border-amber-400 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Donasi Terkumpul
                </span>
                <HeartHandshake className="w-4 h-4 text-amber-500" />
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1.5 truncate">
                {formatRupiah(stats.totalMoneyDonations)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {donors.length} donatur ({stats.goodsDonationsCount} barang)
              </div>
            </button>

            <button
              onClick={() => setSubTab('expenses')}
              className="text-left bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm hover:border-amber-400 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Belanja 30–31 Des
                </span>
                <ShoppingBag className="w-4 h-4 text-rose-500" />
              </div>
              <div className="text-xl sm:text-2xl font-extrabold text-rose-600 mt-1.5 truncate">
                {formatRupiah(stats.totalExpenses)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {expenses.length} item pengeluaran
              </div>
            </button>

            <button
              onClick={() => setSubTab('report')}
              className="text-left bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm hover:border-amber-400 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                  Sisa Saldo
                </span>
                <Wallet className="w-4 h-4 text-indigo-600" />
              </div>
              <div
                className={`text-xl sm:text-2xl font-extrabold mt-1.5 truncate ${
                  stats.balance < 0 ? 'text-rose-600' : 'text-slate-900'
                }`}
              >
                {formatRupiah(stats.balance)}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Update otomatis & transparan</div>
            </button>
          </div>

          {/* Bank Mandiri / Cash D3 Card */}
          {DonationBannerCard}

          {/* Two Info Columns */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center">
                  <Info className="w-4 h-4 text-amber-700" />
                </div>
                <h2 className="font-extrabold text-slate-900 text-sm">Konsep Santai & Sukarela</h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {NEW_YEAR_EVENT_INFO.vibeNote}
              </p>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1">
                <div>
                  • <strong>Tidak wajib ikut:</strong> Warga yang mudik atau liburan keluarga tetap
                  nyaman dan bebas menyesuaikan.
                </div>
                <div>
                  • <strong>Jadwal Belanja:</strong> <strong>30 Des</strong> (bahan kering & alat)
                  dan <strong>31 Des</strong> (bahan segar sesuai dana terkumpul).
                </div>
                <div>
                  • <strong>Tanpa acara kaku:</strong> Tidak ada lomba/doorprize resmi — murni
                  kumpul hangat dan silaturahmi.
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 flex items-center justify-center">
                    <UtensilsCrossed className="w-4 h-4 text-emerald-700" />
                  </div>
                  <h2 className="font-extrabold text-slate-900 text-sm">
                    Daftar Potluck Warga ({stats.potluckList.length})
                  </h2>
                </div>
                <button
                  onClick={() => setSubTab('rsvp')}
                  className="text-xs font-bold text-indigo-700 hover:underline"
                >
                  Lihat semua →
                </button>
              </div>
              {stats.potluckList.length === 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                  Belum ada yang mencatat bawaan potluck. Klik{' '}
                  <button
                    onClick={() => {
                      setRsvpToEdit(null);
                      setIsRsvpModalOpen(true);
                    }}
                    className="font-bold text-amber-700 underline"
                  >
                    Konfirmasi Hadir
                  </button>{' '}
                  jika ingin koordinasi bawaan biar nggak dobel.
                </div>
              ) : (
                <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {stats.potluckList.map((r) => (
                    <li
                      key={r.id}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50/60 border border-amber-200/70 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-800 truncate">{r.potluckItem}</div>
                        <div className="text-[11px] text-slate-500">
                          {r.familyName} ({r.blockHouse})
                        </div>
                      </div>
                      <span className="shrink-0 px-2 py-0.5 rounded-full bg-white border border-amber-200 text-[10px] font-bold text-amber-800">
                        {r.potluckCategory}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="grid grid-cols-3 gap-2 pt-1 text-center text-[11px]">
                <div className="p-2 rounded-xl bg-emerald-50 border border-emerald-100">
                  <div className="font-extrabold text-emerald-700 text-sm">
                    {stats.attendingCount}
                  </div>
                  <div className="text-emerald-800/80">Ikut</div>
                </div>
                <div className="p-2 rounded-xl bg-amber-50 border border-amber-100">
                  <div className="font-extrabold text-amber-700 text-sm">{stats.maybeCount}</div>
                  <div className="text-amber-800/80">Belum Pasti</div>
                </div>
                <div className="p-2 rounded-xl bg-slate-100 border border-slate-200">
                  <div className="font-extrabold text-slate-700 text-sm">{stats.awayCount}</div>
                  <div className="text-slate-600">Liburan/Mudik</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. JADWAL & PERSIAPAN */}
      {subTab === 'schedule' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Jadwal & Persiapan Tahun Baru 2027
              </h2>
              <p className="text-xs text-slate-500">
                Alur santai dari belanja 30–31 Des hingga kumpul malam tahun baru di Taman Komplek.
              </p>
            </div>
            <button
              onClick={() => {
                setScheduleToEdit(null);
                setIsScheduleModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold text-xs shadow-sm self-start"
            >
              <Plus className="w-4 h-4" />
              Tambah Agenda
            </button>
          </div>

          <div className="space-y-5">
            {phases.map((phase) => {
              const items = schedule.filter((s) => s.phase === phase);
              if (items.length === 0) return null;
              return (
                <div
                  key={phase}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"
                >
                  <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between">
                    <div className="font-extrabold text-xs sm:text-sm text-amber-300">{phase}</div>
                    <span className="text-[11px] text-slate-300">{items.length} sesi</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-start gap-3 sm:gap-5 flex-1">
                          <div className="sm:w-44 shrink-0">
                            <div className="text-xs font-extrabold text-slate-900">
                              {item.dateLabel}
                            </div>
                            <div className="text-[11px] font-bold text-amber-700 mt-0.5">
                              {item.time}
                            </div>
                          </div>
                          <div className="space-y-1 flex-1">
                            <h3 className="text-sm font-extrabold text-slate-900">{item.title}</h3>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {item.description}
                            </p>
                            {item.pic && (
                              <div className="text-[11px] text-slate-500 pt-0.5">
                                PIC: <strong className="text-slate-700">{item.pic}</strong>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 self-end sm:self-start">
                          <button
                            onClick={() => {
                              setScheduleToEdit(item);
                              setIsScheduleModalOpen(true);
                            }}
                            className="p-2 rounded-lg text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors"
                            title="Edit agenda"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              requestDelete(
                                'Hapus Agenda Tahun Baru',
                                'Yakin ingin menghapus item jadwal ini?',
                                item.title,
                                () => onDeleteScheduleItem(item.id)
                              )
                            }
                            className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Hapus agenda"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. RSVP & POTLUCK */}
      {subTab === 'rsvp' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Konfirmasi Hadir & Potluck Warga
              </h2>
              <p className="text-xs text-slate-500">
                Sifatnya sukarela — bantu estimasi konsumsi & koordinasi bawaan biar nggak dobel.
              </p>
            </div>
            <button
              onClick={() => {
                setRsvpToEdit(null);
                setIsRsvpModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shadow-sm self-start"
            >
              <Plus className="w-4 h-4" />
              Konfirmasi Hadir
            </button>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {(['Semua', 'Ikut Hadir', 'Belum Pasti', 'Liburan / Mudik'] as const).map((status) => {
              const count =
                status === 'Semua'
                  ? rsvps.length
                  : rsvps.filter((r) => r.status === status).length;
              return (
                <button
                  key={status}
                  onClick={() => setRsvpFilter(status)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                    rsvpFilter === status
                      ? 'bg-slate-900 text-amber-300 border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {status} ({count})
                </button>
              );
            })}
          </div>

          {filteredRsvps.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-3">
              <Users className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="font-bold text-slate-700 text-sm">
                Belum ada data konfirmasi hadir di kategori ini
              </div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Warga bisa langsung klik tombol di bawah untuk mengabari apakah ikut kumpul, belum
                pasti, atau sedang liburan/mudik.
              </p>
              <button
                onClick={() => {
                  setRsvpToEdit(null);
                  setIsRsvpModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-amber-300 text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                Isi Konfirmasi Hadir
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredRsvps.map((r) => (
                <div
                  key={r.id}
                  className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-lg bg-slate-900 text-amber-300 text-[11px] font-extrabold">
                          {r.blockHouse}
                        </span>
                        <h3 className="font-extrabold text-slate-900 text-sm">{r.familyName}</h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            r.status === 'Ikut Hadir'
                              ? 'bg-emerald-100 text-emerald-800'
                              : r.status === 'Belum Pasti'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {r.status}
                        </span>
                        {r.status !== 'Liburan / Mudik' && (
                          <span className="text-[11px] text-slate-500">
                            {r.adultsCount} dewasa{r.kidsCount > 0 ? ` • ${r.kidsCount} anak` : ''}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => {
                          setRsvpToEdit(r);
                          setIsRsvpModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-700 hover:bg-indigo-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() =>
                          requestDelete(
                            'Hapus Konfirmasi Hadir',
                            'Hapus data konfirmasi warga ini?',
                            `${r.familyName} (${r.blockHouse})`,
                            () => onDeleteRsvp(r.id)
                          )
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {r.potluckItem && r.potluckCategory !== 'Cukup Hadir' && (
                    <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2">
                      <UtensilsCrossed className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">{r.potluckCategory}:</span> {r.potluckItem}
                      </div>
                    </div>
                  )}

                  {r.notes && (
                    <p className="text-xs text-slate-500 italic">"{r.notes}"</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. PATUNGAN & DONATUR */}
      {subTab === 'donors' && (
        <div className="space-y-5">
          {DonationBannerCard}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Transfer Mandiri</div>
              <div className="text-xl font-extrabold text-indigo-700 mt-1">
                {formatRupiah(stats.transferDonations)}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Tunai (Blok D3)</div>
              <div className="text-xl font-extrabold text-emerald-700 mt-1">
                {formatRupiah(stats.cashDonations)}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase">
                Sumbangan Barang
              </div>
              <div className="text-xl font-extrabold text-amber-600 mt-1">
                {stats.goodsDonationsCount}{' '}
                <span className="text-xs font-semibold text-slate-500">donatur</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-slate-900">
              Daftar Patungan & Donatur ({donors.length})
            </h2>
            <button
              onClick={() => {
                setDonorToEdit(null);
                setIsDonorModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shadow-sm"
            >
              <Plus className="w-4 h-4" />
              Catat Donasi
            </button>
          </div>

          {donors.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
              <HeartHandshake className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="font-bold text-slate-700 text-sm">Belum ada catatan donasi masuk</div>
              <p className="text-xs text-slate-500">
                Setiap transfer ke Mandiri {NEW_YEAR_EVENT_INFO.accountNumber} atau titipan tunai di
                Blok D3 akan dicatat transparan di sini.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-xs text-left min-w-[600px]">
                <thead className="bg-slate-900 text-amber-300 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3 font-bold">No</th>
                    <th className="px-4 py-3 font-bold">Nama</th>
                    <th className="px-4 py-3 font-bold">Blok</th>
                    <th className="px-4 py-3 font-bold">Metode</th>
                    <th className="px-4 py-3 font-bold">Tanggal</th>
                    <th className="px-4 py-3 font-bold text-center">Bukti</th>
                    <th className="px-4 py-3 font-bold text-right">Nominal / Barang</th>
                    <th className="px-4 py-3 font-bold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {donors.map((d, idx) => (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{d.name}</div>
                        {d.notes && <div className="text-[11px] text-slate-500">{d.notes}</div>}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-700">{d.blockHouse}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            d.type === 'Barang / Konsumsi'
                              ? 'bg-amber-100 text-amber-800'
                              : d.paymentMethod === 'Transfer Bank Mandiri'
                              ? 'bg-indigo-100 text-indigo-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {d.type === 'Barang / Konsumsi' && <Package className="w-3 h-3" />}
                          {d.paymentMethod}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{d.date}</td>
                      <td className="px-4 py-3 text-center">
                        {d.proofImageUrl ? (
                          <button
                            onClick={() =>
                              setProofPreview({
                                name: d.name,
                                blockHouse: d.blockHouse,
                                imageUrl: d.proofImageUrl!,
                                amountLabel:
                                  d.type === 'Uang'
                                    ? formatRupiah(d.amount)
                                    : d.itemDescription || 'Barang / Konsumsi',
                                date: d.date,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-[10px] transition-colors"
                          >
                            <ImageIcon className="w-3 h-3" />
                            Lihat
                          </button>
                        ) : (
                          <span className="text-slate-300 text-[11px]">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-extrabold text-emerald-700">
                        {d.type === 'Uang' ? (
                          formatRupiah(d.amount)
                        ) : (
                          <span className="text-amber-700 font-bold">{d.itemDescription}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => {
                              setDonorToEdit(d);
                              setIsDonorModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-700 hover:bg-indigo-50"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              requestDelete(
                                'Hapus Catatan Donasi',
                                'Hapus data donatur ini dari buku kas Tahun Baru?',
                                `${d.name} (${d.blockHouse})`,
                                () => onDeleteDonor(d.id)
                              )
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 5. PENGELUARAN BELANJA */}
      {subTab === 'expenses' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase">
                Belanja 30 Des 2026
              </div>
              <div className="text-xl font-extrabold text-slate-900 mt-1">
                {formatRupiah(stats.day30Expenses)}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase">
                Belanja 31 Des 2026
              </div>
              <div className="text-xl font-extrabold text-slate-900 mt-1">
                {formatRupiah(stats.day31Expenses)}
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm">
              <div className="text-[11px] font-bold text-slate-500 uppercase">
                Total Pengeluaran
              </div>
              <div className="text-xl font-extrabold text-rose-600 mt-1">
                {formatRupiah(stats.totalExpenses)}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(['Semua', '30 Desember 2026', '31 Desember 2026', 'Lainnya'] as const).map(
                (day) => (
                  <button
                    key={day}
                    onClick={() => setShoppingFilter(day)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                      shoppingFilter === day
                        ? 'bg-slate-900 text-amber-300 border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {day}
                  </button>
                )
              )}
            </div>
            <button
              onClick={() => {
                setExpenseToEdit(null);
                setIsExpenseModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm self-start"
            >
              <Plus className="w-4 h-4" />
              Catat Belanja
            </button>
          </div>

          {filteredExpenses.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="font-bold text-slate-700 text-sm">
                Belum ada catatan pengeluaran belanja
              </div>
              <p className="text-xs text-slate-500">
                Pengeluaran belanja tanggal 30 & 31 Desember 2026 dicatat transparan di sini.
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-x-auto">
              <table className="w-full text-xs text-left min-w-[620px]">
                <thead className="bg-slate-900 text-amber-300 uppercase text-[11px]">
                  <tr>
                    <th className="px-4 py-3 font-bold">No</th>
                    <th className="px-4 py-3 font-bold">Item Belanja</th>
                    <th className="px-4 py-3 font-bold">Kategori</th>
                    <th className="px-4 py-3 font-bold">Tanggal</th>
                    <th className="px-4 py-3 font-bold">PIC</th>
                    <th className="px-4 py-3 font-bold text-right">Nominal</th>
                    <th className="px-4 py-3 font-bold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredExpenses.map((e, idx) => (
                    <tr key={e.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{e.title}</div>
                        {e.receiptNote && (
                          <div className="text-[11px] text-slate-500">{e.receiptNote}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{e.category}</td>
                      <td className="px-4 py-3 text-slate-600">{e.date}</td>
                      <td className="px-4 py-3 text-slate-600">{e.pic}</td>
                      <td className="px-4 py-3 text-right font-extrabold text-rose-600">
                        {formatRupiah(e.amount)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => {
                              setExpenseToEdit(e);
                              setIsExpenseModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-700 hover:bg-indigo-50"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              requestDelete(
                                'Hapus Pengeluaran Belanja',
                                'Hapus catatan belanja ini?',
                                e.title,
                                () => onDeleteExpense(e.id)
                              )
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {expenseByCategory.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">Rekap per Kategori Belanja</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {expenseByCategory.map(([cat, total]) => (
                  <div
                    key={cat}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="font-semibold text-slate-700 truncate">{cat}</span>
                    <span className="font-extrabold text-slate-900 shrink-0">
                      {formatRupiah(total)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. LAPORAN KAS & WA */}
      {subTab === 'report' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">
                  Laporan Kas & Narasi WhatsApp
                </h2>
                <p className="text-xs text-slate-500">
                  Transparansi penuh dana acara Tahun Baru 2027 — siap cetak PDF atau salin ke grup
                  WA warga.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handlePrintReport}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-amber-300 font-bold text-xs shadow-sm"
                >
                  <Printer className="w-4 h-4" />
                  Cetak PDF
                </button>
                <button
                  onClick={() => copyText('report', reportWaText)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm"
                >
                  {copiedKey === 'report' ? (
                    <>
                      <Check className="w-4 h-4" />
                      Laporan WA Tersalin!
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      Salin Laporan WA
                    </>
                  )}
                </button>
                <button
                  onClick={() => copyText('inviteReport', invitationWaText)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs shadow-sm"
                >
                  {copiedKey === 'inviteReport' ? (
                    <>
                      <Check className="w-4 h-4" />
                      Ajakan WA Tersalin!
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4" />
                      Salin Ajakan & Rekening WA
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                <div className="text-[11px] font-bold text-emerald-800 uppercase">
                  Total Pemasukan
                </div>
                <div className="text-xl font-extrabold text-emerald-700 mt-1">
                  {formatRupiah(stats.totalMoneyDonations)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                <div className="text-[11px] font-bold text-rose-800 uppercase">
                  Total Pengeluaran
                </div>
                <div className="text-xl font-extrabold text-rose-600 mt-1">
                  {formatRupiah(stats.totalExpenses)}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-900 text-white border border-slate-800">
                <div className="text-[11px] font-bold text-amber-300 uppercase">Saldo Tersisa</div>
                <div className="text-xl font-extrabold text-white mt-1">
                  {formatRupiah(stats.balance)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-700">Pratinjau Teks WhatsApp:</div>
              <pre className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-96 overflow-y-auto">
                {reportWaText}
              </pre>
            </div>
          </div>

          {DonationBannerCard}
        </div>
      )}

      {/* ==================== MODALS ==================== */}
      <NewYearRsvpModal
        isOpen={isRsvpModalOpen}
        onClose={() => setIsRsvpModalOpen(false)}
        onSave={onSaveRsvp}
        itemToEdit={rsvpToEdit}
      />

      <NewYearDonorModal
        isOpen={isDonorModalOpen}
        onClose={() => setIsDonorModalOpen(false)}
        onSave={onSaveDonor}
        itemToEdit={donorToEdit}
      />

      <NewYearExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => setIsExpenseModalOpen(false)}
        onSave={onSaveExpense}
        itemToEdit={expenseToEdit}
      />

      <NewYearScheduleModal
        isOpen={isScheduleModalOpen}
        onClose={() => setIsScheduleModalOpen(false)}
        onSave={onSaveScheduleItem}
        itemToEdit={scheduleToEdit}
      />

      <AdminConfirmationModal
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={deleteDialog.onConfirm}
        title={deleteDialog.title}
        message={deleteDialog.message}
        itemName={deleteDialog.itemName}
      />

      {manualCopyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm"
          onClick={() => setManualCopyModal(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-amber-500/30">
              <div>
                <h3 className="font-extrabold text-sm">{manualCopyModal.title}</h3>
                <p className="text-[11px] text-slate-300">
                  Browser membatasi salin otomatis. Tekan teks lalu pilih Salin / Ctrl+C.
                </p>
              </div>
              <button
                onClick={() => setManualCopyModal(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <textarea
                readOnly
                autoFocus
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => e.currentTarget.select()}
                value={manualCopyModal.text}
                rows={10}
                className="w-full p-3 rounded-xl border border-slate-300 bg-slate-50 text-xs text-slate-800 font-sans focus:outline-none focus:ring-2 focus:ring-amber-300"
              />
              <div className="flex justify-end">
                <button
                  onClick={() => setManualCopyModal(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 text-amber-300 text-xs font-bold"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {proofPreview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm"
          onClick={() => setProofPreview(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-900 text-white px-5 py-4 flex items-center justify-between border-b border-amber-500/30">
              <div>
                <h3 className="font-extrabold text-sm">
                  Bukti Donasi — {proofPreview.name} ({proofPreview.blockHouse})
                </h3>
                <p className="text-[11px] text-amber-300 font-semibold">
                  {proofPreview.amountLabel} • {proofPreview.date}
                </p>
              </div>
              <button
                onClick={() => setProofPreview(null)}
                className="text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-100 flex items-center justify-center max-h-[70vh] overflow-auto">
              <img
                src={proofPreview.imageUrl}
                alt={`Bukti ${proofPreview.name}`}
                className="max-h-[64vh] w-auto rounded-xl shadow-md object-contain"
              />
            </div>
            <div className="p-3 bg-white border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setProofPreview(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-amber-300 text-xs font-bold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
