import { useState, useEffect, useCallback } from "react";

const API = "http://localhost:8000";

const ROLE_COLORS = {
  Admin: { bg: "#1a1a2e", text: "#e8b4ff" },
  Analyst: { bg: "#0d2137", text: "#7dd3fc" },
  Auditor: { bg: "#1a2d1a", text: "#86efac" },
  Client: { bg: "#2d1a0e", text: "#fdba74" },
};

const DOC_ICONS = { Invoice: "🧾", Report: "📊", Contract: "📜" };

function useAuth() {
  const [token, setToken] = useState(() => localStorage.getItem("fdm_token"));
  const [user, setUser] = useState(() => {
    const t = localStorage.getItem("fdm_token");
    if (!t) return null;
    try {
      return JSON.parse(atob(t.split(".")[1]));
    } catch {
      return null;
    }
  });

  const login = (tok) => {
    localStorage.setItem("fdm_token", tok);
    setToken(tok);
    try {
      setUser(JSON.parse(atob(tok.split(".")[1])));
    } catch {}
  };

  const logout = () => {
    localStorage.removeItem("fdm_token");
    setToken(null);
    setUser(null);
  };

  return { token, user, login, logout };
}

function apiFetch(path, options = {}, token = null) {
  const headers = { ...(options.headers || {}) };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }
  return fetch(`${API}${path}`, { ...options, headers });
}

// --- Toast ---
function Toast({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 999, display: "flex", flexDirection: "column", gap: 8 }}>
      {toasts.map((t) => (
        <div key={t.id} style={{
          background: t.type === "error" ? "#3d0a0a" : t.type === "success" ? "#0a2d12" : "#0a1a2d",
          color: t.type === "error" ? "#f87171" : t.type === "success" ? "#4ade80" : "#93c5fd",
          border: `1px solid ${t.type === "error" ? "#7f1d1d" : t.type === "success" ? "#14532d" : "#1e3a5f"}`,
          padding: "10px 16px", borderRadius: 8, fontSize: 13, maxWidth: 320,
          animation: "slideIn 0.2s ease",
        }}>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

function useToast() {
  const [toasts, setToasts] = useState([]);
  const push = useCallback((msg, type = "info") => {
    const id = Date.now();
    setToasts((p) => [...p, { id, msg, type }]);
    setTimeout(() => setToasts((p) => p.filter((t) => t.id !== id)), 3500);
  }, []);
  return { toasts, push };
}

// --- Auth Screen ---
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const submit = async () => {
    setErr(""); setLoading(true);
    try {
      if (mode === "register") {
        const r = await apiFetch("/auth/register", {
          method: "POST",
          body: JSON.stringify({ name: form.name, email: form.email, password: form.password }),
        });
        const d = await r.json();
        if (!r.ok) { setErr(d.detail || "Registration failed"); setLoading(false); return; }
        setMode("login"); setErr(""); setForm({ ...form, name: "" });
      } else {
        const fd = new FormData();
        fd.append("username", form.email);
        fd.append("password", form.password);
        const r = await apiFetch("/auth/login", { method: "POST", body: fd });
        const d = await r.json();
        if (!r.ok) { setErr(d.detail || "Login failed"); setLoading(false); return; }
        onLogin(d.access_token);
      }
    } catch {
      setErr("Network error — is the backend running?");
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", background: "#09090b", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'DM Mono', monospace" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        input { background: #111118; border: 1px solid #2a2a3a; color: #e2e8f0; padding: 10px 14px; border-radius: 6px; width: 100%; font-size: 14px; font-family: 'DM Mono', monospace; outline: none; transition: border 0.15s; }
        input:focus { border-color: #7c3aed; }
        @keyframes slideIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>

      <div style={{ width: 400, animation: "fadeUp 0.4s ease" }}>
        <div style={{ marginBottom: 40, textAlign: "center" }}>
          <div style={{ fontSize: 28, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: "#e2e8f0", letterSpacing: "-0.5px" }}>
            FinDoc<span style={{ color: "#7c3aed" }}>RAG</span>
          </div>
          <div style={{ fontSize: 12, color: "#52525b", marginTop: 6, letterSpacing: "2px", textTransform: "uppercase" }}>
            Financial Intelligence System
          </div>
        </div>

        <div style={{ background: "#111118", border: "1px solid #1e1e2e", borderRadius: 12, padding: "28px 32px" }}>
          <div style={{ display: "flex", gap: 4, marginBottom: 24, background: "#0d0d15", borderRadius: 8, padding: 4 }}>
            {["login", "register"].map((m) => (
              <button key={m} onClick={() => { setMode(m); setErr(""); }} style={{
                flex: 1, padding: "8px 0", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 12,
                fontFamily: "'DM Mono', monospace", letterSpacing: "0.5px",
                background: mode === m ? "#7c3aed" : "transparent",
                color: mode === m ? "#fff" : "#52525b", transition: "all 0.15s",
              }}>
                {m.toUpperCase()}
              </button>
            ))}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {mode === "register" && (
              <input placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            )}
            <input placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })}
              onKeyDown={(e) => e.key === "Enter" && submit()} />
          </div>

          {err && <div style={{ marginTop: 12, fontSize: 12, color: "#f87171", background: "#1f0a0a", borderRadius: 6, padding: "8px 12px" }}>{err}</div>}

          <button onClick={submit} disabled={loading} style={{
            width: "100%", marginTop: 20, padding: "11px 0", border: "none", borderRadius: 8, cursor: "pointer",
            background: loading ? "#3b1f6e" : "#7c3aed", color: "#fff", fontSize: 13, fontFamily: "'DM Mono', monospace",
            letterSpacing: "1px", transition: "background 0.15s",
          }}>
            {loading ? "..." : mode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- Sidebar ---
function Sidebar({ active, setActive, user, onLogout }) {
  const navItems = [
    { id: "documents", label: "Documents", icon: "📁" },
    { id: "upload", label: "Upload", icon: "⬆", adminOnly: true },
    { id: "search", label: "RAG Search", icon: "🔍" },
    { id: "roles", label: "Roles", icon: "🛡", adminOnly: true },
  ].filter((n) => !n.adminOnly || user?.role === "Admin");

  return (
    <div style={{
      width: 220, minHeight: "100vh", background: "#08080f", borderRight: "1px solid #1a1a2a",
      display: "flex", flexDirection: "column", fontFamily: "'DM Mono', monospace",
    }}>
      <div style={{ padding: "24px 20px 20px", borderBottom: "1px solid #1a1a2a" }}>
        <div style={{ fontSize: 18, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: "#e2e8f0", letterSpacing: "-0.3px" }}>
          Fin<span style={{ color: "#7c3aed" }}>Doc</span>
        </div>
        <div style={{ fontSize: 10, color: "#3f3f5a", marginTop: 4, letterSpacing: "2px" }}>RAG SYSTEM</div>
      </div>

      <nav style={{ flex: 1, padding: "16px 12px" }}>
        {navItems.map((n) => (
          <button key={n.id} onClick={() => setActive(n.id)} style={{
            width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 12px",
            marginBottom: 4, borderRadius: 8, border: "none", cursor: "pointer", textAlign: "left",
            background: active === n.id ? "#1a0d3a" : "transparent",
            color: active === n.id ? "#a78bfa" : "#4a4a6a",
            fontSize: 12, fontFamily: "'DM Mono', monospace",
            borderLeft: active === n.id ? "2px solid #7c3aed" : "2px solid transparent",
            transition: "all 0.15s",
          }}>
            <span style={{ fontSize: 14 }}>{n.icon}</span> {n.label}
          </button>
        ))}
      </nav>

      <div style={{ padding: "16px 20px", borderTop: "1px solid #1a1a2a" }}>
        <div style={{ fontSize: 11, color: "#e2e8f0", marginBottom: 4, fontWeight: 500 }}>{user?.email}</div>
        <div style={{
          display: "inline-block", fontSize: 10, padding: "2px 8px", borderRadius: 4,
          background: ROLE_COLORS[user?.role]?.bg || "#1a1a2a",
          color: ROLE_COLORS[user?.role]?.text || "#a0a0c0",
          marginBottom: 12, letterSpacing: "1px",
        }}>{user?.role?.toUpperCase()}</div>
        <button onClick={onLogout} style={{
          display: "block", fontSize: 11, color: "#3f3f5a", background: "none",
          border: "none", cursor: "pointer", fontFamily: "'DM Mono', monospace", padding: 0,
          letterSpacing: "1px",
        }}>SIGN OUT →</button>
      </div>
    </div>
  );
}

// --- Documents List ---
function DocumentsView({ token, user, push }) {
  const [docs, setDocs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState({ company: "", type: "", title: "" });
  const [indexing, setIndexing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [confirmDoc, setConfirmDoc] = useState(null);
  const [context, setContext] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.company) params.append("company_name", search.company);
    if (search.type) params.append("document_type", search.type);
    if (search.title) params.append("title", search.title);
    const path = params.toString() ? `/documents/search/?${params}` : "/documents/";
    const r = await apiFetch(path, {}, token);
    const d = await r.json();
    setDocs(Array.isArray(d) ? d : []);
    setLoading(false);
  }, [token, search]);

  useEffect(() => { load(); }, [load]);

  const indexDoc = async (id) => {
    setIndexing(id);
    const r = await apiFetch(`/rag/index?document_id=${id}`, { method: "POST" }, token);
    const d = await r.json();
    push(d.message || "Indexed", r.ok ? "success" : "error");
    setIndexing(null);
  };

  const deleteDoc = async (doc) => {
    setDeleting(doc.id);
    const r = await apiFetch(`/documents/${doc.id}`, { method: "DELETE" }, token);
    const d = await r.json();
    push(d.message || d.detail, r.ok ? "success" : "error");
    if (r.ok) setDocs((prev) => prev.filter((x) => x.id !== doc.id));
    setDeleting(null);
    setConfirmDoc(null);
  };

  const loadContext = async (id) => {
    const r = await apiFetch(`/rag/context/${id}`, {}, token);
    const d = await r.json();
    setContext({ id, chunks: d.chunks || [] });
  };

  const isAdmin = user?.role === "Admin";

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 20, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: "#e2e8f0", marginBottom: 4 }}>Documents</h1>
        <div style={{ fontSize: 12, color: "#3f3f5a" }}>{docs.length} document{docs.length !== 1 ? "s" : ""} in vault</div>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        {[["title", "Search by title..."], ["company", "Company..."], ["type", "Type..."]].map(([k, ph]) => (
          <input key={k} placeholder={ph} value={search[k]} onChange={(e) => setSearch({ ...search, [k]: e.target.value })}
            style={{
              background: "#111118", border: "1px solid #1e1e2e", color: "#e2e8f0",
              padding: "8px 12px", borderRadius: 6, fontSize: 12, fontFamily: "'DM Mono', monospace",
              outline: "none", flex: k === "title" ? 2 : 1,
            }} />
        ))}
      </div>

      {confirmDoc && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 200,
          display: "flex", alignItems: "center", justifyContent: "center",
        }} onClick={() => setConfirmDoc(null)}>
          <div style={{
            background: "#111118", border: "1px solid #3a1010", borderRadius: 12, padding: "28px 32px", width: 380,
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: 14, fontFamily: "'Syne', sans-serif", fontWeight: 600, color: "#e2e8f0", marginBottom: 8 }}>
              Delete document?
            </div>
            <div style={{ fontSize: 12, color: "#52525b", marginBottom: 20, lineHeight: 1.6 }}>
              <span style={{ color: "#f87171" }}>{confirmDoc.title}</span> will be permanently removed from the vault and the file system.
            </div>
            <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button onClick={() => setConfirmDoc(null)} style={{
                background: "none", border: "1px solid #2a2a3a", color: "#52525b",
                padding: "7px 16px", borderRadius: 6, cursor: "pointer", fontSize: 11, fontFamily: "'DM Mono', monospace",
              }}>CANCEL</button>
              <button onClick={() => deleteDoc(confirmDoc)} disabled={deleting === confirmDoc.id} style={{
                background: "#3d0a0a", border: "1px solid #7f1d1d", color: "#f87171",
                padding: "7px 16px", borderRadius: 6, cursor: "pointer", fontSize: 11, fontFamily: "'DM Mono', monospace",
                opacity: deleting === confirmDoc.id ? 0.5 : 1,
              }}>
                {deleting === confirmDoc.id ? "DELETING..." : "DELETE"}
              </button>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ color: "#3f3f5a", fontSize: 12, padding: "40px 0", textAlign: "center" }}>Loading...</div>
      ) : docs.length === 0 ? (
        <div style={{ color: "#3f3f5a", fontSize: 12, padding: "60px 0", textAlign: "center", borderRadius: 8, border: "1px dashed #1a1a2a" }}>
          No documents found
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {docs.map((doc) => (
            <div key={doc.id} style={{
              background: "#111118", border: "1px solid #1e1e2e", borderRadius: 10,
              padding: "16px 20px", display: "flex", alignItems: "center", gap: 16,
            }}>
              <div style={{ fontSize: 28, lineHeight: 1 }}>{DOC_ICONS[doc.document_type] || "📄"}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 500, color: "#e2e8f0", fontFamily: "'Syne', sans-serif", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {doc.title}
                </div>
                <div style={{ fontSize: 11, color: "#52525b", marginTop: 2 }}>
                  {doc.company_name} · {doc.document_type} · #{doc.id}
                </div>
              </div>
              <div style={{ fontSize: 11, color: "#3f3f5a", whiteSpace: "nowrap" }}>
                {doc.created_at ? new Date(doc.created_at).toLocaleDateString() : "—"}
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => loadContext(doc.id)} style={{
                  background: "#1a1a2e", border: "1px solid #2a2a4a", color: "#7c7caa",
                  padding: "5px 10px", borderRadius: 6, cursor: "pointer", fontSize: 11, fontFamily: "'DM Mono', monospace",
                }}>Context</button>
                <button onClick={() => indexDoc(doc.id)} disabled={indexing === doc.id} style={{
                  background: "#1a0d3a", border: "1px solid #3a1a6a", color: "#a78bfa",
                  padding: "5px 10px", borderRadius: 6, cursor: "pointer", fontSize: 11, fontFamily: "'DM Mono', monospace",
                  opacity: indexing === doc.id ? 0.5 : 1,
                }}>
                  {indexing === doc.id ? "Indexing..." : "Index"}
                </button>
                {isAdmin && (
                  <button onClick={() => setConfirmDoc(doc)} disabled={deleting === doc.id} style={{
                    background: "#1f0808", border: "1px solid #3d1010", color: "#f87171",
                    padding: "5px 10px", borderRadius: 6, cursor: "pointer", fontSize: 11, fontFamily: "'DM Mono', monospace",
                    opacity: deleting === doc.id ? 0.5 : 1,
                  }}>
                    {deleting === doc.id ? "..." : "Delete"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {context && (
        <div style={{
          position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", zIndex: 100,
          display: "flex", alignItems: "center", justifyContent: "center",
        }} onClick={() => setContext(null)}>
          <div style={{
            background: "#111118", border: "1px solid #2a2a4a", borderRadius: 12, padding: 24,
            width: 600, maxHeight: "80vh", overflow: "auto",
          }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16 }}>
              <div style={{ fontSize: 14, fontFamily: "'Syne', sans-serif", fontWeight: 600, color: "#e2e8f0" }}>
                Document #{context.id} — Indexed Chunks
              </div>
              <button onClick={() => setContext(null)} style={{ background: "none", border: "none", color: "#52525b", cursor: "pointer", fontSize: 18 }}>×</button>
            </div>
            {context.chunks.length === 0 ? (
              <div style={{ color: "#3f3f5a", fontSize: 12 }}>No chunks indexed yet. Index the document first.</div>
            ) : (
              context.chunks.map((c, i) => (
                <div key={i} style={{ background: "#0d0d15", border: "1px solid #1e1e2e", borderRadius: 6, padding: "10px 14px", marginBottom: 8, fontSize: 12, color: "#94a3b8", lineHeight: 1.6 }}>
                  <div style={{ fontSize: 10, color: "#3f3f5a", marginBottom: 4, letterSpacing: "1px" }}>CHUNK {i + 1}</div>
                  {c}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// --- Upload ---
function UploadView({ token, push }) {
  const [form, setForm] = useState({ title: "", company_name: "", document_type: "Invoice" });
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    if (!file) { push("Select a file first", "error"); return; }
    setLoading(true);
    const fd = new FormData();
    fd.append("title", form.title);
    fd.append("company_name", form.company_name);
    fd.append("document_type", form.document_type);
    fd.append("file", file);
    const r = await apiFetch("/documents/upload", { method: "POST", body: fd }, token);
    const d = await r.json();
    if (r.ok) {
      push(`${d.message} (ID: ${d.document_id})`, "success");
      setForm({ title: "", company_name: "", document_type: "Invoice" });
      setFile(null);
    } else {
      push(d.detail || "Upload failed", "error");
    }
    setLoading(false);
  };

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 20, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: "#e2e8f0", marginBottom: 4 }}>Upload Document</h1>
        <div style={{ fontSize: 12, color: "#3f3f5a" }}>Admin only — PDF files</div>
      </div>

      <div style={{ maxWidth: 520, background: "#111118", border: "1px solid #1e1e2e", borderRadius: 12, padding: 28 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {[["title", "Document title"], ["company_name", "Company name"]].map(([k, ph]) => (
            <div key={k}>
              <div style={{ fontSize: 10, color: "#52525b", marginBottom: 6, letterSpacing: "1.5px" }}>{ph.toUpperCase()}</div>
              <input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                placeholder={ph}
                style={{
                  background: "#0d0d15", border: "1px solid #1e1e2e", color: "#e2e8f0",
                  padding: "9px 12px", borderRadius: 6, width: "100%", fontSize: 13,
                  fontFamily: "'DM Mono', monospace", outline: "none",
                }} />
            </div>
          ))}

          <div>
            <div style={{ fontSize: 10, color: "#52525b", marginBottom: 6, letterSpacing: "1.5px" }}>DOCUMENT TYPE</div>
            <select value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value })}
              style={{
                background: "#0d0d15", border: "1px solid #1e1e2e", color: "#e2e8f0",
                padding: "9px 12px", borderRadius: 6, width: "100%", fontSize: 13,
                fontFamily: "'DM Mono', monospace", outline: "none",
              }}>
              {["Invoice", "Report", "Contract"].map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <div style={{ fontSize: 10, color: "#52525b", marginBottom: 6, letterSpacing: "1.5px" }}>PDF FILE</div>
            <label style={{
              display: "block", background: "#0d0d15", border: "1px dashed #2a2a4a", borderRadius: 6,
              padding: "20px", textAlign: "center", cursor: "pointer",
            }}>
              <input type="file" accept=".pdf" onChange={(e) => setFile(e.target.files[0])} style={{ display: "none" }} />
              {file ? (
                <span style={{ fontSize: 13, color: "#a78bfa" }}>📎 {file.name}</span>
              ) : (
                <span style={{ fontSize: 12, color: "#3f3f5a" }}>Click to select PDF</span>
              )}
            </label>
          </div>

          <button onClick={submit} disabled={loading} style={{
            marginTop: 6, padding: "11px 0", border: "none", borderRadius: 8, cursor: "pointer",
            background: loading ? "#3b1f6e" : "#7c3aed", color: "#fff", fontSize: 12,
            fontFamily: "'DM Mono', monospace", letterSpacing: "1px",
          }}>
            {loading ? "UPLOADING..." : "UPLOAD DOCUMENT"}
          </button>
        </div>
      </div>
    </div>
  );
}

// --- RAG Search ---
function RAGSearchView({ token, push }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [docs, setDocs] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState("all");

  useEffect(() => {
    apiFetch("/documents/", {}, token)
      .then((r) => r.json())
      .then((d) => setDocs(Array.isArray(d) ? d : []))
      .catch(() => {});
  }, [token]);

  const doSearch = async () => {
    if (!query.trim()) return;
    setLoading(true); setResults(null);
    const body = { query };
    if (selectedDoc !== "all") body.document_id = parseInt(selectedDoc);
    const r = await apiFetch("/rag/search", { method: "POST", body: JSON.stringify(body) }, token);
    const d = await r.json();
    if (r.ok) setResults(d);
    else push(d.detail || "Search failed", "error");
    setLoading(false);
  };

  const scoreColor = (s) => {
    if (s < 50) return "#4ade80";
    if (s < 150) return "#fbbf24";
    return "#f87171";
  };

  const selectedDocName = selectedDoc !== "all"
    ? docs.find((d) => d.id === parseInt(selectedDoc))?.title || `Doc #${selectedDoc}`
    : null;

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 20, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: "#e2e8f0", marginBottom: 4 }}>Semantic Search</h1>
        <div style={{ fontSize: 12, color: "#3f3f5a" }}>FAISS vector search — all docs or scoped to one</div>
      </div>

      {/* Document scope selector */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ fontSize: 10, color: "#52525b", marginBottom: 8, letterSpacing: "1.5px" }}>SEARCH SCOPE</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          <button onClick={() => setSelectedDoc("all")} style={{
            padding: "5px 12px", borderRadius: 6, border: "none", cursor: "pointer", fontSize: 11,
            fontFamily: "'DM Mono', monospace", letterSpacing: "0.5px",
            background: selectedDoc === "all" ? "#7c3aed" : "#1a1a2e",
            color: selectedDoc === "all" ? "#fff" : "#52525b",
            border: selectedDoc === "all" ? "1px solid #7c3aed" : "1px solid #2a2a4a",
            transition: "all 0.15s",
          }}>
            ALL DOCS
          </button>
          {docs.map((doc) => (
            <button key={doc.id} onClick={() => setSelectedDoc(String(doc.id))} style={{
              padding: "5px 12px", borderRadius: 6, cursor: "pointer", fontSize: 11,
              fontFamily: "'DM Mono', monospace", letterSpacing: "0.5px", maxWidth: 180,
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              background: selectedDoc === String(doc.id) ? "#1a0d3a" : "#111118",
              color: selectedDoc === String(doc.id) ? "#a78bfa" : "#3f3f5a",
              border: selectedDoc === String(doc.id) ? "1px solid #7c3aed" : "1px solid #1e1e2e",
              transition: "all 0.15s",
            }}>
              {DOC_ICONS[doc.document_type] || "📄"} {doc.title}
            </button>
          ))}
        </div>
      </div>

      {/* Search bar */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        <div style={{ flex: 1, position: "relative" }}>
          <input value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={selectedDoc === "all" ? "Ask anything across all documents..." : `Search within "${selectedDocName}"...`}
            onKeyDown={(e) => e.key === "Enter" && doSearch()}
            style={{
              width: "100%", background: "#111118",
              border: selectedDoc !== "all" ? "1px solid #3a1a6a" : "1px solid #2a2a4a",
              color: "#e2e8f0", padding: "11px 16px", borderRadius: 8,
              fontSize: 13, fontFamily: "'DM Mono', monospace", outline: "none",
              boxSizing: "border-box",
            }} />
          {selectedDoc !== "all" && (
            <div style={{
              position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)",
              fontSize: 10, color: "#a78bfa", background: "#1a0d3a",
              padding: "2px 8px", borderRadius: 4, letterSpacing: "0.5px", pointerEvents: "none",
            }}>
              SCOPED
            </div>
          )}
        </div>
        <button onClick={doSearch} disabled={loading} style={{
          background: "#7c3aed", border: "none", color: "#fff", padding: "11px 20px",
          borderRadius: 8, cursor: "pointer", fontSize: 12, fontFamily: "'DM Mono', monospace",
          letterSpacing: "1px", whiteSpace: "nowrap",
        }}>
          {loading ? "..." : "SEARCH →"}
        </button>
      </div>

      {results && (
        <div>
          <div style={{ fontSize: 11, color: "#3f3f5a", marginBottom: 16, letterSpacing: "1px", display: "flex", gap: 12, alignItems: "center" }}>
            <span>{results.results?.length || 0} RESULTS FOR: "{results.query}"</span>
            {results.document_id && (
              <span style={{
                background: "#1a0d3a", border: "1px solid #3a1a6a", color: "#a78bfa",
                padding: "2px 8px", borderRadius: 4, fontSize: 10, letterSpacing: "0.5px",
              }}>
                {selectedDocName}
              </span>
            )}
          </div>

          {(!results.results || results.results.length === 0) ? (
            <div style={{ color: "#3f3f5a", fontSize: 12, textAlign: "center", padding: "40px 0", border: "1px dashed #1a1a2a", borderRadius: 8 }}>
              No results. Make sure the document is indexed first.
            </div>
          ) : (
            results.results.map((r, i) => (
              <div key={i} style={{
                background: "#111118", border: "1px solid #1e1e2e", borderRadius: 10,
                padding: "16px 20px", marginBottom: 8,
                borderLeft: `3px solid ${scoreColor(r.score)}`,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                  <div style={{ fontSize: 10, color: "#52525b", letterSpacing: "1px" }}>
                    DOC #{r.document_id} · RANK {i + 1}
                  </div>
                  <div style={{ fontSize: 11, color: scoreColor(r.score), fontFamily: "'DM Mono', monospace" }}>
                    score: {r.score.toFixed(2)}
                  </div>
                </div>
                <div style={{ fontSize: 13, color: "#94a3b8", lineHeight: 1.7 }}>{r.text}</div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// --- Roles ---
function RolesView({ token, push }) {
  const [userId, setUserId] = useState("");
  const [roleData, setRoleData] = useState(null);
  const [newRole, setNewRole] = useState("Analyst");
  const [loading, setLoading] = useState(false);

  const fetchRole = async () => {
    if (!userId) return;
    setLoading(true);
    const r = await apiFetch(`/roles/users/${userId}/roles`, {}, token);
    const d = await r.json();
    if (r.ok) {
      const rp = await apiFetch(`/roles/users/${userId}/permissions`, {}, token);
      const dp = await rp.json();
      setRoleData({ ...d, permissions: dp.permissions || [] });
    } else push(d.detail || "User not found", "error");
    setLoading(false);
  };

  const assignRole = async () => {
    if (!userId) return;
    setLoading(true);
    const r = await apiFetch("/roles/users/assign_role", {
      method: "POST", body: JSON.stringify({ user_id: parseInt(userId), role: newRole }),
    }, token);
    const d = await r.json();
    push(d.message || d.detail, r.ok ? "success" : "error");
    if (r.ok) fetchRole();
    setLoading(false);
  };

  return (
    <div>
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 20, fontFamily: "'Syne', sans-serif", fontWeight: 700, color: "#e2e8f0", marginBottom: 4 }}>Role Management</h1>
        <div style={{ fontSize: 12, color: "#3f3f5a" }}>Admin — assign roles and view permissions</div>
      </div>

      <div style={{ maxWidth: 480 }}>
        <div style={{ background: "#111118", border: "1px solid #1e1e2e", borderRadius: 12, padding: 24, marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: "#52525b", marginBottom: 10, letterSpacing: "1.5px" }}>LOOKUP USER BY ID</div>
          <div style={{ display: "flex", gap: 8 }}>
            <input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="User ID (e.g. 3)"
              style={{
                flex: 1, background: "#0d0d15", border: "1px solid #1e1e2e", color: "#e2e8f0",
                padding: "9px 12px", borderRadius: 6, fontSize: 13, fontFamily: "'DM Mono', monospace", outline: "none",
              }} />
            <button onClick={fetchRole} disabled={loading} style={{
              background: "#1a1a2e", border: "1px solid #2a2a4a", color: "#a78bfa",
              padding: "9px 16px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontFamily: "'DM Mono', monospace",
            }}>
              {loading ? "..." : "FETCH"}
            </button>
          </div>
        </div>

        {roleData && (
          <div style={{ background: "#111118", border: "1px solid #1e1e2e", borderRadius: 12, padding: 24, marginBottom: 16 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <div>
                <div style={{ fontSize: 11, color: "#52525b", letterSpacing: "1.5px", marginBottom: 4 }}>USER #{roleData.user_id}</div>
                <div style={{
                  display: "inline-block", fontSize: 11, padding: "3px 10px", borderRadius: 4,
                  background: ROLE_COLORS[roleData.role]?.bg || "#1a1a2a",
                  color: ROLE_COLORS[roleData.role]?.text || "#a0a0c0",
                  letterSpacing: "1px",
                }}>{roleData.role}</div>
              </div>
            </div>
            <div style={{ fontSize: 11, color: "#3f3f5a", marginBottom: 8, letterSpacing: "1px" }}>PERMISSIONS</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
              {roleData.permissions.map((p) => (
                <span key={p} style={{
                  background: "#0d1a0d", border: "1px solid #1a3a1a", color: "#4ade80",
                  fontSize: 11, padding: "3px 10px", borderRadius: 4, letterSpacing: "0.5px",
                }}>{p}</span>
              ))}
            </div>
          </div>
        )}

        <div style={{ background: "#111118", border: "1px solid #1e1e2e", borderRadius: 12, padding: 24 }}>
          <div style={{ fontSize: 11, color: "#52525b", marginBottom: 10, letterSpacing: "1.5px" }}>ASSIGN ROLE</div>
          <div style={{ display: "flex", gap: 8 }}>
            <select value={newRole} onChange={(e) => setNewRole(e.target.value)}
              style={{
                flex: 1, background: "#0d0d15", border: "1px solid #1e1e2e", color: "#e2e8f0",
                padding: "9px 12px", borderRadius: 6, fontSize: 13, fontFamily: "'DM Mono', monospace", outline: "none",
              }}>
              {["Admin", "Analyst", "Auditor", "Client"].map((r) => <option key={r}>{r}</option>)}
            </select>
            <button onClick={assignRole} disabled={loading || !userId} style={{
              background: "#7c3aed", border: "none", color: "#fff",
              padding: "9px 16px", borderRadius: 6, cursor: "pointer", fontSize: 12, fontFamily: "'DM Mono', monospace",
              opacity: !userId ? 0.4 : 1,
            }}>
              {loading ? "..." : "ASSIGN"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- Root App ---
export default function App() {
  const { token, user, login, logout } = useAuth();
  const { toasts, push } = useToast();
  const [active, setActive] = useState("documents");

  if (!token || !user) return <AuthScreen onLogin={login} />;

  const views = {
    documents: <DocumentsView token={token} user={user} push={push} />,
    upload: <UploadView token={token} push={push} />,
    search: <RAGSearchView token={token} push={push} />,
    roles: <RolesView token={token} push={push} />,
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "#09090b", fontFamily: "'DM Mono', monospace" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; } ::-webkit-scrollbar-track { background: #09090b; } ::-webkit-scrollbar-thumb { background: #2a2a4a; border-radius: 2px; }
        @keyframes slideIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        select option { background: #111118; }
      `}</style>

      <Sidebar active={active} setActive={setActive} user={user} onLogout={logout} />

      <main style={{ flex: 1, padding: "40px 48px", overflowY: "auto" }}>
        {views[active] || views.documents}
      </main>

      <Toast toasts={toasts} />
    </div>
  );
}
