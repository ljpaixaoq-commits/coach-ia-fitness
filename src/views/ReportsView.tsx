import React, { useEffect, useMemo, useState } from 'react';
import { Profile, Workout, WorkoutLog, Meal, WaterLog, HealthMetric } from '../types';
import { jsPDF } from 'jspdf';
import {
  BarChart3,
  Download,
  Dumbbell,
  Timer,
  Flame,
  Droplets,
  UtensilsCrossed,
  Scale,
  Target,
  Activity,
  CalendarRange,
  Trophy,
  Users,
  UserX,
  UserCheck,
  ChevronRight,
  Filter,
  GraduationCap
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from 'recharts';

interface ReportsViewProps {
  profile: Profile;
  profiles: Profile[];
  students: Profile[];
  isProfessor: boolean;
  workouts: Workout[];
  workoutLogs: WorkoutLog[];
  meals: Meal[];
  waterLogs: WaterLog[];
  healthMetrics: HealthMetric[];
}

type PeriodPreset = 7 | 30 | 90 | 'custom';

interface DateRange {
  startStr: string;
  endStr: string;
  days: number;
}

// Limite do período personalizado para manter o processamento leve.
const MAX_CUSTOM_DAYS = 180;

interface ReportData {
  workouts: Workout[];
  workoutLogs: WorkoutLog[];
  meals: Meal[];
  waterLogs: WaterLog[];
  healthMetrics: HealthMetric[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (n: number) => String(n).padStart(2, '0');
const toDateStr = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtDateBR = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
};
const fmtDuration = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
};

const parseTargetReps = (target: string): number => {
  const m = target?.match(/(\d+(?:\.\d+)?)\s*(?:-|–)?\s*(\d+(?:\.\d+)?)?/);
  if (!m) return 0;
  const a = parseFloat(m[1]);
  const b = m[2] ? parseFloat(m[2]) : a;
  return (a + b) / 2;
};

const estimate1RM = (weight: number, reps: number) =>
  reps > 0 ? weight * (1 + reps / 30) : weight;

const diffDaysInclusive = (startStr: string, endStr: string) => {
  const s = new Date(`${startStr}T00:00:00`).getTime();
  const e = new Date(`${endStr}T00:00:00`).getTime();
  return Math.floor((e - s) / DAY_MS) + 1;
};

const getPresetRange = (days: number): DateRange => {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  return { startStr: toDateStr(start), endStr: toDateStr(end), days };
};

const tooltipStyle: React.CSSProperties = {
  backgroundColor: 'var(--color-dark-900)',
  borderColor: 'var(--color-dark-700)',
  borderRadius: '0.75rem',
  fontSize: '12px',
  color: 'var(--color-content-primary)'
};

function buildDetailedReport(target: Profile, data: ReportData, range: DateRange) {
  const start = new Date(`${range.startStr}T00:00:00`);
  const startStr = range.startStr;
  const endStr = range.endStr;
  const inRange = (day: string) => day >= startStr && day <= endStr;

  const profileMeals = data.meals.filter((m) => m.profile_id === target.id);
  const profileWater = data.waterLogs.filter((w) => w.profile_id === target.id);
  const targetWorkouts = data.workouts.filter((w) => w.profile_id === target.id);
  const workoutById = new Map(targetWorkouts.map((w) => [w.id, w]));

  const logs = data.workoutLogs
    .filter((l) => l.profile_id === target.id && inRange((l.completed_at || l.started_at || '').slice(0, 10)))
    .sort((a, b) => (a.completed_at || a.started_at).localeCompare(b.completed_at || b.started_at));

  const dayCalories: Record<string, number> = {};
  const dayWater: Record<string, number> = {};

  profileMeals.forEach((m) => {
    const day = m.consumed_at.slice(0, 10);
    if (!inRange(day)) return;
    dayCalories[day] = (dayCalories[day] || 0) + (m.total_calories || 0);
  });

  profileWater.forEach((w) => {
    const day = w.logged_at.slice(0, 10);
    if (!inRange(day)) return;
    dayWater[day] = (dayWater[day] || 0) + (w.amount_ml || 0);
  });

  const totalVolume = logs.reduce((acc, l) => acc + (l.total_volume_kg || 0), 0);
  const totalDuration = logs.reduce((acc, l) => acc + (l.duration_seconds || 0), 0);
  const totalCaloriesBurned = logs.reduce((acc, l) => acc + (l.calories_burned || 0), 0);
  const frequencyPerWeek = range.days > 0 ? logs.length / (range.days / 7) : 0;

  const calorieDays = Object.values(dayCalories);
  const avgCalories = calorieDays.length ? calorieDays.reduce((a, b) => a + b, 0) / calorieDays.length : 0;
  const calorieAdherence =
    target.daily_calorie_target > 0 ? Math.round((avgCalories / target.daily_calorie_target) * 100) : 0;

  const waterDays = Object.values(dayWater);
  const avgWater = waterDays.length ? waterDays.reduce((a, b) => a + b, 0) / waterDays.length : 0;
  const waterAdherence =
    target.daily_water_target_ml > 0 ? Math.round((avgWater / target.daily_water_target_ml) * 100) : 0;

  const metricsInRange = data.healthMetrics
    .filter((m) => m.profile_id === target.id && inRange(m.measured_at.slice(0, 10)) && m.weight_kg != null)
    .sort((a, b) => a.measured_at.localeCompare(b.measured_at));
  const weightStart = metricsInRange[0]?.weight_kg;
  const weightEnd = metricsInRange[metricsInRange.length - 1]?.weight_kg;
  const weightDelta =
    weightStart != null && weightEnd != null && metricsInRange.length > 1 ? weightEnd - weightStart : undefined;

  const numWeeks = Math.ceil(range.days / 7);
  const weekIndex = (day: string) => {
    const d = new Date(`${day}T00:00:00`).getTime();
    return Math.floor((d - start.getTime()) / (7 * DAY_MS));
  };

  const volumeWeeks = Array.from({ length: numWeeks }, (_, i) => ({
    label: `Sem ${i + 1}`,
    volume: 0,
    sessoes: 0
  }));
  logs.forEach((l) => {
    const day = (l.completed_at || l.started_at || '').slice(0, 10);
    const idx = weekIndex(day);
    if (idx >= 0 && idx < numWeeks) {
      volumeWeeks[idx].volume += l.total_volume_kg || 0;
      volumeWeeks[idx].sessoes += 1;
    }
  });

  const buildWeeklyAverage = (map: Record<string, number>) => {
    const buckets = Array.from({ length: numWeeks }, () => ({ sum: 0, count: 0 }));
    Object.entries(map).forEach(([day, val]) => {
      const idx = weekIndex(day);
      if (idx >= 0 && idx < numWeeks) {
        buckets[idx].sum += val;
        buckets[idx].count += 1;
      }
    });
    return buckets.map((b, i) => ({
      label: `Sem ${i + 1}`,
      valor: b.count ? Math.round(b.sum / b.count) : null
    }));
  };

  const calorieSeries = buildWeeklyAverage(dayCalories).map((w) => ({ ...w, meta: target.daily_calorie_target }));
  const waterSeries = buildWeeklyAverage(dayWater).map((w) => ({ ...w, meta: target.daily_water_target_ml }));
  const weightSeries = metricsInRange.map((m) => ({ date: m.measured_at.slice(5, 10), peso: m.weight_kg }));

  // Volume por grupo muscular (distribui o volume real do log conforme a composição do treino)
  const muscleTotals: Record<string, number> = {};
  logs.forEach((log) => {
    const w = log.workout_id ? workoutById.get(log.workout_id) : undefined;
    if (!w || !w.exercises) return;
    const perGroup: Record<string, number> = {};
    let plannedTotal = 0;
    w.exercises.forEach((ex) => {
      const vol = (ex.sets_data || []).reduce(
        (acc, s) => acc + (s.weight_kg || 0) * parseTargetReps(s.reps_target),
        0
      );
      if (vol > 0) {
        perGroup[ex.muscle_group] = (perGroup[ex.muscle_group] || 0) + vol;
        plannedTotal += vol;
      }
    });
    if (plannedTotal <= 0) return;
    const actual = log.total_volume_kg || 0;
    const scale = actual > 0 ? actual / plannedTotal : 0;
    Object.entries(perGroup).forEach(([mg, v]) => {
      muscleTotals[mg] = (muscleTotals[mg] || 0) + v * scale;
    });
  });

  const muscleGroupTotal = Object.values(muscleTotals).reduce((a, b) => a + b, 0);
  const muscleGroups = Object.entries(muscleTotals)
    .map(([name, volume]) => ({
      name,
      volume: Math.round(volume),
      percent: muscleGroupTotal > 0 ? Math.round((volume / muscleGroupTotal) * 100) : 0
    }))
    .sort((a, b) => b.volume - a.volume);

  // Recordes de carga (PRs) a partir das séries configuradas nos treinos do aluno
  const prMap = new Map<string, { exercise: string; muscleGroup: string; bestWeight: number; reps: number; estimated1RM: number }>();
  const setCount: Record<string, number> = {};
  targetWorkouts.forEach((w) => {
    (w.exercises || []).forEach((ex) => {
      (ex.sets_data || []).forEach((s) => {
        const weight = s.weight_kg || 0;
        if (weight <= 0) return;
        const reps = s.reps_completed ?? parseTargetReps(s.reps_target) ?? 0;
        const oneRm = estimate1RM(weight, reps);
        const key = ex.name.toLowerCase().trim();
        setCount[key] = (setCount[key] || 0) + 1;
        const current = prMap.get(key);
        if (!current || oneRm > current.estimated1RM) {
          prMap.set(key, {
            exercise: ex.name,
            muscleGroup: ex.muscle_group,
            bestWeight: weight,
            reps: Math.round(reps),
            estimated1RM: Math.round(oneRm)
          });
        }
      });
    });
  });
  const prs = Array.from(prMap.entries())
    .map(([key, v]) => ({ ...v, sets: setCount[key] }))
    .sort((a, b) => b.estimated1RM - a.estimated1RM);

  const logsDetailed = [...logs].reverse().map((log) => {
    const w = log.workout_id ? workoutById.get(log.workout_id) : undefined;
    const groups = w ? Array.from(new Set((w.exercises || []).map((e) => e.muscle_group))) : [];
    return { ...log, groups };
  });

  return {
    startStr,
    endStr,
    logs: logsDetailed,
    totalVolume,
    totalDuration,
    totalCaloriesBurned,
    frequencyPerWeek,
    avgCalories,
    calorieAdherence,
    avgWater,
    waterAdherence,
    weightStart,
    weightEnd,
    weightDelta,
    volumeWeeks,
    calorieSeries,
    waterSeries,
    weightSeries,
    muscleGroups,
    prs
  };
}

function buildStudentSummary(student: Profile, data: ReportData, range: DateRange) {
  const startStr = range.startStr;
  const endStr = range.endStr;
  const inRange = (day: string) => day >= startStr && day <= endStr;

  const logsInPeriod = data.workoutLogs.filter(
    (l) => l.profile_id === student.id && inRange((l.completed_at || l.started_at || '').slice(0, 10))
  );
  const allLogs = data.workoutLogs
    .filter((l) => l.profile_id === student.id)
    .sort((a, b) => (b.completed_at || b.started_at).localeCompare(a.completed_at || a.started_at));
  const lastLog = allLogs[0];
  const lastDate = lastLog ? new Date(lastLog.completed_at || lastLog.started_at) : null;
  const daysSinceLast = lastDate ? Math.floor((Date.now() - lastDate.getTime()) / DAY_MS) : null;
  const active = daysSinceLast != null && daysSinceLast <= 7;

  const totalVolume = logsInPeriod.reduce((acc, l) => acc + (l.total_volume_kg || 0), 0);
  const frequencyPerWeek = range.days > 0 ? logsInPeriod.length / (range.days / 7) : 0;

  const mealDays: Record<string, number> = {};
  data.meals
    .filter((m) => m.profile_id === student.id && inRange(m.consumed_at.slice(0, 10)))
    .forEach((m) => {
      const day = m.consumed_at.slice(0, 10);
      mealDays[day] = (mealDays[day] || 0) + (m.total_calories || 0);
    });
  const mealValues = Object.values(mealDays);
  const avgCalories = mealValues.length ? mealValues.reduce((a, b) => a + b, 0) / mealValues.length : 0;
  const calorieAdherence =
    student.daily_calorie_target > 0 ? Math.round((avgCalories / student.daily_calorie_target) * 100) : 0;

  const metrics = data.healthMetrics
    .filter((m) => m.profile_id === student.id && inRange(m.measured_at.slice(0, 10)) && m.weight_kg != null)
    .sort((a, b) => a.measured_at.localeCompare(b.measured_at));
  const weightDelta =
    metrics.length > 1 && metrics[0].weight_kg != null && metrics[metrics.length - 1].weight_kg != null
      ? (metrics[metrics.length - 1].weight_kg as number) - (metrics[0].weight_kg as number)
      : undefined;

  return {
    profile: student,
    sessions: logsInPeriod.length,
    frequencyPerWeek,
    totalVolume,
    calorieAdherence,
    hasCalorieData: mealValues.length > 0,
    weightDelta,
    lastWorkoutAt: lastLog ? (lastLog.completed_at || lastLog.started_at) : null,
    daysSinceLast,
    active
  };
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  profile,
  profiles,
  students,
  isProfessor,
  workouts,
  workoutLogs,
  meals,
  waterLogs,
  healthMetrics
}) => {
  const [preset, setPreset] = useState<PeriodPreset>(30);
  const [selection, setSelection] = useState<string>(isProfessor && students.length ? 'all' : profile.id);
  const [muscleFilter, setMuscleFilter] = useState<string>('all');

  const todayStr = toDateStr(new Date());
  const defaultStartStr = toDateStr(new Date(Date.now() - 29 * DAY_MS));
  const [customStart, setCustomStart] = useState<string>(defaultStartStr);
  const [customEnd, setCustomEnd] = useState<string>(todayStr);

  const range = useMemo<DateRange>(() => {
    if (preset === 'custom') {
      let startStr = customStart || defaultStartStr;
      let endStr = customEnd || todayStr;
      if (startStr > endStr) [startStr, endStr] = [endStr, startStr];
      let days = diffDaysInclusive(startStr, endStr);
      if (days > MAX_CUSTOM_DAYS) {
        const e = new Date(`${endStr}T00:00:00`);
        const s = new Date(e);
        s.setDate(s.getDate() - (MAX_CUSTOM_DAYS - 1));
        startStr = toDateStr(s);
        days = MAX_CUSTOM_DAYS;
      }
      return { startStr, endStr, days };
    }
    return getPresetRange(preset);
  }, [preset, customStart, customEnd, defaultStartStr, todayStr]);

  const requestedDays =
    customStart && customEnd
      ? diffDaysInclusive(
          customStart <= customEnd ? customStart : customEnd,
          customStart <= customEnd ? customEnd : customStart
        )
      : 0;
  const exceededLimit = preset === 'custom' && requestedDays > MAX_CUSTOM_DAYS;

  const data: ReportData = useMemo(
    () => ({ workouts, workoutLogs, meals, waterLogs, healthMetrics }),
    [workouts, workoutLogs, meals, waterLogs, healthMetrics]
  );

  const isConsolidated = isProfessor && students.length > 0 && selection === 'all';
  const effectiveSelection = isProfessor ? selection : profile.id;

  const targetProfile = useMemo(() => {
    if (effectiveSelection === 'all') return null;
    if (effectiveSelection === profile.id) return profile;
    return (
      students.find((s) => s.id === effectiveSelection) ||
      profiles.find((p) => p.id === effectiveSelection) ||
      profile
    );
  }, [effectiveSelection, profile, students, profiles]);

  const report = useMemo(
    () => (targetProfile ? buildDetailedReport(targetProfile, data, range) : null),
    [targetProfile, data, range]
  );

  const summaries = useMemo(
    () => (isProfessor && students.length ? students.map((s) => buildStudentSummary(s, data, range)) : []),
    [isProfessor, students, data, range]
  );

  const consolidated = useMemo(() => {
    if (!summaries.length) return null;
    const active = summaries.filter((s) => s.active).length;
    const totalSessions = summaries.reduce((a, b) => a + b.sessions, 0);
    const totalVolumeSum = summaries.reduce((a, b) => a + b.totalVolume, 0);
    const withAdherence = summaries.filter((s) => s.hasCalorieData);
    const avgAdherence = withAdherence.length
      ? Math.round(withAdherence.reduce((a, b) => a + b.calorieAdherence, 0) / withAdherence.length)
      : 0;
    return {
      total: summaries.length,
      active,
      inactive: summaries.length - active,
      totalSessions,
      totalVolume: totalVolumeSum,
      avgAdherence,
      sessionsByStudent: summaries
        .map((s) => ({ name: s.profile.nickname || s.profile.name, sessoes: s.sessions }))
        .sort((a, b) => b.sessoes - a.sessoes)
    };
  }, [summaries]);

  useEffect(() => {
    setMuscleFilter('all');
  }, [effectiveSelection, range.startStr, range.endStr]);

  const targetName = targetProfile ? targetProfile.nickname || targetProfile.name : '';
  const weightGoodWhenNegative = targetProfile?.fitness_goal === 'lose_weight';
  const weightDeltaGood =
    report && report.weightDelta != null
      ? weightGoodWhenNegative
        ? report.weightDelta < 0
        : report.weightDelta > 0
      : null;

  const visibleLogs = report
    ? muscleFilter === 'all'
      ? report.logs
      : report.logs.filter((l) => l.groups.includes(muscleFilter))
    : [];
  const visiblePrs = report
    ? muscleFilter === 'all'
      ? report.prs
      : report.prs.filter((p) => p.muscleGroup === muscleFilter)
    : [];

  const handleExportPdf = () => {
    const doc = new jsPDF();
    let y = 20;
    const write = (txt: string, gap = 7) => {
      doc.text(txt, 14, y);
      y += gap;
    };

    if (isConsolidated && consolidated) {
      doc.setFontSize(18);
      doc.setFont('helvetica', 'bold');
      write('Relatório Consolidado de Alunos', 10);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      write(`Professor: ${profile.nickname || profile.name}`);
      write(`Período: ${fmtDateBR(range.startStr)} a ${fmtDateBR(range.endStr)} (${range.days} dias)`, 12);
      doc.setDrawColor(200);
      doc.line(14, y - 4, 196, y - 4);
      y += 4;
      write(`Alunos: ${consolidated.total} | Ativos: ${consolidated.active} | Inativos: ${consolidated.inactive}`);
      write(`Treinos no período: ${consolidated.totalSessions}`, 12);
      summaries
        .slice()
        .sort((a, b) => b.sessions - a.sessions)
        .forEach((s) => {
          write(
            `${s.profile.nickname || s.profile.name}: ${s.sessions} treinos | ${s.frequencyPerWeek.toFixed(
              1
            )}/sem | ${s.totalVolume.toLocaleString('pt-BR')} kg | ${s.active ? 'Ativo' : 'Inativo'}`
          );
        });
      doc.save(`relatorio-alunos-${range.days}d.pdf`);
      return;
    }

    if (!report) return;

    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    write('Relatório de Período', 10);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    write(targetName);
    write(`Período: ${fmtDateBR(report.startStr)} a ${fmtDateBR(report.endStr)} (${range.days} dias)`, 12);

    doc.setDrawColor(200);
    doc.line(14, y - 4, 196, y - 4);
    y += 4;

    doc.setFont('helvetica', 'bold');
    write('Treino');
    doc.setFont('helvetica', 'normal');
    write(`Treinos concluídos: ${report.logs.length}`);
    write(`Frequência média: ${report.frequencyPerWeek.toFixed(1)} treinos/semana`);
    write(`Volume total: ${report.totalVolume.toLocaleString('pt-BR')} kg`);
    write(`Tempo total: ${fmtDuration(report.totalDuration)}`, 12);

    doc.setFont('helvetica', 'bold');
    write('Nutrição & Hidratação');
    doc.setFont('helvetica', 'normal');
    write(`Média calórica: ${Math.round(report.avgCalories)} kcal/dia`);
    write(`Aderência calórica: ${report.calorieAdherence}%`);
    write(`Aderência hídrica: ${report.waterAdherence}%`, 12);

    doc.setFont('helvetica', 'bold');
    write('Volume por grupo muscular');
    doc.setFont('helvetica', 'normal');
    if (report.muscleGroups.length === 0) write('Sem dados');
    report.muscleGroups.forEach((g) => write(`${g.name}: ${g.volume.toLocaleString('pt-BR')} kg (${g.percent}%)`));
    y += 5;

    doc.setFont('helvetica', 'bold');
    write('Recordes de carga (melhores cargas)');
    doc.setFont('helvetica', 'normal');
    report.prs.slice(0, 10).forEach((p) => {
      write(`${p.exercise} (${p.muscleGroup}): ${p.bestWeight} kg - 1RM est. ${p.estimated1RM} kg`);
    });

    doc.save(`relatorio-${targetName.replace(/\s+/g, '-').toLowerCase()}-${range.days}d.pdf`);
  };

  const periodButtons: { value: PeriodPreset; label: string }[] = [
    { value: 7, label: '7 dias' },
    { value: 30, label: '30 dias' },
    { value: 90, label: '90 dias' },
    { value: 'custom', label: 'Personalizado' }
  ];

  const muscleOptions = report
    ? Array.from(new Set([...report.muscleGroups.map((g) => g.name), ...report.prs.map((p) => p.muscleGroup)])).sort()
    : [];

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <BarChart3 className="w-6 h-6 text-cyan-400" />
            <span>Relatórios</span>
          </h2>
          <p className="text-xs text-slate-400">
            Visão consolidada de treino, nutrição, hidratação, grupos musculares e recordes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center bg-dark-850 border border-slate-700 rounded-xl p-1">
            {periodButtons.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPreset(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  preset === opt.value
                    ? 'bg-cyan-600 text-white shadow-glow-blue'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportPdf}
            className="px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs flex items-center space-x-2 shadow-glow-blue transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      {/* Período personalizado */}
      {preset === 'custom' && (
        <div className="glass-card rounded-2xl p-4 border border-slate-800 flex flex-col sm:flex-row sm:items-end gap-3">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-300 sm:pb-2">
            <CalendarRange className="w-4 h-4 text-cyan-400" />
            <span>Datas</span>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">De</label>
            <input
              type="date"
              value={customStart}
              max={customEnd || todayStr}
              onChange={(e) => setCustomStart(e.target.value)}
              className="bg-dark-850 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Até</label>
            <input
              type="date"
              value={customEnd}
              min={customStart || undefined}
              max={todayStr}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="bg-dark-850 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
            />
          </div>
          <div className="text-[11px] text-slate-400 sm:pb-2 sm:ml-auto text-right">
            {exceededLimit ? (
              <span className="text-amber-400 font-semibold">
                Período máximo de {MAX_CUSTOM_DAYS} dias — ajustado para {fmtDateBR(range.startStr)} a{' '}
                {fmtDateBR(range.endStr)}.
              </span>
            ) : (
              <span>
                {range.days} dia(s) selecionado(s) · limite de {MAX_CUSTOM_DAYS}
              </span>
            )}
          </div>
        </div>
      )}
      {isProfessor && students.length > 0 && (
        <div className="glass-card rounded-2xl p-4 border border-slate-800 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-300">
            <GraduationCap className="w-4 h-4 text-emerald-400" />
            <span>Visualizar relatório de</span>
          </div>
          <select
            value={selection}
            onChange={(e) => setSelection(e.target.value)}
            className="bg-dark-850 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white flex-1 sm:max-w-xs"
          >
            <option value="all">Todos os alunos (consolidado)</option>
            <option value={profile.id}>Meu relatório</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.nickname || s.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="flex items-center space-x-2 text-xs text-slate-400">
        <CalendarRange className="w-4 h-4 text-cyan-400" />
        <span>
          {isConsolidated
            ? `${fmtDateBR(range.startStr)} — ${fmtDateBR(range.endStr)} · ${students.length} aluno(s)`
            : report
              ? `${fmtDateBR(report.startStr)} — ${fmtDateBR(report.endStr)} · ${targetName}`
              : ''}
        </span>
      </div>

      {/* ===================== CONSOLIDADO DO PROFESSOR ===================== */}
      {isConsolidated && consolidated && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <Users className="w-4 h-4 text-blue-400" />
                <span>Alunos</span>
              </div>
              <div className="text-2xl font-extrabold text-white">{consolidated.total}</div>
              <div className="text-[11px] text-slate-400 font-semibold">vinculados a você</div>
            </div>
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <UserCheck className="w-4 h-4 text-emerald-400" />
                <span>Ativos</span>
              </div>
              <div className="text-2xl font-extrabold text-emerald-400">{consolidated.active}</div>
              <div className="text-[11px] text-slate-400 font-semibold">treinaram nos últimos 7 dias</div>
            </div>
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <UserX className="w-4 h-4 text-rose-400" />
                <span>Inativos</span>
              </div>
              <div className="text-2xl font-extrabold text-rose-400">{consolidated.inactive}</div>
              <div className="text-[11px] text-slate-400 font-semibold">sem treino há +7 dias</div>
            </div>
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <Dumbbell className="w-4 h-4 text-amber-400" />
                <span>Treinos no período</span>
              </div>
              <div className="text-2xl font-extrabold text-white">{consolidated.totalSessions}</div>
              <div className="text-[11px] text-slate-400 font-semibold">
                {consolidated.totalVolume.toLocaleString('pt-BR')} kg movimentados
              </div>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Treinos por aluno no período</span>
            </h3>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={consolidated.sessionsByStudent}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="name" stroke="#64748B" fontSize={11} interval={0} angle={-15} textAnchor="end" height={50} />
                  <YAxis stroke="#64748B" fontSize={11} allowDecimals={false} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [v, 'Treinos']} />
                  <Bar dataKey="sessoes" name="Treinos" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
              <Users className="w-4 h-4 text-blue-400" />
              <span>Desempenho dos alunos</span>
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-slate-300">
                <thead className="bg-dark-900 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Aluno</th>
                    <th className="p-3">Treinos</th>
                    <th className="p-3">Freq/sem</th>
                    <th className="p-3">Volume</th>
                    <th className="p-3">Aderência cal.</th>
                    <th className="p-3">Último treino</th>
                    <th className="p-3">Status</th>
                    <th className="p-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {summaries.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-4 text-center text-slate-500">
                        Nenhum aluno vinculado.
                      </td>
                    </tr>
                  )}
                  {summaries.map((s) => (
                    <tr
                      key={s.profile.id}
                      className="hover:bg-dark-850 cursor-pointer"
                      onClick={() => setSelection(s.profile.id)}
                    >
                      <td className="p-3 font-semibold text-white">{s.profile.nickname || s.profile.name}</td>
                      <td className="p-3 text-blue-400 font-bold">{s.sessions}</td>
                      <td className="p-3">{s.frequencyPerWeek.toFixed(1)}</td>
                      <td className="p-3 text-emerald-400 font-bold">
                        {s.totalVolume.toLocaleString('pt-BR')} kg
                      </td>
                      <td className="p-3">{s.hasCalorieData ? `${s.calorieAdherence}%` : '—'}</td>
                      <td className="p-3 text-slate-400">
                        {s.lastWorkoutAt
                          ? s.daysSinceLast === 0
                            ? 'Hoje'
                            : `há ${s.daysSinceLast} dia(s)`
                          : 'Nunca'}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            s.active
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                          }`}
                        >
                          {s.active ? 'Ativo' : 'Inativo'}
                        </span>
                      </td>
                      <td className="p-3 text-slate-500">
                        <ChevronRight className="w-4 h-4" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-slate-500">
              Clique em um aluno para abrir o relatório detalhado dele.
            </p>
          </div>
        </>
      )}

      {/* ===================== RELATÓRIO DETALHADO ===================== */}
      {!isConsolidated && report && (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <Dumbbell className="w-4 h-4 text-blue-400" />
                <span>Treinos concluídos</span>
              </div>
              <div className="text-2xl font-extrabold text-white">{report.logs.length}</div>
              <div className="text-[11px] text-blue-400 font-semibold">
                ~{report.frequencyPerWeek.toFixed(1)} / semana
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <Activity className="w-4 h-4 text-emerald-400" />
                <span>Volume total</span>
              </div>
              <div className="text-2xl font-extrabold text-white">
                {report.totalVolume.toLocaleString('pt-BR')}
                <span className="text-sm font-bold text-slate-400"> kg</span>
              </div>
              <div className="text-[11px] text-emerald-400 font-semibold">Carga movimentada</div>
            </div>

            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <Timer className="w-4 h-4 text-amber-400" />
                <span>Tempo total</span>
              </div>
              <div className="text-2xl font-extrabold text-white">{fmtDuration(report.totalDuration)}</div>
              <div className="text-[11px] text-amber-400 font-semibold flex items-center space-x-1">
                <Flame className="w-3 h-3" />
                <span>{report.totalCaloriesBurned || 0} kcal</span>
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <Scale className="w-4 h-4 text-purple-400" />
                <span>Variação de peso</span>
              </div>
              <div
                className={`text-2xl font-extrabold ${
                  weightDeltaGood == null ? 'text-white' : weightDeltaGood ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {report.weightDelta != null
                  ? `${report.weightDelta > 0 ? '+' : ''}${report.weightDelta.toFixed(1)} kg`
                  : '—'}
              </div>
              <div className="text-[11px] text-slate-400 font-semibold">
                {report.weightStart != null && report.weightEnd != null
                  ? `${report.weightStart} → ${report.weightEnd} kg`
                  : 'Sem registros no período'}
              </div>
            </div>
          </div>

          {/* Volume + Weight charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                  <Activity className="w-4 h-4 text-emerald-400" />
                  <span>Volume por semana</span>
                </h3>
                <span className="text-xs text-slate-400 font-medium">kg</span>
              </div>
              <div className="h-56 w-full">
                {report.logs.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">
                    Nenhum treino concluído no período.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.volumeWeeks}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
                      <YAxis stroke="#64748B" fontSize={11} />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value: number) => [`${Number(value).toLocaleString('pt-BR')} kg`, 'Volume']}
                      />
                      <Bar dataKey="volume" name="Volume" fill="#10B981" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                  <Scale className="w-4 h-4 text-purple-400" />
                  <span>Evolução de peso</span>
                </h3>
                <span className="text-xs text-slate-400 font-medium">kg</span>
              </div>
              <div className="h-56 w-full">
                {report.weightSeries.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">
                    Nenhuma pesagem registrada no período.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={report.weightSeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                      <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
                      <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#64748B" fontSize={11} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v} kg`, 'Peso']} />
                      <Line
                        type="monotone"
                        dataKey="peso"
                        name="Peso"
                        stroke="#A855F7"
                        strokeWidth={3}
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Calorie + Water charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                  <UtensilsCrossed className="w-4 h-4 text-blue-400" />
                  <span>Média calórica semanal</span>
                </h3>
                <span className="text-xs text-slate-400 font-medium">kcal/dia</span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={report.calorieSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
                    <YAxis stroke="#64748B" fontSize={11} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v: number) => [`${Number(v).toLocaleString('pt-BR')} kcal`, 'Média']}
                    />
                    <ReferenceLine
                      y={targetProfile?.daily_calorie_target}
                      stroke="#FBBF24"
                      strokeDasharray="5 5"
                      label={{ value: 'Meta', fill: '#FBBF24', fontSize: 10, position: 'insideTopRight' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="valor"
                      name="Média"
                      stroke="#3B82F6"
                      strokeWidth={3}
                      dot={{ r: 4 }}
                      connectNulls
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                  <Droplets className="w-4 h-4 text-cyan-400" />
                  <span>Média de hidratação semanal</span>
                </h3>
                <span className="text-xs text-slate-400 font-medium">ml/dia</span>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={report.waterSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="label" stroke="#64748B" fontSize={11} />
                    <YAxis stroke="#64748B" fontSize={11} />
                    <Tooltip
                      contentStyle={tooltipStyle}
                      formatter={(v: number) => [`${Number(v).toLocaleString('pt-BR')} ml`, 'Média']}
                    />
                    <ReferenceLine
                      y={targetProfile?.daily_water_target_ml}
                      stroke="#22D3EE"
                      strokeDasharray="5 5"
                      label={{ value: 'Meta', fill: '#22D3EE', fontSize: 10, position: 'insideTopRight' }}
                    />
                    <Bar dataKey="valor" name="Média" fill="#06B6D4" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Adherence summary */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 lg:gap-4">
            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <Target className="w-4 h-4 text-blue-400" />
                <span>Aderência calórica</span>
              </div>
              <div className="text-2xl font-extrabold text-white">{report.calorieAdherence}%</div>
              <div className="text-[11px] text-slate-400">
                {Math.round(report.avgCalories)} / {targetProfile?.daily_calorie_target} kcal
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <Droplets className="w-4 h-4 text-cyan-400" />
                <span>Aderência hídrica</span>
              </div>
              <div className="text-2xl font-extrabold text-white">{report.waterAdherence}%</div>
              <div className="text-[11px] text-slate-400">
                {Math.round(report.avgWater)} / {targetProfile?.daily_water_target_ml} ml
              </div>
            </div>

            <div className="glass-card p-4 rounded-2xl space-y-1">
              <div className="flex items-center space-x-1.5 text-xs text-slate-400">
                <Dumbbell className="w-4 h-4 text-emerald-400" />
                <span>Frequência de treino</span>
              </div>
              <div className="text-2xl font-extrabold text-white">{report.frequencyPerWeek.toFixed(1)}</div>
              <div className="text-[11px] text-slate-400">treinos por semana</div>
            </div>
          </div>

          {/* Filtro por grupo muscular */}
          <div className="glass-card rounded-2xl p-4 border border-slate-800 flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center space-x-2 text-xs font-bold text-slate-300">
              <Filter className="w-4 h-4 text-cyan-400" />
              <span>Filtrar por grupo muscular</span>
            </div>
            <select
              value={muscleFilter}
              onChange={(e) => setMuscleFilter(e.target.value)}
              className="bg-dark-850 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white flex-1 sm:max-w-xs"
            >
              <option value="all">Todos os grupos</option>
              {muscleOptions.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>

          {/* Volume por grupo muscular + PRs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                  <Activity className="w-4 h-4 text-cyan-400" />
                  <span>Volume por grupo muscular</span>
                </h3>
                <span className="text-xs text-slate-400 font-medium">kg</span>
              </div>
              <div className="h-64 w-full">
                {report.muscleGroups.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-xs text-slate-500">
                    Sem dados de volume por grupo no período.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.muscleGroups} layout="vertical" margin={{ left: 8, right: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" horizontal={false} />
                      <XAxis type="number" stroke="#64748B" fontSize={11} />
                      <YAxis type="category" dataKey="name" stroke="#64748B" fontSize={11} width={90} />
                      <Tooltip
                        contentStyle={tooltipStyle}
                        formatter={(value: number) => [
                          `${Number(value).toLocaleString('pt-BR')} kg`,
                          'Volume'
                        ]}
                      />
                      <Bar dataKey="volume" name="Volume" fill="#22D3EE" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
              {report.muscleGroups.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {report.muscleGroups.map((g) => (
                    <span
                      key={g.name}
                      className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20"
                    >
                      {g.name}: {g.percent}%
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Recordes de carga (PRs)</span>
                </h3>
                <span className="text-xs text-slate-400 font-medium">melhores cargas</span>
              </div>
              <div className="overflow-x-auto max-h-72 overflow-y-auto">
                <table className="w-full text-xs text-left text-slate-300">
                  <thead className="bg-dark-900 text-slate-400 uppercase text-[10px] sticky top-0">
                    <tr>
                      <th className="p-2.5">Exercício</th>
                      <th className="p-2.5">Grupo</th>
                      <th className="p-2.5">Carga</th>
                      <th className="p-2.5">1RM est.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {visiblePrs.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-slate-500">
                          Nenhum registro de carga para este filtro.
                        </td>
                      </tr>
                    )}
                    {visiblePrs.map((p) => (
                      <tr key={p.exercise} className="hover:bg-dark-850">
                        <td className="p-2.5 font-semibold text-white">{p.exercise}</td>
                        <td className="p-2.5 text-slate-400">{p.muscleGroup}</td>
                        <td className="p-2.5 text-amber-400 font-bold">{p.bestWeight} kg</td>
                        <td className="p-2.5 text-emerald-400 font-bold">{p.estimated1RM} kg</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Recent workouts table */}
          <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
              <Dumbbell className="w-4 h-4 text-blue-400" />
              <span>Treinos do período</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-slate-300">
                <thead className="bg-dark-900 text-slate-400 uppercase text-[10px]">
                  <tr>
                    <th className="p-3">Data</th>
                    <th className="p-3">Treino</th>
                    <th className="p-3">Grupos</th>
                    <th className="p-3">Duração</th>
                    <th className="p-3">Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800">
                  {visibleLogs.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-slate-500">
                        Nenhum treino concluído no período para este filtro.
                      </td>
                    </tr>
                  )}
                  {visibleLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-dark-850">
                      <td className="p-3 font-semibold text-white">
                        {fmtDateBR((log.completed_at || log.started_at).slice(0, 10))}
                      </td>
                      <td className="p-3">{log.workout_title}</td>
                      <td className="p-3 text-slate-400">
                        {log.groups.length ? log.groups.join(', ') : '—'}
                      </td>
                      <td className="p-3 text-amber-400 font-semibold">
                        {fmtDuration(log.duration_seconds || 0)}
                      </td>
                      <td className="p-3 text-emerald-400 font-bold">
                        {(log.total_volume_kg || 0).toLocaleString('pt-BR')} kg
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
