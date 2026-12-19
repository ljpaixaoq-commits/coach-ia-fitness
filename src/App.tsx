import React, { useState, useEffect, useRef } from 'react';
import { useAppStore, NavTab } from './store/useAppStore';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';
import { RestTimerWidget } from './components/common/RestTimerWidget';
import { SmartSummaryModal } from './components/common/SmartSummaryModal';
import { AccessExpiryNotice } from './components/common/AccessExpiryNotice';
import { IosInstallPrompt } from './components/common/IosInstallPrompt';

// 11 Views
import { DashboardView } from './views/DashboardView';
import { WorkoutsView } from './views/WorkoutsView';
import { AICoachView } from './views/AICoachView';
import { EvolutionView } from './views/EvolutionView';
import { NutritionView } from './views/NutritionView';
import { SupplementsView } from './views/SupplementsView';
import { HealthView } from './views/HealthView';
import { PhotosView } from './views/PhotosView';
import { GoalsView } from './views/GoalsView';
import { CalendarView } from './views/CalendarView';
import { ReportsView } from './views/ReportsView';
import { ProfileView } from './views/ProfileView';
import { AuthView } from './views/AuthView';
import { AdminUsersView } from './views/AdminUsersView';
import { ProfessorView } from './views/ProfessorView';

import {
  TrendingUp,
  Pill,
  HeartPulse,
  Camera,
  Target,
  CalendarDays,
  BarChart3,
  User,
  ShieldCheck,
  GraduationCap,
  X
} from 'lucide-react';

export function App() {
  const store = useAppStore();
  const [isSmartSummaryModalOpen, setIsSmartSummaryModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  // Reset SOMENTE o scroll do conteúdo (main) ao trocar de aba —
  // o menu lateral (sidebar) deve permanecer na mesma posição.
  useEffect(() => {
    mainRef.current?.scrollTo?.(0, 0);
  }, [store.activeTab]);

  // Sync theme class on <html> element
  useEffect(() => {
    const html = document.documentElement;
    html.classList.remove('dark', 'light');
    html.classList.add(store.theme);
  }, [store.theme]);

  // Área do professor: recarrega os vínculos ao entrar e periodicamente,
  // para refletir alunos que desvincularam ou trocaram de professor.
  useEffect(() => {
    if (store.activeTab !== 'professor' || store.currentUser?.role !== 'professor') return;
    store.refreshData();
    const onVisible = () => {
      if (document.visibilityState === 'visible') store.refreshData();
    };
    document.addEventListener('visibilitychange', onVisible);
    const intervalId = window.setInterval(() => store.refreshData(), 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(intervalId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store.activeTab, store.currentUser?.role]);

  if (!store.isAuthenticated) {
    return (
      <AuthView
        onLogin={store.login}
        onRegister={store.register}
        onResetPassword={store.resetPassword}
        onValidateReset={store.validateReset}
        authBusy={store.authBusy}
        authError={store.authError}
      />
    );
  }

  const hasActiveProfile = store.profiles.some(p => p.id === store.currentUser?.profile_id);
  if (!hasActiveProfile) {
    return (
      <div className="h-screen flex items-center justify-center bg-surface-primary text-content-primary text-sm">
        Carregando seu perfil...
      </div>
    );
  }

  return (
    <div className="h-screen overflow-hidden bg-surface-primary text-content-primary flex flex-col font-sans">
      {/* 1. Header */}
      <Header
        activeProfile={store.activeProfile}
        activeTab={store.activeTab}
        onOpenSmartSummary={() => setIsSmartSummaryModalOpen(true)}
        theme={store.theme}
        onToggleTheme={store.toggleTheme}
        currentUserName={store.activeProfile.name}
        isAdmin={store.currentUser?.role === 'admin'}
        isProfessor={store.currentUser?.role === 'professor'}
        onLogout={store.logout}
      />

      {/* 2. Main Content Area with Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop Sidebar */}
        <Sidebar activeTab={store.activeTab} onSelectTab={store.setActiveTab} isAdmin={store.currentUser?.role === 'admin'} isProfessor={store.currentUser?.role === 'professor'} />

        {/* Dynamic Screen View */}
        <main ref={mainRef} className="flex-1 overflow-y-auto px-4 lg:px-8 py-6 max-w-7xl mx-auto w-full">
          {store.activeTab === 'dashboard' && (
            <DashboardView
              profile={store.activeProfile}
              todayWorkout={store.workouts[0]}
              smartSummary={store.smartDailySummary}
              todayCalories={store.todayCalories}
              todayProtein={store.todayProtein}
              todayCarbs={store.todayCarbs}
              todayFats={store.todayFats}
              todayWaterTotal={store.todayWaterTotal}
              goals={store.goals}
              injuries={store.injuries}
              supplements={store.supplements}
              onNavigate={store.setActiveTab}
              onAddWater={store.addWater}
              onOpenSmartSummary={() => setIsSmartSummaryModalOpen(true)}
              onTakeSupplementDose={store.takeSupplementDose}
            />
          )}

          {store.activeTab === 'workouts' && (
            <WorkoutsView
              workouts={store.workouts}
              lastWorkoutLog={store.lastWorkoutLog}
              workoutResult={store.workoutResult}
              onToggleExercise={store.toggleExerciseCompleted}
              onToggleSet={store.toggleSetCompleted}
              onToggleWorkout={store.toggleWorkoutCompleted}
              onUpdateWeight={store.updateExerciseWeight}
              onUpdateSetWeight={store.updateSetWeight}
              onUpdateDuration={store.updateExerciseDuration}
              onUpdateVideos={store.updateExerciseVideos}
              onStartRestTimer={store.startRestTimer}
              cardioTimer={store.cardioTimer}
              cardioRemaining={store.cardioRemaining}
              onStartCardioTimer={store.startCardioTimer}
              onStopCardioTimer={store.stopCardioTimer}
              onAskAIForAdaptation={(prompt) => {
                store.sendAICoachMessage(prompt);
                store.setActiveTab('aicoach');
              }}
              onConfirmWorkoutResult={store.confirmWorkoutResult}
            />
          )}

          {store.activeTab === 'aicoach' && (
            <AICoachView
              profile={store.activeProfile}
              messages={store.messages}
              todayWorkout={store.workouts[0]}
              injuries={store.injuries}
              onSendMessage={store.sendAICoachMessage}
              onCoachAction={store.handleCoachAction}
              onGenerateWorkout={store.generateAndSaveWorkout}
              onNavigateTab={(tab) => store.setActiveTab(tab as NavTab)}
              hasWorkouts={store.workouts.length > 0}
              onClearWorkouts={store.clearWorkouts}
              coachHistory={store.coachHistory}
              onLoadHistory={store.loadCoachHistory}
            />
          )}

          {store.activeTab === 'evolution' && (
            <EvolutionView
              profile={store.activeProfile}
              healthMetrics={store.healthMetrics}
              onAddMetric={store.addHealthMetric}
              onDeleteMetric={store.deleteHealthMetricEntry}
            />
          )}

          {store.activeTab === 'nutrition' && (
            <NutritionView
              profile={store.activeProfile}
              meals={store.meals}
              todayCalories={store.todayCalories}
              todayProtein={store.todayProtein}
              todayCarbs={store.todayCarbs}
              todayFats={store.todayFats}
              todayWaterTotal={store.todayWaterTotal}
              onAddMeal={store.addMeal}
              onAddWater={store.addWater}
              onDeleteMeal={store.deleteMealEntry}
            />
          )}

          {store.activeTab === 'supplements' && (
            <SupplementsView
              supplements={store.supplements}
              onTakeDose={store.takeSupplementDose}
              onAddSupplement={store.addSupplement}
              onUpdateSupplement={store.updateSupplement}
              onDeleteSupplement={store.deleteSupplementEntry}
            />
          )}

          {store.activeTab === 'health' && (
            <HealthView
              injuries={store.injuries}
              healthMetrics={store.healthMetrics}
              onUpdatePainLevel={store.updateInjuryPainLevel}
              onUpdateInjury={store.updateInjury}
              onAddInjury={store.addInjuryLog}
              onDeleteInjury={store.deleteInjury}
              onAddMetric={store.addHealthMetric}
              onDeleteMetric={store.deleteHealthMetricEntry}
            />
          )}

          {store.activeTab === 'photos' && store.currentUser?.role === 'admin' && (
            <PhotosView
              photos={store.photos}
              profileId={store.activeProfile.id}
              onAddPhoto={store.addPhoto}
              onDeletePhoto={store.deletePhoto}
            />
          )}

          {store.activeTab === 'goals' && (
            <GoalsView
              goals={store.goals}
              onAddGoal={store.addGoal}
              onUpdateGoal={store.updateGoal}
              onDeleteGoal={store.deleteGoalEntry}
            />
          )}

          {store.activeTab === 'calendar' && (
            <CalendarView />
          )}

          {store.activeTab === 'reports' && (
            <ReportsView
              profile={store.activeProfile}
              profiles={store.profiles}
              students={store.students}
              isProfessor={store.currentUser?.role === 'professor'}
              workouts={store.allWorkouts}
              workoutLogs={store.allWorkoutLogs}
              meals={store.allMeals}
              waterLogs={store.allWaterLogs}
              healthMetrics={store.allHealthMetrics}
            />
          )}

          {store.activeTab === 'profile' && (
            <ProfileView activeProfile={store.activeProfile} onUpdate={store.updateProfile} />
          )}

          {store.activeTab === 'professor' && store.currentUser?.role === 'professor' && (
            <ProfessorView
              professor={store.activeProfile}
              students={store.students}
              workouts={store.allWorkouts}
              meals={store.allMeals}
              supplements={store.allSupplements}
              onSaveWorkout={store.saveWorkoutForProfile}
              onDeleteWorkout={store.deleteWorkoutForProfile}
              onSaveMeal={store.saveMealForProfile}
              onDeleteMeal={store.deleteMealForProfile}
              onSaveSupplement={store.saveSupplementForProfile}
              onDeleteSupplement={store.deleteSupplementForProfile}
            />
          )}

          {store.activeTab === 'admin' && store.currentUser?.role === 'admin' && (
            <AdminUsersView
              users={store.adminUsers}
              isAdmin={true}
              onLoad={store.loadAdminUsers}
              onToggleActive={store.toggleUserActive}
              onSetExpiration={store.updateUserExpiration}
              onReleaseAccess={store.releaseUserAccess}
              onCreateUser={store.registerUserAsAdmin}
              onUpdateUser={store.updateUserProfile}
              onUpdatePassword={store.updateUserPassword}
              error={store.authError}
            />
          )}
        </main>
      </div>

      {/* 3. Mobile Bottom Navigation */}
      <BottomNav
        activeTab={store.activeTab}
        onSelectTab={store.setActiveTab}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      {/* 4. Mobile Drawer Menu ("Mais") */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex flex-col justify-end">
          <div className="bg-surface-card border-t border-line rounded-t-3xl p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-line">
              <h3 className="text-base font-bold text-content-primary">Todos os MÃ³dulos</h3>
              <button
                onClick={() => setIsMobileMenuOpen(false)}
                className="p-1.5 rounded-lg bg-dark-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs font-bold">
              <button
                onClick={() => { store.setActiveTab('evolution'); setIsMobileMenuOpen(false); }}
                className="p-3 rounded-xl bg-dark-850 border border-line flex items-center space-x-2 text-content-secondary"
              >
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span>Peso & EvoluÃ§Ã£o</span>
              </button>

              <button
                onClick={() => { store.setActiveTab('supplements'); setIsMobileMenuOpen(false); }}
                className="p-3 rounded-xl bg-dark-850 border border-line flex items-center space-x-2 text-content-secondary"
              >
                <Pill className="w-4 h-4 text-amber-400" />
                <span>Suplementos</span>
              </button>

              <button
                onClick={() => { store.setActiveTab('health'); setIsMobileMenuOpen(false); }}
                className="p-3 rounded-xl bg-dark-850 border border-line flex items-center space-x-2 text-content-secondary"
              >
                <HeartPulse className="w-4 h-4 text-rose-400" />
                <span>SaÃºde</span>
              </button>

              {store.currentUser?.role === 'admin' && (
                <button
                  onClick={() => { store.setActiveTab('photos'); setIsMobileMenuOpen(false); }}
                  className="p-3 rounded-xl bg-dark-850 border border-line flex items-center space-x-2 text-content-secondary"
                >
                  <Camera className="w-4 h-4 text-purple-400" />
                  <span>Fotos Corporais</span>
                </button>
              )}

              <button
                onClick={() => { store.setActiveTab('goals'); setIsMobileMenuOpen(false); }}
                className="p-3 rounded-xl bg-dark-850 border border-line flex items-center space-x-2 text-content-secondary"
              >
                <Target className="w-4 h-4 text-blue-400" />
                <span>Metas & HÃ¡bitos</span>
              </button>

              <button
                onClick={() => { store.setActiveTab('calendar'); setIsMobileMenuOpen(false); }}
                className="p-3 rounded-xl bg-dark-850 border border-line flex items-center space-x-2 text-content-secondary"
              >
                <CalendarDays className="w-4 h-4 text-indigo-400" />
                <span>CalendÃ¡rio</span>
              </button>

              <button
                onClick={() => { store.setActiveTab('reports'); setIsMobileMenuOpen(false); }}
                className="p-3 rounded-xl bg-dark-850 border border-line flex items-center space-x-2 text-content-secondary"
              >
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                <span>Relatórios</span>
              </button>

              <button
                onClick={() => { store.setActiveTab('profile'); setIsMobileMenuOpen(false); }}
                className="col-span-2 p-3 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center space-x-2 text-blue-400 font-bold"
              >
                <User className="w-4 h-4" />
                <span>Perfil</span>
              </button>

              {store.currentUser?.role === 'professor' && (
                <button
                  onClick={() => { store.setActiveTab('professor'); setIsMobileMenuOpen(false); }}
                  className="col-span-2 p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center space-x-2 text-emerald-400 font-bold"
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Meus Alunos</span>
                </button>
              )}

              {store.currentUser?.role === 'admin' && (
                <button
                  onClick={() => { store.setActiveTab('admin'); setIsMobileMenuOpen(false); }}
                  className="col-span-2 p-3 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center space-x-2 text-amber-400 font-bold"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>AdministraÃ§Ã£o de UsuÃ¡rios</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. Live Rest Timer Widget */}
      {store.isResting && store.restTimeRemaining !== null && (
        <RestTimerWidget
          secondsRemaining={store.restTimeRemaining}
          onAddSeconds={(sec) => store.startRestTimer((store.restTimeRemaining || 0) + sec)}
          onCancel={store.cancelRestTimer}
        />
      )}

      {/* 6. Smart Daily Summary Modal */}
      <SmartSummaryModal
        isOpen={isSmartSummaryModalOpen}
        onClose={() => setIsSmartSummaryModalOpen(false)}
        summary={store.smartDailySummary}
        profile={store.activeProfile}
      />

      {/* 7. Aviso diário de expiração do acesso (últimos 5 dias) */}
      {store.currentUser && (
        <AccessExpiryNotice
          userId={store.currentUser.id}
          expiresAt={store.currentUser.access_expires_at}
        />
      )}
      <IosInstallPrompt />
    </div>
  );
}
