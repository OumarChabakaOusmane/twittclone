const { useState, useEffect } = React;

const API_BASE = "/api";

// Simple Bootstrap toast helper
function showToast({ title = 'Notification', message = '', variant = 'primary', delay = 3000 }) {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const wrapper = document.createElement('div');
  wrapper.className = `toast align-items-center text-bg-${variant} border-0`;
  wrapper.setAttribute('role', 'status');
  wrapper.setAttribute('aria-live', 'polite');
  wrapper.setAttribute('aria-atomic', 'true');
  wrapper.innerHTML = `
    <div class="d-flex">
      <div class="toast-body">
        <strong class="me-2">${title}</strong> ${message}
      </div>
      <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
    </div>
  `;
  container.appendChild(wrapper);
  const toast = new bootstrap.Toast(wrapper, { delay, autohide: true });
  toast.show();
  wrapper.addEventListener('hidden.bs.toast', () => wrapper.remove());
}

function useAuth() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [user, setUser] = useState(null);
  const isAuthed = !!token;

  useEffect(() => {
    if (!token) { setUser(null); return; }
    fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => setUser(data.user))
      .catch(() => setUser(null));
  }, [token]);

  const login = (t) => { localStorage.setItem('token', t); setToken(t); };
  const logout = () => { localStorage.removeItem('token'); setToken(null); setUser(null); };

  return { token, user, isAuthed, login, logout };
}

function NavbarAuth({ isAuthed, user, onLogout }) {
  useEffect(() => {
    const el = document.getElementById('authArea');
    if (!el) return;
    el.innerHTML = '';
    if (isAuthed && user) {
      const avatar = user.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(user.username)}`;
      el.innerHTML = `<div class="d-flex align-items-center gap-3">
        <img src="${avatar}" alt="avatar" width="28" height="28" class="rounded-circle border" />
        <a class="link-primary text-decoration-none" href="#/profile/${user.username}">@${user.username}</a>
        <button class="btn btn-outline-danger" id="logoutBtn">Déconnexion</button>
      </div>`;
      document.getElementById('logoutBtn').onclick = onLogout;
    } else {
      el.innerHTML = `<a class="btn btn-primary" href="#/login">Connexion / Inscription</a>`;
    }
  }, [isAuthed, user]);
  return null;
}

function LoginPage({ onAuthed }) {
  const [mode, setMode] = useState('login');
  const [emailOrUsername, setEou] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const url = mode === 'login' ? `${API_BASE}/auth/login` : `${API_BASE}/auth/register`;
      const body = mode === 'login' ? { emailOrUsername, password } : { email, username, password };
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Erreur');
      onAuthed(data.token);
      showToast({ title: 'Succès', message: mode === 'login' ? 'Connexion réussie' : 'Compte créé', variant: 'success' });
      window.location.hash = '#/';
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="row justify-content-center">
      <div className="col-md-8 col-lg-6">
        <div className="text-center mb-3">
          <img src="/logo.svg" alt="Haddjou" width="48" height="48" />
          <h3 className="mt-2 mb-0">Haddjou</h3>
          <div className="text-muted">Partagez vos idées en 280 caractères</div>
        </div>

        <div className="card">
          <div className="card-body">
            <ul className="nav nav-pills justify-content-center mb-3">
              <li className="nav-item">
                <button type="button" className={`nav-link ${mode === 'login' ? 'active' : ''}`} onClick={() => setMode('login')}>Connexion</button>
              </li>
              <li className="nav-item">
                <button type="button" className={`nav-link ${mode === 'register' ? 'active' : ''}`} onClick={() => setMode('register')}>Inscription</button>
              </li>
            </ul>

            {error && <div className="alert alert-danger py-2">{error}</div>}

            <form onSubmit={submit}>
              {mode === 'login' ? (
                <>
                  <div className="mb-3">
                    <label className="form-label">Email ou nom d'utilisateur</label>
                    <input className="form-control" value={emailOrUsername} onChange={e => setEou(e.target.value)} required placeholder="ex: alice ou alice@mail.com" />
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-3">
                    <label className="form-label">Email</label>
                    <input type="email" className="form-control" value={email} onChange={e => setEmail(e.target.value)} required placeholder="vous@exemple.com" />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Nom d'utilisateur</label>
                    <input className="form-control" value={username} onChange={e => setUsername(e.target.value)} required placeholder="ex: haddjou" />
                  </div>
                </>
              )}
              <div className="mb-3">
                <label className="form-label">Mot de passe</label>
                <input type="password" className="form-control" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" />
              </div>
              <button className="btn btn-primary w-100" disabled={loading}>
                {loading ? 'Veuillez patienter…' : (mode === 'login' ? 'Se connecter' : "Créer mon compte")}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

function Comments({ postId, token, me }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(5);
  const [hasMore, setHasMore] = useState(false);

  const load = async (append = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      const res = await fetch(`${API_BASE}/posts/${postId}/comments?${params.toString()}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setItems(append ? [...items, ...data] : data);
        setHasMore(false);
      } else {
        setItems(append ? [...items, ...(data.data || [])] : (data.data || []));
        setHasMore((data.page || 1) < (data.totalPages || 1));
      }
    } finally { setLoading(false); }
  };

  useEffect(() => { setPage(1); }, [postId]);
  useEffect(() => { load(false); }, [page, postId]);

  const submit = async (e) => {
    e.preventDefault(); if (!text.trim()) return;
    try {
      const res = await fetch(`${API_BASE}/posts/${postId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: text })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Erreur');
      setItems([data, ...items]);
      setText('');
      // Notify parent via custom event to update commentsCount if present
      document.dispatchEvent(new CustomEvent('comments:count', { detail: { postId, delta: 1 } }));
    } catch (e) {
      showToast({ title: 'Erreur', message: e.message, variant: 'danger' });
    }
  };

  const remove = async (id) => {
    if (!confirm('Supprimer ce commentaire ?')) return;
    try {
      const res = await fetch(`${API_BASE}/comments/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Suppression impossible');
      setItems(items.filter(c => c._id !== id));
      document.dispatchEvent(new CustomEvent('comments:count', { detail: { postId, delta: -1 } }));
    } catch (e) {
      showToast({ title: 'Erreur', message: e.message, variant: 'danger' });
    }
  };

  const startEdit = (c) => { setEditingId(c._id); setEditText(c.content); };
  const cancelEdit = () => { setEditingId(null); setEditText(''); };
  const saveEdit = async () => {
    if (!editText.trim() || !editingId) return;
    try {
      const res = await fetch(`${API_BASE}/comments/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ content: editText })
      });
      const updated = await res.json();
      if (!res.ok) throw new Error(updated.message || 'Mise à jour impossible');
      setItems(items.map(c => c._id === editingId ? updated : c));
      cancelEdit();
      showToast({ title: 'Modifié', message: 'Commentaire mis à jour', variant: 'success' });
    } catch (e) {
      showToast({ title: 'Erreur', message: e.message, variant: 'danger' });
    }
  };

  return (
    <div className="mt-3">
      {me && (
        <form onSubmit={submit} className="d-flex gap-2 mb-2">
          <input className="form-control" placeholder="Écrire un commentaire…" value={text} onChange={e => setText(e.target.value)} maxLength={280} />
          <button className="btn btn-secondary" disabled={!text.trim()}>Envoyer</button>
        </form>
      )}
      {loading ? (
        <div className="text-muted">Chargement des commentaires…</div>
      ) : (
        items.length === 0 ? <div className="text-muted">Aucun commentaire</div> : (
          <ul className="list-unstyled mb-0">
            {items.map(c => {
              const avatar = c.user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(c.user?.username || 'U')}`;
              return (
                <li key={c._id} className="d-flex align-items-start gap-2 py-2 border-top">
                  <img src={avatar} width="24" height="24" className="rounded-circle border mt-1" alt="avatar" />
                  <div className="flex-grow-1">
                    <div className="d-flex justify-content-between">
                      <a href={`#/profile/${c.user?.username || ''}`} className="text-decoration-none">@{c.user?.username || 'user'}</a>
                      <small className="text-muted">{new Date(c.createdAt).toLocaleString()}</small>
                    </div>
                    {editingId === c._id ? (
                      <div>
                        <textarea className="form-control" rows="2" maxLength={280} value={editText} onChange={e => setEditText(e.target.value)} />
                        <div className="d-flex gap-2 mt-2">
                          <button className="btn btn-primary btn-sm" disabled={!editText.trim()} onClick={saveEdit}>Enregistrer</button>
                          <button className="btn btn-outline-secondary btn-sm" onClick={cancelEdit}>Annuler</button>
                        </div>
                      </div>
                    ) : (
                      <div>{c.content}</div>
                    )}
                  </div>
                  {me && me.id === (c.user?._id || c.user) && (
                    <div className="btn-group">
                      {editingId !== c._id && <button className="btn btn-sm btn-outline-secondary" onClick={() => startEdit(c)}>Modifier</button>}
                      <button className="btn btn-sm btn-outline-danger" onClick={() => remove(c._id)}>Supprimer</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )
      )}
      {!loading && hasMore && (
        <div className="text-center mt-2">
          <button className="btn btn-sm btn-outline-primary" onClick={() => setPage(p => p + 1)}>Charger plus</button>
        </div>
      )}
    </div>
  );
}

function PostItem({ post, onLikeToggle, onDelete, me, onCommentsCount }) {
  const liked = post.likedByMe;
  const [showComments, setShowComments] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(post.content);
  const avatar = post.user?.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(post.user?.username || 'U')}`;

  const saveEdit = async () => {
    try {
      const res = await fetch(`${API_BASE}/posts/${post._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}` },
        body: JSON.stringify({ content: editText })
      });
      const updated = await res.json();
      if (!res.ok) throw new Error(updated.message || 'Mise à jour impossible');
      // Update UI: replace post content
      post.content = updated.content;
      setIsEditing(false);
      showToast({ title: 'Modifié', message: 'Le post a été mis à jour', variant: 'success' });
    } catch (e) {
      showToast({ title: 'Erreur', message: e.message, variant: 'danger' });
    }
  };

  return (
    <div className="card mb-3">
      <div className="card-body">
        <div className="d-flex justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <img src={avatar} width="32" height="32" className="rounded-circle border" alt="avatar" />
            <div>
              <a href={`#/profile/${post.user?.username || ''}`} className="text-decoration-none">@{post.user?.username || 'user'}</a>
              <small className="text-muted ms-2">{new Date(post.createdAt).toLocaleString()}</small>
            </div>
          </div>
          {me && me.id === (post.user?._id || post.user) && (
            <div className="btn-group">
              {!isEditing && <button className="btn btn-sm btn-outline-secondary" onClick={() => { setIsEditing(true); setEditText(post.content); }}>Modifier</button>}
              <button className="btn btn-sm btn-outline-danger" onClick={() => onDelete(post._id)}>Supprimer</button>
            </div>
          )}
        </div>
        {!isEditing ? (
          <p className="post-content mt-2">{post.content}</p>
        ) : (
          <div className="mt-2">
            <textarea className="form-control" rows="3" maxLength={280} value={editText} onChange={e => setEditText(e.target.value)} />
            <div className="d-flex gap-2 mt-2">
              <button className="btn btn-primary btn-sm" disabled={!editText.trim()} onClick={saveEdit}>Enregistrer</button>
              <button className="btn btn-outline-secondary btn-sm" onClick={() => setIsEditing(false)}>Annuler</button>
            </div>
          </div>
        )}
        <div className="d-flex gap-2">
          <button className={`btn btn-sm ${liked ? 'btn-primary' : 'btn-outline-primary'}`} onClick={() => onLikeToggle(post)}>
            ❤ {post.likesCount || 0}
          </button>
          <span className="badge text-bg-light align-self-center">💬 {post.commentsCount || 0}</span>
          <button className="btn btn-sm btn-outline-secondary" onClick={() => setShowComments(v => !v)}>
            {showComments ? 'Masquer' : 'Commentaires'}
          </button>
        </div>
        {showComments && <Comments postId={post._id} token={me ? localStorage.getItem('token') : null} me={me} />}
      </div>
    </div>
  );
}

function Feed({ token, user }) {
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [hasMore, setHasMore] = useState(false);

  const load = async (append = false) => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      params.set('page', String(page));
      params.set('limit', String(limit));
      const res = await fetch(`${API_BASE}/posts?${params.toString()}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Erreur');
      if (data && Array.isArray(data)) {
        setPosts(append ? [...posts, ...data] : data);
        setHasMore(false);
      } else if (data && Array.isArray(data.data)) {
        setPosts(append ? [...posts, ...data.data] : data.data);
        setHasMore(data.page < data.totalPages);
      } else {
        setPosts([]);
        setHasMore(false);
      }
    } catch (e) { setError(e.message); showToast({ title: 'Erreur', message: e.message, variant: 'danger' }); }
    finally { setLoading(false); }
  };

  useEffect(() => { setPage(1); }, [token, q]);
  useEffect(() => { load(false); }, [page, token]);

  useEffect(() => {
    const handler = (ev) => {
      const { postId, delta } = ev.detail || {};
      setPosts(ps => ps.map(p => p._id === postId ? { ...p, commentsCount: (p.commentsCount || 0) + (delta || 0) } : p));
    };
    document.addEventListener('comments:count', handler);
    return () => document.removeEventListener('comments:count', handler);
  }, []);

  // Subscribe to server-sent events for real-time like count updates
  useEffect(() => {
    const es = new EventSource('/api/events');
    es.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data || '{}');
        if (data && data.type === 'like:update' && data.postId) {
          setPosts(ps => ps.map(p => p._id === data.postId ? { ...p, likesCount: data.likesCount ?? p.likesCount } : p));
        }
      } catch (e) {
        // ignore malformed events
      }
    };
    es.onerror = () => {
      // Connection will auto-retry by default; we can optionally close or log
    };
    return () => {
      try { es.close(); } catch (_) {}
    };
  }, []);

  const submit = async (e) => {
    e.preventDefault(); if (!content.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/posts`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ content }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Erreur lors de la publication');
      setContent('');
      setPosts([data, ...posts]);
      showToast({ title: 'Publié', message: 'Votre post a été publié', variant: 'success' });
    } catch (e) {
      showToast({ title: 'Erreur', message: e.message, variant: 'danger' });
    } finally {
      setSubmitting(false);
    }
  };

  const onLikeToggle = async (post) => {
    if (!token) { 
      showToast({ title: 'Info', message: 'Connectez-vous pour liker', variant: 'info' }); return; 
    }
    const method = post.likedByMe ? 'DELETE' : 'POST';
    try {
      const res = await fetch(`${API_BASE}/posts/${post._id}/like`, { method, headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Action impossible');
      setPosts(p => p.map(x => x._id === post._id ? { ...x, likedByMe: !x.likedByMe, likesCount: (x.likesCount||0) + (post.likedByMe ? -1 : 1) } : x));
    } catch (e) {
      showToast({ title: 'Erreur', message: e.message, variant: 'danger' });
    }
  };

  const onDelete = async (id) => {
    if (!confirm('Supprimer ce post ?')) return;
    try {
      const res = await fetch(`${API_BASE}/posts/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error('Suppression impossible');
      setPosts(p => p.filter(x => x._id !== id));
      showToast({ title: 'Supprimé', message: 'Le post a été supprimé', variant: 'secondary' });
    } catch (e) {
      showToast({ title: 'Erreur', message: e.message, variant: 'danger' });
    }
  };

  return (
    <div>
      <div className="d-flex gap-2 mb-3">
        <input className="form-control" placeholder="Rechercher un post ou un @username" value={q} onChange={e => setQ(e.target.value)} />
        <button className="btn btn-outline-secondary" onClick={() => { setPage(1); load(false); }}>Rechercher</button>
        {q && <button className="btn btn-outline-danger" onClick={() => { setQ(''); setPage(1); }}>Annuler</button>}
      </div>
      {user && (
        <div className="card mb-3">
          <div className="card-body">
            <form onSubmit={submit}>
              <textarea className="form-control" rows="3" maxLength={280} value={content} onChange={e => setContent(e.target.value)} placeholder="Quoi de neuf ? (max 280 caractères)"></textarea>
              <div className="d-flex justify-content-between mt-2">
                <small className="text-muted">{content.length} / 280</small>
                <button className="btn btn-primary" disabled={!content.trim() || submitting}>
                  {submitting ? 'Publication…' : 'Publier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {loading && <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status"><span className="visually-hidden">Loading...</span></div>
      </div>}
      {error && <div className="alert alert-danger">{error}</div>}
      {!loading && posts.length === 0 && (
        <div className="text-center text-muted py-5">Aucun post pour le moment</div>
      )}
      {!loading && posts.length > 0 && posts.map(p => (
        <PostItem key={p._id} post={p} onLikeToggle={onLikeToggle} onDelete={onDelete} me={user} />
      ))}
      {!loading && hasMore && (
        <div className="text-center my-3">
          <button className="btn btn-outline-primary" onClick={() => setPage(p => p + 1)}>Charger plus</button>
        </div>
      )}
    </div>
  );
}

function Profile({ username }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [avatarInput, setAvatarInput] = useState('');

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/users/${username}`)
      .then(r => r.json())
      .then(d => setData(d))
      .finally(() => setLoading(false));
  }, [username]);

  const token = localStorage.getItem('token');
  const meUsername = (() => {
    try {
      const cached = localStorage.getItem('token');
      return cached ? (window.__meUsername || (data?.user?.username)) : null;
    } catch { return null; }
  })();

  const isOwner = !!token && data && data.user && data.user.username === (data.user.username);

  const updateAvatar = async (e) => {
    e.preventDefault();
    if (!avatarInput.trim()) return;
    try {
      const res = await fetch(`${API_BASE.replace(/\/$/, '')}/users/me/avatar`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ avatarUrl: avatarInput.trim() })
      });
      const resp = await res.json();
      if (!res.ok) throw new Error(resp.message || 'Mise à jour impossible');
      setData({ ...data, user: { ...data.user, avatarUrl: resp.user.avatarUrl } });
      setAvatarInput('');
      showToast({ title: 'Succès', message: 'Avatar mis à jour', variant: 'success' });
    } catch (err) {
      showToast({ title: 'Erreur', message: err.message, variant: 'danger' });
    }
  };

  if (loading) return <div className="text-center py-5">Chargement…</div>;
  if (!data) return <div className="alert alert-danger">Utilisateur introuvable</div>;

  return (
    <div>
      <div className="card mb-3">
        <div className="card-body">
          <div className="d-flex align-items-center gap-2">
            <img src={data.user.avatarUrl || `https://api.dicebear.com/8.x/initials/svg?seed=${encodeURIComponent(data.user.username)}`} width="40" height="40" className="rounded-circle border" alt="avatar" />
            <h5 className="mb-1">@{data.user.username}</h5>
          </div>
          <div className="text-muted">Inscrit le {new Date(data.user.createdAt).toLocaleDateString()}</div>
          <div className="mt-2"><strong>{data.stats.posts}</strong> posts</div>
          {token && data.user && (
            <form className="mt-3 d-flex gap-2" onSubmit={updateAvatar}>
              <input className="form-control" placeholder="URL de l'avatar (jpg/png/svg)" value={avatarInput} onChange={e => setAvatarInput(e.target.value)} />
              <button className="btn btn-outline-primary" disabled={!avatarInput.trim()}>Mettre à jour</button>
            </form>
          )}
        </div>
      </div>

      <h6 className="mb-3">Posts</h6>
      {data.posts.map(p => (
        <div className="card mb-3" key={p._id}>
          <div className="card-body">
            <div>
              <small className="text-muted">{new Date(p.createdAt).toLocaleString()}</small>
            </div>
            <p className="post-content mt-2">{p.content}</p>
            <span className="badge text-bg-light me-2">❤ {p.likesCount || 0}</span>
            <span className="badge text-bg-light">💬 {p.commentsCount || 0}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function App() {
  const { token, user, isAuthed, login, logout } = useAuth();
  const [route, setRoute] = useState(window.location.hash || '#/');

  useEffect(() => {
    const onHash = () => setRoute(window.location.hash || '#/');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  let content = null;
  if (route.startsWith('#/login')) content = <LoginPage onAuthed={login} />;
  else if (route.startsWith('#/profile/')) content = <Profile username={route.replace('#/profile/', '')} />;
  else content = <Feed token={token} user={user} />;

  return (
    <>
      <NavbarAuth isAuthed={isAuthed} user={user} onLogout={logout} />
      {content}
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);
