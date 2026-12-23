import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Plus,
  Paperclip,
  UploadCloud,
  ExternalLink,
  Trash2,
  MessageSquare,
  Send,
  Building2,
  Store,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Tag,
  Users,
  FileText,
  Download
} from 'lucide-react';
import { useDb } from '../context/DbContext';
import {
  STATUS_OPTIONS,
  URGENCY_OPTIONS,
  BUSINESS_TYPE_OPTIONS,
  ORIGIN_CHANNEL_OPTIONS,
  formatTicketId,
  formatCNPJ,
  formatDateTimeBR,
  formatFileSize,
  getTodayISO,
  isOverdue
} from '../utils/formatters';

export default function TicketModal({ ticket, initialStatus = 'Aberto', onClose }) {
  const {
    categorias,
    responsaveis,
    negocios,
    comentarios,
    currentResponsavel,
    user,
    createCategoria,
    createResponsavel,
    createNegocio,
    uploadAttachment,
    removeAttachmentFromStorage,
    createTicket,
    updateTicket,
    deleteTicket,
    addComentario
  } = useDb();

  const isEditing = Boolean(ticket);
  const fileInputRef = useRef(null);

  const [form, setForm] = useState({
    titulo: '',
    data_demanda: getTodayISO(),
    prazo_final: '',
    descricao: '',
    categoria_id: '',
    categoria_nome: '',
    negocio_id: '',
    negocio_nome: '',
    cnpj: '',
    tipo_negocio: 'Empresa',
    urgencia: 'Média',
    status: initialStatus,
    solicitante: '',
    canal_origem: 'Interno',
    responsaveis: [],
    link_drive: '',
    anexos: []
  });

  // Inline creation toggles
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState('#2563eb');

  const [showNewNeg, setShowNewNeg] = useState(false);
  const [newNeg, setNewNeg] = useState({ nome: '', cnpj: '', tipo: 'Empresa' });

  const [showNewResp, setShowNewResp] = useState(false);
  const [newRespName, setNewRespName] = useState('');

  // Comments
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  // Upload & Save state
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (ticket) {
      setForm({
        titulo: ticket.titulo || '',
        data_demanda: ticket.data_demanda ? String(ticket.data_demanda).split('T')[0] : getTodayISO(),
        prazo_final: ticket.prazo_final ? String(ticket.prazo_final).split('T')[0] : '',
        descricao: ticket.descricao || '',
        categoria_id: ticket.categoria_id || '',
        categoria_nome: ticket.categoria_nome || '',
        negocio_id: ticket.negocio_id || '',
        negocio_nome: ticket.negocio_nome || '',
        cnpj: ticket.cnpj || '',
        tipo_negocio: ticket.tipo_negocio || 'Empresa',
        urgencia: ticket.urgencia || 'Média',
        status: ticket.status || 'Aberto',
        solicitante: ticket.solicitante || '',
        canal_origem: ticket.canal_origem || 'Interno',
        responsaveis: Array.isArray(ticket.responsaveis) ? ticket.responsaveis : [],
        link_drive: ticket.link_drive || '',
        anexos: Array.isArray(ticket.anexos) ? ticket.anexos : []
      });
    } else {
      setForm(prev => ({
        ...prev,
        categoria_id: prev.categoria_id || (categorias[0]?.id || ''),
        categoria_nome: prev.categoria_nome || (categorias[0]?.nome || ''),
        solicitante: prev.solicitante || currentResponsavel?.nome || ''
      }));
    }
  }, [ticket, categorias, currentResponsavel]);

  useEffect(() => {
    if (!commentAuthor) {
      if (currentResponsavel?.nome) {
        setCommentAuthor(currentResponsavel.nome);
      } else if (user?.email) {
        setCommentAuthor(user.email.split('@')[0]);
      } else if (responsaveis.length > 0) {
        setCommentAuthor(responsaveis[0].nome);
      }
    }
  }, [responsaveis, commentAuthor, currentResponsavel, user]);

  const ticketComments = isEditing
    ? comentarios.filter(c => String(c.ticket_id) === String(ticket.id))
    : [];

  const handleSelectNegocio = (negId) => {
    if (!negId) {
      setForm(prev => ({ ...prev, negocio_id: '', negocio_nome: '' }));
      return;
    }
    const found = negocios.find(n => String(n.id) === String(negId));
    if (found) {
      setForm(prev => ({
        ...prev,
        negocio_id: found.id,
        negocio_nome: found.nome,
        cnpj: found.cnpj || prev.cnpj,
        tipo_negocio: found.tipo || prev.tipo_negocio
      }));
    }
  };

  const handleSelectCategoria = (catId) => {
    const found = categorias.find(c => String(c.id) === String(catId));
    setForm(prev => ({
      ...prev,
      categoria_id: found ? found.id : '',
      categoria_nome: found ? found.nome : ''
    }));
  };

  const toggleResponsavel = (nome) => {
    setForm(prev => {
      const exists = prev.responsaveis.includes(nome);
      return {
        ...prev,
        responsaveis: exists
          ? prev.responsaveis.filter(r => r !== nome)
          : [...prev.responsaveis, nome]
      };
    });
  };

  const handleCreateCategoryInline = async () => {
    if (!newCatName.trim()) return;
    try {
      const created = await createCategoria({ nome: newCatName, cor: newCatColor });
      setForm(prev => ({ ...prev, categoria_id: created.id, categoria_nome: created.nome }));
      setNewCatName('');
      setShowNewCat(false);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleCreateNegocioInline = async () => {
    if (!newNeg.nome.trim()) return;
    try {
      const created = await createNegocio(newNeg);
      setForm(prev => ({
        ...prev,
        negocio_id: created.id,
        negocio_nome: created.nome,
        cnpj: created.cnpj || '',
        tipo_negocio: created.tipo || 'Empresa'
      }));
      setNewNeg({ nome: '', cnpj: '', tipo: 'Empresa' });
      setShowNewNeg(false);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleCreateResponsavelInline = async () => {
    if (!newRespName.trim()) return;
    try {
      const created = await createResponsavel({ nome: newRespName });
      setForm(prev => ({
        ...prev,
        responsaveis: prev.responsaveis.includes(created.nome)
          ? prev.responsaveis
          : [...prev.responsaveis, created.nome]
      }));
      setNewRespName('');
      setShowNewResp(false);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  const handleFiles = async (fileList) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setErrorMsg('');
    try {
      const uploaded = [];
      for (const file of Array.from(fileList)) {
        const meta = await uploadAttachment(file);
        uploaded.push(meta);
      }
      setForm(prev => ({ ...prev, anexos: [...prev.anexos, ...uploaded] }));
    } catch (err) {
      setErrorMsg(err.message || 'Erro ao enviar anexo.');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAnexo = async (anexo) => {
    await removeAttachmentFromStorage(anexo);
    setForm(prev => ({
      ...prev,
      anexos: prev.anexos.filter(a => a.id !== anexo.id)
    }));
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !isEditing) return;
    setSendingComment(true);
    try {
      await addComentario({
        ticket_id: ticket.id,
        autor: commentAuthor || 'Equipe',
        texto: commentText
      });
      setCommentText('');
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setSendingComment(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.titulo.trim()) {
      setErrorMsg('Informe o Título da demanda.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      if (isEditing) {
        await updateTicket(ticket.id, form);
      } else {
        const created = await createTicket(form);
        if (commentText.trim()) {
          await addComentario({
            ticket_id: created.id,
            autor: commentAuthor || 'Equipe',
            texto: commentText
          });
        }
      }
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Erro ao salvar ticket.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!isEditing) return;
    if (window.confirm(`Deseja realmente excluir o ticket ${formatTicketId(ticket.id)}?`)) {
      await deleteTicket(ticket.id);
      onClose();
    }
  };

  const overdue = isOverdue(form.prazo_final, form.status);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                background: '#0f172a',
                color: '#ffffff',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: '700',
                fontFamily: 'monospace'
              }}
            >
              {isEditing ? formatTicketId(ticket.id) : 'NOVO TICKET'}
            </span>
            <h2 style={{ fontSize: '18px', fontWeight: '700', margin: 0, color: '#0f172a' }}>
              {isEditing ? ticket.titulo : 'Registrar Nova Demanda'}
            </h2>
            {overdue && (
              <span className="badge" style={{ background: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' }}>
                <AlertTriangle size={12} /> Prazo Vencido
              </span>
            )}
          </div>
          <button type="button" className="btn-icon" onClick={onClose} title="Fechar">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div className="modal-body">
            {errorMsg && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  marginBottom: '16px'
                }}
              >
                {errorMsg}
              </div>
            )}

            <div className="form-grid">
              {/* Título */}
              <div className="form-group full">
                <label className="form-label">Título da Demanda *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Ex: Habilitar bandeira Alimentação no terminal POS / Reenvio de fatura..."
                  value={form.titulo}
                  onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                  required
                />
              </div>

              {/* Status & Urgência */}
              <div className="form-group">
                <label className="form-label">Status / Etapa</label>
                <select
                  className="form-control"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  {STATUS_OPTIONS.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Urgência</label>
                <select
                  className="form-control"
                  value={form.urgencia}
                  onChange={(e) => setForm({ ...form, urgencia: e.target.value })}
                >
                  {URGENCY_OPTIONS.map(u => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>

              {/* Datas */}
              <div className="form-group">
                <label className="form-label">
                  <span>Data da Demanda</span>
                  <Calendar size={13} color="#64748b" />
                </label>
                <input
                  type="date"
                  className="form-control"
                  value={form.data_demanda}
                  onChange={(e) => setForm({ ...form, data_demanda: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  <span>Prazo Final da Demanda</span>
                  <Calendar size={13} color={overdue ? '#dc2626' : '#64748b'} />
                </label>
                <input
                  type="date"
                  className="form-control"
                  value={form.prazo_final}
                  onChange={(e) => setForm({ ...form, prazo_final: e.target.value })}
                />
              </div>

              {isEditing && ticket.data_conclusao && (
                <div className="form-group full">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      background: '#ecfdf5',
                      border: '1px solid #a7f3d0',
                      color: '#047857',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: '600'
                    }}
                  >
                    <CheckCircle2 size={16} />
                    Concluído em: {formatDateTimeBR(ticket.data_conclusao)}
                  </div>
                </div>
              )}

              {/* Categoria + Cadastro Inline */}
              <div className="form-group full">
                <label className="form-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Tag size={13} /> Categoria
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewCat(!showNewCat)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2563eb',
                      fontWeight: '700',
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      textTransform: 'none'
                    }}
                  >
                    <Plus size={14} /> {showNewCat ? 'Cancelar' : 'Nova Categoria'}
                  </button>
                </label>

                {showNewCat ? (
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <input
                      type="color"
                      value={newCatColor}
                      onChange={(e) => setNewCatColor(e.target.value)}
                      style={{ width: '38px', height: '36px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                      title="Cor da categoria"
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Nome da nova categoria..."
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                    />
                    <button type="button" className="btn-primary" onClick={handleCreateCategoryInline}>
                      Adicionar
                    </button>
                  </div>
                ) : (
                  <select
                    className="form-control"
                    value={form.categoria_id}
                    onChange={(e) => handleSelectCategoria(e.target.value)}
                  >
                    <option value="">Selecione uma categoria...</option>
                    {categorias.map(c => (
                      <option key={c.id} value={c.id}>{c.nome}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Negócio + Cadastro Inline */}
              <div className="form-group full">
                <label className="form-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    {form.tipo_negocio === 'Estabelecimento' ? <Store size={13} /> : <Building2 size={13} />}
                    Negócio (Empresa Cliente ou Estabelecimento)
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewNeg(!showNewNeg)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2563eb',
                      fontWeight: '700',
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      textTransform: 'none'
                    }}
                  >
                    <Plus size={14} /> {showNewNeg ? 'Cancelar' : 'Cadastrar Novo Negócio'}
                  </button>
                </label>

                {showNewNeg ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1.2fr 1fr auto', gap: '8px', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Nome / Razão Social..."
                      value={newNeg.nome}
                      onChange={(e) => setNewNeg({ ...newNeg, nome: e.target.value })}
                    />
                    <input
                      type="text"
                      className="form-control"
                      placeholder="CNPJ..."
                      value={newNeg.cnpj}
                      onChange={(e) => setNewNeg({ ...newNeg, cnpj: formatCNPJ(e.target.value) })}
                    />
                    <select
                      className="form-control"
                      value={newNeg.tipo}
                      onChange={(e) => setNewNeg({ ...newNeg, tipo: e.target.value })}
                    >
                      {BUSINESS_TYPE_OPTIONS.map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    <button type="button" className="btn-primary" onClick={handleCreateNegocioInline}>
                      Salvar
                    </button>
                  </div>
                ) : (
                  <select
                    className="form-control"
                    value={form.negocio_id}
                    onChange={(e) => handleSelectNegocio(e.target.value)}
                  >
                    <option value="">Selecione um negócio cadastrado (opcional)...</option>
                    {negocios.map(n => (
                      <option key={n.id} value={n.id}>
                        {n.nome} ({n.tipo}{n.cnpj ? ` - ${n.cnpj}` : ''})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* CNPJ e Tipo */}
              <div className="form-group">
                <label className="form-label">CNPJ da Empresa</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="00.000.000/0000-00"
                  value={form.cnpj}
                  onChange={(e) => setForm({ ...form, cnpj: formatCNPJ(e.target.value) })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Tipo</label>
                <select
                  className="form-control"
                  value={form.tipo_negocio}
                  onChange={(e) => setForm({ ...form, tipo_negocio: e.target.value })}
                >
                  {BUSINESS_TYPE_OPTIONS.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              {/* Solicitante & Canal */}
              <div className="form-group">
                <label className="form-label">Solicitante (Quem abriu)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Nome do funcionário ou contato..."
                  value={form.solicitante}
                  onChange={(e) => setForm({ ...form, solicitante: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Canal de Origem</label>
                <select
                  className="form-control"
                  value={form.canal_origem}
                  onChange={(e) => setForm({ ...form, canal_origem: e.target.value })}
                >
                  {ORIGIN_CHANNEL_OPTIONS.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {/* Responsáveis */}
              <div className="form-group full">
                <label className="form-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Users size={13} /> Responsáveis pela Demanda
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewResp(!showNewResp)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#2563eb',
                      fontWeight: '700',
                      fontSize: '12px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      textTransform: 'none'
                    }}
                  >
                    <Plus size={14} /> {showNewResp ? 'Cancelar' : 'Novo Funcionário'}
                  </button>
                </label>

                {showNewResp && (
                  <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', background: '#f8fafc', padding: '10px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Nome do funcionário..."
                      value={newRespName}
                      onChange={(e) => setNewRespName(e.target.value)}
                    />
                    <button type="button" className="btn-primary" onClick={handleCreateResponsavelInline}>
                      Adicionar
                    </button>
                  </div>
                )}

                {responsaveis.length > 0 ? (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {responsaveis.map(r => {
                      const active = form.responsaveis.includes(r.nome);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => toggleResponsavel(r.nome)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            border: active ? '1px solid #2563eb' : '1px solid #cbd5e1',
                            background: active ? '#eff6ff' : '#ffffff',
                            color: active ? '#1d4ed8' : '#475569',
                            transition: 'all 0.15s'
                          }}
                        >
                          {active ? '✓ ' : ''}{r.nome}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p style={{ fontSize: '12px', color: '#94a3b8', margin: 0 }}>
                    Nenhum funcionário cadastrado ainda. Clique em "+ Novo Funcionário" acima para adicionar.
                  </p>
                )}
              </div>

              {/* Descrição */}
              <div className="form-group full">
                <label className="form-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <FileText size={13} /> Descrição da Demanda
                  </span>
                </label>
                <textarea
                  rows={4}
                  className="form-control"
                  placeholder="Detalhe o que precisa ser feito, contexto do cliente/estabelecimento, observações..."
                  value={form.descricao}
                  onChange={(e) => setForm({ ...form, descricao: e.target.value })}
                />
              </div>

              {/* Link Pasta do Drive */}
              <div className="form-group full">
                <label className="form-label">Link Pasta do Google Drive</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://drive.google.com/drive/folders/..."
                    value={form.link_drive}
                    onChange={(e) => setForm({ ...form, link_drive: e.target.value })}
                  />
                  {form.link_drive && (
                    <a
                      href={form.link_drive}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                      style={{ textDecoration: 'none', whiteSpace: 'nowrap' }}
                    >
                      <ExternalLink size={15} /> Abrir Drive
                    </a>
                  )}
                </div>
              </div>

              {/* Upload de Anexo */}
              <div className="form-group full">
                <label className="form-label">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Paperclip size={13} /> Anexos ({form.anexos.length})
                  </span>
                </label>

                <div
                  className={`dropzone ${isDragging ? 'dragging' : ''}`}
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    style={{ display: 'none' }}
                    onChange={(e) => handleFiles(e.target.files)}
                  />
                  <UploadCloud size={24} color="#2563eb" style={{ marginBottom: '6px' }} />
                  <p style={{ margin: 0, fontSize: '13px', fontWeight: '600', color: '#334155' }}>
                    {uploading ? 'Enviando arquivo(s)...' : 'Clique para selecionar ou arraste arquivos aqui'}
                  </p>
                  <p style={{ margin: '4px 0 0', fontSize: '11px', color: '#64748b' }}>
                    PDFs, imagens, planilhas ou comprovantes
                  </p>
                </div>

                {form.anexos.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                    {form.anexos.map(att => (
                      <div key={att.id} className="attachment-item">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                          <Paperclip size={15} color="#2563eb" />
                          <span style={{ fontWeight: '600', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {att.name}
                          </span>
                          <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                            ({formatFileSize(att.size)})
                          </span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <a
                            href={att.url}
                            download={att.name}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-icon"
                            title="Baixar / Visualizar"
                          >
                            <Download size={14} />
                          </a>
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() => handleRemoveAnexo(att)}
                            title="Remover anexo"
                            style={{ color: '#dc2626' }}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Comentários da Demanda */}
              <div className="form-group full" style={{ borderTop: '1px solid #e2e8f0', paddingTop: '18px', marginTop: '6px' }}>
                <label className="form-label" style={{ marginBottom: '6px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <MessageSquare size={14} /> Comentários do Andamento ({ticketComments.length})
                  </span>
                </label>

                {isEditing && (
                  <div className="comment-list" style={{ marginBottom: '12px' }}>
                    {ticketComments.length === 0 ? (
                      <p style={{ fontSize: '13px', color: '#94a3b8', fontStyle: 'italic', margin: 0 }}>
                        Nenhum comentário registrado ainda.
                      </p>
                    ) : (
                      ticketComments.map(c => (
                        <div key={c.id} className="comment-item">
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                            <span style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a' }}>{c.autor}</span>
                            <span style={{ fontSize: '11px', color: '#64748b' }}>{formatDateTimeBR(c.created_at)}</span>
                          </div>
                          <p style={{ fontSize: '13px', color: '#334155', margin: 0, whiteSpace: 'pre-wrap' }}>{c.texto}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  <input
                    type="text"
                    className="form-control"
                    style={{ width: '160px' }}
                    placeholder="Seu nome"
                    list="responsaveis-datalist"
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                  />
                  <datalist id="responsaveis-datalist">
                    {responsaveis.map(r => (
                      <option key={r.id} value={r.nome} />
                    ))}
                  </datalist>

                  <input
                    type="text"
                    className="form-control"
                    style={{ flex: 1, minWidth: '220px' }}
                    placeholder={isEditing ? 'Escreva uma atualização de andamento...' : 'Comentário inicial (opcional)...'}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && isEditing) {
                        e.preventDefault();
                        handleAddComment();
                      }
                    }}
                  />

                  {isEditing && (
                    <button
                      type="button"
                      className="btn-secondary"
                      disabled={sendingComment || !commentText.trim()}
                      onClick={handleAddComment}
                    >
                      <Send size={14} /> Comentar
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <div>
              {isEditing && (
                <button type="button" className="btn-danger" onClick={handleDelete}>
                  <Trash2 size={15} /> Excluir Ticket
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancelar
              </button>
              <button type="submit" className="btn-primary" disabled={saving || uploading}>
                {saving ? 'Salvando...' : isEditing ? 'Salvar Alterações' : 'Criar Ticket'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
