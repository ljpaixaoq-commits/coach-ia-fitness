import React, { useMemo, useState } from 'react';
import { Profile, HealthMetric } from '../types';
import { Activity, Ruler, Plus, Scale, Trash2 } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

interface EvolutionViewProps {
  profile: Profile;
  healthMetrics: HealthMetric[];
  onAddMetric: (metric: Omit<HealthMetric, 'id' | 'profile_id'>) => void;
  onDeleteMetric: (id: string) => void;
}

const todayStr = new Date().toISOString().split('T')[0];

const formatDateBR = (value?: string): string => {
  if (!value) return '';
  const datePart = value.split('T')[0];
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return value;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
};

const formatShortDate = (value?: string): string => {
  if (!value) return '';
  const [, m, d] = value.split('T')[0].split('-');
  return d && m ? `${d}/${m}` : value;
};

const fmtNum = (value?: number, suffix = ''): string => {
  if (value == null || !isFinite(value)) return '—';
  return `${Number.isInteger(value) ? value : value.toFixed(1)}${suffix}`;
};

const hasBodyData = (m: HealthMetric): boolean =>
  m.weight_kg != null ||
  m.body_fat_pct != null ||
  m.muscle_mass_kg != null ||
  m.chest_cm != null ||
  m.waist_cm != null ||
  m.abdomen_cm != null ||
  m.hips_cm != null ||
  m.right_arm_cm != null ||
  m.left_arm_cm != null ||
  m.right_thigh_cm != null ||
  m.left_thigh_cm != null;

const calculateNavyBodyFat = ({
  gender,
  heightCm,
  waistCm,
  neckCm,
  hipCm,
}: {
  gender: 'male' | 'female';
  heightCm: number;
  waistCm: number;
  neckCm: number;
  hipCm?: number;
}): { value?: number; issue?: string } => {
  const missing: string[] = [];
  if (!heightCm) missing.push('altura no perfil');
  if (!neckCm) missing.push('pescoço');
  if (!waistCm) missing.push('cintura');
  if (gender === 'female' && !hipCm) missing.push('quadril');

  if (missing.length > 0) {
    return { issue: `Preencha: ${missing.join(', ')}.` };
  }

  const circumference = gender === 'female'
    ? waistCm + (hipCm ?? 0) - neckCm
    : waistCm - neckCm;

  if (!isFinite(circumference) || circumference <= 0) {
    return {
      issue: gender === 'female'
        ? 'Cintura + quadril deve ser maior que o pescoço.'
        : 'Cintura deve ser maior que o pescoço.',
    };
  }

  const heightLog = Math.log10(heightCm);
  const bodyFat = gender === 'female'
    ? 495 / (1.29579 - 0.35004 * Math.log10(circumference) + 0.22100 * heightLog) - 450
    : 495 / (1.0324 - 0.19077 * Math.log10(circumference) + 0.15456 * heightLog) - 450;

  if (!isFinite(bodyFat) || bodyFat <= 0 || bodyFat >= 70) {
    return { issue: 'As medidas informadas geraram um resultado fora da faixa válida (0–70%).' };
  }

  return { value: parseFloat(bodyFat.toFixed(1)) };
};

export const EvolutionView: React.FC<EvolutionViewProps> = ({
  profile,
  healthMetrics,
  onAddMetric,
  onDeleteMetric
}) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [measuredDate, setMeasuredDate] = useState(todayStr);
  const [newWeight, setNewWeight] = useState('');
  const [newFatPct, setNewFatPct] = useState('');
  const [newMuscle, setNewMuscle] = useState('');
  const [newChest, setNewChest] = useState('');
  const [newWaist, setNewWaist] = useState('');
  const [newAbdomen, setNewAbdomen] = useState('');
  const [newArm, setNewArm] = useState('');
  const [newLeftArm, setNewLeftArm] = useState('');
  const [newThigh, setNewThigh] = useState('');
  const [newLeftThigh, setNewLeftThigh] = useState('');
  const [newNeck, setNewNeck] = useState('');
  const [newHip, setNewHip] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [formulaGender, setFormulaGender] = useState<'male' | 'female'>(
    profile.gender === 'female' ? 'female' : 'male'
  );

  const bodyMetrics = useMemo(
    () =>
      healthMetrics
        .filter(hasBodyData)
        .sort((a, b) => (a.measured_at || '').localeCompare(b.measured_at || '')),
    [healthMetrics]
  );

  const weightEntries = bodyMetrics.filter((m) => m.weight_kg != null);
  const fatEntries = bodyMetrics.filter((m) => m.body_fat_pct != null);
  const muscleEntries = bodyMetrics.filter((m) => m.muscle_mass_kg != null);

  const latestWeightEntry = weightEntries[weightEntries.length - 1];
  const latestFatEntry = fatEntries[fatEntries.length - 1];
  const latestMuscleEntry = muscleEntries[muscleEntries.length - 1];

  const currentWeight = latestWeightEntry?.weight_kg ?? profile.current_weight;
  const currentBmi = latestWeightEntry?.bmi
    ?? (currentWeight && profile.height
      ? parseFloat((currentWeight / Math.pow(profile.height / 100, 2)).toFixed(1))
      : undefined);
  const currentFat = latestFatEntry?.body_fat_pct ?? profile.body_fat_percentage;
  const currentMuscle = latestMuscleEntry?.muscle_mass_kg ?? profile.muscle_mass_kg;

  const bmiLabel = currentBmi
    ? currentBmi < 18.5 ? 'Abaixo do peso'
      : currentBmi < 25 ? 'Faixa Saudável'
        : currentBmi < 30 ? 'Sobrepeso'
          : 'Obesidade'
    : 'Sem registro';

  const fatDelta = fatEntries.length > 1
    ? (fatEntries[fatEntries.length - 1].body_fat_pct as number) - (fatEntries[0].body_fat_pct as number)
    : undefined;
  const muscleDelta = muscleEntries.length > 1
    ? (muscleEntries[muscleEntries.length - 1].muscle_mass_kg as number) - (muscleEntries[0].muscle_mass_kg as number)
    : undefined;

  const firstWeight = weightEntries[0]?.weight_kg;
  const lastWeight = latestWeightEntry?.weight_kg;
  const weightDelta = firstWeight != null && lastWeight != null && weightEntries.length > 1
    ? lastWeight - firstWeight
    : undefined;
  const target = profile.target_weight;
  const targetProgress = firstWeight != null && lastWeight != null && target > 0 && target !== firstWeight
    ? Math.max(0, Math.min(100, Math.round(((lastWeight - firstWeight) / (target - firstWeight)) * 100)))
    : undefined;

  const chartData = bodyMetrics
    .filter((m) => m.weight_kg != null || m.muscle_mass_kg != null || m.body_fat_pct != null)
    .map((m) => ({
      date: formatShortDate(m.measured_at),
      peso: m.weight_kg,
      gordura: m.body_fat_pct,
      musculo: m.muscle_mass_kg
    }));
  const hasFatData = chartData.some((d) => d.gordura != null);

  const navyResult = calculateNavyBodyFat({
    gender: formulaGender,
    heightCm: profile.height,
    waistCm: Number(newWaist),
    neckCm: Number(newNeck),
    hipCm: formulaGender === 'female' ? Number(newHip) : undefined,
  });
  const estimatedBodyFat = navyResult.value;

  const parsedWeight = newWeight ? parseFloat(newWeight) : NaN;
  const effectiveFat = newFatPct ? parseFloat(newFatPct) : (estimatedBodyFat ?? profile.body_fat_percentage);
  const estimatedMuscle = isFinite(parsedWeight) && parsedWeight > 0 && effectiveFat != null && effectiveFat > 0 && effectiveFat < 100
    ? parseFloat((parsedWeight * (1 - effectiveFat / 100) * 0.92).toFixed(1))
    : undefined;

  const closeModal = () => {
    setIsModalOpen(false);
    setFormError('');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const weightNum = parseFloat(newWeight);
    if (!isFinite(weightNum) || weightNum <= 0 || weightNum > 500) {
      setFormError('Informe um peso válido (entre 1 e 500 kg).');
      return;
    }

    if (measuredDate && measuredDate > todayStr) {
      setFormError('A data da pesagem não pode ser futura.');
      return;
    }

    if (newFatPct) {
      const fatNum = parseFloat(newFatPct);
      if (!isFinite(fatNum) || fatNum < 0 || fatNum > 70) {
        setFormError('O percentual de gordura deve estar entre 0 e 70%.');
        return;
      }
    }

    const heightM = profile.height / 100;
    const bmiCalculated = heightM > 0 ? parseFloat((weightNum / (heightM * heightM)).toFixed(1)) : undefined;
    const bodyFatValue = newFatPct ? parseFloat(newFatPct) : estimatedBodyFat;

    if (newMuscle) {
      const muscleNum = parseFloat(newMuscle);
      if (!isFinite(muscleNum) || muscleNum < 0) {
        setFormError('A massa muscular deve ser um número válido (em kg).');
        return;
      }
    }

    if (!newFatPct && estimatedBodyFat == null) {
      const proceed = window.confirm(
        `Não foi possível calcular o % de gordura pela Fórmula da Marinha.\n\nMotivo: ${navyResult.issue ?? 'medidas inválidas.'}\n\nDeseja salvar o registro sem o % de gordura?`
      );
      if (!proceed) return;
    }

    onAddMetric({
      measured_at: measuredDate || todayStr,
      weight_kg: weightNum,
      bmi: bmiCalculated,
      body_fat_pct: bodyFatValue,
      muscle_mass_kg: newMuscle ? parseFloat(newMuscle) : estimatedMuscle,
      chest_cm: newChest ? parseFloat(newChest) : undefined,
      waist_cm: newWaist ? parseFloat(newWaist) : undefined,
      abdomen_cm: newAbdomen ? parseFloat(newAbdomen) : undefined,
      hips_cm: newHip ? parseFloat(newHip) : undefined,
      right_arm_cm: newArm ? parseFloat(newArm) : undefined,
      left_arm_cm: newLeftArm ? parseFloat(newLeftArm) : undefined,
      right_thigh_cm: newThigh ? parseFloat(newThigh) : undefined,
      left_thigh_cm: newLeftThigh ? parseFloat(newLeftThigh) : undefined,
      notes: newNotes.trim() || undefined
    });

    setIsModalOpen(false);
    setMeasuredDate(todayStr);
    setNewWeight('');
    setNewFatPct('');
    setNewMuscle('');
    setNewChest('');
    setNewWaist('');
    setNewAbdomen('');
    setNewArm('');
    setNewLeftArm('');
    setNewThigh('');
    setNewLeftThigh('');
    setNewNeck('');
    setNewHip('');
    setNewNotes('');
    setFormError('');
    setFormulaGender(profile.gender === 'female' ? 'female' : 'male');
  };

  const handleDelete = (metric: HealthMetric) => {
    if (window.confirm(`Excluir o registro de ${formatDateBR(metric.measured_at)}?`)) {
      onDeleteMetric(metric.id);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <Scale className="w-6 h-6 text-emerald-400" />
            <span>Peso & Evolução Corporal</span>
          </h2>
          <p className="text-xs text-slate-400">
            Acompanhamento de peso, IMC, percentual de gordura, massa magra e circunferências.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError('');
            setIsModalOpen(true);
          }}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-2 shadow-glow-emerald transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Registrar Nova Pesagem</span>
        </button>
      </div>

      {/* 2. Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">Peso Atual</div>
          <div className="text-2xl font-extrabold text-white">{currentWeight ? `${fmtNum(currentWeight)} kg` : '—'}</div>
          <div className="text-[11px] text-emerald-400 font-semibold">Meta: {target ? `${fmtNum(target)} kg` : '—'}</div>
          {weightDelta != null && (
            <div className={`text-[11px] font-semibold ${weightDelta <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {weightDelta <= 0 ? '↓' : '↑'} {fmtNum(Math.abs(weightDelta))} kg desde o início
            </div>
          )}
          {targetProgress != null && (
            <div className="text-[11px] text-blue-300 font-semibold">{targetProgress}% da meta</div>
          )}
        </div>

        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">IMC (Índice de Massa)</div>
          <div className="text-2xl font-extrabold text-white">{currentBmi ?? '—'}</div>
          <div className="text-[11px] text-blue-400 font-semibold">{bmiLabel}</div>
        </div>

        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">% Gordura Atual</div>
          <div className="text-2xl font-extrabold text-amber-400">{currentFat != null ? `${fmtNum(currentFat)}%` : '—'}</div>
          {fatDelta != null ? (
            <div className={`text-[11px] font-semibold ${fatDelta <= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {fatDelta <= 0 ? '↓' : '↑'} {fmtNum(Math.abs(fatDelta))}% no período
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 font-semibold">Sem histórico comparativo</div>
          )}
        </div>

        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">Massa Muscular</div>
          <div className="text-2xl font-extrabold text-purple-400">{currentMuscle != null ? `${fmtNum(currentMuscle)} kg` : '—'}</div>
          {muscleDelta != null ? (
            <div className={`text-[11px] font-semibold ${muscleDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {muscleDelta >= 0 ? '↑' : '↓'} {fmtNum(Math.abs(muscleDelta))} kg no período
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 font-semibold">Sem histórico comparativo</div>
          )}
        </div>
      </div>

      {/* 3. Interactive Chart (Recharts) */}
      <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
            <Activity className="w-4 h-4 text-blue-400" />
            <span>Curva de Evolução de Peso & Composição</span>
          </h3>
          <span className="text-xs text-slate-400 font-medium">
            {latestWeightEntry ? `Última pesagem: ${formatDateBR(latestWeightEntry.measured_at)}` : 'Sem registros'}
          </span>
        </div>

        <div className="h-64 w-full">
          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              Nenhuma pesagem registrada ainda. Clique em "Registrar Nova Pesagem".
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                <XAxis dataKey="date" stroke="#64748B" fontSize={11} />
                <YAxis yAxisId="left" domain={['dataMin - 2', 'dataMax + 2']} stroke="#64748B" fontSize={11} />
                {hasFatData && (
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={['dataMin - 2', 'dataMax + 2']}
                    stroke="#F59E0B"
                    fontSize={11}
                  />
                )}
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-dark-900)',
                    borderColor: 'var(--color-dark-700)',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: 'var(--color-content-primary)'
                  }}
                />
                <Line yAxisId="left" type="monotone" dataKey="peso" name="Peso (kg)" stroke="#3B82F6" strokeWidth={3} dot={{ r: 4 }} />
                <Line yAxisId="left" type="monotone" dataKey="musculo" name="Massa Magra (kg)" stroke="#8B5CF6" strokeWidth={2} strokeDasharray="4 4" />
                {hasFatData && (
                  <Line yAxisId="right" type="monotone" dataKey="gordura" name="Gordura (%)" stroke="#F59E0B" strokeWidth={2} dot={{ r: 3 }} />
                )}
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* 4. Table of Body Measurements */}
      <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
          <Ruler className="w-4 h-4 text-emerald-400" />
          <span>Histórico de Medidas Corporais</span>
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-300">
            <thead className="bg-dark-900 text-slate-400 uppercase text-[10px]">
              <tr>
                <th className="p-3">Data</th>
                <th className="p-3">Peso</th>
                <th className="p-3">IMC</th>
                <th className="p-3">Gordura</th>
                <th className="p-3">M. Magra</th>
                <th className="p-3">Cintura</th>
                <th className="p-3">Abdômen</th>
                <th className="p-3">Tórax</th>
                <th className="p-3">Braço D.</th>
                <th className="p-3">Braço E.</th>
                <th className="p-3">Coxa D.</th>
                <th className="p-3">Coxa E.</th>
                <th className="p-3 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {bodyMetrics.length === 0 && (
                <tr>
                  <td colSpan={13} className="p-4 text-center text-slate-500">Nenhum registro de medidas ainda.</td>
                </tr>
              )}
              {[...bodyMetrics].reverse().map((m) => (
                <tr key={m.id} className="hover:bg-dark-850">
                  <td className="p-3 font-semibold text-white">
                    {formatDateBR(m.measured_at)}
                    {m.notes && (
                      <span className="block text-[10px] font-normal text-slate-500 max-w-[160px] truncate" title={m.notes}>
                        {m.notes}
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-blue-400 font-bold">{fmtNum(m.weight_kg, ' kg')}</td>
                  <td className="p-3">{fmtNum(m.bmi)}</td>
                  <td className="p-3 text-amber-400">{fmtNum(m.body_fat_pct, '%')}</td>
                  <td className="p-3 text-purple-400">{fmtNum(m.muscle_mass_kg, ' kg')}</td>
                  <td className="p-3 text-emerald-400">{fmtNum(m.waist_cm, ' cm')}</td>
                  <td className="p-3">{fmtNum(m.abdomen_cm, ' cm')}</td>
                  <td className="p-3">{fmtNum(m.chest_cm, ' cm')}</td>
                  <td className="p-3">{fmtNum(m.right_arm_cm, ' cm')}</td>
                  <td className="p-3">{fmtNum(m.left_arm_cm, ' cm')}</td>
                  <td className="p-3">{fmtNum(m.right_thigh_cm, ' cm')}</td>
                  <td className="p-3">{fmtNum(m.left_thigh_cm, ' cm')}</td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => handleDelete(m)}
                      className="p-1.5 rounded-lg bg-dark-800 text-rose-400 hover:bg-rose-500/20 transition-colors"
                      aria-label="Excluir registro"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nova Pesagem */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Registrar Nova Pesagem</h3>
              <button onClick={closeModal} className="text-slate-400 hover:text-white" aria-label="Fechar">✕</button>
            </div>

            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Peso Atual (kg)*</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={newWeight}
                    onChange={(e) => setNewWeight(e.target.value)}
                    placeholder="Ex: 84.2"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Data da Pesagem</label>
                  <input
                    type="date"
                    value={measuredDate}
                    max={todayStr}
                    onChange={(e) => setMeasuredDate(e.target.value)}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Sexo (para o cálculo)</label>
                  <select
                    value={formulaGender}
                    onChange={(e) => setFormulaGender(e.target.value as 'male' | 'female')}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  >
                    <option value="male">Masculino</option>
                    <option value="female">Feminino</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Pescoço (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newNeck}
                    onChange={(e) => setNewNeck(e.target.value)}
                    placeholder="Ex: 38"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">% de Gordura (opcional)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="70"
                    value={newFatPct}
                    onChange={(e) => setNewFatPct(e.target.value)}
                    placeholder={estimatedBodyFat != null ? `Auto: ${estimatedBodyFat}%` : 'Ex: 18.9'}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Massa Muscular (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={newMuscle}
                    onChange={(e) => setNewMuscle(e.target.value)}
                    placeholder={estimatedMuscle != null ? `Auto: ${estimatedMuscle} kg` : 'Ex: 64.0'}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">Deixe vazio para estimar automaticamente.</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Cintura (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newWaist}
                    onChange={(e) => setNewWaist(e.target.value)}
                    placeholder="Ex: 85.5"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Tórax (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newChest}
                    onChange={(e) => setNewChest(e.target.value)}
                    placeholder="Ex: 102"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Abdômen (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newAbdomen}
                    onChange={(e) => setNewAbdomen(e.target.value)}
                    placeholder="Ex: 90"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Quadril (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newHip}
                    onChange={(e) => setNewHip(e.target.value)}
                    placeholder={formulaGender === 'female' ? 'Ex: 96 (p/ cálculo)' : 'Ex: 96'}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Braço Direito (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newArm}
                    onChange={(e) => setNewArm(e.target.value)}
                    placeholder="Ex: 39.5"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Braço Esquerdo (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newLeftArm}
                    onChange={(e) => setNewLeftArm(e.target.value)}
                    placeholder="Ex: 39.0"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Coxa Direita (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newThigh}
                    onChange={(e) => setNewThigh(e.target.value)}
                    placeholder="Ex: 58"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Coxa Esquerda (cm)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={newLeftThigh}
                    onChange={(e) => setNewLeftThigh(e.target.value)}
                    placeholder="Ex: 57.5"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Observações da Pesagem</label>
                <textarea
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Ex: Medido em jejum, após o banheiro"
                  rows={2}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-[11px] text-slate-300 leading-relaxed space-y-1">
                <p>
                  {newFatPct
                    ? `Será usado o valor informado: ${newFatPct}%.`
                    : estimatedBodyFat != null
                      ? `Estimativa pela Fórmula da Marinha: ${estimatedBodyFat}% (será salva automaticamente).`
                      : navyResult.issue ?? 'Preencha os campos para calcular automaticamente.'}
                </p>
                {estimatedMuscle != null && (
                  <p>
                    Massa muscular estimada: <strong>{estimatedMuscle} kg</strong>
                    {newMuscle ? ' (o valor digitado será usado).' : ' (baseada no peso e % de gordura).'}
                  </p>
                )}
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
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-slate-300 font-bold hover:bg-dark-750"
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
