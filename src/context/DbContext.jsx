import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const DbContext = createContext(null);

const LOCAL_KEYS = {
  categorias: 'ampla_desk_categorias',
  responsaveis: 'ampla_desk_responsaveis',
  negocios: 'ampla_desk_negocios',
  tickets: 'ampla_desk_tickets',
  comentarios: 'ampla_desk_comentarios',
  nextTicketId: 'ampla_desk_next_ticket_id'
};

const DEFAULT_CATEGORIES = [
  { id: 'cat-1', nome: 'Cadastro / Credenciamento', cor: '#2563eb' },
  { id: 'cat-2', nome: 'Financeiro / Faturamento', cor: '#16a34a' },
  { id: 'cat-3', nome: 'Suporte Técnico / POS', cor: '#ea580c' },
  { id: 'cat-4', nome: 'Cartões / 2ª Via', cor: '#9333ea' },
  { id: 'cat-5', nome: 'Comercial / Contrato', cor: '#0891b2' }
];

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function DbProvider({ children }) {
  const [categorias, setCategorias] = useState([]);
  const [responsaveis, setResponsaveis] = useState([]);
  const [negocios, setNegocios] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [comentarios, setComentarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState(null);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(isSupabaseConfigured);

  const loadAll = useCallback(async (activeSession) => {
    setLoading(true);
    setSyncError(null);

    if (isSupabaseConfigured && supabase) {
      if (!activeSession) {
        setCategorias([]);
        setResponsaveis([]);
        setNegocios([]);
        setTickets([]);
        setComentarios([]);
        setLoading(false);
        return;
      }
      try {
        const [catRes, respRes, negRes, tktRes, comRes] = await Promise.all([
          supabase.from('categorias').select('*').order('nome', { ascending: true }),
          supabase.from('responsaveis').select('*').order('nome', { ascending: true }),
          supabase.from('negocios').select('*').order('nome', { ascending: true }),
          supabase.from('tickets').select('*').order('id', { ascending: false }),
          supabase.from('ticket_comentarios').select('*').order('created_at', { ascending: true })
        ]);

        const firstError = catRes.error || respRes.error || negRes.error || tktRes.error || comRes.error;
        if (firstError) throw firstError;

        let loadedCats = catRes.data || [];
        if (loadedCats.length === 0) {
          const { data: seeded } = await supabase
            .from('categorias')
            .insert(DEFAULT_CATEGORIES.map(({ nome, cor }) => ({ nome, cor })))
            .select();
          if (seeded) loadedCats = seeded;
        }

        setCategorias(loadedCats);
        setResponsaveis(respRes.data || []);
        setNegocios(negRes.data || []);
        setTickets(tktRes.data || []);
        setComentarios(comRes.data || []);
        setLoading(false);
        return;
      } catch (err) {
        console.error('Erro ao conectar no Supabase:', err);
        setSyncError(err.message || 'Erro de conexão com o Supabase. Verifique se o schema SQL foi executado.');
      }
    }

    // Local fallback
    let localCats = readLocal(LOCAL_KEYS.categorias, null);
    if (!localCats) {
      localCats = DEFAULT_CATEGORIES;
      writeLocal(LOCAL_KEYS.categorias, localCats);
    }
    setCategorias(localCats);
    setResponsaveis(readLocal(LOCAL_KEYS.responsaveis, []));
    setNegocios(readLocal(LOCAL_KEYS.negocios, []));
    setTickets(readLocal(LOCAL_KEYS.tickets, []));
    setComentarios(readLocal(LOCAL_KEYS.comentarios, []));
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      loadAll(null);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setUser(session?.user || null);
      setAuthLoading(false);
      loadAll(session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user || null);
      setAuthLoading(false);
      loadAll(session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadAll]);

  const signIn = async (email, password) => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Supabase não configurado.');
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
  };

  const currentResponsavel = useMemo(() => {
    if (!user) return null;
    return (
      responsaveis.find(r => r.user_id && r.user_id === user.id) ||
      responsaveis.find(r => r.email && user.email && r.email.toLowerCase() === user.email.toLowerCase()) ||
      null
    );
  }, [responsaveis, user]);

  // --- CATEGORIAS ---
  const createCategoria = async ({ nome, cor = '#2563eb' }) => {
    const cleanName = nome.trim();
    if (!cleanName) throw new Error('Nome da categoria é obrigatório.');
    const exists = categorias.find(c => c.nome.toLowerCase() === cleanName.toLowerCase());
    if (exists) return exists;

    if (isSupabaseConfigured && supabase && !syncError) {
      const { data, error } = await supabase
        .from('categorias')
        .insert({ nome: cleanName, cor })
        .select()
        .single();
      if (error) throw error;
      setCategorias(prev => [...prev, data].sort((a, b) => a.nome.localeCompare(b.nome)));
      return data;
    }

    const newCat = { id: `cat-${Date.now()}`, nome: cleanName, cor };
    const updated = [...categorias, newCat].sort((a, b) => a.nome.localeCompare(b.nome));
    setCategorias(updated);
    writeLocal(LOCAL_KEYS.categorias, updated);
    return newCat;
  };

  const deleteCategoria = async (id) => {
    if (isSupabaseConfigured && supabase && !syncError) {
      const { error } = await supabase.from('categorias').delete().eq('id', id);
      if (error) throw error;
    }
    const updated = categorias.filter(c => c.id !== id);
    setCategorias(updated);
    if (!isSupabaseConfigured || syncError) writeLocal(LOCAL_KEYS.categorias, updated);
  };

  // --- RESPONSÁVEIS ---
  const createResponsavel = async ({ nome, cargo = '', email = '' }) => {
    const cleanName = nome.trim();
    if (!cleanName) throw new Error('Nome do responsável é obrigatório.');

    if (isSupabaseConfigured && supabase && !syncError) {
      const { data, error } = await supabase
        .from('responsaveis')
        .insert({ nome: cleanName, cargo: cargo.trim(), email: email.trim(), ativo: true })
        .select()
        .single();
      if (error) throw error;
      setResponsaveis(prev => [...prev, data].sort((a, b) => a.nome.localeCompare(b.nome)));
      return data;
    }

    const newResp = {
      id: `resp-${Date.now()}`,
      nome: cleanName,
      cargo: cargo.trim(),
      email: email.trim(),
      ativo: true,
      created_at: new Date().toISOString()
    };
    const updated = [...responsaveis, newResp].sort((a, b) => a.nome.localeCompare(b.nome));
    setResponsaveis(updated);
    writeLocal(LOCAL_KEYS.responsaveis, updated);
    return newResp;
  };

  const deleteResponsavel = async (id) => {
    if (isSupabaseConfigured && supabase && !syncError) {
      const { error } = await supabase.from('responsaveis').delete().eq('id', id);
      if (error) throw error;
    }
    const updated = responsaveis.filter(r => r.id !== id);
    setResponsaveis(updated);
    if (!isSupabaseConfigured || syncError) writeLocal(LOCAL_KEYS.responsaveis, updated);
  };

  // --- NEGÓCIOS (EMPRESAS / ESTABELECIMENTOS) ---
  const createNegocio = async ({ nome, cnpj = '', tipo = 'Empresa', telefone = '', email = '', observacoes = '' }) => {
    const cleanName = nome.trim();
    if (!cleanName) throw new Error('Nome do negócio é obrigatório.');

    if (isSupabaseConfigured && supabase && !syncError) {
      const { data, error } = await supabase
        .from('negocios')
        .insert({
          nome: cleanName,
          cnpj: cnpj.trim(),
          tipo,
          telefone: telefone.trim(),
          email: email.trim(),
          observacoes: observacoes.trim()
        })
        .select()
        .single();
      if (error) throw error;
      setNegocios(prev => [...prev, data].sort((a, b) => a.nome.localeCompare(b.nome)));
      return data;
    }

    const newNeg = {
      id: `neg-${Date.now()}`,
      nome: cleanName,
      cnpj: cnpj.trim(),
      tipo,
      telefone: telefone.trim(),
      email: email.trim(),
      observacoes: observacoes.trim(),
      created_at: new Date().toISOString()
    };
    const updated = [...negocios, newNeg].sort((a, b) => a.nome.localeCompare(b.nome));
    setNegocios(updated);
    writeLocal(LOCAL_KEYS.negocios, updated);
    return newNeg;
  };

  const updateNegocio = async (id, patch) => {
    if (isSupabaseConfigured && supabase && !syncError) {
      const { data, error } = await supabase
        .from('negocios')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      setNegocios(prev => prev.map(n => (n.id === id ? data : n)));
      return data;
    }

    const updated = negocios.map(n => (n.id === id ? { ...n, ...patch } : n));
    setNegocios(updated);
    writeLocal(LOCAL_KEYS.negocios, updated);
    return updated.find(n => n.id === id);
  };

  const deleteNegocio = async (id) => {
    if (isSupabaseConfigured && supabase && !syncError) {
      const { error } = await supabase.from('negocios').delete().eq('id', id);
      if (error) throw error;
    }
    const updated = negocios.filter(n => n.id !== id);
    setNegocios(updated);
    if (!isSupabaseConfigured || syncError) writeLocal(LOCAL_KEYS.negocios, updated);
  };

  // --- UPLOAD DE ANEXOS ---
  const uploadAttachment = async (file) => {
    if (isSupabaseConfigured && supabase && !syncError) {
      const ext = file.name.split('.').pop();
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const filePath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('ticket-anexos')
        .upload(filePath, file, { upsert: false });

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('ticket-anexos')
        .getPublicUrl(filePath);

      return {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        size: file.size,
        type: file.type || ext,
        path: filePath,
        url: urlData.publicUrl,
        uploaded_at: new Date().toISOString()
      };
    }

    // Local fallback: base64 (limit 4MB per file for localStorage safety)
    if (file.size > 4 * 1024 * 1024) {
      throw new Error('No modo local (sem Supabase), o limite por arquivo é 4 MB.');
    }
    const dataUrl = await fileToDataUrl(file);
    return {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name,
      size: file.size,
      type: file.type,
      path: null,
      url: dataUrl,
      uploaded_at: new Date().toISOString()
    };
  };

  const removeAttachmentFromStorage = async (anexo) => {
    if (anexo?.path && isSupabaseConfigured && supabase && !syncError) {
      await supabase.storage.from('ticket-anexos').remove([anexo.path]);
    }
  };

  // --- TICKETS ---
  const createTicket = async (payload) => {
    const now = new Date().toISOString();
    const status = payload.status || 'Aberto';
    const data_conclusao = status === 'Concluído' ? now : null;

    if (isSupabaseConfigured && supabase && !syncError) {
      const insertData = {
        titulo: payload.titulo.trim(),
        data_demanda: payload.data_demanda,
        prazo_final: payload.prazo_final || null,
        data_conclusao,
        descricao: payload.descricao || '',
        categoria_id: payload.categoria_id || null,
        categoria_nome: payload.categoria_nome || '',
        negocio_id: payload.negocio_id || null,
        negocio_nome: payload.negocio_nome || '',
        cnpj: payload.cnpj || '',
        tipo_negocio: payload.tipo_negocio || 'Empresa',
        urgencia: payload.urgencia || 'Média',
        status,
        solicitante: payload.solicitante || '',
        canal_origem: payload.canal_origem || 'Interno',
        responsaveis: payload.responsaveis || [],
        link_drive: payload.link_drive || '',
        anexos: payload.anexos || [],
        updated_at: now
      };

      const { data, error } = await supabase
        .from('tickets')
        .insert(insertData)
        .select()
        .single();
      if (error) throw error;
      setTickets(prev => [data, ...prev]);
      return data;
    }

    const nextId = readLocal(LOCAL_KEYS.nextTicketId, 1);
    writeLocal(LOCAL_KEYS.nextTicketId, nextId + 1);

    const newTicket = {
      id: nextId,
      titulo: payload.titulo.trim(),
      data_demanda: payload.data_demanda,
      prazo_final: payload.prazo_final || null,
      data_conclusao,
      descricao: payload.descricao || '',
      categoria_id: payload.categoria_id || null,
      categoria_nome: payload.categoria_nome || '',
      negocio_id: payload.negocio_id || null,
      negocio_nome: payload.negocio_nome || '',
      cnpj: payload.cnpj || '',
      tipo_negocio: payload.tipo_negocio || 'Empresa',
      urgencia: payload.urgencia || 'Média',
      status,
      solicitante: payload.solicitante || '',
      canal_origem: payload.canal_origem || 'Interno',
      responsaveis: payload.responsaveis || [],
      link_drive: payload.link_drive || '',
      anexos: payload.anexos || [],
      created_at: now,
      updated_at: now
    };
    const updated = [newTicket, ...tickets];
    setTickets(updated);
    writeLocal(LOCAL_KEYS.tickets, updated);
    return newTicket;
  };

  const updateTicket = async (id, patch) => {
    const now = new Date().toISOString();
    const current = tickets.find(t => t.id === id);
    const nextStatus = patch.status !== undefined ? patch.status : current?.status;

    let data_conclusao = current?.data_conclusao || null;
    if (patch.status !== undefined) {
      if (nextStatus === 'Concluído' && current?.status !== 'Concluído') {
        data_conclusao = now;
      } else if (nextStatus !== 'Concluído') {
        data_conclusao = null;
      }
    }

    const fullPatch = { ...patch, data_conclusao, updated_at: now };

    if (isSupabaseConfigured && supabase && !syncError) {
      const { data, error } = await supabase
        .from('tickets')
        .update(fullPatch)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      setTickets(prev => prev.map(t => (t.id === id ? data : t)));
      return data;
    }

    const updated = tickets.map(t => (t.id === id ? { ...t, ...fullPatch } : t));
    setTickets(updated);
    writeLocal(LOCAL_KEYS.tickets, updated);
    return updated.find(t => t.id === id);
  };

  const deleteTicket = async (id) => {
    const t = tickets.find(item => item.id === id);
    if (t?.anexos?.length) {
      for (const a of t.anexos) {
        await removeAttachmentFromStorage(a);
      }
    }

    if (isSupabaseConfigured && supabase && !syncError) {
      const { error } = await supabase.from('tickets').delete().eq('id', id);
      if (error) throw error;
    }

    const updatedTickets = tickets.filter(item => item.id !== id);
    const updatedComments = comentarios.filter(c => c.ticket_id !== id);
    setTickets(updatedTickets);
    setComentarios(updatedComments);
    if (!isSupabaseConfigured || syncError) {
      writeLocal(LOCAL_KEYS.tickets, updatedTickets);
      writeLocal(LOCAL_KEYS.comentarios, updatedComments);
    }
  };

  // --- COMENTÁRIOS ---
  const addComentario = async ({ ticket_id, autor, texto }) => {
    const cleanText = texto.trim();
    if (!cleanText) throw new Error('Digite um comentário.');

    if (isSupabaseConfigured && supabase && !syncError) {
      const { data, error } = await supabase
        .from('ticket_comentarios')
        .insert({
          ticket_id,
          autor: autor?.trim() || 'Equipe',
          texto: cleanText
        })
        .select()
        .single();
      if (error) throw error;
      setComentarios(prev => [...prev, data]);
      return data;
    }

    const newCom = {
      id: `com-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ticket_id,
      autor: autor?.trim() || 'Equipe',
      texto: cleanText,
      created_at: new Date().toISOString()
    };
    const updated = [...comentarios, newCom];
    setComentarios(updated);
    writeLocal(LOCAL_KEYS.comentarios, updated);
    return newCom;
  };

  return (
    <DbContext.Provider
      value={{
        categorias,
        responsaveis,
        negocios,
        tickets,
        comentarios,
        loading,
        authLoading,
        user,
        currentResponsavel,
        signIn,
        signOut,
        syncError,
        isCloudConnected: isSupabaseConfigured && !syncError,
        isSupabaseConfigured,
        reloadAll: () => loadAll(user ? { user } : null),
        createCategoria,
        deleteCategoria,
        createResponsavel,
        deleteResponsavel,
        createNegocio,
        updateNegocio,
        deleteNegocio,
        uploadAttachment,
        removeAttachmentFromStorage,
        createTicket,
        updateTicket,
        deleteTicket,
        addComentario
      }}
    >
      {children}
    </DbContext.Provider>
  );
}

export function useDb() {
  const ctx = useContext(DbContext);
  if (!ctx) throw new Error('useDb must be used inside DbProvider');
  return ctx;
}
