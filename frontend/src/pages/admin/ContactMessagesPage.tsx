import { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { api } from '@/services';
import { useDocumentTitle } from '@/hooks';
import { AdminPageHeader } from '@/components/admin/AdminThemePrimitives';
import {
  Mail,
  Send,
  RefreshCw,
  CheckCircle2,
  Archive,
  Clock,
  Eye,
  Loader2,
  Inbox,
  Trash2,
  CheckCheck,
  Search,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  status: 'new' | 'read' | 'replied' | 'archived' | string;
  reply?: string | null;
  replied_at?: string | null;
  replier?: { id: number; nama_lengkap: string } | null;
  created_at: string;
}

const STATUS_BADGES: Record<string, { label: string; cls: string }> = {
  new: {
    label: 'Baru',
    cls: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/40 dark:text-amber-300 dark:border-amber-800/40',
  },
  read: {
    label: 'Dibaca',
    cls: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/40 dark:text-blue-300 dark:border-blue-800/40',
  },
  replied: {
    label: 'Dibalas',
    cls: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-300 dark:border-emerald-800/40',
  },
  archived: {
    label: 'Arsip',
    cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
};

export function ContactMessagesPage() {
  useDocumentTitle('Pesan Publik | Admin BENTANG');
  const [searchParams, setSearchParams] = useSearchParams();

  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [reply, setReply] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const notifyTopbar = () => {
    window.dispatchEvent(new Event('bentang-notifications-updated'));
  };

  const loadMessages = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get<{ data: { data: ContactMessage[] } }>('/admin/contacts', {
        params: { per_page: 100 },
      });
      const list = response?.data?.data ?? [];
      setMessages(Array.isArray(list) ? list : []);
    } catch {
      toast.error('Gagal memuat daftar pesan publik.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    const idParam = searchParams.get('id');
    if (!idParam || messages.length === 0) return;
    const found = messages.find((m) => String(m.id) === idParam);
    if (found && selected?.id !== found.id) {
      handleSelectMessage(found);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, messages]);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.subject || '').toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, statusFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: messages.length,
      new: messages.filter((m) => m.status === 'new').length,
      read: messages.filter((m) => m.status === 'read').length,
      replied: messages.filter((m) => m.status === 'replied').length,
      archived: messages.filter((m) => m.status === 'archived').length,
    }),
    [messages]
  );

  const handleSelectMessage = async (item: ContactMessage) => {
    setSelected(item);
    setReply(item.reply ?? '');
    if (item.status === 'new') {
      try {
        const res = await api.put<{ data: ContactMessage }>(`/admin/contacts/${item.id}`, { status: 'read' });
        const updated = res.data ?? { ...item, status: 'read' };
        setMessages((prev) => prev.map((m) => (m.id === item.id ? updated : m)));
        setSelected(updated);
        notifyTopbar();
      } catch {
        // Non-blocking
      }
    }
  };

  const handleMarkAllRead = async () => {
    if (counts.new === 0) return;
    setSaving(true);
    try {
      const res = await api.post<{ message?: string }>('/admin/contacts/mark-all-read');
      toast.success(res.message || 'Semua pesan ditandai sudah dibaca.');
      await loadMessages();
      notifyTopbar();
    } catch {
      toast.error('Gagal menandai semua pesan.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveReply = async () => {
    if (!selected || !reply.trim()) {
      toast.error('Isi balasan terlebih dahulu.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.put<{ data: ContactMessage; message?: string }>(`/admin/contacts/${selected.id}`, {
        reply: reply.trim(),
      });
      const updated = res.data ?? { ...selected, reply: reply.trim(), status: 'replied' };
      setMessages((prev) => prev.map((m) => (m.id === selected.id ? updated : m)));
      setSelected(updated);
      toast.success(res.message || 'Balasan berhasil disimpan dan dikirim ke email pengirim.');
      notifyTopbar();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Gagal menyimpan balasan.');
    } finally {
      setSaving(false);
    }
  };

  const handleArchive = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      const nextStatus = selected.status === 'archived' ? 'read' : 'archived';
      const res = await api.put<{ data: ContactMessage }>(`/admin/contacts/${selected.id}`, {
        status: nextStatus,
      });
      const updated = res.data ?? { ...selected, status: nextStatus };
      setMessages((prev) => prev.map((m) => (m.id === selected.id ? updated : m)));
      setSelected(updated);
      toast.success(nextStatus === 'archived' ? 'Pesan diarsipkan.' : 'Pesan dipulihkan dari arsip.');
      notifyTopbar();
    } catch {
      toast.error('Gagal memperbarui status pesan.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    if (!window.confirm(`Hapus pesan dari "${selected.name}" secara permanen?`)) return;
    setSaving(true);
    try {
      await api.delete(`/admin/contacts/${selected.id}`);
      setMessages((prev) => prev.filter((m) => m.id !== selected.id));
      setSelected(null);
      setReply('');
      toast.success('Pesan publik berhasil dihapus.');
      notifyTopbar();
    } catch {
      toast.error('Gagal menghapus pesan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        badge="Layanan Masyarakat"
        syncBadge={`${counts.new} Pesan Baru`}
        title="Pesan"
        highlight="Publik"
        description="Kotak masuk pesan dari halaman Beranda — baca, balas ke email pengirim, arsipkan, atau hapus."
        actions={
          <>
            {counts.new > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition-colors disabled:opacity-50"
              >
                <CheckCheck size={14} /> Tandai Semua Dibaca
              </button>
            )}
            <button
              type="button"
              onClick={loadMessages}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C98E10] hover:bg-[#b57f0d] text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-60"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              Segarkan Inbox
            </button>
          </>
        }
      />

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: 'all', label: 'Semua' },
            { key: 'new', label: 'Baru' },
            { key: 'read', label: 'Dibaca' },
            { key: 'replied', label: 'Dibalas' },
            { key: 'archived', label: 'Diarsipkan' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setStatusFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                statusFilter === tab.key
                  ? 'bg-[#103B83] text-white dark:bg-amber-400 dark:text-[#0A2246]'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {tab.label} ({counts[tab.key as keyof typeof counts]})
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari pengirim, email, atau subjek..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#103B83]/40"
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-2.5 max-h-[68vh] overflow-y-auto pr-1">
          {loading ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center text-slate-400">
              <Loader2 size={24} className="animate-spin mx-auto text-[#C98E10] mb-2" />
              <p className="text-xs font-semibold">Memuat pesan publik...</p>
            </div>
          ) : filteredMessages.length === 0 ? (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-10 text-center">
              <Inbox size={30} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
              <p className="text-sm font-bold text-slate-600 dark:text-slate-300">Tidak ada pesan</p>
              <p className="text-xs text-slate-400 mt-1">
                Kotak masuk pada filter ini masih kosong. Pesan dari tombol &ldquo;Hubungi Kami&rdquo; di Beranda akan otomatis tampil di sini.
              </p>
            </div>
          ) : (
            filteredMessages.map((item) => {
              const badge = STATUS_BADGES[item.status] ?? STATUS_BADGES.read!;
              const isSelected = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectMessage(item)}
                  className={`w-full rounded-2xl p-4 text-left border transition-all ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-[#0F2040] border-[#103B83] dark:border-amber-400/60 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-[#103B83]/40 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <span className="font-bold text-sm text-slate-900 dark:text-white truncate">{item.name}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.email}</p>
                  {item.subject && (
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 mt-1.5 truncate">
                      {item.subject}
                    </p>
                  )}
                  <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">{item.message}</p>
                  <div className="mt-2.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                    <Clock size={11} />
                    {new Date(item.created_at).toLocaleString('id-ID')}
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
          {selected ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-[#103B83] dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Mail size={18} />
                  </div>
                  <div>
                    <h2 className="font-bold text-base text-slate-900 dark:text-white">
                      {selected.subject || 'Pertanyaan Publik'}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {selected.name} · {selected.email}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Diterima {new Date(selected.created_at).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleArchive}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Archive size={13} />
                    {selected.status === 'archived' ? 'Pulihkan' : 'Arsipkan'}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleDelete}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/40 transition-colors"
                  >
                    <Trash2 size={13} /> Hapus
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 p-4">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Isi Pesan</p>
                <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {selected.message}
                </p>
              </div>

              {selected.replied_at && (
                <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                  <CheckCircle2 size={14} />
                  Dibalas pada {new Date(selected.replied_at).toLocaleString('id-ID')}
                  {selected.replier?.nama_lengkap ? ` oleh ${selected.replier.nama_lengkap}` : ''}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Balasan Administrator (Otomatis Dikirim ke Email Pengirim)
                </label>
                <textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  rows={5}
                  placeholder="Tulis balasan resmi untuk pengunjung..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-800 dark:text-white p-3.5 focus:outline-none focus:ring-2 focus:ring-[#103B83]/40"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={saving || !reply.trim()}
                    onClick={handleSaveReply}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#103B83] hover:bg-[#0B2C66] dark:bg-amber-400 dark:hover:bg-amber-300 dark:text-[#0A2246] px-5 py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-50"
                  >
                    {saving ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                    {saving ? 'Mengirim...' : 'Simpan & Kirim Balasan'}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center text-slate-400">
              <Eye size={30} className="mb-2 opacity-50" />
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                Pilih salah satu pesan di sebelah kiri untuk membaca, membalas, atau mengarsipkan.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
