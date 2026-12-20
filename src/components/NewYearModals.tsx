import React, { useState, useEffect } from 'react';
import {
  X,
  Users,
  HeartHandshake,
  Receipt,
  CalendarClock,
  Copy,
  Check,
  Upload,
  Trash2,
  Image as ImageIcon,
} from 'lucide-react';
import {
  NewYearRsvp,
  NewYearRsvpStatus,
  NewYearPotluckCategory,
  NewYearDonor,
  NewYearDonorType,
  NewYearExpense,
  NewYearExpenseCategory,
  NewYearShoppingDay,
  NewYearScheduleItem,
  NewYearSchedulePhase,
} from '../types';
import { NEW_YEAR_EVENT_INFO } from '../data/initialData';
import { copyTextToClipboard, compressImageFile } from '../utils/mediaUtils';

function todayIndonesian(): string {
  return new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// ==================== 1. RSVP & POTLUCK MODAL ====================
interface RsvpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (rsvp: NewYearRsvp) => void;
  itemToEdit?: NewYearRsvp | null;
}

export const NewYearRsvpModal: React.FC<RsvpModalProps> = ({
  isOpen,
  onClose,
  onSave,
  itemToEdit,
}) => {
  const [familyName, setFamilyName] = useState('');
  const [blockHouse, setBlockHouse] = useState('');
  const [status, setStatus] = useState<NewYearRsvpStatus>('Ikut Hadir');
  const [adultsCount, setAdultsCount] = useState(2);
  const [kidsCount, setKidsCount] = useState(0);
  const [potluckCategory, setPotluckCategory] = useState<NewYearPotluckCategory>('Cukup Hadir');
  const [potluckItem, setPotluckItem] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (itemToEdit) {
        setFamilyName(itemToEdit.familyName);
        setBlockHouse(itemToEdit.blockHouse);
        setStatus(itemToEdit.status);
        setAdultsCount(itemToEdit.adultsCount);
        setKidsCount(itemToEdit.kidsCount);
        setPotluckCategory(itemToEdit.potluckCategory || 'Cukup Hadir');
        setPotluckItem(itemToEdit.potluckItem || '');
        setNotes(itemToEdit.notes || '');
      } else {
        setFamilyName('');
        setBlockHouse('');
        setStatus('Ikut Hadir');
        setAdultsCount(2);
        setKidsCount(0);
        setPotluckCategory('Cukup Hadir');
        setPotluckItem('');
        setNotes('');
      }
    }
  }, [isOpen, itemToEdit]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!familyName.trim() || !blockHouse.trim()) return;
    const isAbsent = status === 'Liburan / Mudik';
    onSave({
      id: itemToEdit?.id || `ny-rsvp-${Date.now()}`,
      familyName: familyName.trim(),
      blockHouse: blockHouse.trim().toUpperCase(),
      status,
      adultsCount: isAbsent ? 0 : Math.max(0, Number(adultsCount) || 0),
      kidsCount: isAbsent ? 0 : Math.max(0, Number(kidsCount) || 0),
      potluckCategory: isAbsent ? 'Cukup Hadir' : potluckCategory,
      potluckItem: isAbsent || potluckCategory === 'Cukup Hadir' ? '' : potluckItem.trim(),
      notes: notes.trim(),
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
              <Users className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">
                {itemToEdit ? 'Edit Konfirmasi Hadir' : 'Konfirmasi Hadir & Potluck'}
              </h3>
              <p className="text-[11px] text-slate-300">Bersifat sukarela — bebas menyesuaikan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama / Keluarga *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Kel. Pak Budi"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Blok / No. Rumah *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: A5"
                value={blockHouse}
                onChange={(e) => setBlockHouse(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Status Kehadiran
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['Ikut Hadir', 'Belum Pasti', 'Liburan / Mudik'] as NewYearRsvpStatus[]).map(
                (opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setStatus(opt)}
                    className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                      status === opt
                        ? opt === 'Ikut Hadir'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                          : opt === 'Belum Pasti'
                          ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-sm'
                          : 'bg-slate-700 text-white border-slate-700 shadow-sm'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt}
                  </button>
                )
              )}
            </div>
          </div>

          {status !== 'Liburan / Mudik' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jumlah Dewasa
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={adultsCount}
                    onChange={(e) => setAdultsCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Jumlah Anak-anak
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={kidsCount}
                    onChange={(e) => setKidsCount(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-4 bg-amber-50/70 border border-amber-200/80 rounded-2xl space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Rencana Bawaan Potluck (Opsional)
                  </label>
                  <select
                    value={potluckCategory}
                    onChange={(e) => setPotluckCategory(e.target.value as NewYearPotluckCategory)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-white text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
                  >
                    <option value="Cukup Hadir">Tidak bawa / Cukup hadir saja</option>
                    <option value="Makanan / BBQ">Makanan / Bahan BBQ (jagung, sosis, ayam, dll)</option>
                    <option value="Minuman">Minuman (es teh, kopi, sirup, air mineral)</option>
                    <option value="Cemilan">Cemilan / Buah / Kue</option>
                    <option value="Alat / Perlengkapan">Alat / Perlengkapan (tikar, panggangan, arang, kipas)</option>
                  </select>
                </div>

                {potluckCategory !== 'Cukup Hadir' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Detail Bawaan
                    </label>
                    <input
                      type="text"
                      placeholder="Contoh: Jagung manis 15 bh, tikar besar 1 buah"
                      value={potluckItem}
                      onChange={(e) => setPotluckItem(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-amber-200 bg-white text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Catatan Tambahan (Opsional)
            </label>
            <input
              type="text"
              placeholder={
                status === 'Liburan / Mudik'
                  ? 'Contoh: Mudik tanggal 28 Des, semoga acaranya lancar!'
                  : 'Contoh: Datang agak malam sekitar jam 21.00 WIB'
              }
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-md transition-all"
            >
              {itemToEdit ? 'Simpan Perubahan' : 'Simpan Konfirmasi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== 2. DONOR / PATUNGAN MODAL ====================
interface DonorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (donor: NewYearDonor) => void;
  itemToEdit?: NewYearDonor | null;
}

export const NewYearDonorModal: React.FC<DonorModalProps> = ({
  isOpen,
  onClose,
  onSave,
  itemToEdit,
}) => {
  const [name, setName] = useState('');
  const [blockHouse, setBlockHouse] = useState('');
  const [type, setType] = useState<NewYearDonorType>('Uang');
  const [amount, setAmount] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<NewYearDonor['paymentMethod']>(
    'Transfer Bank Mandiri'
  );
  const [date, setDate] = useState(todayIndonesian());
  const [notes, setNotes] = useState('');
  const [proofImageUrl, setProofImageUrl] = useState('');
  const [isUploadingProof, setIsUploadingProof] = useState(false);
  const [proofError, setProofError] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (itemToEdit) {
        setName(itemToEdit.name);
        setBlockHouse(itemToEdit.blockHouse);
        setType(itemToEdit.type);
        setAmount(itemToEdit.amount > 0 ? String(itemToEdit.amount) : '');
        setItemDescription(itemToEdit.itemDescription || '');
        setPaymentMethod(itemToEdit.paymentMethod);
        setDate(itemToEdit.date);
        setNotes(itemToEdit.notes || '');
        setProofImageUrl(itemToEdit.proofImageUrl || '');
      } else {
        setName('');
        setBlockHouse('');
        setType('Uang');
        setAmount('');
        setItemDescription('');
        setPaymentMethod('Transfer Bank Mandiri');
        setDate(todayIndonesian());
        setNotes('');
        setProofImageUrl('');
      }
      setProofError('');
      setIsUploadingProof(false);
      setCopied(false);
    }
  }, [isOpen, itemToEdit]);

  if (!isOpen) return null;

  const handleCopyRek = async () => {
    const ok = await copyTextToClipboard(NEW_YEAR_EVENT_INFO.accountNumber);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleProofFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setProofError('Mohon pilih file gambar (JPG/PNG/WebP).');
      return;
    }
    setProofError('');
    setIsUploadingProof(true);
    try {
      const compressed = await compressImageFile(file, 720, 0.62);
      setProofImageUrl(compressed);
    } catch {
      setProofError('Gagal memproses gambar. Coba pilih foto lain.');
    } finally {
      setIsUploadingProof(false);
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const numericAmount = type === 'Uang' ? Number(amount.replace(/\D/g, '')) || 0 : 0;
    if (type === 'Uang' && numericAmount <= 0) return;
    if (type === 'Barang / Konsumsi' && !itemDescription.trim()) return;

    onSave({
      id: itemToEdit?.id || `ny-don-${Date.now()}`,
      name: name.trim(),
      blockHouse: blockHouse.trim().toUpperCase() || '-',
      type,
      amount: numericAmount,
      itemDescription: type === 'Barang / Konsumsi' ? itemDescription.trim() : '',
      paymentMethod: type === 'Barang / Konsumsi' ? 'Barang Langsung' : paymentMethod,
      date: date.trim() || todayIndonesian(),
      notes: notes.trim(),
      proofImageUrl: proofImageUrl || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">
                {itemToEdit ? 'Edit Data Donatur' : 'Catat Patungan / Donasi'}
              </h3>
              <p className="text-[11px] text-slate-300">Nominal sukarela — berapapun sangat berarti</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div className="p-3 bg-slate-900 text-white rounded-2xl flex items-center justify-between gap-2">
            <div className="text-[11px] leading-snug">
              <div className="text-amber-400 font-bold">
                {NEW_YEAR_EVENT_INFO.bankName} — a.n. {NEW_YEAR_EVENT_INFO.accountHolder}
              </div>
              <div className="font-mono text-sm font-extrabold tracking-wider">
                {NEW_YEAR_EVENT_INFO.accountNumber}
              </div>
              <div className="text-slate-400">Atau antar tunai ke {NEW_YEAR_EVENT_INFO.cashDropLocation}</div>
            </div>
            <button
              type="button"
              onClick={handleCopyRek}
              className="px-3 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] flex items-center gap-1 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Tersalin' : 'Salin'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Nama Donatur / Keluarga *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: Bpk. Andi / Hamba Allah"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Blok / Rumah</label>
              <input
                type="text"
                placeholder="Contoh: D3"
                value={blockHouse}
                onChange={(e) => setBlockHouse(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm uppercase focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Jenis Partisipasi</label>
            <div className="grid grid-cols-2 gap-2">
              {(['Uang', 'Barang / Konsumsi'] as NewYearDonorType[]).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    setType(opt);
                    if (opt === 'Barang / Konsumsi') setPaymentMethod('Barang Langsung');
                    else if (paymentMethod === 'Barang Langsung')
                      setPaymentMethod('Transfer Bank Mandiri');
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                    type === opt
                      ? 'bg-slate-900 text-amber-400 border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {type === 'Uang' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nominal (Rp) *
                </label>
                <input
                  type="number"
                  required
                  min={1000}
                  step={1000}
                  placeholder="Contoh: 50000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Metode</label>
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(e.target.value as NewYearDonor['paymentMethod'])
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
                >
                  <option value="Transfer Bank Mandiri">Transfer Bank Mandiri</option>
                  <option value="Tunai (Antar ke D3)">Tunai (Antar ke D3)</option>
                </select>
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Rincian Barang / Konsumsi *
              </label>
              <input
                type="text"
                required
                placeholder="Contoh: 2 dus air mineral & 1 pack arang"
                value={itemDescription}
                onChange={(e) => setItemDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal</label>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                placeholder="Contoh: Titip via istri"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
          </div>

          {/* Bukti Transfer / Serah Terima (Opsional) */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              {type === 'Uang'
                ? 'Unggah Bukti Transfer / Struk (Opsional)'
                : 'Foto Barang / Serah Terima (Opsional)'}
            </label>

            {proofImageUrl ? (
              <div className="relative rounded-2xl border border-emerald-200 bg-emerald-50/50 p-2 flex items-center gap-3">
                <img
                  src={proofImageUrl}
                  alt="Preview bukti"
                  className="w-16 h-16 rounded-xl object-cover border border-white shadow-sm shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                    Foto bukti siap disimpan
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    Otomatis dikompres agar ringan di server.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setProofImageUrl('')}
                  className="p-2 rounded-xl text-rose-600 hover:bg-rose-100 transition-colors shrink-0"
                  title="Hapus foto bukti"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 hover:bg-amber-50/50 hover:border-amber-400 cursor-pointer transition-all text-center">
                <Upload className="w-5 h-5 text-slate-500" />
                <span className="text-xs font-bold text-slate-700">
                  {isUploadingProof
                    ? 'Memproses foto...'
                    : 'Klik untuk pilih foto bukti transfer'}
                </span>
                <span className="text-[10px] text-slate-500">
                  Format JPG / PNG / WebP • Otomatis diperkecil
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProofFileChange}
                  disabled={isUploadingProof}
                  className="hidden"
                />
              </label>
            )}

            {proofError && <p className="text-xs text-rose-600 font-semibold">{proofError}</p>}
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isUploadingProof}
              className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-60 shadow-md transition-all"
            >
              {itemToEdit ? 'Simpan Perubahan' : 'Simpan Donasi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== 3. EXPENSE / BELANJA MODAL ====================
interface ExpenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (expense: NewYearExpense) => void;
  itemToEdit?: NewYearExpense | null;
}

export const NewYearExpenseModal: React.FC<ExpenseModalProps> = ({
  isOpen,
  onClose,
  onSave,
  itemToEdit,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<NewYearExpenseCategory>('Bahan Bakar-Bakar & Makanan');
  const [amount, setAmount] = useState('');
  const [shoppingDay, setShoppingDay] = useState<NewYearShoppingDay>('30 Desember 2026');
  const [date, setDate] = useState('30 Desember 2026');
  const [pic, setPic] = useState('');
  const [receiptNote, setReceiptNote] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (itemToEdit) {
        setTitle(itemToEdit.title);
        setCategory(itemToEdit.category);
        setAmount(String(itemToEdit.amount));
        setShoppingDay(itemToEdit.shoppingDay);
        setDate(itemToEdit.date);
        setPic(itemToEdit.pic);
        setReceiptNote(itemToEdit.receiptNote || '');
      } else {
        setTitle('');
        setCategory('Bahan Bakar-Bakar & Makanan');
        setAmount('');
        setShoppingDay('30 Desember 2026');
        setDate('30 Desember 2026');
        setPic('Akhmad Khudri (D3)');
        setReceiptNote('');
      }
    }
  }, [isOpen, itemToEdit]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount.replace(/\D/g, '')) || 0;
    if (!title.trim() || numericAmount <= 0) return;
    onSave({
      id: itemToEdit?.id || `ny-exp-${Date.now()}`,
      title: title.trim(),
      category,
      amount: numericAmount,
      shoppingDay,
      date: date.trim() || shoppingDay,
      pic: pic.trim() || 'Koordinator',
      receiptNote: receiptNote.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center">
              <Receipt className="w-5 h-5 text-rose-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">
                {itemToEdit ? 'Edit Pengeluaran Belanja' : 'Catat Pengeluaran Belanja'}
              </h3>
              <p className="text-[11px] text-slate-300">Rencana belanja: 30 & 31 Desember 2026</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Nama Belanjaan *</label>
            <input
              type="text"
              required
              placeholder="Contoh: Jagung manis 5 kg & sosis ayam 3 pack"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NewYearExpenseCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              >
                <option value="Bahan Bakar-Bakar & Makanan">Bahan Bakar-Bakar & Makanan</option>
                <option value="Bumbu & Minuman">Bumbu & Minuman</option>
                <option value="Perlengkapan Makan & Arang">Perlengkapan Makan & Arang</option>
                <option value="Penerangan & Dekorasi">Penerangan & Dekorasi</option>
                <option value="Kebersihan & Kantong Sampah">Kebersihan & Kantong Sampah</option>
                <option value="Lain-lain">Lain-lain</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Nominal (Rp) *</label>
              <input
                type="number"
                required
                min={1000}
                step={500}
                placeholder="Contoh: 150000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-bold focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Gelombang Belanja</label>
              <select
                value={shoppingDay}
                onChange={(e) => {
                  const val = e.target.value as NewYearShoppingDay;
                  setShoppingDay(val);
                  if (val !== 'Lainnya') setDate(val);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              >
                <option value="30 Desember 2026">30 Desember 2026 (Tahap 1)</option>
                <option value="31 Desember 2026">31 Desember 2026 (Tahap 2)</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">PIC / Pembeli</label>
              <input
                type="text"
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal Belanja</label>
              <input
                type="text"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Keterangan / Toko (Opsional)
              </label>
              <input
                type="text"
                placeholder="Contoh: Pasar / Minimarket, nota ada"
                value={receiptNote}
                onChange={(e) => setReceiptNote(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-700 shadow-md transition-all"
            >
              {itemToEdit ? 'Simpan Perubahan' : 'Simpan Pengeluaran'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== 4. SCHEDULE MODAL ====================
interface ScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: NewYearScheduleItem) => void;
  itemToEdit?: NewYearScheduleItem | null;
}

export const NewYearScheduleModal: React.FC<ScheduleModalProps> = ({
  isOpen,
  onClose,
  onSave,
  itemToEdit,
}) => {
  const [phase, setPhase] = useState<NewYearSchedulePhase>('Malam Kumpul');
  const [dateLabel, setDateLabel] = useState('31 Desember 2026');
  const [time, setTime] = useState('20.00 WIB');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [pic, setPic] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (itemToEdit) {
        setPhase(itemToEdit.phase);
        setDateLabel(itemToEdit.dateLabel);
        setTime(itemToEdit.time);
        setTitle(itemToEdit.title);
        setDescription(itemToEdit.description);
        setPic(itemToEdit.pic || '');
      } else {
        setPhase('Malam Kumpul');
        setDateLabel('31 Desember 2026');
        setTime('20.00 WIB');
        setTitle('');
        setDescription('');
        setPic('');
      }
    }
  }, [isOpen, itemToEdit]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      id: itemToEdit?.id || `ny-sch-${Date.now()}`,
      phase,
      dateLabel: dateLabel.trim() || '31 Desember 2026',
      time: time.trim() || 'Fleksibel',
      title: title.trim(),
      description: description.trim(),
      pic: pic.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm">
      <div
        className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between border-b border-amber-500/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-400/40 flex items-center justify-center">
              <CalendarClock className="w-5 h-5 text-indigo-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">
                {itemToEdit ? 'Edit Agenda Tahun Baru' : 'Tambah Agenda / Persiapan'}
              </h3>
              <p className="text-[11px] text-slate-300">Jadwal santai & fleksibel</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-full hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Tahap</label>
            <select
              value={phase}
              onChange={(e) => setPhase(e.target.value as NewYearSchedulePhase)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
            >
              <option value="Persiapan & Belanja">Persiapan & Belanja</option>
              <option value="Malam Kumpul">Malam Kumpul</option>
              <option value="Pergantian Tahun">Pergantian Tahun</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Tanggal</label>
              <input
                type="text"
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Jam</label>
              <input
                type="text"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Judul Agenda *</label>
            <input
              type="text"
              required
              placeholder="Contoh: Siapkan kabel lampu taman"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Keterangan</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Penjelasan singkat..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">PIC (Opsional)</label>
            <input
              type="text"
              placeholder="Contoh: Warga sukarela"
              value={pic}
              onChange={(e) => setPic(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-amber-500 focus:ring-2 focus:ring-amber-200 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-extrabold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-md transition-all"
            >
              {itemToEdit ? 'Simpan Perubahan' : 'Tambah Agenda'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
