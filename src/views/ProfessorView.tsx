import React, { useEffect, useMemo, useState } from 'react';
import {
  Profile,
  Workout,
  WorkoutCategory,
  WorkoutExercise,
  Meal,
  MealType,
  Supplement
} from '../types';
import {
  createExerciseFromOption,
  getExerciseMuscleGroups,
  searchExerciseOptions,
  ExerciseSearchOption
} from '../lib/ai-coach';
import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  GraduationCap,
  Loader2,
  Package,
  Pencil,
  Pill,
  Plus,
  Save,
  Search,
  Trash2,
  Users,
  UtensilsCrossed,
  X
} from 'lucide-react';

interface ProfessorViewProps {
  professor: Profile;
  students: Profile[];
  workouts: Workout[];
  meals: Meal[];
  supplements: Supplement[];
  onSaveWorkout: (workout: Workout) => Promise<void>;
  onDeleteWorkout: (workoutId: string) => Promise<void>;
  onSaveMeal: (meal: Meal) => Promise<void>;
  onDeleteMeal: (mealId: string) => Promise<void>;
  onSaveSupplement: (supp: Supplement) => Promise<void>;
  onDeleteSupplement: (suppId: string) => Promise<void>;
}

type ProfessorSection = 'workouts' | 'diet' | 'supplements';

const WEEK_DAYS = [
  { id: 1, label: 'Seg' },
  { id: 2, label: 'Ter' },
  { id: 3, label: 'Qua' },
  { id: 4, label: 'Qui' },
  { id: 5, label: 'Sex' },
  { id: 6, label: 'Sáb' },
  { id: 7, label: 'Dom' }
];

const CATEGORIES: WorkoutCategory[] = ['Push', 'Pull', 'Legs', 'Full Body', 'Cardio', 'Upper', 'Lower'];

const DIFFICULTIES: { value: Workout['difficulty']; label: string }[] = [
  { value: 'iniciante', label: 'Iniciante' },
  { value: 'intermediary', label: 'Intermediário' },
  { value: 'avancado', label: 'Avançado' }
];

const MEAL_TYPES: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Café da Manhã' },
  { value: 'lunch', label: 'Almoço' },
  { value: 'dinner', label: 'Jantar' },
  { value: 'snack', label: 'Lanche' },
  { value: 'pre_workout', label: 'Pré-Treino' },
  { value: 'post_workout', label: 'Pós-Treino' }
];

const MEAL_LABELS: Record<MealType, string> = MEAL_TYPES.reduce(
  (acc, item) => ({ ...acc, [item.value]: item.label }),
  {} as Record<MealType, string>
);

const inputClass = 'w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white text-sm focus:outline-none focus:border-blue-500 transition-colors';

const cloneExercises = (exercises?: WorkoutExercise[]): WorkoutExercise[] =>
  (exercises ?? []).map(ex => ({
    ...ex,
    sets_data: (ex.sets_data ?? []).map(set => ({ ...set }))
  }));

const toDateInput = (iso: string): string => (iso ? iso.slice(0, 10) : new Date().toISOString().slice(0, 10));

export const ProfessorView: React.FC<ProfessorViewProps> = ({
  professor,
  students,
  workouts,
  meals,
  supplements,
  onSaveWorkout,
  onDeleteWorkout,
  onSaveMeal,
  onDeleteMeal,
  onSaveSupplement,
  onDeleteSupplement
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(students[0]?.id ?? null);
  const [section, setSection] = useState<ProfessorSection>('workouts');

  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingWorkout, setEditingWorkout] = useState<Workout | null>(null);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>('Full Body');
  const [difficulty, setDifficulty] = useState<Workout['difficulty']>('intermediary');
  const [duration, setDuration] = useState(60);
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [exercises, setExercises] = useState<WorkoutExercise[]>([]);

  const [exerciseQuery, setExerciseQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Diet (meals) builder
  const [mealModalOpen, setMealModalOpen] = useState(false);
  const [editingMeal, setEditingMeal] = useState<Meal | null>(null);
  const [mealType, setMealType] = useState<MealType>('breakfast');
  const [mealTitle, setMealTitle] = useState('');
  const [mealDate, setMealDate] = useState(toDateInput(new Date().toISOString()));
  const [calories, setCalories] = useState('');
  const [protein, setProtein] = useState('');
  const [carbs, setCarbs] = useState('');
  const [fats, setFats] = useState('');
  const [mealNotes, setMealNotes] = useState('');
  const [mealSaving, setMealSaving] = useState(false);
  const [mealError, setMealError] = useState('');

  // Supplements builder
  const [suppModalOpen, setSuppModalOpen] = useState(false);
  const [editingSupplement, setEditingSupplement] = useState<Supplement | null>(null);
  const [suppName, setSuppName] = useState('');
  const [suppDosage, setSuppDosage] = useState('');
  const [suppRecipe, setSuppRecipe] = useState('');
  const [suppTime, setSuppTime] = useState('');
  const [suppStock, setSuppStock] = useState('30');
  const [suppIsCustom, setSuppIsCustom] = useState(false);
  const [suppNotes, setSuppNotes] = useState('');
  const [suppSaving, setSuppSaving] = useState(false);
  const [suppError, setSuppError] = useState('');

  const muscleGroups = useMemo(() => getExerciseMuscleGroups(), []);

  useEffect(() => {
    if (!selectedId || !students.some(student => student.id === selectedId)) {
      setSelectedId(students[0]?.id ?? null);
    }
  }, [students, selectedId]);

  useEffect(() => {
    setBuilderOpen(false);
    setMealModalOpen(false);
    setSuppModalOpen(false);
  }, [selectedId]);

  const selectedStudent = students.find(student => student.id === selectedId) ?? null;
  const studentWorkouts = workouts.filter(workout => workout.profile_id === selectedId);
  const studentMeals = meals
    .filter(meal => meal.profile_id === selectedId)
    .sort((a, b) => b.consumed_at.localeCompare(a.consumed_at));
  const studentSupplements = supplements.filter(supp => supp.profile_id === selectedId);

  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
  const isMealToday = (consumedAt: string) => {
    const d = new Date(consumedAt);
    return !isNaN(d.getTime()) && d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
  };
  const todayStudentMeals = studentMeals.filter(meal => isMealToday(meal.consumed_at));
  const dietTotals = todayStudentMeals.reduce(
    (acc, meal) => ({
      calories: acc.calories + meal.total_calories,
      protein: acc.protein + meal.total_protein_g,
      carbs: acc.carbs + meal.total_carbs_g,
      fats: acc.fats + meal.total_fats_g
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 }
  );

  const exerciseResults = useMemo(
    () => searchExerciseOptions(exerciseQuery, muscleFilter || undefined).slice(0, 12),
    [exerciseQuery, muscleFilter]
  );

  const resetBuilder = () => {
    setEditingWorkout(null);
    setTitle('');
    setSubtitle('');
    setCategory('Full Body');
    setDifficulty('intermediary');
    setDuration(60);
    setDays([1, 3, 5]);
    setExercises([]);
    setExerciseQuery('');
    setMuscleFilter('');
    setError('');
  };

  const openCreate = () => {
    resetBuilder();
    setBuilderOpen(true);
  };

  const openEdit = (workout: Workout) => {
    setEditingWorkout(workout);
    setTitle(workout.title);
    setSubtitle(workout.subtitle ?? '');
    setCategory(workout.category);
    setDifficulty(workout.difficulty);
    setDuration(workout.estimated_duration_min);
    setDays(workout.day_of_week ?? []);
    setExercises(cloneExercises(workout.exercises));
    setExerciseQuery('');
    setMuscleFilter('');
    setError('');
    setBuilderOpen(true);
  };

  const closeBuilder = () => {
    setBuilderOpen(false);
  };

  const addExercise = (option: ExerciseSearchOption) => {
    setExercises(prev => [...prev, createExerciseFromOption(option, prev.length)]);
  };

  const updateExercise = (exerciseId: string, patch: Partial<WorkoutExercise>) => {
    setExercises(prev =>
      prev.map(ex => {
        if (ex.id !== exerciseId) return ex;
        const next = { ...ex, ...patch };

        if (patch.sets !== undefined) {
          const count = Math.max(1, Math.min(20, Number(patch.sets) || 1));
          next.sets = count;
          next.sets_data = Array.from({ length: count }, (_, i) => ({
            set_number: i + 1,
            reps_target: next.reps_target,
            weight_kg: next.default_weight_kg,
            completed: false
          }));
        }

        if (patch.reps_target !== undefined) {
          next.sets_data = (next.sets_data ?? []).map(set => ({ ...set, reps_target: patch.reps_target as string }));
        }

        if (patch.default_weight_kg !== undefined) {
          next.sets_data = (next.sets_data ?? []).map(set => ({ ...set, weight_kg: Number(patch.default_weight_kg) || 0 }));
        }

        return next;
      })
    );
  };

  const removeExercise = (exerciseId: string) => {
    setExercises(prev => prev.filter(ex => ex.id !== exerciseId));
  };

  const moveExercise = (index: number, direction: -1 | 1) => {
    setExercises(prev => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const toggleDay = (day: number) => {
    setDays(prev => (prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day].sort((a, b) => a - b)));
  };

  const handleSave = async () => {
    setError('');
    if (!selectedId) {
      setError('Selecione um aluno.');
      return;
    }
    if (!title.trim()) {
      setError('Informe o nome do treino.');
      return;
    }
    if (exercises.length === 0) {
      setError('Adicione pelo menos um exercício.');
      return;
    }

    const workoutId = editingWorkout?.id ?? `wkt-prof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const finalExercises = exercises.map((ex, index) => ({
      ...ex,
      workout_id: workoutId,
      order_index: index + 1,
      completed: false
    }));

    const payload: Workout = {
      id: workoutId,
      profile_id: selectedId,
      title: title.trim(),
      subtitle: subtitle.trim() || undefined,
      category,
      day_of_week: days,
      estimated_duration_min: Math.max(5, Number(duration) || 60),
      difficulty,
      ai_generated: editingWorkout?.ai_generated ?? false,
      is_active: true,
      is_completed: false,
      last_completed_at: editingWorkout?.last_completed_at ?? null,
      notes: editingWorkout?.notes,
      exercises: finalExercises
    };

    setSaving(true);
    try {
      await onSaveWorkout(payload);
      setBuilderOpen(false);
    } catch (err: any) {
      setError(err?.message || 'Não foi possível salvar o treino.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (workout: Workout) => {
    if (!window.confirm(`Excluir o treino "${workout.title}" de ${selectedStudent?.name ?? 'aluno'}?`)) return;
    try {
      await onDeleteWorkout(workout.id);
    } catch (err: any) {
      window.alert(err?.message || 'Não foi possível excluir o treino.');
    }
  };

  // ── Diet handlers ─────────────────────────────────────────────
  const resetMealForm = () => {
    setEditingMeal(null);
    setMealType('breakfast');
    setMealTitle('');
    setMealDate(toDateInput(new Date().toISOString()));
    setCalories('');
    setProtein('');
    setCarbs('');
    setFats('');
    setMealNotes('');
    setMealError('');
  };

  const openCreateMeal = () => {
    resetMealForm();
    setMealModalOpen(true);
  };

  const openEditMeal = (meal: Meal) => {
    setEditingMeal(meal);
    setMealType(meal.meal_type);
    setMealTitle(meal.title);
    setMealDate(toDateInput(meal.consumed_at));
    setCalories(String(meal.total_calories));
    setProtein(String(meal.total_protein_g));
    setCarbs(String(meal.total_carbs_g));
    setFats(String(meal.total_fats_g));
    setMealNotes(meal.notes ?? '');
    setMealError('');
    setMealModalOpen(true);
  };

  const handleSaveMeal = async () => {
    setMealError('');
    if (!selectedId) {
      setMealError('Selecione um aluno.');
      return;
    }
    if (!mealTitle.trim()) {
      setMealError('Informe o nome da refeição.');
      return;
    }
    const kcal = Number(calories);
    if (!kcal || kcal <= 0) {
      setMealError('Informe um valor de calorias válido.');
      return;
    }

    const date = mealDate || todayStr;
    const payload: Meal = {
      id: editingMeal?.id ?? `meal-prof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      profile_id: selectedId,
      meal_type: mealType,
      title: mealTitle.trim(),
      consumed_at: `${date}T12:00:00.000Z`,
      total_calories: Math.round(kcal),
      total_protein_g: Number(protein) || 0,
      total_carbs_g: Number(carbs) || 0,
      total_fats_g: Number(fats) || 0,
      notes: mealNotes.trim() || undefined
    };

    setMealSaving(true);
    try {
      await onSaveMeal(payload);
      setMealModalOpen(false);
    } catch (err: any) {
      setMealError(err?.message || 'Não foi possível salvar a refeição.');
    } finally {
      setMealSaving(false);
    }
  };

  const handleDeleteMeal = async (meal: Meal) => {
    if (!window.confirm(`Excluir a refeição "${meal.title}" de ${selectedStudent?.name ?? 'aluno'}?`)) return;
    try {
      await onDeleteMeal(meal.id);
    } catch (err: any) {
      window.alert(err?.message || 'Não foi possível excluir a refeição.');
    }
  };

  // ── Supplement handlers ───────────────────────────────────────
  const resetSuppForm = () => {
    setEditingSupplement(null);
    setSuppName('');
    setSuppDosage('');
    setSuppRecipe('');
    setSuppTime('');
    setSuppStock('30');
    setSuppIsCustom(false);
    setSuppNotes('');
    setSuppError('');
  };

  const openCreateSupplement = () => {
    resetSuppForm();
    setSuppModalOpen(true);
  };

  const openEditSupplement = (supp: Supplement) => {
    setEditingSupplement(supp);
    setSuppName(supp.name);
    setSuppDosage(supp.dosage);
    setSuppRecipe(supp.recipe_formula ?? '');
    setSuppTime(supp.recommended_time);
    setSuppStock(String(supp.current_stock_doses));
    setSuppIsCustom(supp.is_custom_blend);
    setSuppNotes(supp.notes ?? '');
    setSuppError('');
    setSuppModalOpen(true);
  };

  const handleSaveSupplement = async () => {
    setSuppError('');
    if (!selectedId) {
      setSuppError('Selecione um aluno.');
      return;
    }
    if (!suppName.trim()) {
      setSuppError('Informe o nome do suplemento.');
      return;
    }
    if (!suppDosage.trim()) {
      setSuppError('Informe a dosagem recomendada.');
      return;
    }

    const payload: Supplement = {
      id: editingSupplement?.id ?? `supp-prof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      profile_id: selectedId,
      name: suppName.trim(),
      is_custom_blend: suppIsCustom,
      dosage: suppDosage.trim(),
      recipe_formula: suppRecipe.trim() || undefined,
      recommended_time: suppTime.trim() || 'Horário habitual',
      current_stock_doses: Math.max(0, Number(suppStock) || 0),
      min_stock_alert: editingSupplement?.min_stock_alert ?? 7,
      unit: editingSupplement?.unit || 'doses',
      notes: suppNotes.trim() || undefined,
      is_active: true
    };

    setSuppSaving(true);
    try {
      await onSaveSupplement(payload);
      setSuppModalOpen(false);
    } catch (err: any) {
      setSuppError(err?.message || 'Não foi possível salvar o suplemento.');
    } finally {
      setSuppSaving(false);
    }
  };

  const handleDeleteSupplement = async (supp: Supplement) => {
    if (!window.confirm(`Excluir o suplemento "${supp.name}" de ${selectedStudent?.name ?? 'aluno'}?`)) return;
    try {
      await onDeleteSupplement(supp.id);
    } catch (err: any) {
      window.alert(err?.message || 'Não foi possível excluir o suplemento.');
    }
  };

  const headerActions: Record<ProfessorSection, { label: string; onClick: () => void; icon: React.ReactNode }> = {
    workouts: { label: 'Novo Treino', onClick: openCreate, icon: <Dumbbell className="w-4 h-4" /> },
    diet: { label: 'Nova Refei??o', onClick: openCreateMeal, icon: <UtensilsCrossed className="w-4 h-4" /> },
    supplements: { label: 'Novo Suplemento', onClick: openCreateSupplement, icon: <Pill className="w-4 h-4" /> }
  };

  const currentAction = headerActions[section];

  return (
    <div className="space-y-6 pb-16">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <GraduationCap className="w-6 h-6 text-emerald-400" />
            <span>Meus Alunos</span>
          </h2>
          <p className="text-xs text-slate-400">
            Monte treinos, insira a dieta e os suplementos dos alunos vinculados a voc?, {professor.nickname || professor.name}.
          </p>
        </div>
        <button
          onClick={currentAction.onClick}
          disabled={!selectedStudent}
          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center space-x-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {currentAction.icon}
          <span>{currentAction.label}</span>
        </button>
      </div>

      {students.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 border border-slate-800 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-500 mx-auto" />
          <h3 className="text-base font-bold text-white">Nenhum aluno vinculado</h3>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            O aluno precisa selecionar voc? como professor no cadastro ou em <span className="text-emerald-400 font-semibold">Perfil &gt; Professor</span>.
            Ap?s o v?nculo, ele aparecer? aqui para montagem de treinos, dieta e suplementos.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-4">
          <div className="glass-card rounded-2xl p-4 border border-slate-800 space-y-2 h-fit">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1">Alunos vinculados</h3>
            {students.map(student => {
              const count = workouts.filter(w => w.profile_id === student.id).length;
              const isSelected = student.id === selectedId;
              return (
                <button
                  key={student.id}
                  onClick={() => setSelectedId(student.id)}
                  className={`w-full flex items-center space-x-3 p-2.5 rounded-xl border text-left transition-colors ${
                    isSelected
                      ? 'bg-emerald-600/15 border-emerald-500/40'
                      : 'bg-dark-850 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-600 overflow-hidden shrink-0">
                    {student.avatar_url ? (
                      <img src={student.avatar_url} alt={student.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white text-sm font-bold">
                        {student.name.charAt(0)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={`text-sm font-bold truncate ${isSelected ? 'text-emerald-200' : 'text-white'}`}>
                      {student.nickname || student.name}
                    </p>
                    <p className="text-[11px] text-slate-500">{count} treino(s)</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-3">
            {selectedStudent && (
              <div className="glass-card rounded-2xl p-4 border border-slate-800 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">{selectedStudent.nickname || selectedStudent.name}</h3>
                  <p className="text-xs text-slate-400">
                    {studentWorkouts.length} treino(s) ? {studentMeals.length} refei??o(?es) ? {studentSupplements.length} suplemento(s)
                  </p>
                </div>
                <Dumbbell className="w-5 h-5 text-emerald-400" />
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setSection('workouts')}
                className={`flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  section === 'workouts'
                    ? 'bg-emerald-600/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-dark-850 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Dumbbell className="w-4 h-4" />
                <span>Treinos</span>
              </button>
              <button
                onClick={() => setSection('diet')}
                className={`flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  section === 'diet'
                    ? 'bg-emerald-600/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-dark-850 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <UtensilsCrossed className="w-4 h-4" />
                <span>Dieta</span>
              </button>
              <button
                onClick={() => setSection('supplements')}
                className={`flex items-center justify-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  section === 'supplements'
                    ? 'bg-emerald-600/15 border-emerald-500/40 text-emerald-200'
                    : 'bg-dark-850 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Pill className="w-4 h-4" />
                <span>Suplementos</span>
              </button>
            </div>

            {section === 'workouts' && (
              <>
                {studentWorkouts.length === 0 ? (
                  <div className="glass-card rounded-2xl p-8 border border-slate-800 text-center space-y-2">
                    <Dumbbell className="w-8 h-8 text-slate-500 mx-auto" />
                    <h3 className="text-sm font-bold text-white">Sem treinos</h3>
                    <p className="text-xs text-slate-400">
                      Clique em <span className="text-emerald-400 font-semibold">Novo Treino</span> para montar a ficha.
                    </p>
                  </div>
                ) : (
                  studentWorkouts.map(workout => (
                    <div key={workout.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-sm font-bold text-white">{workout.title}</h3>
                          {workout.subtitle && <p className="text-xs text-slate-400">{workout.subtitle}</p>}
                          <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[11px]">
                            <span className="px-2 py-0.5 rounded-lg bg-blue-500/10 border border-blue-500/30 text-blue-300 font-semibold">
                              {workout.category}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-dark-850 border border-slate-700 text-slate-300 font-semibold capitalize">
                              {DIFFICULTIES.find(d => d.value === workout.difficulty)?.label ?? workout.difficulty}
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-dark-850 border border-slate-700 text-slate-300 font-semibold flex items-center space-x-1">
                              <Clock className="w-3 h-3" />
                              <span>{workout.estimated_duration_min} min</span>
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-dark-850 border border-slate-700 text-slate-300 font-semibold flex items-center space-x-1">
                              <CalendarDays className="w-3 h-3" />
                              <span>
                                {(workout.day_of_week ?? []).map(d => WEEK_DAYS.find(w => w.id === d)?.label).filter(Boolean).join(', ') || 'Livre'}
                              </span>
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-1.5 shrink-0">
                          <button
                            onClick={() => openEdit(workout)}
                            className="p-2 rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-300 hover:bg-blue-600/25 transition-colors"
                            title="Editar treino"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(workout)}
                            className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 transition-colors"
                            title="Excluir treino"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(workout.exercises ?? []).map(ex => (
                          <div key={ex.id} className="p-2.5 rounded-xl bg-dark-850 border border-slate-800 text-xs">
                            <p className="font-bold text-white">{ex.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {ex.muscle_group} ? {ex.exercise_type === 'cardio' ? `${ex.duration_minutes ?? ex.reps_target} min` : `${ex.sets}x ${ex.reps_target}`}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </>
            )}

            {section === 'diet' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                  <div className="glass-card rounded-2xl p-3 border border-slate-800">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Calorias</span>
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                    </div>
                    <div className="text-lg font-extrabold text-white">{Math.round(dietTotals.calories)}</div>
                    <div className="text-[10px] text-slate-500">Meta: {selectedStudent?.daily_calorie_target ?? 0} kcal</div>
                  </div>
                  <div className="glass-card rounded-2xl p-3 border border-slate-800">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Proteínas</span>
                      <Flame className="w-3.5 h-3.5 text-blue-400" />
                    </div>
                    <div className="text-lg font-extrabold text-blue-400">{Math.round(dietTotals.protein)}g</div>
                    <div className="text-[10px] text-slate-500">Meta: {selectedStudent?.daily_protein_target_g ?? 0}g</div>
                  </div>
                  <div className="glass-card rounded-2xl p-3 border border-slate-800">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Carboidratos</span>
                      <Flame className="w-3.5 h-3.5 text-emerald-400" />
                    </div>
                    <div className="text-lg font-extrabold text-emerald-400">{Math.round(dietTotals.carbs)}g</div>
                    <div className="text-[10px] text-slate-500">Meta: {selectedStudent?.daily_carb_target_g ?? 0}g</div>
                  </div>
                  <div className="glass-card rounded-2xl p-3 border border-slate-800">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>Gorduras</span>
                      <Flame className="w-3.5 h-3.5 text-purple-400" />
                    </div>
                    <div className="text-lg font-extrabold text-purple-400">{Math.round(dietTotals.fats)}g</div>
                    <div className="text-[10px] text-slate-500">Meta: {selectedStudent?.daily_fat_target_g ?? 0}g</div>
                  </div>
                </div>

                {studentMeals.length === 0 ? (
                  <div className="glass-card rounded-2xl p-8 border border-slate-800 text-center space-y-2">
                    <UtensilsCrossed className="w-8 h-8 text-slate-500 mx-auto" />
                    <h3 className="text-sm font-bold text-white">Nenhuma refei??o cadastrada</h3>
                    <p className="text-xs text-slate-400">
                      Clique em <span className="text-emerald-400 font-semibold">Nova Refei??o</span> para inserir a dieta do aluno.
                    </p>
                  </div>
                ) : (
                  studentMeals.map(meal => (
                    <div key={meal.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-dark-800 text-slate-400">
                            {MEAL_LABELS[meal.meal_type] ?? meal.meal_type}
                          </span>
                          <h3 className="text-sm font-bold text-white mt-1">{meal.title}</h3>
                          <p className="text-[11px] text-slate-500 flex items-center space-x-1 mt-0.5">
                            <CalendarDays className="w-3 h-3" />
                            <span>{new Date(meal.consumed_at).toLocaleDateString('pt-BR')}</span>
                          </p>
                        </div>
                        <div className="flex items-center space-x-1.5 shrink-0">
                          <button
                            onClick={() => openEditMeal(meal)}
                            className="p-2 rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-300 hover:bg-blue-600/25 transition-colors"
                            title="Editar refeição"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteMeal(meal)}
                            className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 transition-colors"
                            title="Excluir refeição"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                        <span className="text-amber-400 font-bold">{meal.total_calories} kcal</span>
                        <span>Proteína: <strong className="text-blue-400">{meal.total_protein_g}g</strong></span>
                        <span>Carboidratos: <strong className="text-emerald-400">{meal.total_carbs_g}g</strong></span>
                        <span>Gorduras: <strong className="text-purple-400">{meal.total_fats_g}g</strong></span>
                      </div>
                      {meal.notes && <p className="text-[11px] text-slate-400 italic">{meal.notes}</p>}
                    </div>
                  ))
                )}
              </div>
            )}

            {section === 'supplements' && (
              <div className="space-y-3">
                {studentSupplements.length === 0 ? (
                  <div className="glass-card rounded-2xl p-8 border border-slate-800 text-center space-y-2">
                    <Pill className="w-8 h-8 text-slate-500 mx-auto" />
                    <h3 className="text-sm font-bold text-white">Nenhum suplemento cadastrado</h3>
                    <p className="text-xs text-slate-400">
                      Clique em <span className="text-emerald-400 font-semibold">Novo Suplemento</span> para indicar os suplementos do aluno.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {studentSupplements.map(supp => (
                      <div key={supp.id} className="glass-card rounded-2xl p-4 border border-slate-800 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center space-x-1.5">
                              <h3 className="text-sm font-bold text-white truncate">{supp.name}</h3>
                              {supp.is_custom_blend && (
                                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                                  Exclusivo
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-amber-300 font-semibold">{supp.dosage}</p>
                          </div>
                          <div className="flex items-center space-x-1.5 shrink-0">
                            <button
                              onClick={() => openEditSupplement(supp)}
                              className="p-2 rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-300 hover:bg-blue-600/25 transition-colors"
                              title="Editar suplemento"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteSupplement(supp)}
                              className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 transition-colors"
                              title="Excluir suplemento"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-400 flex items-center space-x-1">
                          <Clock className="w-3 h-3" />
                          <span>{supp.recommended_time}</span>
                        </p>
                        {supp.recipe_formula && (
                          <p className="text-[11px] text-slate-400 italic">{supp.recipe_formula}</p>
                        )}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                          <span className="text-[11px] text-slate-400 flex items-center space-x-1">
                            <Package className="w-3 h-3" />
                            <span>Estoque: <strong className="text-white">{supp.current_stock_doses} {supp.unit}</strong></span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {builderOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto">
            <div className="sticky top-0 z-10 bg-dark-900 border-b border-slate-800 px-5 py-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">{editingWorkout ? 'Editar Treino' : 'Montar Novo Treino'}</h3>
                <p className="text-xs text-slate-400">
                  Aluno: {selectedStudent?.nickname || selectedStudent?.name || '?'}
                </p>
              </div>
              <button onClick={closeBuilder} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {error && (
                <div className="flex items-start space-x-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-3">
                <input
                  className={inputClass}
                  placeholder="Nome do treino (ex.: Treino A - Peito e Tr?ceps)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
                <input
                  className={inputClass}
                  placeholder="Subt?tulo ou foco (opcional)"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <select className={inputClass} value={category} onChange={(e) => setCategory(e.target.value as WorkoutCategory)}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select className={inputClass} value={difficulty} onChange={(e) => setDifficulty(e.target.value as Workout['difficulty'])}>
                    {DIFFICULTIES.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                  <div className="relative">
                    <Clock className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
                    <input
                      className={inputClass + ' pl-9'}
                      type="number"
                      min={5}
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value) || 0)}
                      placeholder="Minutos"
                    />
                  </div>
                  <div className="flex items-center justify-center rounded-xl bg-dark-850 border border-slate-700 text-xs text-slate-400 font-semibold">
                    {exercises.length} exerc?cio(s)
                  </div>
                </div>

                <div>
                  <p className="text-xs text-slate-400 mb-1.5">Quantidade por semana</p>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setDays(WEEK_DAYS.slice(0, n).map(d => d.id))}
                        className={`w-9 h-9 rounded-lg border text-xs font-bold transition-colors ${
                          days.length === n
                            ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                            : 'bg-dark-850 border-slate-700 text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-slate-400 mb-1.5">Dias da semana (ajuste fino)</p>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEK_DAYS.map(day => {
                      const active = days.includes(day.id);
                      return (
                        <button
                          key={day.id}
                          type="button"
                          onClick={() => toggleDay(day.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                            active
                              ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                              : 'bg-dark-850 border-slate-700 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {day.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-3">
                <div className="flex items-center space-x-2">
                  <Search className="w-4 h-4 text-emerald-400" />
                  <h4 className="text-sm font-bold text-white">Coach IA - Buscar exerc?cios</h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px] gap-2">
                  <input
                    className={inputClass}
                    placeholder="Buscar por nome ou grupo muscular..."
                    value={exerciseQuery}
                    onChange={(e) => setExerciseQuery(e.target.value)}
                  />
                  <select className={inputClass} value={muscleFilter} onChange={(e) => setMuscleFilter(e.target.value)}>
                    <option value="">Todos os grupos</option>
                    {muscleGroups.map(group => <option key={group} value={group}>{group}</option>)}
                  </select>
                </div>

                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                  {exerciseResults.length === 0 ? (
                    <p className="text-xs text-slate-500 p-2">Nenhum exerc?cio encontrado.</p>
                  ) : (
                    exerciseResults.map(option => (
                      <div key={option.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-dark-850 border border-slate-800">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{option.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {option.muscle_group} ? {option.exercise_type === 'cardio' ? option.reps_target : `${option.sets}x ${option.reps_target}`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => addExercise(option)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center space-x-1 shrink-0"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Adicionar</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="border-t border-slate-800 pt-4 space-y-2">
                <h4 className="text-sm font-bold text-white">Exerc?cios do treino</h4>
                {exercises.length === 0 ? (
                  <p className="text-xs text-slate-500 p-2">
                    Use a busca acima para adicionar exerc?cios ao treino do aluno.
                  </p>
                ) : (
                  exercises.map((ex, index) => (
                    <div key={ex.id} className="p-3 rounded-xl bg-dark-850 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{ex.name}</p>
                          <p className="text-[11px] text-slate-500">{ex.muscle_group}</p>
                        </div>
                        <div className="flex items-center space-x-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveExercise(index, -1)}
                            disabled={index === 0}
                            className="p-1.5 rounded-lg bg-dark-800 border border-slate-700 text-slate-400 hover:text-white disabled:opacity-40"
                            title="Mover para cima"
                          >
                            <ChevronUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveExercise(index, 1)}
                            disabled={index === exercises.length - 1}
                            className="p-1.5 rounded-lg bg-dark-800 border border-slate-700 text-slate-400 hover:text-white disabled:opacity-40"
                            title="Mover para baixo"
                          >
                            <ChevronDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeExercise(ex.id)}
                            className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
                            title="Remover exercício"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                        <label className="space-y-1">
                          <span className="text-slate-500 block">Séries</span>
                          <input
                            className="w-full bg-dark-800 border border-slate-700 rounded-lg p-2 text-white"
                            type="number"
                            min={1}
                            max={20}
                            value={ex.sets}
                            onChange={(e) => updateExercise(ex.id, { sets: Number(e.target.value) || 1 })}
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-slate-500 block">Repeti??es</span>
                          <input
                            className="w-full bg-dark-800 border border-slate-700 rounded-lg p-2 text-white"
                            value={ex.reps_target}
                            onChange={(e) => updateExercise(ex.id, { reps_target: e.target.value })}
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-slate-500 block">Carga (kg)</span>
                          <input
                            className="w-full bg-dark-800 border border-slate-700 rounded-lg p-2 text-white"
                            type="number"
                            min={0}
                            value={ex.default_weight_kg}
                            onChange={(e) => updateExercise(ex.id, { default_weight_kg: Number(e.target.value) || 0 })}
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-slate-500 block">Descanso (s)</span>
                          <input
                            className="w-full bg-dark-800 border border-slate-700 rounded-lg p-2 text-white"
                            type="number"
                            min={0}
                            value={ex.rest_time_seconds}
                            onChange={(e) => updateExercise(ex.id, { rest_time_seconds: Number(e.target.value) || 0 })}
                          />
                        </label>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={closeBuilder}
                  className="px-4 py-2.5 rounded-xl bg-dark-850 border border-slate-700 text-slate-300 text-sm font-bold hover:text-white transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center space-x-2 disabled:opacity-60"
                >
                  {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Salvar Treino</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {mealModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">{editingMeal ? 'Editar Refei??o' : 'Inserir Refei??o'}</h3>
                <p className="text-xs text-slate-400">Aluno: {selectedStudent?.nickname || selectedStudent?.name || '?'}</p>
              </div>
              <button onClick={() => setMealModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {mealError && (
              <div className="flex items-start space-x-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{mealError}</span>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Tipo de Refei??o</label>
                  <select
                    value={mealType}
                    onChange={(e) => setMealType(e.target.value as MealType)}
                    className={inputClass}
                  >
                    {MEAL_TYPES.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Data</label>
                  <input
                    type="date"
                    value={mealDate}
                    onChange={(e) => setMealDate(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">T?tulo da Refei??o*</label>
                <input
                  type="text"
                  value={mealTitle}
                  onChange={(e) => setMealTitle(e.target.value)}
                  placeholder="Ex: Frango com Batata Doce"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Calorias (kcal)*</label>
                  <input
                    type="number"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="Ex: 500"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Proteínas (g)</label>
                  <input
                    type="number"
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    placeholder="Ex: 40"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Carboidratos (g)</label>
                  <input
                    type="number"
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    placeholder="Ex: 50"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Gorduras (g)</label>
                  <input
                    type="number"
                    value={fats}
                    onChange={(e) => setFats(e.target.value)}
                    placeholder="Ex: 12"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Anota??es (opcional)</label>
                <textarea
                  value={mealNotes}
                  onChange={(e) => setMealNotes(e.target.value)}
                  rows={2}
                  placeholder="Ex: Substituir arroz por quinoa"
                  className={inputClass}
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setMealModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveMeal}
                  disabled={mealSaving}
                  className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white font-bold hover:bg-emerald-500 flex items-center justify-center space-x-2 disabled:opacity-60"
                >
                  {mealSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Salvar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {suppModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">{editingSupplement ? 'Editar Suplemento' : 'Inserir Suplemento'}</h3>
                <p className="text-xs text-slate-400">Aluno: {selectedStudent?.nickname || selectedStudent?.name || '?'}</p>
              </div>
              <button onClick={() => setSuppModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {suppError && (
              <div className="flex items-start space-x-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{suppError}</span>
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Nome do Suplemento*</label>
                <input
                  type="text"
                  value={suppName}
                  onChange={(e) => setSuppName(e.target.value)}
                  placeholder="Ex: Vitamina D3 ou F?rmula Personalizada"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Dosagem Diária*</label>
                <input
                  type="text"
                  value={suppDosage}
                  onChange={(e) => setSuppDosage(e.target.value)}
                  placeholder="Ex: 1 c?psula ou 1 scoop (15g)"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Receita / Composi??o (se manipulado)</label>
                <textarea
                  value={suppRecipe}
                  onChange={(e) => setSuppRecipe(e.target.value)}
                  placeholder="Ex: Creatina 5g + Beta-Alanina 3g..."
                  rows={2}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Hor?rio de Ingest?o</label>
                  <input
                    type="text"
                    value={suppTime}
                    onChange={(e) => setSuppTime(e.target.value)}
                    placeholder="Ex: Pela manh?ã"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Estoque (doses)</label>
                  <input
                    type="number"
                    min={0}
                    value={suppStock}
                    onChange={(e) => setSuppStock(e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Anota??es (opcional)</label>
                <textarea
                  value={suppNotes}
                  onChange={(e) => setSuppNotes(e.target.value)}
                  rows={2}
                  placeholder="Ex: Tomar com ?gua ap?s o caf? da manh?"
                  className={inputClass}
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="suppIsCustom"
                  checked={suppIsCustom}
                  onChange={(e) => setSuppIsCustom(e.target.checked)}
                  className="rounded text-amber-500 bg-dark-800"
                />
<label htmlFor="suppIsCustom" className="text-slate-300">? uma mistura personalizada exclusiva?</label>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setSuppModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleSaveSupplement}
                  disabled={suppSaving}
                  className="flex-1 py-2.5 rounded-xl bg-amber-600 text-white font-bold hover:bg-amber-500 flex items-center justify-center space-x-2 disabled:opacity-60"
                >
                  {suppSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Salvar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
