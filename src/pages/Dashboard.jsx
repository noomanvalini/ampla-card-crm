import React, { useMemo } from 'react';
import {
  Ticket,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Store,
  Plus,
  Calendar
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { useDb } from '../context/DbContext';
import {
  STATUS_OPTIONS,
  URGENCY_OPTIONS,
  formatTicketId,
  formatDateBR,
  isOverdue,
  isDueToday,
  getUrgencyStyle,
  getStatusStyle
} from '../utils/formatters';

export default function Dashboard({ onNewTicket, onOpenTicket, onNavigate }) {
  const { tickets, categorias, negocios } = useDb();

  const stats = useMemo(() => {
    const total = tickets.length;
    const emAberto = tickets.filter(t => t.status !== 'Concluído').length;
    const concluidos = tickets.filter(t => t.status === 'Concluído').length;
    const atrasados = tickets.filter(t => isOverdue(t.prazo_final, t.status)).length;
    const vencendoHoje = tickets.filter(t => isDueToday(t.prazo_final, t.status)).length;

    const empresasCount = negocios.filter(n => n.tipo === 'Empresa').length;
    const estabCount = negocios.filter(n => n.tipo === 'Estabelecimento').length;

    return { total, emAberto, concluidos, atrasados, vencendoHoje, empresasCount, estabCount };
  }, [tickets, negocios]);

  const statusChartData = useMemo(() => {
    return STATUS_OPTIONS.map(st => ({
      name: st,
      quantidade: tickets.filter(t => t.status === st).length,
      fill: getStatusStyle(st).accent
    }));
  }, [tickets]);

  const urgencyChartData = useMemo(() => {
    return URGENCY_OPTIONS.map(u => ({
      name: u,
      value: tickets.filter(t => t.urgencia === u).length,
      color: getUrgencyStyle(u).dot
    })).filter(d => d.value > 0);
  }, [tickets]);

  const categoryChartData = useMemo(() => {
    const map = new Map();
    tickets.forEach(t => {
      const name = t.categoria_nome || 'Sem Categoria';
      map.set(name, (map.get(name) || 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, quantidade]) => {
        const cat = categorias.find(c => c.nome === name);
        return { name, quantidade, color: cat?.cor || '#2563eb' };
      })
      .sort((a, b) => b.quantidade - a.quantidade)
      .slice(0, 8);
  }, [tickets, categorias]);

  const workloadData = useMemo(() => {
    const map = new Map();
    tickets
      .filter(t => t.status !== 'Concluído')
      .forEach(t => {
        const list = Array.isArray(t.responsaveis) && t.responsaveis.length > 0
          ? t.responsaveis
          : ['Sem Responsável'];
        list.forEach(r => map.set(r, (map.get(r) || 0) + 1));
      });
    return Array.from(map.entries())
      .map(([name, abertos]) => ({ name, abertos }))
      .sort((a, b) => b.abertos - a.abertos);
  }, [tickets]);

  const priorityTickets = useMemo(() => {
    return tickets
      .filter(t => t.status !== 'Concluído')
      .sort((a, b) => {
        const aOver = isOverdue(a.prazo_final, a.status) ? 1 : 0;
        const bOver = isOverdue(b.prazo_final, b.status) ? 1 : 0;
        if (aOver !== bOver) return bOver - aOver;
        const urgOrder = { 'Crítica': 4, 'Alta': 3, 'Média': 2, 'Baixa': 1 };
        const diff = (urgOrder[b.urgencia] || 0) - (urgOrder[a.urgencia] || 0);
        if (diff !== 0) return diff;
        return (a.prazo_final || '9999-12-31').localeCompare(b.prazo_final || '9999-12-31');
      })
      .slice(0, 6);
  }, [tickets]);

  return (
    <div className="animate-fade-in">
      <div className="content-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div className="header-title-container">
          <h1>Painel de Demandas</h1>
          <p>Acompanhamento geral de tickets, prazos e carga da equipe</p>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button className="btn-secondary" onClick={() => onNavigate('demandas')}>
            Ver Lista / Kanban
          </button>
          <button className="btn-primary" onClick={() => onNewTicket('Aberto')}>
            <Plus size={16} /> Nova Demanda
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid" style={{ marginBottom: '24px' }}>
        <div className="kpi-card">
          <div className="kpi-icon-container blue">
            <Ticket size={22} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Total de Tickets</span>
            <span className="kpi-value">{stats.total}</span>
            <span className="kpi-subtext">{stats.empresasCount} empresas · {stats.estabCount} estab.</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-container orange">
            <Clock size={22} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Em Aberto / Andamento</span>
            <span className="kpi-value">{stats.emAberto}</span>
            <span className="kpi-subtext">{stats.vencendoHoje} vencendo hoje</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-container" style={{ background: '#fef2f2', color: '#dc2626' }}>
            <AlertTriangle size={22} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Prazos Vencidos</span>
            <span className="kpi-value" style={{ color: stats.atrasados > 0 ? '#dc2626' : '#0f172a' }}>
              {stats.atrasados}
            </span>
            <span className="kpi-subtext">Demandas fora do prazo</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-container green">
            <CheckCircle2 size={22} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Concluídos</span>
            <span className="kpi-value">{stats.concluidos}</span>
            <span className="kpi-subtext">
              {stats.total > 0 ? `${Math.round((stats.concluidos / stats.total) * 100)}% do total` : '0% do total'}
            </span>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '20px', marginBottom: '24px' }}>
        {/* Status Bar Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Demandas por Etapa (Kanban)</h3>
          </div>
          <div style={{ height: '260px', padding: '12px' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="quantidade" name="Tickets" radius={[6, 6, 0, 0]}>
                  {statusChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Urgency Pie Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Distribuição por Urgência</h3>
          </div>
          <div style={{ height: '260px', padding: '12px' }}>
            {urgencyChartData.length === 0 ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '14px' }}>
                Nenhum ticket registrado ainda.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={urgencyChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3}>
                    {urgencyChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Categories Bar Chart */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Demandas por Categoria</h3>
          </div>
          <div style={{ height: '260px', padding: '12px' }}>
            {categoryChartData.length === 0 ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '14px' }}>
                Nenhuma categoria com tickets.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} layout="vertical" margin={{ left: 10, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis type="category" dataKey="name" width={135} tick={{ fontSize: 11, fill: '#334155' }} />
                  <Tooltip />
                  <Bar dataKey="quantidade" name="Tickets" radius={[0, 6, 6, 0]}>
                    {categoryChartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Workload by Employee */}
        <div className="chart-card">
          <div className="chart-header">
            <h3>Tickets Abertos por Responsável</h3>
          </div>
          <div style={{ height: '260px', padding: '12px' }}>
            {workloadData.length === 0 ? (
              <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '14px' }}>
                Nenhuma demanda em aberto no momento.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={workloadData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip />
                  <Bar dataKey="abertos" name="Em Aberto" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Priority Queue */}
      <div className="chart-card">
        <div className="chart-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3>Fila Prioritária (Atrasados e Maior Urgência)</h3>
          <button className="btn-secondary" style={{ fontSize: '12px', padding: '6px 12px' }} onClick={() => onNavigate('demandas')}>
            Ver Todos
          </button>
        </div>
        <div style={{ padding: '16px' }}>
          {priorityTickets.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '28px', color: '#94a3b8' }}>
              <p style={{ margin: '0 0 12px' }}>Nenhuma demanda em aberto. Clique em "+ Nova Demanda" para começar!</p>
              <button className="btn-primary" onClick={() => onNewTicket('Aberto')}>
                <Plus size={15} /> Registrar Primeira Demanda
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '12px' }}>
              {priorityTickets.map(t => {
                const urg = getUrgencyStyle(t.urgencia);
                const st = getStatusStyle(t.status);
                const over = isOverdue(t.prazo_final, t.status);
                return (
                  <div
                    key={t.id}
                    className={`kanban-card ${over ? 'overdue' : ''}`}
                    onClick={() => onOpenTicket(t)}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', fontFamily: 'monospace' }}>
                        {formatTicketId(t.id)}
                      </span>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <span className="badge" style={{ background: urg.bg, color: urg.color, border: `1px solid ${urg.border}` }}>
                          {t.urgencia}
                        </span>
                        <span className="badge" style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
                          {t.status}
                        </span>
                      </div>
                    </div>
                    <div style={{ fontWeight: '700', fontSize: '14px', color: '#0f172a' }}>{t.titulo}</div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '12px', color: '#64748b' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                        {t.tipo_negocio === 'Estabelecimento' ? <Store size={13} /> : <Building2 size={13} />}
                        {t.negocio_nome || 'Sem negócio'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: over ? '#dc2626' : '#64748b', fontWeight: over ? '700' : '500' }}>
                        <Calendar size={13} /> {formatDateBR(t.prazo_final)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
