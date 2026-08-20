"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Resource = "customers" | "addresses" | "sessions";
type Item = Record<string, unknown>;
const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://karobarone-backend.onrender.com";
const resources = [
  { key: "customers" as Resource, label: "Customers", singular: "Customer", icon: "C" },
  { key: "addresses" as Resource, label: "Addresses", singular: "Address", icon: "A" },
  { key: "sessions" as Resource, label: "Sessions", singular: "Session", icon: "S" },
];
const idOf = (item: Item) => String(item.customer_id ?? item.address_id ?? item.session_id ?? item.id ?? "");
const statusOf = (item: Item) => ["false", "inactive"].includes(String(item.status ?? item.is_active ?? "active").toLowerCase()) ? "Inactive" : "Active";
const nameOf = (item: Item, resource: Resource) => resource === "customers" ? String(item.name ?? (`${item.first_name ?? ""} ${item.last_name ?? ""}`.trim() || "Unnamed customer")) : resource === "addresses" ? String(item.address_line ?? item.address ?? item.city ?? "Customer address") : String(item.name ?? item.session_name ?? item.device ?? "Customer session");

export default function Home() {
  const [active, setActive] = useState<Resource>("customers");
  const [overviewOn, setOverviewOn] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [indexOn, setIndexOn] = useState<Record<Resource, boolean>>({ customers: true, addresses: true, sessions: true });
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All status");
  const [modal, setModal] = useState<"create" | "edit" | null>(null);
  const [selected, setSelected] = useState<Item | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const current = resources.find((resource) => resource.key === active)!;
  const filtered = useMemo(() => items.filter((item) => JSON.stringify(item).toLowerCase().includes(query.toLowerCase()) && (status === "All status" || statusOf(item) === status)), [items, query, status]);

  async function load(resource = active) {
    setLoading(true); setNotice("");
    try { const response = await fetch(`${API_URL}/api/v1/${resource}/`, { cache: "no-store" }); if (!response.ok) throw new Error(`Request failed (${response.status})`); const data = await response.json(); setItems(Array.isArray(data) ? data : data.results ?? data.data ?? []); }
    catch (error) { setItems([]); setNotice(error instanceof Error ? error.message : "Could not connect to the API"); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, [active]);
  function selectResource(resource: Resource) { setActive(resource); setQuery(""); setStatus("All status"); }
  function openCreate() { setSelected(null); setForm(active === "customers" ? { name: "", email: "", phone: "" } : active === "addresses" ? { customer_id: "", address_line: "", city: "", state: "", pincode: "" } : { customer_id: "", device: "", ip_address: "" }); setModal("create"); }
  function openEdit(item: Item) { setSelected(item); const fields = active === "customers" ? ["name", "email", "phone"] : active === "addresses" ? ["customer_id", "address_line", "city", "state", "pincode"] : ["customer_id", "device", "ip_address"]; setForm(Object.fromEntries(fields.map((key) => [key, String(item[key] ?? "")] ))); setModal("edit"); }
  async function submit(event: FormEvent) { event.preventDefault(); const id = selected ? `/${idOf(selected)}` : ""; const response = await fetch(`${API_URL}/api/v1/${active}${id}/`, { method: modal === "edit" ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) }); if (!response.ok) { setNotice(`Could not save ${current.singular.toLowerCase()}`); return; } setModal(null); setNotice(`${current.singular} saved successfully`); void load(); }
  async function remove(item: Item) { if (!window.confirm(`Delete this ${current.singular.toLowerCase()}?`)) return; const response = await fetch(`${API_URL}/api/v1/${active}/${idOf(item)}/`, { method: "DELETE" }); if (!response.ok) { setNotice("Delete request failed"); return; } setNotice(`${current.singular} deleted`); void load(); }

  return <main className="app-shell">
    <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
      <div className="brand"><span className="brand-mark">K</span><span>karobar<span className="brand-dot">.</span></span></div>
      <div className="brand-intro"><span className="brand-intro-dot" /> Client data portal</div>
      <p className="nav-label">Main menu</p>
      <button className={`nav-item ${overviewOn ? "active" : ""}`} onClick={() => setOverviewOn((value) => !value)}><span>▦</span> Overview <b>{overviewOn ? "On" : "Off"}</b></button>
      <p className="nav-label">Manage records</p>
      {resources.map((resource) => <div className={`resource-nav ${active === resource.key ? "selected" : ""}`} key={resource.key}><button className="nav-item" onClick={() => selectResource(resource.key)}><span className="nav-icon">{resource.icon}</span>{resource.label}</button><button className={`index-switch ${indexOn[resource.key] ? "on" : ""}`} onClick={() => setIndexOn((value) => ({ ...value, [resource.key]: !value[resource.key] }))} aria-label={`Toggle ${resource.label} index`}><i /></button></div>)}
      <div className="sidebar-bottom"><div className="api-pill"><i /> API connected<small>{new URL(API_URL).hostname}</small></div><div className="sidebar-foot">Karobar operations<br /><span>v1.0 workspace</span></div></div>
    </aside>
    <section className="content">
      <header className={`topbar ${sidebarOpen ? "sidebar-visible" : "sidebar-hidden"}`}><button type="button" className="menu-button" onClick={() => setSidebarOpen((value) => !value)} aria-expanded={sidebarOpen} aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"} title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}><span className="menu-lines" aria-hidden="true"><i /><i /><i /></span></button><button type="button" className="dashboard-button" onClick={() => { selectResource("customers"); setOverviewOn(true); }}><span className="crumb-home">⌂</span> Dashboard</button><div className="top-actions"><span className="secure-label"><i /> Secure workspace</span><button type="button" className="icon-button" aria-label="Notifications">♢<em /></button></div></header>
      <div className="page-body">
        <div className="hero" onClick={() => { selectResource("customers"); setOverviewOn(true); }} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { selectResource("customers"); setOverviewOn(true); } }}><div className="hero-copy"><p className="eyebrow">KAROBAR <span>•</span> CLIENT DATA PORTAL</p><h1>Everything your business<br /><em>needs to move forward.</em></h1><p className="subhead">Manage customer relationships, addresses and active sessions in one calm, connected workspace.</p><div className="hero-meta"><span><i /> API connected</span><span>Open dashboard</span></div></div><div className="hero-art"><div className="hero-orbit orbit-one" /><div className="hero-orbit orbit-two" /><div className="hero-panel"><span>ACTIVE VIEW</span><strong>{current.label}</strong><small>{loading ? "Syncing records..." : `${items.length} records available`}</small><div className="hero-bars"><i /><i /><i /><i /><i /></div></div></div></div>
        <div className="section-head"><div><p className="eyebrow">WORKSPACE OVERVIEW</p><h2>{current.label} at a glance</h2></div><div className="overview-toggle"><span>Overview</span><button className={`switch ${overviewOn ? "on" : ""}`} onClick={() => setOverviewOn((value) => !value)} aria-label="Toggle overview"><i /></button><b>{overviewOn ? "On" : "Off"}</b></div></div>
        {overviewOn && <div className="stats"><div><span className="stat-icon blue">↗</span><small>Total {current.label}</small><strong>{loading ? "—" : items.length}</strong><p><b>Live</b> from API</p></div><div><span className="stat-icon green">✓</span><small>Active records</small><strong>{loading ? "—" : items.filter((item) => statusOf(item) === "Active").length}</strong><p>Available now</p></div><div><span className="stat-icon orange">◷</span><small>Last synced</small><strong className="sync-value">Just now</strong><p>Automatic refresh</p></div></div>}
        {indexOn[active] ? <div className="table-card"><div className="table-toolbar"><div><h2>{current.label} directory</h2><p>All records connected to your workspace</p></div><div className="toolbar-actions"><div className="search"><span>⌕</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${current.label.toLowerCase()}...`} /></div><select value={status} onChange={(event) => setStatus(event.target.value)}><option>All status</option><option>Active</option><option>Inactive</option></select><button className="refresh" onClick={() => void load()}>↻ <span>Refresh</span></button><button className="primary-button compact" onClick={openCreate}>+ Add {current.singular}</button></div></div>{notice && <div className="notice">{notice}<button onClick={() => setNotice("")}>×</button></div>}<div className="table-wrap"><table><thead><tr><th>{current.singular} ID</th><th>Name / details</th><th>Contact / reference</th><th>Status</th><th>Actions</th></tr></thead><tbody>{loading ? <tr><td colSpan={5} className="empty">Loading records...</td></tr> : filtered.length === 0 ? <tr><td colSpan={5} className="empty"><span>○</span><strong>No {current.label.toLowerCase()} found</strong><small>{notice ? "Check your API URL and connection." : "Try changing your search or add a new record."}</small></td></tr> : filtered.map((item) => <tr key={idOf(item)}><td><code>#{idOf(item).slice(0, 10) || "—"}</code></td><td><strong>{nameOf(item, active)}</strong><small>{String(item.email ?? item.address_line ?? item.ip_address ?? "No additional details")}</small></td><td>{String(item.phone ?? item.customer_id ?? item.city ?? "—")}</td><td><span className={`status ${statusOf(item).toLowerCase()}`}><i />{statusOf(item)}</span></td><td><button className="action edit" onClick={() => openEdit(item)}>Edit details</button><button className="action delete" onClick={() => void remove(item)}>Delete</button></td></tr>)}</tbody></table></div><div className="table-footer"><span>Showing {filtered.length} of {items.length} records</span><span>Connected to <b>{new URL(API_URL).hostname}</b></span></div></div> : <div className="index-off"><span>◎</span><strong>{current.label} index is off</strong><small>Turn the index on from the left menu to view and edit records.</small><button onClick={() => setIndexOn((value) => ({ ...value, [active]: true }))}>Turn index on</button></div>}
      </div>
    </section>
    {modal && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setModal(null)}><form className="modal" onSubmit={submit}><div className="modal-head"><div><p className="eyebrow">{modal === "edit" ? "EDIT RECORD" : "NEW RECORD"}</p><h2>{modal === "edit" ? `Edit ${current.singular}` : `Add ${current.singular}`}</h2></div><button type="button" onClick={() => setModal(null)}>×</button></div><div className="form-grid">{Object.keys(form).map((key) => <label key={key}>{key.replaceAll("_", " ")}<input required={key !== "state"} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} placeholder={`Enter ${key.replaceAll("_", " ")}`} /></label>)}</div><div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button" type="submit">{modal === "edit" ? "Save changes" : `Create ${current.singular}`}</button></div></form></div>}
  </main>;
}