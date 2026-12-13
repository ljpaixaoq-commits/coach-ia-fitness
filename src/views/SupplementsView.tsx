import React, { useState } from 'react';
import { Supplement } from '../types';
import {
  Pill,
  Sparkles,
  AlertTriangle,
  Plus,
  CheckCircle2,
  Clock,
  Layers,
  Trash2,
  Pencil
} from 'lucide-react';

interface SupplementsViewProps {
  supplements: Supplement[];
  onTakeDose: (id: string) => void;
  onAddSupplement: (supp: Omit<Supplement, 'id' | 'profile_id'>) => void;
  onUpdateSupplement: (supp: Supplement) => void;
  onDeleteSupplement: (id: string) => void;
}

const unitOf = (supp: Supplement): string => supp.unit || 'doses';
const isLowStock = (supp: Supplement): boolean => supp.current_stock_doses <= supp.min_stock_alert;
const isEmptyStock = (supp: Supplement): boolean => supp.current_stock_doses <= 0;

export const SupplementsView: React.FC<SupplementsViewProps> = ({
  supplements,
  onTakeDose,
  onAddSupplement,
  onUpdateSupplement,
  onDeleteSupplement
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Supplement | null>(null);
  const [name, setName] = useState('');
  const [dosage, setDosage] = useState('');
  const [recipe, setRecipe] = useState('');
  const [time, setTime] = useState('');
  const [stock, setStock] = useState('30');
  const [minStock, setMinStock] = useState('7');
  const [unit, setUnit] = useState('doses');
  const [notes, setNotes] = useState('');
  const [isCustom, setIsCustom] = useState(false);
  const [formError, setFormError] = useState('');

  const customBlend = supplements.find((s) => s.is_custom_blend);
  const otherSupplements = supplements.filter((s) => !s.is_custom_blend);
  const lowStockCount = supplements.filter(isLowStock).length;

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDosage('');
    setRecipe('');
    setTime('');
    setStock('30');
    setMinStock('7');
    setUnit('doses');
    setNotes('');
    setIsCustom(false);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEdit = (supp: Supplement) => {
    setEditing(supp);
    setName(supp.name);
    setDosage(supp.dosage);
    setRecipe(supp.recipe_formula || '');
    setTime(supp.recommended_time === 'Horário habitual' ? '' : supp.recommended_time);
    setStock(String(supp.current_stock_doses));
    setMinStock(String(supp.min_stock_alert));
    setUnit(unitOf(supp));
    setNotes(supp.notes || '');
    setIsCustom(supp.is_custom_blend);
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditing(null);
    setFormError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const trimmedName = name.trim();
    const trimmedDosage = dosage.trim();
    if (!trimmedName) {
      setFormError('Informe o nome do suplemento.');
      return;
    }
    if (!trimmedDosage) {
      setFormError('Informe a dosagem diária.');
      return;
    }

    const stockNum = Number(stock);
    if (!Number.isInteger(stockNum) || stockNum < 0 || stockNum > 100000) {
      setFormError('O estoque deve ser um número inteiro entre 0 e 100.000.');
      return;
    }

    const minStockNum = Number(minStock);
    if (!Number.isInteger(minStockNum) || minStockNum < 0 || minStockNum > 100000) {
      setFormError('O estoque mínimo de alerta deve ser um inteiro entre 0 e 100.000.');
      return;
    }

    const payload: Omit<Supplement, 'id' | 'profile_id'> = {
      name: trimmedName,
      dosage: trimmedDosage,
      recipe_formula: recipe.trim() || undefined,
      recommended_time: time.trim() || 'Horário habitual',
      current_stock_doses: stockNum,
      min_stock_alert: minStockNum,
      unit: unit.trim() || 'doses',
      notes: notes.trim() || undefined,
      is_custom_blend: editing ? editing.is_custom_blend : isCustom && !customBlend,
      is_active: editing ? editing.is_active : true
    };

    if (editing) {
      onUpdateSupplement({ ...editing, ...payload });
    } else {
      onAddSupplement(payload);
    }

    closeModal();
  };

  const handleDelete = (supp: Supplement) => {
    if (window.confirm(`Excluir "${supp.name}"?`)) {
      onDeleteSupplement(supp.id);
      if (editing?.id === supp.id) closeModal();
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <Pill className="w-6 h-6 text-amber-400" />
            <span>Suplementos & Mistura Personalizada</span>
          </h2>
          <p className="text-xs text-slate-400">
            Fórmula manipulada sob medida, controle de estoque inteligente e vitaminas.
          </p>
          {lowStockCount > 0 && (
            <p className="text-[11px] text-rose-400 font-semibold mt-1">
              {lowStockCount} suplemento(s) com estoque baixo.
            </p>
          )}
        </div>

        <button
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs flex items-center space-x-2 shadow-glow-amber transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Novo Suplemento</span>
        </button>
      </div>

      {/* 1. SEÇÃO EXCLUSIVA: SUA MISTURA PERSONALIZADA */}
      {customBlend && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-amber-950/40 via-dark-900 to-dark-950 border border-amber-500/40 p-6 shadow-glow-amber space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div className="flex items-center space-x-3">
              <div className="p-3 rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/40">
                <Sparkles className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    Fórmula Exclusiva
                  </span>
                  <span className="text-xs text-slate-400 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5 text-amber-400" />
                    <span>{customBlend.recommended_time}</span>
                  </span>
                </div>
                <h3 className="text-xl font-black text-white mt-1">{customBlend.name}</h3>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => openEdit(customBlend)}
                title="Editar suplemento"
                aria-label="Editar mistura personalizada"
                className="p-2 rounded-xl bg-dark-800 text-slate-300 hover:bg-dark-700 transition-colors"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(customBlend)}
                title="Excluir suplemento"
                aria-label="Excluir mistura personalizada"
                className="p-2 rounded-xl bg-dark-800 text-rose-400 hover:bg-rose-500/20 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={() => onTakeDose(customBlend.id)}
                disabled={isEmptyStock(customBlend)}
                title={isEmptyStock(customBlend) ? 'Sem estoque' : 'Registrar dose ingerida'}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs flex items-center space-x-2 shadow-lg transition-all"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isEmptyStock(customBlend) ? 'Sem Estoque' : 'Registrar Dose Ingerida'}</span>
              </button>
            </div>
          </div>

          {/* Receita da Mistura */}
          <div className="p-4 rounded-xl bg-dark-850/90 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300 font-bold">
              <span className="flex items-center space-x-1.5">
                <Layers className="w-4 h-4 text-amber-400" />
                <span>Receita & Composição da Mistura</span>
              </span>
              <span className="text-amber-400">{customBlend.dosage}</span>
            </div>
            <p className="text-xs text-slate-300 font-mono leading-relaxed bg-dark-900 p-3 rounded-lg border border-slate-800">
              {customBlend.recipe_formula || 'Nenhuma composição detalhada informada.'}
            </p>
            {customBlend.notes && (
              <p className="text-[11px] text-slate-400 italic">{customBlend.notes}</p>
            )}
          </div>

          {/* Estoque & Alertas */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-dark-850 border border-slate-800 space-y-1">
              <div className="text-slate-400">Estoque Atual</div>
              <div className="text-lg font-black text-white">
                {customBlend.current_stock_doses} {unitOf(customBlend)}
              </div>
              <div className="text-[11px] text-slate-500">
                Alerta a partir de {customBlend.min_stock_alert} {unitOf(customBlend)}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-dark-850 border border-slate-800 space-y-1">
              <div className="text-slate-400">Status de Reposição</div>
              {isEmptyStock(customBlend) ? (
                <div className="text-rose-400 font-bold flex items-center space-x-1">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Sem estoque! Pedir nova receita</span>
                </div>
              ) : isLowStock(customBlend) ? (
                <div className="text-rose-400 font-bold flex items-center space-x-1">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Estoque Baixo! Pedir nova receita</span>
                </div>
              ) : (
                <div className="text-emerald-400 font-bold flex items-center space-x-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Estoque Seguro</span>
                </div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-dark-850 border border-slate-800 space-y-1">
              <div className="text-slate-400">Alerta de Consumo</div>
              <div className="text-amber-300 font-semibold">Tomar {customBlend.recommended_time}</div>
              <div className="text-[11px] text-slate-500">Dosagem: {customBlend.dosage}</div>
            </div>
          </div>
        </div>
      )}

      {/* 2. OUTROS SUPLEMENTOS */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">
          Vitaminas & Outros Suplementos
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {otherSupplements.length === 0 && (
            <div className="col-span-full p-6 rounded-2xl bg-dark-850 border border-dashed border-slate-700 text-center text-xs text-slate-500">
              Nenhum outro suplemento cadastrado. Clique em "Novo Suplemento".
            </div>
          )}
          {otherSupplements.map((supp) => (
            <div
              key={supp.id}
              className="p-4 rounded-2xl bg-dark-850 border border-slate-800 space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between">
                  <h4 className="text-sm font-bold text-white">{supp.name}</h4>
                  <span className="text-xs font-semibold text-blue-400">{supp.dosage}</span>
                </div>
                <p className="text-xs text-slate-400 flex items-center space-x-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{supp.recommended_time}</span>
                </p>
                {supp.recipe_formula && (
                  <p className="text-[11px] text-slate-400 italic">{supp.recipe_formula}</p>
                )}
                {supp.notes && (
                  <p className="text-[11px] text-slate-500">{supp.notes}</p>
                )}
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-slate-400">
                    Estoque: <strong className="text-white">{supp.current_stock_doses} {unitOf(supp)}</strong>
                  </span>
                  {isEmptyStock(supp) ? (
                    <span className="ml-2 text-[10px] font-bold uppercase text-rose-400">Sem estoque</span>
                  ) : isLowStock(supp) ? (
                    <span className="ml-2 text-[10px] font-bold uppercase text-rose-400">Estoque baixo</span>
                  ) : null}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEdit(supp)}
                    title="Editar suplemento"
                    aria-label={`Editar ${supp.name}`}
                    className="p-1.5 rounded-lg bg-dark-800 text-slate-300 hover:bg-dark-700 transition-colors"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(supp)}
                    title="Excluir suplemento"
                    aria-label={`Excluir ${supp.name}`}
                    className="p-1.5 rounded-lg bg-dark-800 text-rose-400 hover:bg-rose-500/20 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onTakeDose(supp.id)}
                    disabled={isEmptyStock(supp)}
                    title={isEmptyStock(supp) ? 'Sem estoque' : 'Registrar dose ingerida'}
                    className="px-2.5 py-1 rounded-lg bg-dark-800 hover:bg-dark-700 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-slate-200"
                  >
                    Tomar Dose
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal Add/Edit Supplement */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editing ? 'Editar Suplemento' : 'Adicionar Suplemento'}
              </h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-white" aria-label="Fechar">✕</button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Nome do Suplemento*</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Vitamina D3 ou Fórmula Personalizada"
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Dosagem Diária*</label>
                <input
                  type="text"
                  required
                  value={dosage}
                  onChange={(e) => setDosage(e.target.value)}
                  placeholder="Ex: 1 cápsula ou 1 scoop (15g)"
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Receita / Composição (se manipulado)</label>
                <textarea
                  value={recipe}
                  onChange={(e) => setRecipe(e.target.value)}
                  placeholder="Ex: Creatina 5g + Beta-Alanina 3g..."
                  rows={2}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Horário de Ingestão</label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="Ex: Pela manhã"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Unidade</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Ex: cápsulas, doses"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Estoque Atual</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Alerta de Estoque Mín.</label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={minStock}
                    onChange={(e) => setMinStock(e.target.value)}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Observações</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Absorção otimizada com a refeição"
                  rows={2}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="flex items-start space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="isCustom"
                  checked={isCustom}
                  onChange={(e) => setIsCustom(e.target.checked)}
                  disabled={!!editing || !!customBlend}
                  className="mt-0.5 rounded text-amber-500 bg-dark-800"
                />
                <label htmlFor="isCustom" className="text-slate-300">
                  É a Mistura Personalizada exclusiva?
                  {editing && (
                    <span className="block text-[11px] text-slate-500">O tipo (exclusiva/normal) não pode ser alterado ao editar.</span>
                  )}
                  {!editing && customBlend && (
                    <span className="block text-[11px] text-slate-500">Já existe uma mistura cadastrada. Exclua-a para criar outra.</span>
                  )}
                </label>
              </div>

              {formError && (
                <p className="text-[11px] text-rose-400" role="alert">
                  {formError}
                </p>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-500 shadow-glow-amber"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
