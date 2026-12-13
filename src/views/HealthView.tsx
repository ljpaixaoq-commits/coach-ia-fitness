import React, { useEffect, useMemo, useState } from 'react';
import { InjuryPainLog, HealthMetric } from '../types';
import {
  HeartPulse,
  Activity,
  AlertCircle,
  Plus,
  ShieldCheck,
  FileText,
  Pencil,
  Trash2
} from 'lucide-react';

interface HealthViewProps {
  injuries: InjuryPainLog[];
  healthMetrics: HealthMetric[];
  onUpdatePainLevel: (id: string, level: number) => void;
  onUpdateInjury: (injury: InjuryPainLog) => void;
  onAddInjury: (injury: Omit<InjuryPainLog, 'id' | 'profile_id'>) => void;
  onDeleteInjury: (id: string) => void;
  onAddMetric: (metric: Omit<HealthMetric, 'id' | 'profile_id'>) => void;
  onDeleteMetric: (id: string) => void;
}

const STATUS_LABELS: Record<InjuryPainLog['status'], string> = {
  active: 'Ativa',
  monitoring: 'Monitorando',
  recovered: 'Recuperada'
};

const STATUS_STYLES: Record<InjuryPainLog['status'], string> = {
  active: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  monitoring: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  recovered: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
};

const todayStr = new Date().toISOString().split('T')[0];

const formatDateBR = (value?: string): string => {
  if (!value) return '';
  const datePart = value.split('T')[0];
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return value;
  const date = new Date(y, m - 1, d);
  return isNaN(date.getTime()) ? value : date.toLocaleDateString('pt-BR');
};

const painLabel = (level: number) =>
  level === 0 ? 'Sem dor' : level <= 3 ? 'Leve' : level <= 6 ? 'Moderada' : 'Intensa';

const parseList = (value: string): string[] =>
  value
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter(Boolean);

const metricSummary = (m: HealthMetric): string[] => {
  const parts: string[] = [];
  if (m.weight_kg != null) parts.push(`Peso ${m.weight_kg} kg`);
  if (m.systolic_bp != null || m.diastolic_bp != null) {
    parts.push(`Pressão arterial ${m.systolic_bp ?? '—'}/${m.diastolic_bp ?? '—'} mmHg`);
  }
  if (m.blood_glucose_mg_dl != null) parts.push(`Glicemia ${m.blood_glucose_mg_dl} mg/dL`);
  if (m.heart_rate_bpm != null) parts.push(`Frequência cardíaca em repouso ${m.heart_rate_bpm} bpm`);
  if (m.sleep_hours != null) {
    parts.push(`Sono ${m.sleep_hours} h${m.sleep_quality != null ? ` (qualidade ${m.sleep_quality}/5)` : ''}`);
  } else if (m.sleep_quality != null) {
    parts.push(`Qualidade do sono ${m.sleep_quality}/5`);
  }
  if (m.energy_level != null) parts.push(`Energia ${m.energy_level}/10`);
  return parts;
};

interface PainSliderProps {
  value: number;
  onCommit: (level: number) => void;
  ariaLabel: string;
  className?: string;
}

const PainSlider: React.FC<PainSliderProps> = ({ value, onCommit, ariaLabel, className }) => {
  const [local, setLocal] = useState(value);

  useEffect(() => {
    setLocal(value);
  }, [value]);

  const commit = () => {
    if (local !== value) onCommit(local);
  };

  return (
    <input
      type="range"
      min="0"
      max="10"
      value={local}
      onChange={(e) => setLocal(parseInt(e.target.value, 10))}
      onPointerUp={commit}
      onKeyUp={commit}
      onBlur={commit}
      aria-label={ariaLabel}
      className={className}
    />
  );
};

export const HealthView: React.FC<HealthViewProps> = ({
  injuries,
  healthMetrics,
  onUpdatePainLevel,
  onUpdateInjury,
  onAddInjury,
  onDeleteInjury,
  onAddMetric,
  onDeleteMetric
}) => {
  const [isInjuryModalOpen, setIsInjuryModalOpen] = useState(false);
  const [editingInjury, setEditingInjury] = useState<InjuryPainLog | null>(null);
  const [bodyPart, setBodyPart] = useState('');
  const [pain, setPain] = useState(3);
  const [status, setStatus] = useState<InjuryPainLog['status']>('monitoring');
  const [injuryDate, setInjuryDate] = useState(todayStr);
  const [symptoms, setSymptoms] = useState('');
  const [treatment, setTreatment] = useState('');
  const [restrictedInput, setRestrictedInput] = useState('');
  const [recommendedInput, setRecommendedInput] = useState('');
  const [injuryError, setInjuryError] = useState('');

  const [isVitalsModalOpen, setIsVitalsModalOpen] = useState(false);
  const [measuredDate, setMeasuredDate] = useState(todayStr);
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [glucose, setGlucose] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [sleepHours, setSleepHours] = useState('');
  const [sleepQuality, setSleepQuality] = useState('');
  const [energy, setEnergy] = useState('');
  const [vitalsNotes, setVitalsNotes] = useState('');
  const [vitalsError, setVitalsError] = useState('');

  const sortedInjuries = useMemo(
    () => [...injuries].sort((a, b) => (b.logged_at || '').localeCompare(a.logged_at || '')),
    [injuries]
  );
  const activeInjuries = sortedInjuries.filter((i) => i.status !== 'recovered');
  const highlighted =
    activeInjuries.find((i) => i.body_part.toLowerCase().includes('joelho')) || activeInjuries[0] || null;

  const sortedMetrics = useMemo(
    () => [...healthMetrics].sort((a, b) => (b.measured_at || '').localeCompare(a.measured_at || '')),
    [healthMetrics]
  );
  const latestSystolic = sortedMetrics.find((m) => m.systolic_bp != null)?.systolic_bp;
  const latestDiastolic = sortedMetrics.find((m) => m.diastolic_bp != null)?.diastolic_bp;
  const latestGlucose = sortedMetrics.find((m) => m.blood_glucose_mg_dl != null)?.blood_glucose_mg_dl;
  const latestHeartRate = sortedMetrics.find((m) => m.heart_rate_bpm != null)?.heart_rate_bpm;
  const latestSleep = sortedMetrics.find((m) => m.sleep_hours != null)?.sleep_hours;
  const latestSleepQuality = sortedMetrics.find((m) => m.sleep_quality != null)?.sleep_quality;
  const latestEnergy = sortedMetrics.find((m) => m.energy_level != null)?.energy_level;

  const bpLabel =
    latestSystolic != null && latestDiastolic != null
      ? latestSystolic < 120 && latestDiastolic < 80
        ? 'Ótima / Normotenso'
        : latestSystolic < 140 && latestDiastolic < 90
        ? 'Atenção / Elevada'
        : 'Verificar'
      : 'Sem registro';
  const bpTone =
    latestSystolic != null && latestDiastolic != null
      ? latestSystolic < 120 && latestDiastolic < 80
        ? 'text-emerald-400'
        : latestSystolic < 140 && latestDiastolic < 90
        ? 'text-amber-400'
        : 'text-rose-400'
      : 'text-slate-500';

  const glucoseLabel =
    latestGlucose != null
      ? latestGlucose < 100
        ? 'Excelente controle metabólico'
        : latestGlucose < 126
        ? 'Atenção / Elevada'
        : 'Verificar'
      : 'Sem registro';
  const glucoseTone =
    latestGlucose != null
      ? latestGlucose < 100
        ? 'text-emerald-400'
        : latestGlucose < 126
        ? 'text-amber-400'
        : 'text-rose-400'
      : 'text-slate-500';

  const heartRateLabel =
    latestHeartRate != null
      ? latestHeartRate >= 60 && latestHeartRate <= 100
        ? 'Faixa normal de repouso'
        : 'Verificar com profissional'
      : 'Sem registro';
  const heartRateTone =
    latestHeartRate != null
      ? latestHeartRate >= 60 && latestHeartRate <= 100
        ? 'text-emerald-400'
        : 'text-amber-400'
      : 'text-slate-500';

  const resetInjuryForm = () => {
    setBodyPart('');
    setPain(3);
    setStatus('monitoring');
    setInjuryDate(todayStr);
    setSymptoms('');
    setTreatment('');
    setRestrictedInput('');
    setRecommendedInput('');
    setInjuryError('');
  };

  const openCreateInjury = () => {
    setEditingInjury(null);
    resetInjuryForm();
    setIsInjuryModalOpen(true);
  };

  const openEditInjury = (injury: InjuryPainLog) => {
    setEditingInjury(injury);
    setBodyPart(injury.body_part);
    setPain(injury.pain_level);
    setStatus(injury.status);
    setInjuryDate(injury.injury_date || todayStr);
    setSymptoms(injury.symptoms || '');
    setTreatment(injury.treatment_notes || '');
    setRestrictedInput((injury.restricted_exercises || []).join('\n'));
    setRecommendedInput((injury.recommended_exercises || []).join('\n'));
    setInjuryError('');
    setIsInjuryModalOpen(true);
  };

  const closeInjuryModal = () => {
    setIsInjuryModalOpen(false);
    setEditingInjury(null);
    setInjuryError('');
  };

  const handleSaveInjury = (e: React.FormEvent) => {
    e.preventDefault();
    setInjuryError('');

    if (!bodyPart.trim()) {
      setInjuryError('Informe o local do corpo.');
      return;
    }

    const payload = {
      body_part: bodyPart.trim(),
      pain_level: pain,
      status,
      injury_date: injuryDate || todayStr,
      symptoms: symptoms.trim(),
      treatment_notes: treatment.trim() || undefined,
      restricted_exercises: parseList(restrictedInput),
      recommended_exercises: parseList(recommendedInput)
    };

    if (editingInjury) {
      onUpdateInjury({ ...editingInjury, ...payload });
    } else {
      onAddInjury({ ...payload, logged_at: new Date().toISOString() });
    }

    closeInjuryModal();
    resetInjuryForm();
  };

  const handleDeleteInjury = (injury: InjuryPainLog) => {
    if (window.confirm(`Excluir o registro de "${injury.body_part}"?`)) {
      onDeleteInjury(injury.id);
      if (editingInjury?.id === injury.id) closeInjuryModal();
    }
  };

  const closeVitalsModal = () => {
    setIsVitalsModalOpen(false);
    setVitalsError('');
  };

  const handleSaveVitals = (e: React.FormEvent) => {
    e.preventDefault();
    setVitalsError('');

    const hasAny = systolic || diastolic || glucose || heartRate || sleepHours || sleepQuality || energy || vitalsNotes;
    if (!hasAny) {
      setVitalsError('Preencha ao menos um campo.');
      return;
    }

    if (sleepHours && (parseFloat(sleepHours) < 0 || parseFloat(sleepHours) > 24)) {
      setVitalsError('Horas de sono deve estar entre 0 e 24.');
      return;
    }
    if (heartRate && (parseInt(heartRate, 10) < 20 || parseInt(heartRate, 10) > 300)) {
      setVitalsError('A frequência cardíaca deve estar entre 20 e 300 bpm.');
      return;
    }
    if (sleepQuality && (parseInt(sleepQuality, 10) < 1 || parseInt(sleepQuality, 10) > 5)) {
      setVitalsError('A qualidade do sono deve estar entre 1 e 5.');
      return;
    }
    if (energy && (parseInt(energy, 10) < 0 || parseInt(energy, 10) > 10)) {
      setVitalsError('Energia deve estar entre 0 e 10.');
      return;
    }

    onAddMetric({
      measured_at: measuredDate || todayStr,
      systolic_bp: systolic ? parseInt(systolic, 10) : undefined,
      diastolic_bp: diastolic ? parseInt(diastolic, 10) : undefined,
      heart_rate_bpm: heartRate ? parseInt(heartRate, 10) : undefined,
      blood_glucose_mg_dl: glucose ? parseFloat(glucose) : undefined,
      sleep_hours: sleepHours ? parseFloat(sleepHours) : undefined,
      sleep_quality: sleepQuality ? parseInt(sleepQuality, 10) : undefined,
      energy_level: energy ? parseInt(energy, 10) : undefined,
      notes: vitalsNotes.trim() || undefined
    });

    setIsVitalsModalOpen(false);
    setMeasuredDate(todayStr);
    setSystolic('');
    setDiastolic('');
    setGlucose('');
    setHeartRate('');
    setSleepHours('');
    setSleepQuality('');
    setEnergy('');
    setVitalsNotes('');
    setVitalsError('');
  };

  const handleDeleteMetric = (metric: HealthMetric) => {
    if (window.confirm('Excluir este registro de sinais vitais?')) {
      onDeleteMetric(metric.id);
    }
  };

  return (
    <div className="space-y-6 pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight flex items-center space-x-2">
            <HeartPulse className="w-6 h-6 text-rose-400" />
            <span>Saúde & Histórico de Lesão e Dor</span>
          </h2>
          <p className="text-xs text-slate-400">
            Acompanhamento contínuo de dores, lesões, pressão arterial, glicemia e hábitos de sono/energia.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setVitalsError('');
              setIsVitalsModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center space-x-2 transition-all"
          >
            <Activity className="w-4 h-4" />
            <span>Registrar Sinais Vitais</span>
          </button>
          <button
            onClick={openCreateInjury}
            className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center space-x-2 shadow-glow-rose transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Registrar Lesão / Dor</span>
          </button>
        </div>
      </div>

      {highlighted && (
        <div className="glass-card rounded-2xl p-6 border border-rose-500/30 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full border ${STATUS_STYLES[highlighted.status]}`}>
                  {STATUS_LABELS[highlighted.status]}
                </span>
                <span className="text-xs text-slate-400">Início: {formatDateBR(highlighted.injury_date) || '—'}</span>
                <button
                  onClick={() => openEditInjury(highlighted)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-dark-800 transition-colors"
                  aria-label="Editar lesão em destaque"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              </div>
              <h3 className="text-xl font-black text-white mt-1">{highlighted.body_part}</h3>
              <p className="text-xs text-slate-300">{highlighted.symptoms || 'Sem sintomas registrados.'}</p>
            </div>

            <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-2 min-w-[260px]">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-400">Nível de Dor:</span>
                <span className={highlighted.pain_level > 5 ? 'text-rose-400' : 'text-emerald-400'}>
                  {highlighted.pain_level} / 10 ({painLabel(highlighted.pain_level)})
                </span>
              </div>
              <PainSlider
                value={highlighted.pain_level}
                onCommit={(level) => onUpdatePainLevel(highlighted.id, level)}
                ariaLabel="Nível de dor atual"
                className="w-full accent-rose-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>0 (Sem dor)</span>
                <span>5 (Moderada)</span>
                <span>10 (Intensa)</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl bg-rose-950/20 border border-rose-500/20 space-y-2">
              <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center space-x-1.5">
                <AlertCircle className="w-4 h-4" />
                <span>Exercícios Restritos / Proibidos</span>
              </h4>
              <ul className="text-xs text-slate-300 space-y-1 pl-4 list-disc">
                {(highlighted.restricted_exercises?.length
                  ? highlighted.restricted_exercises
                  : ['Nenhum exercício restrito informado']
                ).map((re, idx) => (
                  <li key={idx}>{re}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20 space-y-2">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>Protocolo de Fortalecimento Seguro</span>
              </h4>
              <ul className="text-xs text-slate-300 space-y-1 pl-4 list-disc">
                {(highlighted.recommended_exercises?.length
                  ? highlighted.recommended_exercises
                  : ['Nenhum exercício recomendado informado']
                ).map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          </div>

          {highlighted.treatment_notes && (
            <div className="p-3 rounded-xl bg-dark-850 border border-slate-800 text-xs text-slate-300 flex items-start space-x-2">
              <FileText className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span>
                <strong>Observações de Tratamento:</strong> {highlighted.treatment_notes}
              </span>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">Pressão Arterial</div>
          <div className="text-xl font-extrabold text-white">
            {latestSystolic != null && latestDiastolic != null ? `${latestSystolic} / ${latestDiastolic} mmHg` : '—'}
          </div>
          <div className={`text-[11px] font-semibold ${bpTone}`}>{bpLabel}</div>
        </div>

        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">Glicemia em Jejum</div>
          <div className="text-xl font-extrabold text-white">
            {latestGlucose != null ? `${latestGlucose} mg/dL` : '—'}
          </div>
          <div className={`text-[11px] font-semibold ${glucoseTone}`}>{glucoseLabel}</div>
        </div>

        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">Frequência Cardíaca de Repouso</div>
          <div className="text-xl font-extrabold text-white">
            {latestHeartRate != null ? `${latestHeartRate} bpm` : '—'}
          </div>
          <div className={`text-[11px] font-semibold ${heartRateTone}`}>{heartRateLabel}</div>
        </div>

        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">Sono / Energia</div>
          <div className="text-xl font-extrabold text-white">
            {latestSleep != null ? `${latestSleep} h` : '—'}
            {latestEnergy != null && <span className="text-sm text-slate-400"> · {latestEnergy}/10</span>}
          </div>
          <div className="text-[11px] text-purple-300 font-semibold">
            {latestSleep != null || latestEnergy != null || latestSleepQuality != null
              ? `Último registro${latestSleepQuality != null ? ` · qualidade ${latestSleepQuality}/5` : ''}`
              : 'Sem registro'}
          </div>
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
          <Activity className="w-4 h-4 text-blue-400" />
          <span>Histórico de Sinais Vitais</span>
        </h3>

        {sortedMetrics.length === 0 ? (
          <div className="p-6 rounded-xl bg-dark-850 border border-dashed border-slate-700 text-center text-xs text-slate-500">
            Nenhum registro de sinais vitais ainda.
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {sortedMetrics.map((metric) => {
              const summary = metricSummary(metric);
              return (
                <div
                  key={metric.id}
                  className="p-3 rounded-xl bg-dark-850 border border-slate-800 flex flex-wrap items-center gap-2"
                >
                  <span className="text-xs font-bold text-white shrink-0">{formatDateBR(metric.measured_at)}</span>
                  <div className="flex flex-wrap gap-1.5 flex-1">
                    {summary.length > 0 ? (
                      summary.map((item, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-2 py-0.5 rounded bg-dark-900 border border-slate-700 text-slate-300"
                        >
                          {item}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-slate-500">Sem dados</span>
                    )}
                  </div>
                  <button
                    onClick={() => handleDeleteMetric(metric)}
                    className="p-1.5 rounded-lg bg-dark-800 text-rose-400 hover:bg-rose-500/20 transition-colors"
                    aria-label="Excluir registro"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  {metric.notes && (
                    <p className="w-full text-[11px] text-slate-500 flex items-start space-x-1">
                      <FileText className="w-3 h-3 mt-0.5 shrink-0" />
                      <span>{metric.notes}</span>
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="glass-card rounded-2xl p-5 border border-slate-800 space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 text-rose-400" />
          <span>Histórico de Lesões & Dores</span>
        </h3>

        {sortedInjuries.length === 0 ? (
          <div className="p-6 rounded-xl bg-dark-850 border border-dashed border-slate-700 text-center text-xs text-slate-500">
            Nenhuma lesão ou dor registrada ainda.
          </div>
        ) : (
          <div className="space-y-3">
            {sortedInjuries.map((injury) => (
              <div key={injury.id} className="p-4 rounded-xl bg-dark-850 border border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-bold text-white">{injury.body_part}</h4>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${STATUS_STYLES[injury.status]}`}>
                      {STATUS_LABELS[injury.status]}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-400">
                      {formatDateBR(injury.injury_date) || formatDateBR(injury.logged_at) || '—'}
                    </span>
                    <button
                      onClick={() => openEditInjury(injury)}
                      className="p-1.5 rounded-lg bg-dark-800 text-slate-300 hover:bg-dark-700"
                      aria-label="Editar lesão"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteInjury(injury)}
                      className="p-1.5 rounded-lg bg-dark-800 text-rose-400 hover:bg-rose-500/20"
                      aria-label="Excluir lesão"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {injury.status !== 'recovered' ? (
                  <div className="flex items-center gap-3">
                    <PainSlider
                      value={injury.pain_level}
                      onCommit={(level) => onUpdatePainLevel(injury.id, level)}
                      ariaLabel={`Nível de dor em ${injury.body_part}`}
                      className="flex-1 accent-rose-500"
                    />
                    <span className={`text-xs font-bold ${injury.pain_level > 5 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {injury.pain_level}/10 · {painLabel(injury.pain_level)}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-emerald-400 font-semibold">Lesão recuperada (sem dor monitorada).</p>
                )}

                {injury.symptoms && <p className="text-xs text-slate-400">Sintomas: {injury.symptoms}</p>}
                {injury.treatment_notes && <p className="text-xs text-slate-400">Tratamento: {injury.treatment_notes}</p>}
                {injury.restricted_exercises?.length > 0 && (
                  <p className="text-[11px] text-rose-300/80">Restritos: {injury.restricted_exercises.join(', ')}</p>
                )}
                {injury.recommended_exercises?.length > 0 && (
                  <p className="text-[11px] text-emerald-300/80">Recomendados: {injury.recommended_exercises.join(', ')}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {isInjuryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingInjury ? 'Editar Dor / Lesão' : 'Registrar Dor / Lesão'}
              </h3>
              <button onClick={closeInjuryModal} className="text-slate-400 hover:text-white" aria-label="Fechar">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveInjury} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Local do Corpo*</label>
                <input
                  type="text"
                  required
                  value={bodyPart}
                  onChange={(e) => setBodyPart(e.target.value)}
                  placeholder="Ex: Ombro Esquerdo ou Lombar"
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as InjuryPainLog['status'])}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  >
                    <option value="monitoring">Monitorando</option>
                    <option value="active">Ativa</option>
                    <option value="recovered">Recuperada</option>
                  </select>
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Data da Lesão</label>
                  <input
                    type="date"
                    value={injuryDate}
                    max={todayStr}
                    onChange={(e) => setInjuryDate(e.target.value)}
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Nível de Dor (0 a 10): {pain}</label>
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={pain}
                  onChange={(e) => setPain(parseInt(e.target.value, 10))}
                  aria-label="Nível de dor"
                  className="w-full accent-rose-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Sintomas / Movimentos que incomodam</label>
                <textarea
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="Ex: Dor ao fazer desenvolvimento..."
                  rows={2}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Tratamento / Cuidados</label>
                <input
                  type="text"
                  value={treatment}
                  onChange={(e) => setTreatment(e.target.value)}
                  placeholder="Ex: Gelo pós treino + alongamento"
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Exercícios Restritos (um por linha)</label>
                <textarea
                  value={restrictedInput}
                  onChange={(e) => setRestrictedInput(e.target.value)}
                  placeholder="Ex: Agachamento profundo&#10;Leg press"
                  rows={2}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Exercícios Recomendados (um por linha)</label>
                <textarea
                  value={recommendedInput}
                  onChange={(e) => setRecommendedInput(e.target.value)}
                  placeholder="Ex: Isometria&#10;Mobilidade de quadril"
                  rows={2}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              {injuryError && (
                <p className="text-[11px] text-rose-400" role="alert">
                  {injuryError}
                </p>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={closeInjuryModal}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white font-bold hover:bg-rose-500 shadow-glow-rose"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isVitalsModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Registrar Sinais Vitais</h3>
              <button onClick={closeVitalsModal} className="text-slate-400 hover:text-white" aria-label="Fechar">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveVitals} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Data da Medição</label>
                <input
                  type="date"
                  value={measuredDate}
                  max={todayStr}
                  onChange={(e) => setMeasuredDate(e.target.value)}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Pressão Sistólica</label>
                  <input
                    type="number"
                    min="0"
                    value={systolic}
                    onChange={(e) => setSystolic(e.target.value)}
                    placeholder="Ex: 120"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Pressão Diastólica</label>
                  <input
                    type="number"
                    min="0"
                    value={diastolic}
                    onChange={(e) => setDiastolic(e.target.value)}
                    placeholder="Ex: 80"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Glicemia (mg/dL)</label>
                  <input
                    type="number"
                    min="0"
                    value={glucose}
                    onChange={(e) => setGlucose(e.target.value)}
                    placeholder="Ex: 89"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Frequência Cardíaca de Repouso (bpm)</label>
                  <input
                    type="number"
                    min="0"
                    value={heartRate}
                    onChange={(e) => setHeartRate(e.target.value)}
                    placeholder="Ex: 60"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    Batimentos por minuto em repouso (sentado, após ~5 min de descanso).
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Sono (h)</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="24"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(e.target.value)}
                    placeholder="7.5"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Qualidade (1-5)</label>
                  <input
                    type="number"
                    min="1"
                    max="5"
                    step="1"
                    value={sleepQuality}
                    onChange={(e) => setSleepQuality(e.target.value)}
                    placeholder="Ex: 4"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Energia (0-10)</label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={energy}
                    onChange={(e) => setEnergy(e.target.value)}
                    placeholder="Ex: 8"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Observações</label>
                <textarea
                  value={vitalsNotes}
                  onChange={(e) => setVitalsNotes(e.target.value)}
                  placeholder="Ex: Medido em jejum pela manhã"
                  rows={2}
                  className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              {vitalsError && (
                <p className="text-[11px] text-rose-400" role="alert">
                  {vitalsError}
                </p>
              )}

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={closeVitalsModal}
                  className="flex-1 py-2.5 rounded-xl bg-dark-800 text-slate-300 font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500"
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
