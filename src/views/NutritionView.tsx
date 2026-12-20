import React, { useState } from 'react';
import { Profile, Meal, MealType } from '../types';
import {
  UtensilsCrossed,
  Plus,
  Droplets,
  Flame,
  Trash2
} from 'lucide-react';

const MEAL_TYPE_LABELS: Record<MealType, string> = {
  breakfast: 'Café da Manhã',
  lunch: 'Almoço',
  dinner: 'Jantar',
  snack: 'Lanche',
  pre_workout: 'Pré-Treino',
  post_workout: 'Pós-Treino'
};

const pad = (value: number) => String(value).padStart(2, '0');

const nowLocalInput = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const fmtG = (value: number): string =>
  `${Number.isInteger(value) ? value : value.toFixed(1)}g`;

const formatMealDate = (iso: string): string => {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (d.toDateString() === new Date().toDateString()) return `Hoje · ${time}`;
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} · ${time}`;
};

interface NutritionViewProps {
  profile: Profile;
  meals: Meal[];
  todayCalories: number;
  todayProtein: number;
  todayCarbs: number;
  todayFats: number;
  todayWaterTotal: number;
  onAddMeal: (meal: Omit<Meal, 'id' | 'profile_id'>) => void;
  onAddWater: (ml: number) => void;
  onDeleteMeal: (id: string) => void;
}

interface MacroCardProps {
  label: string;
  value: number;
  target?: number;
  unit: 'kcal' | 'g';
  valueClass: string;
  barClass: string;
  icon: React.ReactNode;
}

const MacroCard: React.FC<MacroCardProps> = ({
  label,
  value,
  target,
  unit,
  valueClass,
  barClass,
  icon
}) => {
  const hasTarget = target != null && target > 0;
  const pct = hasTarget ? Math.min(100, Math.round((value / (target as number)) * 100)) : 0;
  const over = hasTarget && value > (target as number);
  const remaining = hasTarget ? Math.max(0, (target as number) - value) : 0;
  const fmt = (v: number) => (unit === 'kcal' ? `${Math.round(v)}` : fmtG(v));

  return (
    <div className="glass-card p-4 rounded-2xl space-y-1">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        {icon}
      </div>
      <div className={`text-2xl font-extrabold ${valueClass}`}>{fmt(value)}</div>
      <div className="text-[11px] text-slate-400">
        Meta: {hasTarget ? `${fmt(target as number)} ${unit === 'kcal' ? 'kcal' : ''}`.trim() : '—'}
      </div>
      <div className="w-full h-1.5 bg-dark-850 rounded-full overflow-hidden">
        <div className={`h-full ${barClass} transition-all duration-300`} style={{ width: `${pct}%` }} />
      </div>
      <div className={`text-[10px] font-semibold ${over ? 'text-rose-400' : 'text-slate-400'}`}>
        {!hasTarget
          ? 'Meta não definida'
          : over
            ? `${fmt(value - (target as number))} ${unit} acima da meta`
            : `${pct}% · faltam ${fmt(remaining)} ${unit}`}
      </div>
    </div>
  );
};

export const NutritionView: React.FC<NutritionViewProps> = ({
  profile,
  meals,
  todayCalories,
  todayProtein,
  todayCarbs,
  todayFats,
  todayWaterTotal,
  onAddMeal,
  onAddWater,
  onDeleteMeal
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [mealTitle, setMealTitle] = useState('');
  const [mealDateTime, setMealDateTime] = useState(nowLocalInput());
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');
  const [formError, setFormError] = useState('');

  const waterTarget = profile.daily_water_target_ml || 0;
  const waterPct = waterTarget > 0
    ? Math.min(100, Math.round((todayWaterTotal / waterTarget) * 100))
    : 0;
  const waterReached = waterTarget > 0 && todayWaterTotal >= waterTarget;

  const sortedMeals = [...meals].sort(
    (a, b) => (b.consumed_at || '').localeCompare(a.consumed_at || '')
  );
  const todayMealsCount = meals.filter((m) => {
    const d = new Date(m.consumed_at);
    return !isNaN(d.getTime()) && d.toDateString() === new Date().toDateString();
  }).length;

  const openModal = () => {
    setFormError('');
    setMealDateTime(nowLocalInput());
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setFormError('');
  };

  const macroKcal =
    (protein ? parseFloat(protein) || 0 : 0) * 4 +
    (carbs ? parseFloat(carbs) || 0 : 0) * 4 +
    (fats ? parseFloat(fats) || 0 : 0) * 9;
  const hasMacros = !!(protein || carbs || fats);

  const handleSaveMeal = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const title = mealTitle.trim();
    if (!title) {
      setFormError('Informe o título da refeição.');
      return;
    }

    const caloriesNum = parseInt(calories, 10);
    if (!isFinite(caloriesNum) || caloriesNum <= 0 || caloriesNum > 10000) {
      setFormError('Informe as calorias (entre 1 e 10.000 kcal).');
      return;
    }

    const proteinNum = protein ? parseFloat(protein) : 0;
    const carbsNum = carbs ? parseFloat(carbs) : 0;
    const fatsNum = fats ? parseFloat(fats) : 0;
    if ([proteinNum, carbsNum, fatsNum].some((v) => !isFinite(v) || v < 0)) {
      setFormError('Os macronutrientes não podem ser negativos.');
      return;
    }

    const consumedAt = mealDateTime ? new Date(mealDateTime) : new Date();
    if (isNaN(consumedAt.getTime())) {
      setFormError('Data/hora inválida.');
      return;
    }
    if (consumedAt.getTime() > Date.now() + 60000) {
      setFormError('A refeição não pode ser registrada no futuro.');
      return;
    }

    onAddMeal({
      meal_type: mealType,
      title,
      consumed_at: consumedAt.toISOString(),
      total_calories: caloriesNum,
      total_protein_g: proteinNum,
      total_carbs_g: carbsNum,
      total_fats_g: fatsNum
    });

    setIsModalOpen(false);
    setMealTitle('');
    setMealDateTime(nowLocalInput());
    setCalories('');
    setProtein('');
    setCarbs('');
    setFats('');
    setFormError('');
  };

  const handleDeleteMeal = (meal: Meal) => {
    if (window.confirm(`Excluir a refeição "${meal.title}"?`)) {
      onDeleteMeal(meal.id);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <UtensilsCrossed className="w-6 h-6 text-emerald-400" />
            <span>Alimentação & Hidratação</span>
          </h2>
          <p className="text-xs text-slate-400">
            Controle de macronutrientes, calorias diárias e ingestão de água.
          </p>
        </div>

        <button
          onClick={openModal}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-2 shadow-glow-emerald transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar Refeição</span>
        </button>
      </div>

      {/* Macros Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <MacroCard
          label="Calorias"
          value={todayCalories}
          target={profile.daily_calorie_target}
          unit="kcal"
          valueClass="text-white"
          barClass="bg-amber-500"
          icon={<Flame className="w-4 h-4 text-amber-400" />}
        />
        <MacroCard
          label="Proteínas"
          value={todayProtein}
          target={profile.daily_protein_target_g}
          unit="g"
          valueClass="text-blue-400"
          barClass="bg-blue-500"
          icon={<Flame className="w-4 h-4 text-blue-400" />}
        />
        <MacroCard
          label="Carboidratos"
          value={todayCarbs}
          target={profile.daily_carb_target_g}
          unit="g"
          valueClass="text-emerald-400"
          barClass="bg-emerald-500"
          icon={<Flame className="w-4 h-4 text-emerald-400" />}
        />
        <MacroCard
          label="Gorduras"
          value={todayFats}
          target={profile.daily_fat_target_g}
          unit="g"
          valueClass="text-purple-400"
          barClass="bg-purple-500"
          icon={<Flame className="w-4 h-4 text-purple-400" />}
        />
      </div>

      {/* Water Card */}
      <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center space-x-2">
            <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
              <Droplets className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Consumo de Água Diário</h3>
              <p className="text-xs text-slate-400">
                {todayWaterTotal} ml{waterTarget > 0 ? ` de ${waterTarget} ml (${waterPct}%)` : ' registrados'}
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => onAddWater(250)}
              className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-xs font-bold border border-cyan-500/30"
            >
              +250 ml
            </button>
            <button
              onClick={() => onAddWater(500)}
              className="px-3 py-1.5 rounded-xl bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-xs font-bold border border-cyan-500/30"
            >
              +500 ml
            </button>
          </div>
        </div>

        <div className="w-full h-3 bg-dark-850 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 transition-all duration-300"
            style={{ width: `${waterPct}%` }}
          ></div>
        </div>

        <p className="text-[11px] text-slate-400">
          {waterReached
            ? `Meta atingida! ${todayWaterTotal - waterTarget} ml acima do objetivo.`
            : waterTarget > 0
              ? `Faltam ${waterTarget - todayWaterTotal} ml para atingir a meta.`
              : 'Defina uma meta de água no seu perfil para acompanhar o progresso.'}
        </p>
      </div>

      {/* Meal Logs */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Refeições Registradas</h3>
          <span className="text-[11px] text-slate-500">
            Hoje: {todayMealsCount} refeição(ões) · {todayCalories} kcal
          </span>
        </div>
        <div className="space-y-3">
          {sortedMeals.length === 0 && (
            <div className="p-6 rounded-2xl bg-dark-850 border border-dashed border-slate-700 text-center text-xs text-slate-500">
              Nenhuma refeição registrada. Clique em "Registrar Refeição" para começar.
            </div>
          )}
          {sortedMeals.map((meal) => (
            <div
              key={meal.id}
              className="p-4 rounded-2xl bg-dark-850 border border-slate-800 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-dark-800 text-slate-400">
                      {MEAL_TYPE_LABELS[meal.meal_type] ?? meal.meal_type}
                    </span>
                    <span className="text-[10px] text-slate-500">{formatMealDate(meal.consumed_at)}</span>
                  </div>
                  <h4 className="text-sm font-bold text-white mt-1">{meal.title}</h4>
                </div>
                <div className="flex items-center space-x-3 shrink-0">
                  <span className="text-base font-extrabold text-amber-400">{meal.total_calories} kcal</span>
                  <button
                    onClick={() => handleDeleteMeal(meal)}
                    title="Excluir refeição"
                    aria-label="Excluir refeição"
                    className="p-1.5 rounded-lg bg-dark-800 text-rose-400 hover:bg-rose-500/20 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 text-xs text-slate-400 pt-1 border-t border-slate-800/80">
                <span>Proteína: <strong className="text-blue-400">{fmtG(meal.total_protein_g)}</strong></span>
                <span>Carboidratos: <strong className="text-emerald-400">{fmtG(meal.total_carbs_g)}</strong></span>
                <span>Gorduras: <strong className="text-purple-400">{fmtG(meal.total_fats_g)}</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Modal Add Meal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Cadastrar Refeição</h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-white" aria-label="Fechar">✕</button>
            </div>

            <form onSubmit={handleSaveMeal} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Tipo de Refeição</label>
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  aria-label="Tipo de refeição"
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  <option value="breakfast">Café da Manhã</option>
                  <option value="lunch">Almoço</option>
                  <option value="dinner">Jantar</option>
                  <option value="snack">Lanche</option>
                  <option value="pre_workout">Pré-Treino</option>
                  <option value="post_workout">Pós-Treino</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Título da Refeição*</label>
                <input
                  type="text"
                  required
                  value={mealTitle}
                  onChange={(e) => setMealTitle(e.target.value)}
                  placeholder="Ex: Frango com Batata Doce"
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Data e Hora</label>
                <input
                  type="datetime-local"
                  value={mealDateTime}
                  max={nowLocalInput()}
                  onChange={(e) => setMealDateTime(e.target.value)}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Calorias (kcal)*</label>
                  <input
                    type="number"
                    min="1"
                    max="10000"
                    required
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="Ex: 500"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Proteínas (g)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    placeholder="Ex: 40"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Carboidratos (g)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    placeholder="Ex: 50"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Gorduras (g)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={fats}
                    onChange={(e) => setFats(e.target.value)}
                    placeholder="Ex: 12"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              {hasMacros && (
                <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-slate-300 leading-relaxed">
                  Macros informados totalizam aproximadamente <strong>{Math.round(macroKcal)} kcal</strong>
                  {calories && isFinite(parseInt(calories, 10)) && Math.abs(macroKcal - parseInt(calories, 10)) > Math.max(100, parseInt(calories, 10) * 0.2)
                    ? ' — confira se as calorias batem com a soma dos macros.'
                    : '.'}
                </div>
              )}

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
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 shadow-glow-emerald"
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
