import React, { useState } from 'react';
import { Plus, Trash2, Users, Tag, Cloud, HardDrive, Check, Copy, RefreshCw } from 'lucide-react';
import { useDb } from '../context/DbContext';

export default function Configuracoes() {
  const {
    categorias,
    responsaveis,
    isCloudConnected,
    isSupabaseConfigured,
    syncError,
    reloadAll,
    createCategoria,
    deleteCategoria,
    createResponsavel,
    deleteResponsavel
  } = useDb();

  const [catName, setCatName] = useState('');
  const [catColor, setCatColor] = useState('#2563eb');

  const [respForm, setRespForm] = useState({ nome: '', cargo: '', email: '' });
  const [copiedEnv, setCopiedEnv] = useState(false);

  const handleAddCat = async (e) => {
    e.preventDefault();
    if (!catName.trim()) return;
    await createCategoria({ nome: catName, cor: catColor });
    setCatName('');
  };

  const handleAddResp = async (e) => {
    e.preventDefault();
    if (!respForm.nome.trim()) return;
    await createResponsavel(respForm);
    setRespForm({ nome: '', cargo: '', email: '' });
  };

  const copyEnvTemplate = () => {
    navigator.clipboard.writeText('VITE_SUPABASE_URL=\nVITE_SUPABASE_ANON_KEY=');
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2000);
  };

  return (
    <div className="animate-fade-in">
      <div className="content-header">
        <div className="header-title-container">
          <h1>Equipe, Categorias & Nuvem</h1>
          <p>Gerencie funcionários responsáveis, categorias de tickets e conexão com Supabase</p>
        </div>
      </div>

      {/* Supabase Cloud Status */}
      <div className="chart-card" style={{ marginBottom: '24px' }}>
        <div className="chart-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {isCloudConnected ? <Cloud size={20} color="#16a34a" /> : <HardDrive size={20} color="#ea580c" />}
            <h3 style={{ margin: 0 }}>
              {isCloudConnected
                ? 'Conectado ao Supabase (Banco + Storage na Nuvem)'
                : isSupabaseConfigured
                  ? 'Supabase configurado com erro de conexão'
                  : 'Modo Local (Apenas neste navegador)'}
            </h3>
          </div>
          <button className="btn-secondary" onClick={reloadAll}>
            <RefreshCw size={14} /> Atualizar
          </button>
        </div>
        <div style={{ padding: '18px 24px', fontSize: '13px', color: '#475569', lineHeight: 1.6 }}>
          {syncError && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', padding: '10px 14px', borderRadius: '8px', marginBottom: '12px' }}>
              <strong>Erro do Supabase:</strong> {syncError}
            </div>
          )}
          {isCloudConnected ? (
            <p style={{ margin: 0, color: '#047857', fontWeight: '500' }}>
              Todos os tickets, comentários, negócios e uploads de anexos estão sendo sincronizados em tempo real na nuvem entre todos os funcionários.
            </p>
          ) : (
            <div>
              <p style={{ margin: '0 0 10px' }}>
                Para que toda a equipe compartilhe os mesmos tickets e os anexos sejam salvos na nuvem pela Vercel:
              </p>
              <ol style={{ margin: '0 0 12px 18px', padding: 0 }}>
                <li>Crie um projeto gratuito no <strong>Supabase</strong> e execute o script SQL <code>supabase/schema.sql</code> no <strong>SQL Editor</strong>.</li>
                <li>Na Vercel (ou no arquivo <code>.env</code> local), adicione as variáveis de ambiente <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code>.</li>
                <li>Faça um Redeploy na Vercel.</li>
              </ol>
              <button type="button" className="btn-secondary" onClick={copyEnvTemplate}>
                {copiedEnv ? <Check size={14} /> : <Copy size={14} />}
                {copiedEnv ? 'Variáveis copiadas!' : 'Copiar nomes das variáveis (.env)'}
              </button>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '24px' }}>
        {/* Funcionários / Responsáveis */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <Users size={18} color="#2563eb" /> Funcionários (Responsáveis)
            </h3>
          </div>
          <div style={{ padding: '20px' }}>
            <form onSubmit={handleAddResp} style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '18px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Nome completo *"
                value={respForm.nome}
                onChange={(e) => setRespForm({ ...respForm, nome: e.target.value })}
                required
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Cargo / Setor"
                  value={respForm.cargo}
                  onChange={(e) => setRespForm({ ...respForm, cargo: e.target.value })}
                />
                <input
                  type="email"
                  className="form-control"
                  placeholder="E-mail"
                  value={respForm.email}
                  onChange={(e) => setRespForm({ ...respForm, email: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary">
                <Plus size={15} /> Adicionar Funcionário
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {responsaveis.length === 0 ? (
                <p style={{ fontSize: '13px', color: '#94a3b8', margin: 0 }}>Nenhum funcionário cadastrado.</p>
              ) : (
                responsaveis.map(r => (
                  <div key={r.id} className="attachment-item">
                    <div>
                      <div style={{ fontWeight: '600', color: '#0f172a' }}>{r.nome}</div>
                      {(r.cargo || r.email) && (
                        <div style={{ fontSize: '11px', color: '#64748b' }}>
                          {[r.cargo, r.email].filter(Boolean).join(' · ')}
                        </div>
                      )}
                    </div>
                    <button className="btn-icon" onClick={() => deleteResponsavel(r.id)} title="Remover" style={{ color: '#dc2626' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Categorias */}
        <div className="chart-card">
          <div className="chart-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              <Tag size={18} color="#ea580c" /> Categorias de Demanda
            </h3>
          </div>
          <div style={{ padding: '20px' }}>
            <form onSubmit={handleAddCat} style={{ display: 'flex', gap: '8px', marginBottom: '18px' }}>
              <input
                type="color"
                value={catColor}
                onChange={(e) => setCatColor(e.target.value)}
                style={{ width: '40px', height: '38px', border: 'none', background: 'transparent', cursor: 'pointer' }}
                title="Cor"
              />
              <input
                type="text"
                className="form-control"
                placeholder="Nome da categoria..."
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                required
              />
              <button type="submit" className="btn-primary">
                <Plus size={15} /> Add
              </button>
            </form>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {categorias.map(c => (
                <div key={c.id} className="attachment-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: c.cor || '#2563eb' }} />
                    <span style={{ fontWeight: '600', color: '#0f172a' }}>{c.nome}</span>
                  </div>
                  <button className="btn-icon" onClick={() => deleteCategoria(c.id)} title="Remover" style={{ color: '#dc2626' }}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
