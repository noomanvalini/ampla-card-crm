import React, { useState, useMemo } from 'react';
import {
  Plus,
  LayoutGrid,
  List,
  Search,
  Calendar,
  Building2,
  Store,
  Paperclip,
  MessageSquare,
  ExternalLink,
  AlertTriangle
} from 'lucide-react';
import { useDb } from '../context/DbContext';
import {
  STATUS_OPTIONS,
  URGENCY_OPTIONS,
  BUSINESS_TYPE_OPTIONS,
  formatTicketId,
  formatDateBR,
  isOverdue,
  getUrgencyStyle,
  getStatusStyle
} from '../utils/formatters';

export default function Demandas({ onNewTicket, onOpenTicket }) {
  const { tickets, categorias, responsaveis, comentarios, updateTicket, currentResponsavel } = useDb();

  const [viewMode, setViewMode] = useState('kanban'); // 'kanban' | 'list'
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterUrgency, setFilterUrgency] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterResp, setFilterResp] = useState('');
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [onlyMine, setOnlyMine] = useState(false);

  const [draggedTicketId, setDraggedTicketId] = useState(null);
  const [dragOverCol, setDragOverCol] = useState(null);

  const commentCountByTicket = useMemo(() => {
    const map = new Map();
    comentarios.forEach(c => {
      map.set(String(c.ticket_id), (map.get(String(c.ticket_id)) || 0) + 1);
    });
    return map;
  }, [comentarios]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter(t => {
      if (q) {
        const idStr = formatTicketId(t.id).toLowerCase();
        const matchId = idStr.includes(q) || String(t.id) === q.replace('#', '');
        const matchTitle = (t.titulo || '').toLowerCase().includes(q);
        const matchNeg = (t.negocio_nome || '').toLowerCase().includes(q);
        const matchCnpj = (t.cnpj || '').toLowerCase().includes(q);
        if (!matchId && !matchTitle && !matchNeg && !matchCnpj) return false;
      }
      if (filterStatus && t.status !== filterStatus) return false;
      if (filterCat && String(t.categoria_id) !== String(filterCat) && t.categoria_nome !== filterCat) return false;
      if (filterUrgency && t.urgencia !== filterUrgency) return false;
      if (filterType && t.tipo_negocio !== filterType) return false;
      if (filterResp && !(t.responsaveis || []).includes(filterResp)) return false;
      if (onlyMine && currentResponsavel?.nome && !(t.responsaveis || []).includes(currentResponsavel.nome)) return false;
      if (onlyOverdue && !isOverdue(t.prazo_final, t.status)) return false;
      return true;
    });
  }, [tickets, search, filterStatus, filterCat, filterUrgency, filterType, filterResp, onlyOverdue, onlyMine, currentResponsavel]);

  const handleDropOnColumn = async (targetStatus) => {
    setDragOverCol(null);
    if (!draggedTicketId) return;
    const t = tickets.find(item => String(item.id) === String(draggedTicketId));
    setDraggedTicketId(null);
    if (t && t.status !== targetStatus) {
      await updateTicket(t.id, { status: targetStatus });
    }
  };

  const getCategoryColor = (t) => {
    const found = categorias.find(c => String(c.id) === String(t.categoria_id) || c.nome === t.categoria_nome);
    return found?.cor || '#2563eb';
  };

  return (
    <div className="animate-fade-in">
      <div className="content-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div className="header-title-container">
          <h1>Demandas & Tickets</h1>
          <p>Gerencie solicitações de empresas clientes e estabelecimentos em Lista ou Kanban</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div className="view-toggle">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'kanban' ? 'active' : ''}`}
              onClick={() => setViewMode('kanban')}
            >
              <LayoutGrid size={15} /> Kanban
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
            >
              <List size={15} /> Lista
            </button>
          </div>

          <button className="btn-primary" onClick={() => onNewTicket('Aberto')}>
            <Plus size={16} /> Nova Demanda
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="filter-bar">
        <div style={{ position: 'relative', flex: '1 1 220px', minWidth: '200px' }}>
          <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="filter-input"
            style={{ width: '100%', paddingLeft: '32px' }}
            placeholder="Buscar por #ID, título, negócio ou CNPJ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {viewMode === 'list' && (
          <select className="filter-select" value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="">Todos Status</option>
            {STATUS_OPTIONS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        )}

        <select className="filter-select" value={filterCat} onChange={(e) => setFilterCat(e.target.value)}>
          <option value="">Todas Categorias</option>
          {categorias.map(c => (
            <option key={c.id} value={c.id}>{c.nome}</option>
          ))}
        </select>

        <select className="filter-select" value={filterUrgency} onChange={(e) => setFilterUrgency(e.target.value)}>
          <option value="">Todas Urgências</option>
          {URGENCY_OPTIONS.map(u => (
            <option key={u} value={u}>{u}</option>
          ))}
        </select>

        <select className="filter-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="">Empresa / Estab.</option>
          {BUSINESS_TYPE_OPTIONS.map(tp => (
            <option key={tp} value={tp}>{tp}</option>
          ))}
        </select>

        <select className="filter-select" value={filterResp} onChange={(e) => setFilterResp(e.target.value)}>
          <option value="">Todos Responsáveis</option>
          {responsaveis.map(r => (
            <option key={r.id} value={r.nome}>{r.nome}</option>
          ))}
        </select>

        <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '600', color: onlyOverdue ? '#dc2626' : '#475569', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={onlyOverdue}
            onChange={(e) => setOnlyOverdue(e.target.checked)}
          />
          Atrasados
        </label>

        {currentResponsavel && (
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: '600', color: onlyMine ? '#2563eb' : '#475569', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={onlyMine}
              onChange={(e) => setOnlyMine(e.target.checked)}
            />
            Minhas ({currentResponsavel.nome})
          </label>
        )}
      </div>

      {/* KANBAN VIEW */}
      {viewMode === 'kanban' ? (
        <div className="kanban-board">
          {STATUS_OPTIONS.map(statusCol => {
            const colTickets = filteredTickets.filter(t => t.status === statusCol);
            const stStyle = getStatusStyle(statusCol);

            return (
              <div
                key={statusCol}
                className={`kanban-column ${dragOverCol === statusCol ? 'drag-over' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverCol(statusCol);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={() => handleDropOnColumn(statusCol)}
              >
                <div className="kanban-column-header" style={{ borderBottomColor: stStyle.accent }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: stStyle.accent }} />
                    <span style={{ fontWeight: '700', fontSize: '13px', color: '#0f172a' }}>{statusCol}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span className="kanban-count">{colTickets.length}</span>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: '26px', height: '26px' }}
                      title={`Adicionar em ${statusCol}`}
                      onClick={() => onNewTicket(statusCol)}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                {colTickets.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '24px 12px', color: '#94a3b8', fontSize: '12px' }}>
                    Arraste tickets para cá
                  </div>
                ) : (
                  colTickets.map(t => {
                    const urg = getUrgencyStyle(t.urgencia);
                    const over = isOverdue(t.prazo_final, t.status);
                    const catColor = getCategoryColor(t);
                    const cCount = commentCountByTicket.get(String(t.id)) || 0;
                    const attCount = Array.isArray(t.anexos) ? t.anexos.length : 0;

                    return (
                      <div
                        key={t.id}
                        draggable
                        onDragStart={() => setDraggedTicketId(t.id)}
                        onDragEnd={() => {
                          setDraggedTicketId(null);
                          setDragOverCol(null);
                        }}
                        className={`kanban-card ${over ? 'overdue' : ''}`}
                        onClick={() => onOpenTicket(t)}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', fontFamily: 'monospace' }}>
                            {formatTicketId(t.id)}
                          </span>
                          <span className="badge" style={{ background: urg.bg, color: urg.color, border: `1px solid ${urg.border}` }}>
                            {t.urgencia}
                          </span>
                        </div>

                        <div style={{ fontWeight: '700', fontSize: '14px', color: '#0f172a', lineHeight: 1.35 }}>
                          {t.titulo}
                        </div>

                        {t.categoria_nome && (
                          <div>
                            <span
                              className="badge"
                              style={{
                                background: `${catColor}15`,
                                color: catColor,
                                border: `1px solid ${catColor}35`
                              }}
                            >
                              {t.categoria_nome}
                            </span>
                          </div>
                        )}

                        {t.negocio_nome && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: '#475569' }}>
                            {t.tipo_negocio === 'Estabelecimento' ? <Store size={13} /> : <Building2 size={13} />}
                            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: '500' }}>
                              {t.negocio_nome}
                            </span>
                          </div>
                        )}

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '8px', fontSize: '11px', color: '#64748b' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: over ? '#dc2626' : '#64748b', fontWeight: over ? '700' : '500' }}>
                              {over ? <AlertTriangle size={12} /> : <Calendar size={12} />}
                              {formatDateBR(t.prazo_final)}
                            </span>
                            {attCount > 0 && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                                <Paperclip size={12} /> {attCount}
                              </span>
                            )}
                            {cCount > 0 && (
                              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                                <MessageSquare size={12} /> {cCount}
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', gap: '4px', maxWidth: '110px', overflow: 'hidden' }}>
                            {(t.responsaveis || []).slice(0, 2).map((r, i) => (
                              <span
                                key={i}
                                style={{
                                  background: '#eff6ff',
                                  color: '#1d4ed8',
                                  padding: '2px 6px',
                                  borderRadius: '4px',
                                  fontWeight: '600',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}
                                title={r}
                              >
                                {r.split(' ')[0]}
                              </span>
                            ))}
                            {(t.responsaveis || []).length > 2 && (
                              <span style={{ color: '#64748b', fontWeight: '700' }}>
                                +{t.responsaveis.length - 2}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* LIST VIEW */
        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Título da Demanda</th>
                <th>Categoria</th>
                <th>Negócio / CNPJ</th>
                <th>Tipo</th>
                <th>Urgência</th>
                <th>Status</th>
                <th>Responsáveis</th>
                <th>Data</th>
                <th>Prazo Final</th>
                <th>Links / Anexos</th>
              </tr>
            </thead>
            <tbody>
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                    Nenhuma demanda encontrada para os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredTickets.map(t => {
                  const urg = getUrgencyStyle(t.urgencia);
                  const st = getStatusStyle(t.status);
                  const over = isOverdue(t.prazo_final, t.status);
                  const catColor = getCategoryColor(t);
                  const cCount = commentCountByTicket.get(String(t.id)) || 0;
                  const attCount = Array.isArray(t.anexos) ? t.anexos.length : 0;

                  return (
                    <tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => onOpenTicket(t)}>
                      <td style={{ fontFamily: 'monospace', fontWeight: '700', color: '#2563eb' }}>
                        {formatTicketId(t.id)}
                      </td>
                      <td style={{ fontWeight: '600', maxWidth: '240px' }}>{t.titulo}</td>
                      <td>
                        {t.categoria_nome ? (
                          <span className="badge" style={{ background: `${catColor}15`, color: catColor }}>
                            {t.categoria_nome}
                          </span>
                        ) : '—'}
                      </td>
                      <td>
                        <div style={{ fontWeight: '600' }}>{t.negocio_nome || '—'}</div>
                        {t.cnpj && <div style={{ fontSize: '11px', color: '#64748b' }}>{t.cnpj}</div>}
                      </td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px' }}>
                          {t.tipo_negocio === 'Estabelecimento' ? <Store size={13} color="#ea580c" /> : <Building2 size={13} color="#2563eb" />}
                          {t.tipo_negocio}
                        </span>
                      </td>
                      <td>
                        <span className="badge" style={{ background: urg.bg, color: urg.color, border: `1px solid ${urg.border}` }}>
                          {t.urgencia}
                        </span>
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <select
                          value={t.status}
                          onChange={(e) => updateTicket(t.id, { status: e.target.value })}
                          style={{
                            background: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`,
                            borderRadius: '999px',
                            padding: '4px 8px',
                            fontSize: '11px',
                            fontWeight: '700',
                            cursor: 'pointer'
                          }}
                        >
                          {STATUS_OPTIONS.map(s => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        {(t.responsaveis || []).length > 0 ? t.responsaveis.join(', ') : '—'}
                      </td>
                      <td>{formatDateBR(t.data_demanda)}</td>
                      <td style={{ color: over ? '#dc2626' : '#0f172a', fontWeight: over ? '700' : '500' }}>
                        {formatDateBR(t.prazo_final)}
                      </td>
                      <td onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#64748b' }}>
                          {t.link_drive && (
                            <a href={t.link_drive} target="_blank" rel="noopener noreferrer" title="Abrir Drive" style={{ color: '#2563eb' }}>
                              <ExternalLink size={14} />
                            </a>
                          )}
                          {attCount > 0 && (
                            <span title={`${attCount} anexo(s)`} style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                              <Paperclip size={13} /> {attCount}
                            </span>
                          )}
                          {cCount > 0 && (
                            <span title={`${cCount} comentário(s)`} style={{ display: 'inline-flex', alignItems: 'center', gap: '2px' }}>
                              <MessageSquare size={13} /> {cCount}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
