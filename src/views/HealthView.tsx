import React, { useState } from 'react';
import { InjuryPainLog, HealthMetric } from '../types';
import {
  HeartPulse,
  Activity,
  AlertCircle,
  Plus,
  ShieldCheck,
  FileText
} from 'lucide-react';

interface HealthViewProps {
  injuries: InjuryPainLog[];
  healthMetrics: HealthMetric[];
  onUpdatePainLevel: (id: string, level: number) => void;
  onAddInjury: (injury: Omit<InjuryPainLog, 'id' | 'profile_id'>) => void;
  onAddMetric: (metric: Omit<HealthMetric, 'id' | 'profile_id'>) => void;
}

const STATUS_LABELS: Record<InjuryPainLog['status'], string> = {
  active: 'Ativo',
  monitoring: 'Monitorando',
  recovered: 'Recuperado'
};

const STATUS_STYLES: Record<InjuryPainLog['status'], string> = {
  active: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  monitoring: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  recovered: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
};

const painLabel = (level: number) => (
  level === 0 ? 'Sem dor' : level <= 3 ? 'Leve' : level <= 6 ? 'Moderada' : 'Intensa'
);

export const HealthView: React.FC<HealthViewProps> = ({
  injuries,
  healthMetrics,
  onUpdatePainLevel,
  onAddInjury,
  onAddMetric
}) => {
  const [isInjuryModalOpen, setIsInjuryModalOpen] = useState(false);
  const [bodyPart, setBodyPart] = useState('');
  const [pain, setPain] = useState(3);
  const [symptoms, setSymptoms] = useState('');
  const [treatment, setTreatment] = useState('');

  const [isVitalsModalOpen, setIsVitalsModalOpen] = useState(false);
  const [systolic, setSystolic] = useState('');
  const [diastolic, setDiastolic] = useState('');
  const [glucose, setGlucose] = useState('');
  const [heartRate, setHeartRate] = useState('');
  const [sleepHours, setSleepHours] = useState('');
  const [energy, setEnergy] = useState('');
  const [vitalsNotes, setVitalsNotes] = useState('');

  const sortedInjuries = [...injuries].sort((a, b) => (b.logged_at || '').localeCompare(a.logged_at || ''));
  const highlighted = sortedInjuries.find((i) => i.body_part.toLowerCase().includes('joelho')) || sortedInjuries[0];

  const sortedMetrics = [...healthMetrics].sort((a, b) => (b.measured_at || '').localeCompare(a.measured_at || ''));
  const latestSystolic = sortedMetrics.find((m) => m.systolic_bp != null)?.systolic_bp;
  const latestDiastolic = sortedMetrics.find((m) => m.diastolic_bp != null)?.diastolic_bp;
  const latestGlucose = sortedMetrics.find((m) => m.blood_glucose_mg_dl != null)?.blood_glucose_mg_dl;
  const latestHeartRate = sortedMetrics.find((m) => m.heart_rate_bpm != null)?.heart_rate_bpm;
  const latestSleep = sortedMetrics.find((m) => m.sleep_hours != null)?.sleep_hours;
  const latestEnergy = sortedMetrics.find((m) => m.energy_level != null)?.energy_level;

  const bpLabel = latestSystolic != null && latestDiastolic != null
    ? (latestSystolic < 120 && latestDiastolic < 80 ? 'Ótima / Normotenso'
      : latestSystolic < 140 && latestDiastolic < 90 ? 'Atenção / Elevada' : 'Verificar')
    : 'Sem registro';
  const glucoseLabel = latestGlucose != null
    ? (latestGlucose < 100 ? 'Excelente controle metabólico'
      : latestGlucose < 126 ? 'Atenção / Elevada' : 'Verificar')
    : 'Sem registro';
  const heartRateLabel = latestHeartRate != null
    ? (latestHeartRate >= 60 && latestHeartRate <= 100 ? 'Faixa normal de repouso' : 'Verificar com profissional')
    : 'Sem registro';

  const handleSaveInjury = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bodyPart) return;

    onAddInjury({
      body_part: bodyPart,
      pain_level: pain,
      status: 'monitoring',
      injury_date: new Date().toISOString().split('T')[0],
      symptoms,
      treatment_notes: treatment,
      restricted_exercises: ['Sobrecarga extrema'],
      recommended_exercises: ['Isometria', 'Mobilidade'],
      logged_at: new Date().toISOString()
    });

    setIsInjuryModalOpen(false);
    setBodyPart('');
    setPain(3);
    setSymptoms('');
    setTreatment('');
  };

  const handleSaveVitals = (e: React.FormEvent) => {
    e.preventDefault();
    const hasAny = systolic || diastolic || glucose || heartRate || sleepHours || energy || vitalsNotes;
    if (!hasAny) return;

    onAddMetric({
      measured_at: new Date().toISOString().split('T')[0],
      systolic_bp: systolic ? parseInt(systolic, 10) : undefined,
      diastolic_bp: diastolic ? parseInt(diastolic, 10) : undefined,
      heart_rate_bpm: heartRate ? parseInt(heartRate, 10) : undefined,
      blood_glucose_mg_dl: glucose ? parseFloat(glucose) : undefined,
      sleep_hours: sleepHours ? parseFloat(sleepHours) : undefined,
      energy_level: energy ? parseInt(energy, 10) : undefined,
      notes: vitalsNotes || undefined
    });

    setIsVitalsModalOpen(false);
    setSystolic('');
    setDiastolic('');
    setGlucose('');
    setHeartRate('');
    setSleepHours('');
    setEnergy('');
    setVitalsNotes('');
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
            Acompanhamento contínuo de dores, lesões (ex: joelho direito), pressão arterial e exames.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setIsVitalsModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center space-x-2 transition-all"
          >
            <Activity className="w-4 h-4" />
            <span>Registrar Sinais Vitais</span>
          </button>
          <button
            onClick={() => setIsInjuryModalOpen(true)}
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
              <div className="flex items-center space-x-2">
                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40">
                  Monitoramento Ativo
                </span>
                <span className="text-xs text-slate-400">Início: {highlighted.injury_date || '—'}</span>
              </div>
              <h3 className="text-xl font-black text-white mt-1">{highlighted.body_part}</h3>
              <p className="text-xs text-slate-300">{highlighted.symptoms || 'Sem sintomas registrados.'}</p>
            </div>

            <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-2 min-w-[260px]">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-400">Nível de Dor Hoje:</span>
                <span className={highlighted.pain_level > 5 ? 'text-rose-400' : 'text-emerald-400'}>
                  {highlighted.pain_level} / 10 ({painLabel(highlighted.pain_level)})
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="10"
                value={highlighted.pain_level}
                onChange={(e) => onUpdatePainLevel(highlighted.id, parseInt(e.target.value, 10))}
                aria-label="Nível de dor hoje"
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
                {(highlighted.restricted_exercises?.length ? highlighted.restricted_exercises : ['Nenhum exercício restrito informado']).map((re, idx) => (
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
                {(highlighted.recommended_exercises?.length ? highlighted.recommended_exercises : ['Nenhum exercício recomendado informado']).map((rec, idx) => (
                  <li key={idx}>{rec}</li>
                ))}
              </ul>
            </div>
          </div>

          {highlighted.treatment_notes && (
            <div className="p-3 rounded-xl bg-dark-850 border border-slate-800 text-xs text-slate-300 flex items-start space-x-2">
              <FileText className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
              <span><strong>Observações de Tratamento:</strong> {highlighted.treatment_notes}</span>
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
          <div className="text-[11px] text-emerald-400 font-semibold">{bpLabel}</div>
        </div>

        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">Glicemia em Jejum</div>
          <div className="text-xl font-extrabold text-white">
            {latestGlucose != null ? `${latestGlucose} mg/dL` : '—'}
          </div>
          <div className="text-[11px] text-emerald-400 font-semibold">{glucoseLabel}</div>
        </div>

        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">Frequência Cardíaca Repouso</div>
          <div className="text-xl font-extrabold text-white">
            {latestHeartRate != null ? `${latestHeartRate} bpm` : '—'}
          </div>
          <div className="text-[11px] text-blue-400 font-semibold">{heartRateLabel}</div>
        </div>

        <div className="glass-card p-4 rounded-2xl space-y-1">
          <div className="text-xs text-slate-400">Sono / Energia</div>
          <div className="text-xl font-extrabold text-white">
            {latestSleep != null ? `${latestSleep} h` : '—'}
            {latestEnergy != null && <span className="text-sm text-slate-400"> · {latestEnergy}/10</span>}
          </div>
          <div className="text-[11px] text-purple-300 font-semibold">
            {latestSleep != null || latestEnergy != null ? 'Último registro' : 'Sem registro'}
          </div>
        </div>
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
                  <span className="text-xs text-slate-400">
                    {injury.injury_date || (injury.logged_at ? injury.logged_at.slice(0, 10) : '—')}
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={injury.pain_level}
                    onChange={(e) => onUpdatePainLevel(injury.id, parseInt(e.target.value, 10))}
                    aria-label={`Nível de dor em ${injury.body_part}`}
                    className="flex-1 accent-rose-500"
                  />
                  <span className={`text-xs font-bold ${injury.pain_level > 5 ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {injury.pain_level}/10 · {painLabel(injury.pain_level)}
                  </span>
                </div>

                {injury.symptoms && <p className="text-xs text-slate-400">Sintomas: {injury.symptoms}</p>}
                {injury.treatment_notes && <p className="text-xs text-slate-400">Tratamento: {injury.treatment_notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {isInjuryModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Registrar Dor / Lesão</h3>
              <button onClick={() => setIsInjuryModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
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

              <div>
                <label className="text-slate-400 block mb-1">Nível Inicial de Dor (0 a 10): {pain}</label>
                <input
                  type="range"
                  min="0"
                  max="10"
                  value={pain}
                  onChange={(e) => setPain(parseInt(e.target.value, 10))}
                  aria-label="Nível inicial de dor"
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

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsInjuryModalOpen(false)}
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
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Registrar Sinais Vitais</h3>
              <button onClick={() => setIsVitalsModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSaveVitals} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Pressão Sistólica</label>
                  <input
                    type="number"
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
                    value={glucose}
                    onChange={(e) => setGlucose(e.target.value)}
                    placeholder="Ex: 89"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">FC Repouso (bpm)</label>
                  <input
                    type="number"
                    value={heartRate}
                    onChange={(e) => setHeartRate(e.target.value)}
                    placeholder="Ex: 60"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Horas de Sono</label>
                  <input
                    type="number"
                    step="0.5"
                    value={sleepHours}
                    onChange={(e) => setSleepHours(e.target.value)}
                    placeholder="Ex: 7.5"
                    className="w-full bg-dark-850 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Energia (0 a 10)</label>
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

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsVitalsModalOpen(false)}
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
