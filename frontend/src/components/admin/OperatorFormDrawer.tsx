import { useEffect, useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Drawer, Button } from '@/components/ui';
import { api } from '@/services';
import toast from 'react-hot-toast';
import { Loader2, Copy, Check, Eye, EyeOff } from 'lucide-react';

const operatorSchema = z.object({
  nama_lengkap: z.string().min(3, 'Nama lengkap minimal 3 karakter').max(255, 'Maksimal 255 karakter'),
  username: z.string().min(4, 'Username minimal 4 karakter').max(255, 'Maksimal 255 karakter'),
  email: z.string().email('Format email tidak valid'),
  nomor_hp: z.string().optional(),
  kabupaten_ids: z.array(z.string()).min(1, 'Pilih minimal 1 kabupaten/kota'),
});

type OperatorFormData = z.infer<typeof operatorSchema>;

interface Kabupaten {
  id: string;
  kode: string;
  nama: string;
}

export interface OperatorData {
  id: string;
  nama_lengkap: string;
  username: string;
  kode_user: string;
  email: string;
  nomor_hp?: string;
  operator_scopes?: Array<{ kabupaten_id: string }>;
}

interface OperatorFormDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'create' | 'edit';
  operatorData?: OperatorData | null;
  onSuccess: () => void;
}

export function OperatorFormDrawer({ isOpen, onClose, mode, operatorData, onSuccess }: OperatorFormDrawerProps) {
  const [kabupatens, setKabupatens] = useState<Kabupaten[]>([]);
  const [loadingKabupatens, setLoadingKabupatens] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<OperatorFormData>({
    resolver: zodResolver(operatorSchema),
    defaultValues: {
      nama_lengkap: '',
      username: '',
      email: '',
      nomor_hp: '',
      kabupaten_ids: [],
    },
  });

  useEffect(() => {
    if (isOpen) {
      fetchKabupatens();
      if (mode === 'edit' && operatorData) {
        reset({
          nama_lengkap: operatorData.nama_lengkap,
          username: operatorData.username,
          email: operatorData.email,
          nomor_hp: operatorData.nomor_hp || '',
          kabupaten_ids: operatorData.operator_scopes?.map((s) => s.kabupaten_id) || [],
        });
      } else {
        reset({
          nama_lengkap: '',
          username: '',
          email: '',
          nomor_hp: '',
          kabupaten_ids: [],
        });
      }
      setTempPassword(null);
    }
  }, [isOpen, mode, operatorData, reset]);

  const fetchKabupatens = async () => {
    try {
      setLoadingKabupatens(true);
      const res = await api.get<{ data: { items: Kabupaten[] } }>('/master/kabupaten', {
        params: { per_page: 100 },
      });
      if (res.data && res.data.items) {
          setKabupatens(res.data.items);
      } else if (Array.isArray(res.data)) {
          setKabupatens(res.data as any);
      }
    } catch (err) {
      console.error('Failed to fetch kabupatens:', err);
      toast.error('Gagal memuat daftar kabupaten.');
    } finally {
      setLoadingKabupatens(false);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success('Disalin ke clipboard');
    } catch (err) {
      console.error('Failed to copy to clipboard:', err);
      toast.error('Gagal menyalin');
    }
  };

  const onSubmit = async (data: any) => {
    try {
      setIsSubmitting(true);
    if (mode === 'create') {
        const response = await api.post<{temporary_password?: string}>('/admin/operators', data);
        toast.success('Operator berhasil ditambahkan.');
        if (response.temporary_password) {
            setTempPassword(response.temporary_password);
        } else {
            onSuccess();
            onClose();
        }
      } else {
        await api.put(`/admin/operators/${operatorData?.id}`, data);
        toast.success('Data operator berhasil diperbarui.');
        onSuccess();
        onClose();
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Terjadi kesalahan.';
      toast.error(msg);
      if (err.response?.status === 422 && err.response?.data?.errors) {
         // Optionally set form errors here, but Zod covers most.
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseSuccess = () => {
    setTempPassword(null);
    onSuccess();
    onClose();
  };

  return (
    <Drawer 
      isOpen={isOpen} 
      onClose={isSubmitting ? () => {} : onClose} 
      position="right" 
      title={mode === 'create' ? 'Tambah Operator' : 'Edit Operator'}
      width="w-full sm:w-[450px]"
    >
      {tempPassword ? (
        <div className="p-6 space-y-6">
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-6 text-emerald-900">
            <h3 className="font-bold text-lg mb-2">Operator Berhasil Dibuat!</h3>
            <p className="text-sm mb-4">
              Akun operator telah berhasil dibuat. Silakan salin kata sandi sementara berikut dan berikan kepada operator yang bersangkutan.
            </p>
            <div className="bg-white border border-emerald-100 rounded-lg p-4 flex items-center justify-between mb-4 shadow-sm">
              <div className="font-mono text-lg font-semibold tracking-wider">
                {showPassword ? tempPassword : '••••••••••••'}
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-2 text-surface-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition"
                  aria-label={showPassword ? 'Sembunyikan' : 'Tampilkan'}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
                <button 
                  onClick={() => handleCopy(tempPassword)}
                  className="p-2 text-surface-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md transition"
                  aria-label="Salin"
                >
                  {copied ? <Check size={18} className="text-emerald-600" /> : <Copy size={18} />}
                </button>
              </div>
            </div>
            <p className="text-xs font-semibold text-emerald-800 bg-emerald-100/50 p-3 rounded-md">
              PERHATIAN: Kata sandi ini hanya ditampilkan satu kali ini saja. Pastikan Anda telah menyalinnya sebelum menutup panel ini. Operator akan diwajibkan untuk mengganti kata sandi saat pertama kali login.
            </p>
          </div>
          <div className="flex justify-end mt-8">
            <Button onClick={handleCloseSuccess}>Tutup & Selesai</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col h-full">
          <div className="flex-1 overflow-y-auto p-6 space-y-8">
            <section>
              <h3 className="text-sm font-bold text-surface-400 uppercase tracking-wider mb-4 border-b border-surface-200 dark:border-surface-800 pb-2">
                Informasi Akun
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Nama Lengkap <span className="text-error-500">*</span>
                  </label>
                  <input
                    {...register('nama_lengkap')}
                    type="text"
                    disabled={isSubmitting}
                    className="w-full h-10 px-3 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-surface-900 dark:text-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 transition-shadow"
                    placeholder="Masukkan nama lengkap"
                  />
                  {errors.nama_lengkap && <p className="mt-1 text-xs text-error-500">{errors.nama_lengkap.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Username <span className="text-error-500">*</span>
                  </label>
                  <input
                    {...register('username')}
                    type="text"
                    disabled={isSubmitting || mode === 'edit'}
                    className="w-full h-10 px-3 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-surface-900 dark:text-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 transition-shadow"
                    placeholder="Cth: operator_lamsel"
                  />
                  {mode === 'edit' && <p className="mt-1 text-xs text-surface-500">Username tidak dapat diubah setelah dibuat.</p>}
                  {errors.username && <p className="mt-1 text-xs text-error-500">{errors.username.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Email <span className="text-error-500">*</span>
                  </label>
                  <input
                    {...register('email')}
                    type="email"
                    disabled={isSubmitting}
                    className="w-full h-10 px-3 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-surface-900 dark:text-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 transition-shadow"
                    placeholder="email@contoh.com"
                  />
                  {errors.email && <p className="mt-1 text-xs text-error-500">{errors.email.message}</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                    Nomor Handphone
                  </label>
                  <input
                    {...register('nomor_hp')}
                    type="text"
                    disabled={isSubmitting}
                    className="w-full h-10 px-3 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-surface-900 dark:text-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 transition-shadow"
                    placeholder="Cth: 08123456789"
                  />
                  {errors.nomor_hp && <p className="mt-1 text-xs text-error-500">{errors.nomor_hp.message}</p>}
                </div>
              </div>
            </section>

            <section>
              <h3 className="text-sm font-bold text-surface-400 uppercase tracking-wider mb-4 border-b border-surface-200 dark:border-surface-800 pb-2">
                Cakupan Wilayah
              </h3>
              <p className="text-xs text-surface-500 dark:text-surface-400 mb-4">
                Pilih kabupaten/kota yang akan menjadi tanggung jawab operator ini. Operator hanya dapat melihat dan mengelola data pada wilayah yang dipilih.
              </p>
              
              <div>
                <label className="block text-sm font-medium text-surface-700 dark:text-surface-300 mb-1">
                  Kabupaten / Kota <span className="text-error-500">*</span>
                </label>
                {loadingKabupatens ? (
                  <div className="flex items-center gap-2 text-sm text-surface-500 py-2">
                    <Loader2 className="animate-spin" size={16} /> Memuat daftar kabupaten...
                  </div>
                ) : (
                  <Controller
                    control={control}
                    name="kabupaten_ids"
                    render={({ field }) => (
                      <select
                        multiple
                        disabled={isSubmitting}
                        className="w-full p-3 rounded-lg border border-surface-300 dark:border-surface-700 bg-white dark:bg-surface-900 text-surface-900 dark:text-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:opacity-60 custom-scrollbar-light min-h-[160px]"
                        value={field.value}
                        onChange={(e) => {
                          const options = Array.from(e.target.selectedOptions, (option) => option.value);
                          field.onChange(options);
                        }}
                      >
                        {kabupatens.map((kab) => (
                          <option key={kab.id} value={kab.id} className="py-1.5 px-2 hover:bg-surface-100 dark:hover:bg-surface-800 cursor-pointer rounded-md mb-1">
                            {kab.nama}
                          </option>
                        ))}
                      </select>
                    )}
                  />
                )}
                <p className="text-xs text-surface-500 mt-2">Tahan tombol Ctrl (Windows) atau Cmd (Mac) untuk memilih lebih dari satu wilayah.</p>
                {errors.kabupaten_ids && <p className="mt-1 text-xs text-error-500">{errors.kabupaten_ids.message}</p>}
              </div>
            </section>
          </div>

          <div className="flex-shrink-0 p-6 border-t border-surface-200 dark:border-surface-800 bg-surface-50 dark:bg-surface-900 flex justify-end gap-3">
            <Button 
              type="button" 
              variant="outline" 
              onClick={onClose} 
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button 
              type="submit" 
              isLoading={isSubmitting}
              className="bg-primary-600 hover:bg-primary-700 text-white"
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan Operator'}
            </Button>
          </div>
        </form>
      )}
    </Drawer>
  );
}
