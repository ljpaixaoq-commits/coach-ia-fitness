import React, { useMemo, useState } from 'react';
import { Goal } from '../types';
import { Target, Plus, CheckCircle2, Clock, Pencil, Trash2, AlertTriangle } from 'lucide-react';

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

const INTEGER_CATEGORIES: Goal['category'][] = ['workout_frequency', 'steps'];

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

const STATUS_RANK: Record<Goal['status'], number> = { in_progress: 0, paused: 1, completed: 2 };

const clampPct = (value: number): number => Math.min(100, Math.max(0, Math.round(value)));

const parseLocalDate = (value?: string): Date | null => {
  if (!value) return null;
  const datePart = value.split('T')[0];
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return null;
  const date = new Date(y, m - 1, d);
  return isNaN(date.getTime()) ? null : date;
};

const startOfToday = (): Date => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const daysUntil = (deadline?: string): number | null => {
  const date = parseLocalDate(deadline);
  if (!date) return null;
  return Math.round((date.getTime() - startOfToday().getTime()) / 86400000);
};

const formatDateBR = (value?: string): string => {
  const date = parseLocalDate(value);
  return date ? date.toLocaleDateString('pt-BR') : value || '';
};

const formatValue = (value: number): string => {
  if (!isFinite(value)) return '0';
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

const calcProgress = (goal: Goal): number => {
  if (goal.status === 'completed') return 100;

  const current = goal.current_value;
  const target = goal.target_value;
  if (!isFinite(current) || !isFinite(target)) return 0;

  if (goal.category === 'weight') {
    const start = goal.start_value;
    if (start == null || !isFinite(start)) {
      return current === target ? 100 : 0;
    }
    if (target === start) return current === target ? 100 : 0;
    return clampPct(((start - current) / (start - target)) * 100);
  }

  if (target <= 0) return current >= target ? 100 : 0;
  return clampPct((current / target) * 100);
};

export const GoalsView: React.FC<GoalsViewProps> = ({ goals, onAddGoal, onUpdateGoal, onDeleteGoal }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Goal['category']>('weight');
  const [currentVal, setCurrentVal] = useState('');
  const [targetVal, setTargetVal] = useState('');
  const [unit, setUnit] = useState('kg');
  const [deadline, setDeadline] = useState('');
  const [createError, setCreateError] = useState('');

  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<Goal['category']>('weight');
  const [editCurrent, setEditCurrent] = useState('');
  const [editTarget, setEditTarget] = useState('');
  const [editUnit, setEditUnit] = useState('');
  const [editDeadline, setEditDeadline] = useState('');
  const [editStatus, setEditStatus] = useState<Goal['status']>('in_progress');
  const [editError, setEditError] = useState('');

  const summary = useMemo(() => {
    const completed = goals.filter((g) => g.status === 'completed').length;
    const inProgress = goals.filter((g) => g.status === 'in_progress').length;
    const overdue = goals.filter((g) => {
      if (g.status === 'completed') return false;
      const days = daysUntil(g.deadline);
      return days !== null && days < 0;
    }).length;
    return { total: goals.length, completed, inProgress, overdue };
  }, [goals]);

  const sortedGoals = useMemo(
    () =>
      goals.slice().sort((a, b) => {
        const byStatus = STATUS_RANK[a.status] - STATUS_RANK[b.status];
        if (byStatus !== 0) return byStatus;

        const daysA = daysUntil(a.deadline);
        const daysB = daysUntil(b.deadline);
        if (daysA === null && daysB === null) return a.title.localeCompare(b.title);
        if (daysA === null) return 1;
        if (daysB === null) return -1;
        return daysA - daysB;
      }),
    [goals]
  );

  const handleCategoryChange = (value: Goal['category']) => {
    setCategory(value);
    setUnit(UNIT_BY_CATEGORY[value]);
  };

  const handleEditCategoryChange = (value: Goal['category']) => {
    setEditCategory(value);
    setEditUnit(UNIT_BY_CATEGORY[value]);
  };

  const closeCreate = () => {
    setIsModalOpen(false);
    setCreateError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError('');

    const current = parseFloat(currentVal);
    const target = parseFloat(targetVal);

    if (!title.trim()) {
      setCreateError('Informe o título da meta.');
      return;
    }
    if (!isFinite(target) || target <= 0) {
      setCreateError('Informe um valor alvo maior que zero.');
      return;
    }
    if (category === 'weight' && (!isFinite(current) || current <= 0)) {
      setCreateError('Informe o peso atual para acompanhar a meta.');
      return;
    }

    const currentValue = isFinite(current) && current >= 0 ? current : 0;

    onAddGoal({
      title: title.trim(),
      category,
      current_value: currentValue,
      target_value: target,
      unit: unit.trim() || UNIT_BY_CATEGORY[category],
      deadline: deadline || undefined,
      status: 'in_progress',
      start_value: currentValue
    });

    setIsModalOpen(false);
    setCreateError('');
    setTitle('');
    setCategory('weight');
    setUnit(UNIT_BY_CATEGORY.weight);
    setCurrentVal('');
    setTargetVal('');
    setDeadline('');
  };

  const openEdit = (goal: Goal) => {
    setEditingGoal(goal);
    setEditTitle(goal.title);
    setEditCategory(goal.category);
    setEditCurrent(String(goal.current_value));
    setEditTarget(String(goal.target_value));
    setEditUnit(goal.unit);
    setEditDeadline(goal.deadline ?? '');
    setEditStatus(goal.status);
    setEditError('');
  };

  const closeEdit = () => {
    setEditingGoal(null);
    setEditError('');
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGoal) return;
    setEditError('');

    const target = parseFloat(editTarget);
    const current = parseFloat(editCurrent);

    if (!editTitle.trim()) {
      setEditError('Informe o título da meta.');
      return;
    }
    if (!isFinite(target) || target <= 0) {
      setEditError('Informe um valor alvo maior que zero.');
      return;
    }
    if (editCategory === 'weight' && (!isFinite(current) || current <= 0)) {
      setEditError('Informe o peso atual para acompanhar a meta.');
      return;
    }

    const currentValue = editStatus === 'completed' ? target : isFinite(current) && current >= 0 ? current : 0;

    onUpdateGoal({
      ...editingGoal,
      title: editTitle.trim(),
      category: editCategory,
      current_value: currentValue,
      target_value: target,
      unit: editUnit.trim() || UNIT_BY_CATEGORY[editCategory],
      deadline: editDeadline || undefined,
      status: editStatus,
      start_value: editingGoal.start_value ?? editingGoal.current_value
    });

    setEditingGoal(null);
    setEditError('');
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

  const createStep = INTEGER_CATEGORIES.includes(category) ? '1' : '0.1';
  const editStep = INTEGER_CATEGORIES.includes(editCategory) ? '1' : '0.1';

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
          onClick={() => {
            setIsModalOpen(true);
            setCreateError('');
          }}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center space-x-2 shadow-glow-blue transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Nova Meta</span>
        </button>
      </div>

      {goals.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="glass-card rounded-xl p-3 border border-slate-800">
            <p className="text-[11px] text-slate-400">Em andamento</p>
            <p className="text-xl font-black text-blue-400">{summary.inProgress}</p>
          </div>
          <div className="glass-card rounded-xl p-3 border border-slate-800">
            <p className="text-[11px] text-slate-400">Concluídas</p>
            <p className="text-xl font-black text-emerald-400">{summary.completed}</p>
          </div>
          <div className="glass-card rounded-xl p-3 border border-slate-800">
            <p className="text-[11px] text-slate-400">Atrasadas</p>
            <p className={`text-xl font-black ${summary.overdue > 0 ? 'text-rose-400' : 'text-slate-400'}`}>
              {summary.overdue}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {goals.length === 0 && (
          <div className="md:col-span-2 p-6 rounded-2xl bg-dark-850 border border-dashed border-slate-700 text-center text-xs text-slate-500">
            Nenhuma meta cadastrada. Clique em "Nova Meta" para começar.
          </div>
        )}

        {sortedGoals.map((goal) => {
          const pct = calcProgress(goal);
          const days = daysUntil(goal.deadline);
          const overdue = goal.status !== 'completed' && days !== null && days < 0;
          return (
            <div
              key={goal.id}
              className={`glass-card rounded-2xl p-5 border space-y-3 ${
                overdue ? 'border-rose-500/40' : 'border-slate-800'
              }`}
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
                    {overdue && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30">
                        Atrasada
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-white mt-1.5">{goal.title}</h3>
                </div>
                <span className={`text-lg font-black ${pct >= 100 ? 'text-emerald-400' : 'text-blue-400'}`}>{pct}%</span>
              </div>

              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-xs text-slate-400">
                  <span>
                    Atual: <strong className="text-white">{formatValue(goal.current_value)} {goal.unit}</strong>
                  </span>
                  <span>
                    Alvo: <strong className="text-blue-400">{formatValue(goal.target_value)} {goal.unit}</strong>
                  </span>
                </div>
                <div className="w-full h-2.5 bg-dark-850 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  ></div>
                </div>
                {goal.category === 'weight' && goal.start_value != null && (
                  <div className="text-[11px] text-slate-500 pt-0.5">
                    Início: <strong className="text-slate-400">{formatValue(goal.start_value)} {goal.unit}</strong>
                  </div>
                )}
              </div>

              {goal.deadline && (
                <div className={`text-[11px] flex items-center space-x-1 pt-1 ${overdue ? 'text-rose-400' : 'text-slate-500'}`}>
                  {overdue ? <AlertTriangle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                  <span>Prazo: {formatDateBR(goal.deadline)}</span>
                  {goal.status !== 'completed' && days !== null && (
                    <span className="ml-auto font-semibold">
                      {days < 0 ? `Vencido há ${Math.abs(days)}d` : days === 0 ? 'Vence hoje' : `Faltam ${days}d`}
                    </span>
                  )}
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
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Criar Nova Meta</h3>
              <button onClick={closeCreate} className="text-slate-400 hover:text-white">✕</button>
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
                  <label className="text-slate-400 block mb-1">
                    Valor Atual{category === 'weight' ? '*' : ''}
                  </label>
                  <input
                    type="number"
                    step={createStep}
                    min="0"
                    value={currentVal}
                    onChange={(e) => setCurrentVal(e.target.value)}
                    placeholder={category === 'weight' ? 'Ex: 84.5' : 'Ex: 0'}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Valor Alvo (Meta)*</label>
                  <input
                    type="number"
                    step={createStep}
                    min="0"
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

              {createError && (
                <p className="text-[11px] text-rose-400" role="alert">
                  {createError}
                </p>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={closeCreate}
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
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Atualizar Meta</h3>
              <button onClick={closeEdit} className="text-slate-400 hover:text-white">✕</button>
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
                  <label className="text-slate-400 block mb-1">Categoria</label>
                  <select
                    value={editCategory}
                    onChange={(e) => handleEditCategoryChange(e.target.value as Goal['category'])}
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

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">
                    Valor Atual{editCategory === 'weight' ? '*' : ''}
                  </label>
                  <input
                    type="number"
                    step={editStep}
                    min="0"
                    value={editCurrent}
                    onChange={(e) => setEditCurrent(e.target.value)}
                    disabled={editStatus === 'completed'}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Valor Alvo (Meta)*</label>
                  <input
                    type="number"
                    step={editStep}
                    min="0"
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
                  <label className="text-slate-400 block mb-1">Prazo (opcional)</label>
                  <input
                    type="date"
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              {editStatus === 'completed' && (
                <p className="text-[11px] text-emerald-300">
                  Ao salvar como concluída, o valor atual será ajustado para o alvo.
                </p>
              )}

              {editError && (
                <p className="text-[11px] text-rose-400" role="alert">
                  {editError}
                </p>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={closeEdit}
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
