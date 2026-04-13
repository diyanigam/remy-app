import { useState } from 'react'
import Dashboard from './pages/Dashboard'
import Medicines from './pages/Medicines'
import Groups from './pages/Groups'
import SettingsPage from './pages/Settings'
import RobotPreview from './components/RobotPreview'
import { Pill, LayoutGrid, Settings, Eye, Layers } from 'lucide-react'
import './index.css'

const tabs = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'medicines', label: 'Medicines', icon: Pill },
  { id: 'groups', label: 'Groups', icon: Layers },
  { id: 'robot', label: 'Preview', icon: Eye },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')

  return (
    <div className="app-shell">
      <header className="top-bar">
        <div className="brand">
          <span className="brand-dot" />
          <span className="brand-name">Remy</span>
          <span className="brand-sub">med reminder</span>
        </div>
        <nav className="tab-nav">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`tab-btn ${activeTab === id ? 'active' : ''}`}
              onClick={() => setActiveTab(id)}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </header>

      <main className="main-content">
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'medicines' && <Medicines />}
        {activeTab === 'groups' && <Groups />}
        {activeTab === 'robot' && <RobotPreview />}
        {activeTab === 'settings' && <SettingsPage />}
      </main>
    </div>
  )
}