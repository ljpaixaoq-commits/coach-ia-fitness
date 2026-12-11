import React, { useState } from 'react';
import { Goal } from '../types';
import { Target, Plus, CheckCircle2, Clock, Pencil, Trash2 } from 'lucide-react';

interface GoalsViewProps {
  goals: Goal[];
  onAddGoal: (goal: Omit<Goal, 'id' | 'profile_id'>) => void;
  onUpdateGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
}

const CATEGORY_LABELS: Record<Goal['category'], string> = {
  weight: 'Peso',
  workout_frequency: 'Treinos/Semana',
  water: 'Água',
  sleep: 'Sono',
  steps: 'Passos',
  nutrition: 'Nutrição'
};

const UNIT_BY_CATEGORY: Record<Goal['category'], string> = {
  weight: 'kg',
  workout_frequency: 'treinos',
  water: 'litros',
  sleep: 'horas',
  steps: 'passos',
  nutrition: 'kcal'
};

const STATUS_LABELS: Record<Goal['status'], string> = {
  in_progress: 'Em andamento',
  completed: 'Concluída',
  paused: 'Pausada'
};

const STATUS_STYLES: Record<Goal['status'], string> = {
  in_progress: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  completed: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  paused: 'bg-amber-500/20 text-amber-300 border-amber-500/30'
};

const calcProgress = (goal: Goal): number => {
  if (goal.status === 'completed') return 100;

  const start = goal.start_value ?? goal.current_value;
  const current = goal.current_value;
  const target = goal.target_value;

  if (!isFinite(start) || !isFinite(current) || !isFinite(target)) return 0;

  let pct: number;
  if (target === start) {
    pct = current >= target ? 100 : 0;
  } else if (target < start) {
    pct = ((start - current) / (start - target)) * 100;
  } else {
    pct = (current / target) * 100;
  }

  if (!isFinite(pct)) return 0;
  return Math.min(100, Math.max(0, Math.round(pct)));
};

export const GoalsView: React.FC<GoalsViewProps> = ({ goals, onAddGoal, onUpdateGoal, onDeleteGoal }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Goal['category']>('weight');
  const [currentVal, setCurrentVal] = useState('');
  const [targetVal, setTargetVal] = useState('');
  const [unit, setUnit] = useState('kg');
  const [deadline, setDeadline] = useState('');

  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCurrent, setEditCurrent] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [editStatus, setEditStatus] = useState<Goal['status']>('in_progress');

  const handleCategoryChange = (value: Goal['category']) => {
    setCategory(value);
    setUnit(UNIT_BY_CATEGORY[value]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !targetVal) return;

    const current = parseFloat(currentVal) || 0;

    onAddGoal({
      title,
      category,
      current_value: current,
      target_value: parseFloat(targetVal),
      unit,
      deadline: deadline || undefined,
      status: 'in_progress',
      start_value: current
    });

    setIsModalOpen(false);
    setTitle('');
    setCurrentVal('');
    setTargetVal('');
    setDeadline('');
  };

  const openEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setEditTitle(goal.title);
    setEditCurrent(String(goal.current_value));
    setEditTarget(String(goal.target_value));
    setEditUnit(goal.unit);
    setEditDeadline(goal.deadline ?? '');
    setEditStatus(goal.status);
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGoal || !editTitle || !editTarget) return;

    const target = parseFloat(editTarget);
    if (!isFinite(target)) return;

    onUpdateGoal({
      ...editingGoal,
      title: editTitle,
      current_value: parseFloat(editCurrent) || 0,
      target_value: target,
      unit: editUnit,
      deadline: editDeadline || undefined,
      status: editStatus,
      start_value: editingGoal.start_value ?? editingGoal.current_value
    });

    setEditingGoal(null);
  };

  const handleDelete = (goal: Goal) => {
    if (window.confirm(`Excluir a meta "${goal.title}"?`)) {
      onDeleteGoal(goal.id);
    }
  };

  const handleComplete = (goal: Goal) => {
    onUpdateGoal({
      ...goal,
      current_value: goal.target_value,
      status: 'completed',
      start_value: goal.start_value ?? goal.current_value
    });
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <Target className="w-6 h-6 text-blue-400" />
            <span>Metas & Hábitos</span>
          </h2>
          <p className="text-xs text-slate-400">
            Acompanhe o progresso de peso, frequência de treino, hidratação, sono e passos.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center space-x-2 shadow-glow-blue transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Meta</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {goals.length === 0 && (
          <div className="md:col-span-2 p-6 rounded-2xl bg-dark-850 border border-dashed border-slate-700 text-center text-xs text-slate-500">
            Nenhuma meta cadastrada. Clique em "Nova Meta" para começar.
          </div>
        )}

        {goals.map((goal) => {
          const pct = calcProgress(goal);
          return (
            <div
              key={goal.id}
              className="glass-card rounded-2xl p-5 border border-slate-800 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      {CATEGORY_LABELS[goal.category]}
                    </span>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${STATUS_STYLES[goal.status]}`}>
                      {STATUS_LABELS[goal.status]}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-1.5">{goal.title}</h3>
                </div>
                <span className={`text-lg font-black ${pct >= 100 ? 'text-emerald-400' : 'text-blue-400'}`}>{pct}%</span>
              </div>

              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Atual: <strong className="text-white">{goal.current_value} {goal.unit}</strong></span>
                  <span>Alvo: <strong className="text-blue-400">{goal.target_value} {goal.unit}</strong></span>
                </div>
                <div className="w-full h-2.5 bg-dark-850 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  ></div>
                </div>
              </div>

              {goal.deadline && (
                <div className="text-[11px] text-slate-500 flex items-center space-x-1 pt-1">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Prazo: {goal.deadline}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-slate-800/80">
                {goal.status !== 'completed' && (
                  <button
                    onClick={() => handleComplete(goal)}
                    title="Marcar como concluída"
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold flex items-center space-x-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Concluir</span>
                  </button>
                )}
                <button
                  onClick={() => openEdit(goal)}
                  title="Atualizar meta"
                  className="p-1.5 rounded-lg bg-dark-800 text-slate-300 hover:bg-dark-700"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(goal)}
                  title="Excluir meta"
                  className="p-1.5 rounded-lg bg-dark-800 text-rose-400 hover:bg-rose-500/20"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Criar Nova Meta</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Título da Meta*</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Beber 3,5L de água por dia"
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Categoria</label>
                  <select
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value as Goal['category'])}
                    aria-label="Categoria da meta"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  >
                    <option value="weight">Peso</option>
                    <option value="workout_frequency">Treinos/Semana</option>
                    <option value="water">Água</option>
                    <option value="sleep">Sono</option>
                    <option value="steps">Passos</option>
                    <option value="nutrition">Nutrição</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Unidade</label>
                  <input
                    type="text"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    placeholder="Ex: kg, litros, passos"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Valor Atual</label>
                  <input
                    type="number"
                    step="0.1"
                    value={currentVal}
                    onChange={(e) => setCurrentVal(e.target.value)}
                    placeholder="Ex: 84.5"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Valor Alvo (Meta)*</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={targetVal}
                    onChange={(e) => setTargetVal(e.target.value)}
                    placeholder="Ex: 75.0"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Prazo (opcional)</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 shadow-glow-blue"
                >
                  Criar Meta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editingGoal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Atualizar Meta</h3>
              <button onClick={() => setEditingGoal(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Título da Meta*</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Valor Atual</label>
                  <input
                    type="number"
                    step="0.1"
                    value={editCurrent}
                    onChange={(e) => setEditCurrent(e.target.value)}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Valor Alvo (Meta)*</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={editTarget}
                    onChange={(e) => setEditTarget(e.target.value)}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Unidade</label>
                  <input
                    type="text"
                    value={editUnit}
                    onChange={(e) => setEditUnit(e.target.value)}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as Goal['status'])}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  >
                    <option value="in_progress">Em andamento</option>
                    <option value="completed">Concluída</option>
                    <option value="paused">Pausada</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Prazo (opcional)</label>
                <input
                  type="date"
                  value={editDeadline}
                  onChange={(e) => setEditDeadline(e.target.value)}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditingGoal(null)}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 shadow-glow-blue"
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
