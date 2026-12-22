import React, { useState } from 'react';
import {
  LayoutDashboard,
  KanbanSquare,
  Building2,
  Settings,
  Plus,
  Cloud,
  HardDrive,
  Menu,
  X,
  Ticket
} from 'lucide-react';
import { useDb } from './context/DbContext';
import Dashboard from './pages/Dashboard';
import Demandas from './pages/Demandas';
import Negocios from './pages/Negocios';
import Configuracoes from './pages/Configuracoes';
import TicketModal from './components/TicketModal';

export default function App() {
  const { loading, isCloudConnected, tickets } = useDb();

  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'demandas' | 'negocios' | 'config'
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Ticket Modal state
  const [ticketModalOpen, setTicketModalOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [initialStatus, setInitialStatus] = useState('Aberto');

  const openNewTicket = (status = 'Aberto') => {
    setSelectedTicket(null);
    setInitialStatus(status);
    setTicketModalOpen(true);
  };

  const openExistingTicket = (ticket) => {
    setSelectedTicket(ticket);
    setInitialStatus(ticket.status || 'Aberto');
    setTicketModalOpen(true);
  };

  const handleNavigate = (tab) => {
    setActiveTab(tab);
    setSidebarOpen(false);
  };

  const openCount = tickets.filter(t => t.status !== 'Concluído').length;

  return (
    <div className="app-container">
      {/* Mobile Header */}
      <div className="mobile-header">
        <div className="logo-container" style={{ padding: 0, margin: 0, border: 'none' }}>
          <div className="logo-icon">
            <Ticket size={18} color="#fff" />
          </div>
          <span className="logo-text">Ampla Desk</span>
        </div>
        <button
          className="menu-toggle-btn"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          aria-label="Abrir menu"
        >
          {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="logo-container">
          <div className="logo-icon">
            <Ticket size={20} color="#fff" />
          </div>
          <div>
            <div className="logo-text">Ampla Desk</div>
            <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: '500' }}>Gestão de Demandas</div>
          </div>
        </div>

        <button
          className="btn-primary"
          style={{ width: '100%', margin: '12px 0 20px', justifyContent: 'center' }}
          onClick={() => openNewTicket('Aberto')}
        >
          <Plus size={16} /> Nova Demanda
        </button>

        <nav className="nav-menu" style={{ flex: 1 }}>
          <div className="nav-section-title">Operação</div>

          <button
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => handleNavigate('dashboard')}
          >
            <LayoutDashboard size={18} />
            <span>Painel Geral</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'demandas' ? 'active' : ''}`}
            onClick={() => handleNavigate('demandas')}
            style={{ justifyContent: 'space-between' }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px' }}>
              <KanbanSquare size={18} />
              <span>Demandas</span>
            </span>
            {openCount > 0 && (
              <span
                style={{
                  background: '#2563eb',
                  color: '#fff',
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '2px 7px',
                  borderRadius: '999px'
                }}
              >
                {openCount}
              </span>
            )}
          </button>

          <div className="nav-section-title" style={{ marginTop: '18px' }}>Cadastros</div>

          <button
            className={`nav-item ${activeTab === 'negocios' ? 'active' : ''}`}
            onClick={() => handleNavigate('negocios')}
          >
            <Building2 size={18} />
            <span>Negócios (Empresas/Estab.)</span>
          </button>

          <button
            className={`nav-item ${activeTab === 'config' ? 'active' : ''}`}
            onClick={() => handleNavigate('config')}
          >
            <Settings size={18} />
            <span>Equipe & Categorias</span>
          </button>
        </nav>

        {/* Cloud / Local indicator */}
        <div
          onClick={() => handleNavigate('config')}
          style={{
            marginTop: 'auto',
            padding: '10px 12px',
            borderRadius: '8px',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            fontSize: '12px',
            color: '#e2e8f0'
          }}
        >
          {isCloudConnected ? <Cloud size={15} color="#4ade80" /> : <HardDrive size={15} color="#fb923c" />}
          <span>{isCloudConnected ? 'Nuvem Supabase Ativa' : 'Modo Local (Configurar)'}</span>
        </div>
      </aside>

      {/* Main Content */}
      <main className="main-content">
        {loading ? (
          <div style={{ padding: '48px', textAlign: 'center', color: '#64748b' }}>
            Carregando demandas...
          </div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <Dashboard
                onNewTicket={openNewTicket}
                onOpenTicket={openExistingTicket}
                onNavigate={handleNavigate}
              />
            )}
            {activeTab === 'demandas' && (
              <Demandas
                onNewTicket={openNewTicket}
                onOpenTicket={openExistingTicket}
              />
            )}
            {activeTab === 'negocios' && <Negocios />}
            {activeTab === 'config' && <Configuracoes />}
          </>
        )}
      </main>

      {ticketModalOpen && (
        <TicketModal
          ticket={selectedTicket}
          initialStatus={initialStatus}
          onClose={() => setTicketModalOpen(false)}
        />
      )}
    </div>
  );
}
