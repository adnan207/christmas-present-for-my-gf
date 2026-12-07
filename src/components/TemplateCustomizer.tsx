import { useEffect, useState } from 'react';
import { Dialog } from '@base-ui/react/dialog';
import { toast } from 'sonner';
import { buildShareUrl } from '../lib/template-codec';
import type { ChristmasTemplateConfig, PhotoMemory, TreeState } from '../types/christmas';
import { Button } from './ui/button';

interface TemplateCustomizerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  config: ChristmasTemplateConfig;
  tree: TreeState;
  onApplyConfig: (next: ChristmasTemplateConfig) => void;
  onResetAll: () => void;
}

export function TemplateCustomizer({
  open,
  onOpenChange,
  config,
  tree,
  onApplyConfig,
  onResetAll,
}: TemplateCustomizerProps) {
  const [recipientName, setRecipientName] = useState(config.recipientName);
  const [senderName, setSenderName] = useState(config.senderName);
  const [occasionLabel, setOccasionLabel] = useState(config.occasionLabel);
  const [letterHeading, setLetterHeading] = useState(config.letterHeading);
  const [letterBody, setLetterBody] = useState(config.letterParagraphs.join('\n\n'));
  const [closingLine, setClosingLine] = useState(config.closingLine);
  const [photos, setPhotos] = useState<PhotoMemory[]>(config.photos);

  useEffect(() => {
    if (!open) return;
    setRecipientName(config.recipientName);
    setSenderName(config.senderName);
    setOccasionLabel(config.occasionLabel);
    setLetterHeading(config.letterHeading);
    setLetterBody(config.letterParagraphs.join('\n\n'));
    setClosingLine(config.closingLine);
    setPhotos(config.photos);
  }, [open, config]);

  const buildDraftConfig = (): ChristmasTemplateConfig => {
    const paragraphs = letterBody
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    return {
      ...config,
      recipientName: recipientName.trim() || config.recipientName,
      senderName: senderName.trim() || '[NAMA KAMU]',
      occasionLabel: occasionLabel.trim() || '25 Desember',
      letterHeading: letterHeading.trim() || `Merry Christmas, ${recipientName.trim() || 'you'}.`,
      letterParagraphs: paragraphs.length > 0 ? paragraphs : config.letterParagraphs,
      closingLine: closingLine.trim() || config.closingLine,
      photos,
    };
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const next = buildDraftConfig();
    onApplyConfig(next);
    onOpenChange(false);
    toast.success('Perubahan kartu dan template diterapkan');
  };

  const handleCopyShareLink = async () => {
    const next = buildDraftConfig();
    onApplyConfig(next);
    const shareUrl = buildShareUrl(next, tree);
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Link ucapan berhasil disalin');
    } catch {
      toast('Link siap disalin dari address bar');
      window.history.replaceState(null, '', shareUrl);
    }
  };

  const handleCopyJsonConfig = async () => {
    const next = { ...buildDraftConfig(), defaultTree: tree };
    const snippet = `import type { ChristmasTemplateConfig } from '../types/christmas';\n\nexport const christmasConfig: ChristmasTemplateConfig = ${JSON.stringify(next, null, 2)};\n`;
    try {
      await navigator.clipboard.writeText(snippet);
      toast.success('Kode christmas.config.ts disalin');
    } catch {
      toast.error('Clipboard tidak tersedia di browser ini');
    }
  };

  const handleLocalPhotoPick = (photoId: string, file: File | undefined) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPhotos((prev) =>
      prev.map((item) => (item.id === photoId ? { ...item, src: objectUrl } : item)),
    );
  };

  const scrollFieldIntoView = (e: React.FocusEvent<HTMLElement>) => {
    e.currentTarget.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs" />
        <Dialog.Popup
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[88dvh] w-full flex-col rounded-t-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
            <div>
              <Dialog.Title className="font-display text-lg font-semibold text-[var(--ink)]">
                Ubah Ucapan & Template
              </Dialog.Title>
              <p className="text-xs text-[var(--ink-muted)]">
                Personalisasi untuk pacarmu atau salin sebagai template baru
              </p>
            </div>
            <Dialog.Close className="pressable inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)] px-3 text-sm font-medium text-[var(--ink)] cursor-pointer">
              Tutup
            </Dialog.Close>
          </div>

          <form
            onSubmit={handleSave}
            className="flex-1 space-y-4 overflow-y-auto px-5 py-4 pb-safe"
            style={{ overscrollBehavior: 'contain' }}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--ink)]">Nama Penerima</span>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  onFocus={scrollFieldIntoView}
                  placeholder="Nama penerima"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-base text-[var(--ink)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--ink)]">Nama Pengirim</span>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  onFocus={scrollFieldIntoView}
                  placeholder="[NAMA KAMU]"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-base text-[var(--ink)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--ink)]">Label Tanggal</span>
                <input
                  type="text"
                  value={occasionLabel}
                  onChange={(e) => setOccasionLabel(e.target.value)}
                  onFocus={scrollFieldIntoView}
                  placeholder="25 Desember"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-base text-[var(--ink)]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[var(--ink)]">Kalimat Penutup</span>
                <input
                  type="text"
                  value={closingLine}
                  onChange={(e) => setClosingLine(e.target.value)}
                  onFocus={scrollFieldIntoView}
                  placeholder="With all my love,"
                  className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-base text-[var(--ink)]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--ink)]">Judul Kartu Surat</span>
              <input
                type="text"
                value={letterHeading}
                onChange={(e) => setLetterHeading(e.target.value)}
                onFocus={scrollFieldIntoView}
                placeholder="Merry Christmas..."
                className="min-h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2 text-base text-[var(--ink)]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-[var(--ink)]">
                Isi Surat (pisahkan paragraf dengan baris kosong)
              </span>
              <textarea
                rows={4}
                value={letterBody}
                onChange={(e) => setLetterBody(e.target.value)}
                onFocus={scrollFieldIntoView}
                placeholder="Tulis pesan Natalmu di sini..."
                className="w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-2.5 text-base leading-relaxed text-[var(--ink)]"
              />
            </label>

            {/* Photo slots */}
            <div className="space-y-2.5 border-t border-[var(--border)] pt-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Slot Foto Kenangan
              </p>
              {photos.map((photo, idx) => (
                <div
                  key={photo.id}
                  className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--ink)]">
                      Foto #{idx + 1}
                    </span>
                    <label className="pressable inline-flex min-h-10 cursor-pointer items-center rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)]">
                      Pilih File
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => handleLocalPhotoPick(photo.id, e.target.files?.[0])}
                      />
                    </label>
                  </div>
                  <input
                    type="url"
                    value={photo.src.startsWith('blob:') ? '' : photo.src}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPhotos((prev) =>
                        prev.map((p) => (p.id === photo.id ? { ...p, src: val } : p)),
                      );
                    }}
                    onFocus={scrollFieldIntoView}
                    placeholder="Atau tempel URL foto (https://...)"
                    className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--ink)]"
                  />
                  <input
                    type="text"
                    value={photo.caption}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPhotos((prev) =>
                        prev.map((p) => (p.id === photo.id ? { ...p, caption: val } : p)),
                      );
                    }}
                    onFocus={scrollFieldIntoView}
                    placeholder="Keterangan foto"
                    className="min-h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--ink)]"
                  />
                </div>
              ))}
              <p className="text-xs text-[var(--ink-muted)]">
                Catatan: foto dari galeri lokal tampil langsung di perangkat ini. Untuk link shareable lintas perangkat, simpan foto di folder public/ atau gunakan URL gambar.
              </p>
            </div>

            {/* Actions */}
            <div className="space-y-2.5 border-t border-[var(--border)] pt-4">
              <Button type="submit" variant="primary" size="lg" className="w-full">
                Simpan Perubahan
              </Button>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Button type="button" variant="spruce" size="md" onClick={handleCopyShareLink}>
                  Salin Link Ucapan
                </Button>
                <Button type="button" variant="outline" size="md" onClick={handleCopyJsonConfig}>
                  Salin Config TS
                </Button>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={() => {
                  onResetAll();
                  onOpenChange(false);
                  toast('Semua pengaturan dikembalikan ke default');
                }}
                className="w-full"
              >
                Reset ke Template Awal
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
