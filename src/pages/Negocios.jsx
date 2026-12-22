import React, { useState, useMemo } from 'react';
import { Plus, Search, Building2, Store, Edit2, Trash2, X } from 'lucide-react';
import { useDb } from '../context/DbContext';
import { BUSINESS_TYPE_OPTIONS, formatCNPJ } from '../utils/formatters';

export default function Negocios() {
  const { negocios, tickets, createNegocio, updateNegocio, deleteNegocio } = useDb();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const [form, setForm] = useState({
    nome: '',
    cnpj: '',
    tipo: 'Empresa',
    telefone: '',
    email: '',
    observacoes: ''
  });

  const ticketCountByNegocio = useMemo(() => {
    const map = new Map();
    tickets.forEach(t => {
      if (t.negocio_id) {
        map.set(String(t.negocio_id), (map.get(String(t.negocio_id)) || 0) + 1);
      }
    });
    return map;
  }, [tickets]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return negocios.filter(n => {
      if (filterType && n.tipo !== filterType) return false;
      if (q) {
        const mName = (n.nome || '').toLowerCase().includes(q);
        const mCnpj = (n.cnpj || '').toLowerCase().includes(q);
        if (!mName && !mCnpj) return false;
      }
      return true;
    });
  }, [negocios, search, filterType]);

  const openNew = () => {
    setEditing(null);
    setForm({ nome: '', cnpj: '', tipo: 'Empresa', telefone: '', email: '', observacoes: '' });
    setModalOpen(true);
  };

  const openEdit = (neg) => {
    setEditing(neg);
    setForm({
      nome: neg.nome || '',
      cnpj: neg.cnpj || '',
      tipo: neg.tipo || 'Empresa',
      telefone: neg.telefone || '',
      email: neg.email || '',
      observacoes: neg.observacoes || ''
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nome.trim()) return;
    if (editing) {
      await updateNegocio(editing.id, form);
    } else {
      await createNegocio(form);
    }
    setModalOpen(false);
  };

  const handleDelete = async (neg) => {
    if (window.confirm(`Excluir o negócio "${neg.nome}"?`)) {
      await deleteNegocio(neg.id);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="content-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div className="header-title-container">
          <h1>Negócios (Empresas & Estabelecimentos)</h1>
          <p>Cadastro de empresas clientes e estabelecimentos credenciados/fornecedores</p>
        </div>
        <button className="btn-primary" onClick={openNew}>
          <Plus size={16} /> Novo Negócio
        </button>
      </div>

      <div className="filter-bar">
        <div style={{ position: 'relative', flex: '1 1 260px' }}>
          <Search size={15} color="#94a3b8" style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            className="filter-input"
            style={{ width: '100%', paddingLeft: '32px' }}
            placeholder="Buscar por nome ou CNPJ..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="filter-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
          <option value="">Todos os Tipos</option>
          {BUSINESS_TYPE_OPTIONS.map(t => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>

      <div className="data-table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Nome / Razão Social</th>
              <th>Tipo</th>
              <th>CNPJ</th>
              <th>Telefone</th>
              <th>E-mail</th>
              <th>Tickets Vinculados</th>
              <th style={{ textAlign: 'right' }}>Ações</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '32px', color: '#94a3b8' }}>
                  Nenhum negócio cadastrado ainda. Clique em "+ Novo Negócio" para começar.
                </td>
              </tr>
            ) : (
              filtered.map(n => (
                <tr key={n.id}>
                  <td style={{ fontWeight: '600' }}>{n.nome}</td>
                  <td>
                    <span
                      className="badge"
                      style={{
                        background: n.tipo === 'Estabelecimento' ? '#fff7ed' : '#eff6ff',
                        color: n.tipo === 'Estabelecimento' ? '#ea580c' : '#2563eb'
                      }}
                    >
                      {n.tipo === 'Estabelecimento' ? <Store size={12} /> : <Building2 size={12} />}
                      {n.tipo}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'monospace' }}>{n.cnpj || '—'}</td>
                  <td>{n.telefone || '—'}</td>
                  <td>{n.email || '—'}</td>
                  <td>
                    <span className="kanban-count">{ticketCountByNegocio.get(String(n.id)) || 0}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '6px' }}>
                      <button className="btn-icon" onClick={() => openEdit(n)} title="Editar">
                        <Edit2 size={14} />
                      </button>
                      <button className="btn-icon" onClick={() => handleDelete(n)} title="Excluir" style={{ color: '#dc2626' }}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-panel" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '17px', fontWeight: '700', margin: 0 }}>
                {editing ? 'Editar Negócio' : 'Cadastrar Novo Negócio'}
              </h2>
              <button className="btn-icon" onClick={() => setModalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group full">
                    <label className="form-label">Nome / Razão Social *</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.nome}
                      onChange={(e) => setForm({ ...form, nome: e.target.value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Tipo *</label>
                    <select
                      className="form-control"
                      value={form.tipo}
                      onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                    >
                      {BUSINESS_TYPE_OPTIONS.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">CNPJ</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="00.000.000/0000-00"
                      value={form.cnpj}
                      onChange={(e) => setForm({ ...form, cnpj: formatCNPJ(e.target.value) })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Telefone</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.telefone}
                      onChange={(e) => setForm({ ...form, telefone: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">E-mail</label>
                    <input
                      type="email"
                      className="form-control"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                  <div className="form-group full">
                    <label className="form-label">Observações</label>
                    <textarea
                      rows={3}
                      className="form-control"
                      value={form.observacoes}
                      onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <div />
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button type="button" className="btn-secondary" onClick={() => setModalOpen(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn-primary">
                    {editing ? 'Salvar' : 'Cadastrar'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
