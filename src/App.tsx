import React, { useState } from 'react';
import { CapstonePractice } from './components/CapstonePractice';
import { Dashboard } from './components/Dashboard';
import { GlossaryView } from './components/GlossaryView';
import { LessonView } from './components/LessonView';
import { Navbar } from './components/Navbar';
import { ReviewHub } from './components/ReviewHub';
import { SettingsModal } from './components/SettingsModal';
import { LearningProvider, useLearning } from './context/LearningContext';

const MainShell: React.FC = () => {
  const { route } = useLearning();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="maritime-grid min-h-screen pb-20 md:pb-8">
      <Navbar onOpenSettings={() => setSettingsOpen(true)} />

      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
        {route.view === 'dashboard' && <Dashboard />}
        {route.view === 'lesson' && <LessonView dayNumber={route.day} />}
        {route.view === 'review' && (
          <ReviewHub presetDay={route.presetDay} presetSource={route.presetSource} />
        )}
        {route.view === 'practice' && <CapstonePractice />}
        {route.view === 'glossary' && <GlossaryView />}
      </main>

      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};

export function App() {
  return (
    <LearningProvider>
      <MainShell />
    </LearningProvider>
  );
}

export default App;

