import React, { useEffect, useMemo, useState } from 'react';
import { EvolutionPhoto } from '../types';
import { uploadEvolutionPhoto } from '../lib/db';
import {
  ArrowLeftRight,
  Camera,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X
} from 'lucide-react';

type PhotoType = EvolutionPhoto['photo_type'];

const PHOTO_TYPES: { key: PhotoType; label: string }[] = [
  { key: 'front', label: 'Frente' },
  { key: 'side', label: 'Lado' },
  { key: 'back', label: 'Costas' }
];

const todayStr = new Date().toISOString().split('T')[0];

const formatDate = (value: string) => {
  const datePart = (value || '').split('T')[0];
  const [y, m, d] = datePart.split('-');
  return y && m && d ? `${d}/${m}/${y}` : value;
};

const parseOptionalNumber = (value: string): number | undefined => {
  const n = parseFloat(value.replace(',', '.'));
  return Number.isFinite(n) ? n : undefined;
};

interface PhotosViewProps {
  photos: EvolutionPhoto[];
  profileId: string;
  onAddPhoto: (photo: Omit<EvolutionPhoto, 'id' | 'profile_id'>) => void;
  onDeletePhoto: (photoId: string) => void;
}

interface PhotoSlotProps {
  label: string;
  accentClass: string;
  photo: EvolutionPhoto | null;
  options: EvolutionPhoto[];
  onSelect: (id: string | null) => void;
  emptyText: string;
}

const PhotoSlot: React.FC<PhotoSlotProps> = ({ label, accentClass, photo, options, onSelect, emptyText }) => (
  <div className="p-3 rounded-2xl bg-dark-900 border border-slate-800 space-y-2">
    <div className="flex items-center justify-between gap-2">
      <span className={`text-xs font-bold ${accentClass}`}>{label}</span>
      {options.length > 1 && (
        <select
          value={photo?.id ?? ''}
          onChange={(e) => onSelect(e.target.value || null)}
          className="max-w-[65%] bg-dark-850 border border-slate-700 rounded-lg px-2 py-1 text-[11px] text-slate-300"
        >
          <option value="">Selecione...</option>
          {options.map((p) => (
            <option key={p.id} value={p.id}>
              {formatDate(p.taken_at)} • {p.weight_kg ? `${p.weight_kg} kg` : 'sem peso'}
            </option>
          ))}
        </select>
      )}
    </div>

    {photo && (
      <div className="flex justify-between text-[11px]">
        <span className={`font-bold ${accentClass}`}>{formatDate(photo.taken_at)}</span>
        <span className="text-slate-400">
          {photo.weight_kg ? `${photo.weight_kg} kg` : '—'}
          {photo.body_fat_pct ? ` • ${photo.body_fat_pct}%` : ''}
        </span>
      </div>
    )}

    <div className="aspect-[3/4] bg-dark-950 rounded-xl overflow-hidden relative">
      {photo?.photo_url ? (
        <img src={photo.photo_url} alt={label} className="w-full h-full object-cover" />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-slate-600 text-xs px-4 text-center">
          {emptyText}
        </div>
      )}
    </div>

    {photo?.notes && <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">{photo.notes}</p>}
  </div>
);

export const PhotosView: React.FC<PhotosViewProps> = ({ photos, profileId, onAddPhoto, onDeletePhoto }) => {
  const [photoType, setPhotoType] = useState<PhotoType>('front');
  const [beforeId, setBeforeId] = useState<string | null>(null);
  const [afterId, setAfterId] = useState<string | null>(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [source, setSource] = useState<'file' | 'url'>('file');
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [newType, setNewType] = useState<PhotoType>('front');
  const [newDate, setNewDate] = useState(todayStr);
  const [newWeight, setNewWeight] = useState('');
  const [newBodyFat, setNewBodyFat] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const countByType = useMemo(
    () => ({
      front: photos.filter((p) => p.photo_type === 'front').length,
      side: photos.filter((p) => p.photo_type === 'side').length,
      back: photos.filter((p) => p.photo_type === 'back').length
    }),
    [photos]
  );

  const chronological = useMemo(
    () =>
      photos
        .filter((p) => p.photo_type === photoType)
        .slice()
        .sort((a, b) => {
          const byDate = a.taken_at.localeCompare(b.taken_at);
          return byDate !== 0 ? byDate : a.id.localeCompare(b.id);
        }),
    [photos, photoType]
  );

  const galleryPhotos = useMemo(() => chronological.slice().reverse(), [chronological]);

  const idsKey = chronological.map((p) => p.id).join('|');

  useEffect(() => {
    setBeforeId((prev) => {
      if (prev && chronological.some((p) => p.id === prev)) return prev;
      return chronological.length > 1 ? chronological[0].id : null;
    });
    setAfterId((prev) => {
      if (prev && chronological.some((p) => p.id === prev)) return prev;
      return chronological[chronological.length - 1]?.id ?? null;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsKey]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const beforePhoto = chronological.find((p) => p.id === beforeId) ?? null;
  const afterPhoto = chronological.find((p) => p.id === afterId) ?? null;
  const canCompare = !!beforePhoto && !!afterPhoto && beforePhoto.id !== afterPhoto.id;

  const resetForm = () => {
    setFile(null);
    setNewUrl('');
    setNewType(photoType);
    setNewDate(todayStr);
    setNewWeight('');
    setNewBodyFat('');
    setNewNotes('');
    setSource('file');
    setError('');
    setSaving(false);
  };

  const openModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (saving) return;
    setIsModalOpen(false);
    setError('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!picked) return;
    if (!picked.type.startsWith('image/')) {
      setError('Selecione um arquivo de imagem.');
      return;
    }
    setFile(picked);
    setError('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (source === 'file' && !file) {
      setError('Escolha uma foto do dispositivo.');
      return;
    }
    if (source === 'url' && !newUrl.trim()) {
      setError('Informe a URL da imagem.');
      return;
    }

    setSaving(true);
    try {
      let finalUrl = newUrl.trim();
      if (source === 'file' && file) {
        finalUrl = await uploadEvolutionPhoto(file, profileId);
      }
      if (!finalUrl) throw new Error('Não foi possível processar a imagem.');

      onAddPhoto({
        photo_type: newType,
        photo_url: finalUrl,
        weight_kg: parseOptionalNumber(newWeight),
        body_fat_pct: parseOptionalNumber(newBodyFat),
        taken_at: newDate || todayStr,
        notes: newNotes.trim() || undefined
      });

      setPhotoType(newType);
      setIsModalOpen(false);
      resetForm();
    } catch (err: any) {
      setError(err?.message || 'Erro ao salvar a foto.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (photo: EvolutionPhoto) => {
    if (window.confirm('Excluir esta foto? Esta ação não pode ser desfeita.')) {
      onDeletePhoto(photo.id);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <Camera className="w-6 h-6 text-purple-400" />
            <span>Evolução Física & Fotos</span>
          </h2>
          <p className="text-xs text-slate-400">
            Envie fotos do dispositivo e compare lado a lado por data (Frente, Lado e Costas).
          </p>
        </div>

        <button
          onClick={openModal}
          className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center space-x-2 shadow-glow-violet transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Foto</span>
        </button>
      </div>

      {/* Selector: Frente / Lado / Costas */}
      <div className="flex items-center space-x-2">
        {PHOTO_TYPES.map(({ key, label }) => (
          <button
            key={key}
            onClick={() => setPhotoType(key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
              photoType === key
                ? 'bg-purple-600 text-white shadow-glow-violet'
                : 'bg-dark-850 hover:bg-dark-800 text-slate-400 border border-slate-800'
            }`}
          >
            <span>{label}</span>
            <span className={`text-[10px] font-black ${photoType === key ? 'text-white/80' : 'text-slate-500'}`}>
              {countByType[key]}
            </span>
          </button>
        ))}
      </div>

      {/* Comparação Antes vs Depois */}
      <div className="glass-card rounded-2xl p-6 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
            <ArrowLeftRight className="w-4 h-4 text-purple-400" />
            <span>Comparador Visual Antes / Depois</span>
          </h3>
          <span className={`text-xs font-semibold ${canCompare ? 'text-purple-400' : 'text-slate-500'}`}>
            {canCompare ? 'Comparação pronta' : 'Selecione duas fotos'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PhotoSlot
            label="Foto Inicial (Antes)"
            accentClass="text-blue-400"
            photo={beforePhoto}
            options={chronological}
            onSelect={setBeforeId}
            emptyText={chronological.length > 0 ? 'Adicione outra foto para comparar' : 'Nenhuma foto registrada'}
          />
          <PhotoSlot
            label="Foto Atual (Depois)"
            accentClass="text-emerald-400"
            photo={afterPhoto}
            options={chronological}
            onSelect={setAfterId}
            emptyText={chronological.length > 0 ? 'Escolha uma foto' : 'Nenhuma foto registrada'}
          />
        </div>
      </div>

      {/* Galeria de Fotos */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Fotos de {PHOTO_TYPES.find((t) => t.key === photoType)?.label}
          </h4>
          {galleryPhotos.length > 0 && (
            <span className="text-[11px] text-slate-500">{galleryPhotos.length} registrada(s)</span>
          )}
        </div>

        {galleryPhotos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-700 bg-dark-900/60 p-8 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-purple-500/10 border border-purple-500/30 flex items-center justify-center">
              <ImagePlus className="w-5 h-5 text-purple-400" />
            </div>
            <p className="text-sm text-slate-400">Nenhuma foto de {PHOTO_TYPES.find((t) => t.key === photoType)?.label.toLowerCase()} registrada ainda.</p>
            <button
              onClick={openModal}
              className="inline-flex items-center space-x-2 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar primeira foto</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {galleryPhotos.map((p) => {
              const isBefore = p.id === beforeId;
              const isAfter = p.id === afterId;
              return (
                <div key={p.id} className="glass-card p-2 rounded-xl space-y-1.5">
                  <div
                    className="aspect-[3/4] bg-dark-900 rounded-lg overflow-hidden relative cursor-pointer"
                    onClick={() => setAfterId(p.id)}
                  >
                    <img src={p.photo_url} alt="Evolução" className="w-full h-full object-cover" loading="lazy" />
                    {isBefore && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-blue-600 text-white text-[9px] font-bold">
                        Antes
                      </span>
                    )}
                    {isAfter && (
                      <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-emerald-600 text-white text-[9px] font-bold">
                        Depois
                      </span>
                    )}
                  </div>

                  <div className="flex justify-between text-[11px] text-slate-400 px-1">
                    <span>{formatDate(p.taken_at)}</span>
                    <span className="text-white font-bold">{p.weight_kg ? `${p.weight_kg}kg` : '—'}</span>
                  </div>
                  {p.body_fat_pct ? (
                    <div className="px-1 text-[10px] text-slate-500">{p.body_fat_pct}% de gordura</div>
                  ) : null}
                  {p.notes ? <p className="px-1 text-[10px] text-slate-500 line-clamp-1">{p.notes}</p> : null}

                  <div className="flex items-center gap-1 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setBeforeId(p.id)}
                      className="flex-1 py-1 rounded-lg bg-dark-800 hover:bg-blue-600/20 text-[10px] font-bold text-slate-300 hover:text-blue-300 transition-colors"
                    >
                      Antes
                    </button>
                    <button
                      type="button"
                      onClick={() => setAfterId(p.id)}
                      className="flex-1 py-1 rounded-lg bg-dark-800 hover:bg-emerald-600/20 text-[10px] font-bold text-slate-300 hover:text-emerald-300 transition-colors"
                    >
                      Depois
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="p-1.5 rounded-lg bg-dark-800 hover:bg-red-600/20 text-slate-400 hover:text-red-400 transition-colors"
                      aria-label="Excluir foto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Add Photo */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            role="dialog"
            aria-modal="true"
            className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Adicionar Foto de Evolução</h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-white" aria-label="Fechar">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              {/* Tipo de foto */}
              <div>
                <label className="text-slate-400 block mb-1">Tipo de Foto</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {PHOTO_TYPES.map(({ key, label }) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setNewType(key)}
                      className={`py-2 rounded-xl font-bold transition-all ${
                        newType === key
                          ? 'bg-purple-600 text-white'
                          : 'bg-dark-850 border border-slate-700 text-slate-400 hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Origem da imagem */}
              <div>
                <label className="text-slate-400 block mb-1">Imagem*</label>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  <button
                    type="button"
                    onClick={() => setSource('file')}
                    className={`py-2 rounded-xl font-bold flex items-center justify-center space-x-1.5 transition-all ${
                      source === 'file'
                        ? 'bg-dark-800 text-purple-300 border border-purple-500/40'
                        : 'bg-dark-850 border border-slate-700 text-slate-400'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Do dispositivo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSource('url')}
                    className={`py-2 rounded-xl font-bold flex items-center justify-center space-x-1.5 transition-all ${
                      source === 'url'
                        ? 'bg-dark-800 text-purple-300 border border-purple-500/40'
                        : 'bg-dark-850 border border-slate-700 text-slate-400'
                    }`}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Por URL</span>
                  </button>
                </div>

                {source === 'file' ? (
                  <label className="block cursor-pointer">
                    <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                    <div className="rounded-xl border border-dashed border-slate-600 bg-dark-850 hover:border-purple-500/60 transition-colors overflow-hidden">
                      {previewUrl ? (
                        <img src={previewUrl} alt="Prévia" className="w-full max-h-56 object-contain" />
                      ) : (
                        <div className="p-6 flex flex-col items-center space-y-2 text-slate-500">
                          <ImagePlus className="w-6 h-6 text-purple-400" />
                          <span className="font-semibold text-slate-400">Clique para escolher uma foto</span>
                          <span className="text-[10px]">JPG, PNG ou WebP do seu dispositivo</span>
                        </div>
                      )}
                    </div>
                  </label>
                ) : (
                  <input
                    type="url"
                    value={newUrl}
                    onChange={(e) => setNewUrl(e.target.value)}
                    placeholder="https://exemplo.com/minha-foto.jpg"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Data da Foto</label>
                  <input
                    type="date"
                    value={newDate}
                    max={todayStr}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Peso no Dia (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    placeholder="Ex: 84.5"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Gordura Corporal (%)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="100"
                  value={newBodyFat}
                  onChange={(e) => setNewBodyFat(e.target.value)}
                  placeholder="Opcional"
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Observações</label>
                <textarea
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Ex: 4 semanas de dieta concluídas"
                  rows={2}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white resize-none"
                />
              </div>

              {error && (
                <p className="text-[11px] text-red-400" role="alert">
                  {error}
                </p>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-slate-300 font-bold disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 py-2.5 rounded-xl bg-purple-600 text-white font-bold hover:bg-purple-500 shadow-glow-violet disabled:opacity-60 flex items-center justify-center space-x-2"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Salvando...</span>
                    </>
                  ) : (
                    <span>Salvar Foto</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
