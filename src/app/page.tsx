"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { signOut } from "./auth/actions";
import {
  Activity, CalendarDays, CheckCircle2, ChevronDown, CircleHelp,
  Clapperboard, Clock3, CloudUpload, Facebook, FolderOpen, Gauge,
  Instagram, LayoutDashboard, Link2, ListVideo, MoreHorizontal, Music2,
  Plus, Settings2, ShieldCheck, Video, Youtube, Trash2, Pencil, Users, ArrowLeft
} from "lucide-react";

const platforms = [
  { name: "YouTube", icon: Youtube, tone: "youtube" },
  { name: "TikTok", icon: Music2, tone: "tiktok" },
  { name: "Instagram", icon: Instagram, tone: "instagram" },
  { name: "Facebook", icon: Facebook, tone: "facebook" },
];

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [userEmail, setUserEmail] = useState("Loading...");
  const [stats, setStats] = useState({ videos: 0, scheduled: 0, published: 0, accounts: 0 });
  const [accountCounts, setAccountCounts] = useState<Record<string, number>>({});
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState("");
  const [groups, setGroups] = useState<Array<{id:string;name:string;created_at:string}>>([]);
  const [socialAccounts, setSocialAccounts] = useState<Array<{id:string;platform:string;display_name:string;platform_username:string|null;status:string;account_group_id:string|null}>>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupsLoading, setGroupsLoading] = useState(false);
  const [groupBusy, setGroupBusy] = useState(false);
  const [groupError, setGroupError] = useState("");

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    let mounted = true;

    async function loadDashboard() {
      setDataLoading(true);
      setGroupsLoading(true);
      setDataError("");

      const [userResult, videosResult, queuedResult, publishedResult, accountsResult, groupsResult] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("videos").select("id", { count: "exact", head: true }),
        supabase.from("video_destinations").select("id", { count: "exact", head: true }).in("status", ["queued", "processing"]),
        supabase.from("video_destinations").select("id", { count: "exact", head: true }).eq("status", "published"),
        supabase.from("social_accounts").select("id,platform,display_name,platform_username,status,account_group_id"),
        supabase.from("account_groups").select("id,name,created_at").order("created_at", { ascending: true }),
      ]);

      if (!mounted) return;

      setUserEmail(userResult.data.user?.email || "Account");

      const queryError = videosResult.error || queuedResult.error || publishedResult.error || accountsResult.error;
      if (groupsResult.error) {
        setGroupError(groupsResult.error.message);
      } else {
        setGroupError("");
        setGroups(groupsResult.data || []);
      }

      if (queryError) {
        setDataError("Sebagian data dashboard belum bisa dimuat. Periksa tabel dan izin RLS.");
      } else {
        const rows = accountsResult.data || [];
        const connectedRows = rows.filter((row) => row.status === "connected");
        const byPlatform: Record<string, number> = {};
        for (const platform of ["youtube", "tiktok", "instagram", "facebook"]) {
          byPlatform[platform] = connectedRows.filter((row) => row.platform === platform).length;
        }
        setStats({
          videos: videosResult.count || 0,
          scheduled: queuedResult.count || 0,
          published: publishedResult.count || 0,
          accounts: connectedRows.length,
        });
        setAccountCounts(byPlatform);
        setSocialAccounts(rows);
      }
      setDataLoading(false);
      setGroupsLoading(false);
    }

    loadDashboard();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email || "Account");
      if (session?.user) loadDashboard();
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);
  async function createGroup() {
    const name = window.prompt("Nama account group (contoh: Account A):")?.trim();
    if (!name) return;
    setGroupBusy(true); setGroupError("");
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) { setGroupError("Sesi login tidak ditemukan."); setGroupBusy(false); return; }
    const { data, error } = await supabase.from("account_groups").insert({ user_id: userData.user.id, name }).select("id,name,created_at").single();
    if (error) setGroupError(error.message); else setGroups((current) => [...current, data]);
    setGroupBusy(false);
  }

  async function renameGroup(group: {id:string;name:string}) {
    const name = window.prompt("Ubah nama account group:", group.name)?.trim();
    if (!name || name === group.name) return;
    setGroupBusy(true); setGroupError("");
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { data, error } = await supabase.from("account_groups").update({ name }).eq("id", group.id).select("id,name,created_at").single();
    if (error) setGroupError(error.message); else setGroups((current) => current.map((item) => item.id === group.id ? data : item));
    setGroupBusy(false);
  }

  async function deleteGroup(group: {id:string;name:string}) {
    if (!window.confirm(`Hapus group "${group.name}"? Akun sosial di dalamnya tidak ikut terhapus.`)) return;
    setGroupBusy(true); setGroupError("");
    const supabase = createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
    const { error } = await supabase.from("account_groups").delete().eq("id", group.id);
    if (error) setGroupError(error.message); else setGroups((current) => current.filter((item) => item.id !== group.id));
    setGroupBusy(false);
  }

  const nav = [
    ["Overview", LayoutDashboard], ["Video library", FolderOpen],
    ["Publish queue", ListVideo], ["Calendar", CalendarDays],
    ["Social accounts", Link2], ["Account groups", Plus],
  ] as const;

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-icon"><Clapperboard size={20}/></div><div><b>vid.project</b><small>SHORT VIDEO STUDIO</small></div></div>
        <div className="workspace"><div className="workspace-avatar">VP</div><div><b>My workspace</b><small>Personal workspace</small></div><ChevronDown size={15}/></div>
        <p className="nav-caption">WORKSPACE</p>
        <nav>{nav.map(([label, Icon]) => <button key={label} className={active === label ? "nav-link active" : "nav-link"} onClick={() => setActive(label)}><Icon size={17}/>{label}{label === "Publish queue" && <span className="nav-badge">0</span>}</button>)}</nav>
        <p className="nav-caption channel-caption">ACCOUNT GROUPS</p>
        <div className="group-hint">Create groups such as Account A and Account B. Each group can contain its own YouTube, TikTok, Facebook, and Instagram accounts.</div>
        <button className="channel-link" onClick={() => setActive("Account groups")}><i className="dot ai"/>Manage account groups</button>
        <div className="sidebar-bottom"><button className="nav-link"><Settings2 size={17}/>Settings</button><div className="user-mini"><div className="user-avatar">{userEmail.charAt(0).toUpperCase()}</div><div><b>{userEmail}</b><small>Signed in account</small></div><MoreHorizontal size={17}/></div></div>
      </aside>

      <section className="main">
        <header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-right"><span className="preview-state"><i/>Setup preview</span><button aria-label="Help" className="icon-btn"><CircleHelp size={18}/></button><form action={signOut}><button type="submit" className="outline-btn">Sign out</button></form><div className="user-avatar" title={userEmail}>{userEmail.charAt(0).toUpperCase()}</div></div></header>
        <div className="content">
          <div className="welcome"><div><p className="eyebrow">YOUR PUBLISHING WORKSPACE</p><h1>{active === "Overview" ? "Your content command center" : active}</h1><p className="subheading">Manage videos and publish to the social accounts in each account group.</p></div><button className="primary-btn" onClick={() => setActive("Video library")}><Plus size={17}/>Add video</button></div>

          {active === "Account groups" && <section className="panel" style={{marginBottom:16}}>
            <div className="panel-heading"><div><h2>Account groups</h2><p>Buat grup terpisah untuk mengelola akun sosial yang berbeda.</p></div><button className="primary-btn" onClick={createGroup} disabled={groupBusy}><Plus size={16}/>Create group</button></div>
            {groupsLoading ? <p className="subheading">Loading groups...</p> : groups.length === 0 ? <div style={{padding:"28px 10px",textAlign:"center"}}><Users size={28} style={{color:"#8b7de5",marginBottom:8}}/><b style={{display:"block",fontSize:12}}>Belum ada account group</b><p className="subheading" style={{marginTop:6}}>Buat Account A, Account B, dan seterusnya.</p></div> : groups.map((group) => { const count = socialAccounts.filter((account) => account.account_group_id === group.id).length; return <div key={group.id} className="platform-row"><div className="platform-icon"><FolderOpen size={18}/></div><div className="platform-name"><b>{group.name}</b><small>{count} social account{count === 1 ? "" : "s"} · Dibuat {new Date(group.created_at).toLocaleDateString("id-ID")}</small></div><button className="primary-btn" onClick={() => setSelectedGroupId(group.id)}>Open group →</button><button className="outline-btn" onClick={() => renameGroup(group)} disabled={groupBusy}><Pencil size={13}/> Rename</button><button className="outline-btn" onClick={() => deleteGroup(group)} disabled={groupBusy} aria-label={`Delete ${group.name}`}><Trash2 size={13}/></button></div>; })}
            {selectedGroupId && (() => {
              const selectedGroup = groups.find((group) => group.id === selectedGroupId);
              if (!selectedGroup) return null;
              const linkedAccounts = socialAccounts.filter((account) => account.account_group_id === selectedGroup.id);
              return <section className="panel" style={{marginTop:18}}>
                <div className="panel-heading"><div><button className="link-btn" onClick={() => setSelectedGroupId(null)}><ArrowLeft size={14}/> Back to groups</button><h2 style={{marginTop:10}}>{selectedGroup.name}</h2><p>Kelola akun media sosial yang menjadi anggota grup ini.</p></div><button className="outline-btn" onClick={() => renameGroup(selectedGroup)} disabled={groupBusy}><Pencil size={13}/> Rename group</button></div>
                <div className="stats" style={{gridTemplateColumns:"repeat(4,minmax(0,1fr))",marginBottom:16}}>
                  {platforms.map(({name,icon:Icon}) => <article className="stat" key={name}><div><span>{name}</span><Icon size={17}/></div><strong>{linkedAccounts.filter((account) => account.platform === name.toLowerCase()).length}</strong><small>Accounts in this group</small></article>)}
                </div>
                {linkedAccounts.length === 0 ? <div style={{padding:"26px 10px",textAlign:"center"}}><Users size={28} style={{color:"#8b7de5",marginBottom:8}}/><b style={{display:"block",fontSize:12}}>Belum ada akun di grup ini</b><p className="subheading" style={{marginTop:6}}>Akun yang sudah terhubung akan muncul di sini setelah ditambahkan ke grup ini.</p><p className="subheading" style={{marginTop:4}}>Integrasi OAuth untuk menghubungkan akun akan dibuat pada tahap berikutnya.</p></div> : linkedAccounts.map((account) => { const platform = platforms.find((item) => item.name.toLowerCase() === account.platform); const Icon = platform?.icon || Link2; return <div className="platform-row" key={account.id}><div className="platform-icon"><Icon size={18}/></div><div className="platform-name"><b>{account.display_name}</b><small>{account.platform_username || platform?.name || account.platform}</small></div><span className="disconnected">{account.status}</span></div>; })}
              </section>;
            })()}
            {groupError && <p role="alert" style={{color:"#b42318",fontSize:11,marginTop:12}}>{groupError}</p>}
          </section>}
          <div className="stats">
            <article className="stat"><div><span>Total videos</span><Video size={18}/></div><strong>{dataLoading ? "…" : stats.videos}</strong><small>Videos in your library</small></article>
            <article className="stat"><div><span>Scheduled</span><Clock3 size={18}/></div><strong>{dataLoading ? "…" : stats.scheduled}</strong><small>Waiting in publish queue</small></article>
            <article className="stat"><div><span>Published</span><CheckCircle2 size={18}/></div><strong>{dataLoading ? "…" : stats.published}</strong><small>Successfully published</small></article>
            <article className="stat"><div><span>Connected accounts</span><Gauge size={18}/></div><strong>{dataLoading ? "…" : stats.accounts} <em>/ ∞</em></strong><small>Dynamic multi-account support</small></article>
          </div>

          <div className="columns">
            <section className="panel"><div className="panel-heading"><div><h2>Social accounts</h2><p>Connect YouTube, TikTok, Facebook, and Instagram accounts to your groups.</p></div><button className="link-btn" onClick={() => setActive("Social accounts")}>Manage accounts →</button></div>
              {platforms.map(({name, icon: Icon, tone}) => <div className="platform-row" key={name}><div className={"platform-icon "+tone}><Icon size={19}/></div><div className="platform-name"><b>{name}</b><small>{dataLoading ? "Loading…" : `${accountCounts[name.toLowerCase()] || 0} accounts connected`}</small></div><span className="disconnected">{(accountCounts[name.toLowerCase()] || 0) > 0 ? "Connected" : "Not connected"}</span><button className="outline-btn" onClick={() => setActive("Social accounts")}>Connect</button></div>)}
            </section>
            <section className="panel"><div className="panel-heading"><div><h2>Quick actions</h2><p>Shortcuts for your workflow.</p></div><Activity size={18}/></div>
              <button className="quick" onClick={() => setActive("Video library")}><CloudUpload size={19}/><span><b>Upload a video</b><small>Add a finished video to your library</small></span><strong>→</strong></button>
              <button className="quick" onClick={() => setActive("Social accounts")}><Link2 size={19}/><span><b>Connect an account</b><small>Link a social publishing account</small></span><strong>→</strong></button>
              <button className="quick" onClick={() => setActive("Calendar")}><CalendarDays size={19}/><span><b>Plan your schedule</b><small>Organize upcoming posts</small></span><strong>→</strong></button>
            </section>
          </div>

          <section className="panel getting-started"><div className="panel-heading"><div><h2>Getting started</h2><p>Your workspace setup checklist.</p></div><span className="setup-label">INITIAL SETUP</span></div>
            <div className="setup-row"><CheckCircle2 size={18}/><span><b>Project workspace created</b><small>Dashboard foundation is ready.</small></span><em>Done</em></div>
            <div className="setup-row"><Link2 size={18}/><span><b>Connect your first social account</b><small>OAuth integrations will be configured next.</small></span><em>Pending</em></div>
            <div className="setup-row"><CloudUpload size={18}/><span><b>Configure video storage</b><small>Supabase Storage setup is the next milestone.</small></span><em>Pending</em></div>
          </section>
          {dataError && <p role="alert" style={{ color: "#b42318", fontSize: 11, margin: "0 0 12px" }}>{dataError}</p>}
          <footer><ShieldCheck size={15}/> Live data from Supabase. <span>•</span> Multi-account ready.</footer>
        </div>
      </section>
    </main>
  );
}
