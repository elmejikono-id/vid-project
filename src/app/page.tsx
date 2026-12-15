"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { signOut } from "./auth/actions";
import {
  Activity, CalendarDays, CheckCircle2, ChevronDown, CircleHelp,
  Clapperboard, Clock3, CloudUpload, Facebook, FolderOpen, Gauge,
  Instagram, LayoutDashboard, Link2, ListVideo, MoreHorizontal, Music2,
  Plus, Settings2, ShieldCheck, Video, Youtube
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

  useEffect(() => {
    const supabase = createBrowserClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    let mounted = true;

    async function loadDashboard() {
      setDataLoading(true);
      setDataError("");

      const [userResult, videosResult, queuedResult, publishedResult, accountsResult] = await Promise.all([
        supabase.auth.getUser(),
        supabase.from("videos").select("id", { count: "exact", head: true }),
        supabase.from("video_destinations").select("id", { count: "exact", head: true }).in("status", ["queued", "processing"]),
        supabase.from("video_destinations").select("id", { count: "exact", head: true }).eq("status", "published"),
        supabase.from("social_accounts").select("platform,status"),
      ]);

      if (!mounted) return;

      setUserEmail(userResult.data.user?.email || "Account");

      const queryError = videosResult.error || queuedResult.error || publishedResult.error || accountsResult.error;
      if (queryError) {
        setDataError("Data Supabase belum bisa dimuat. Periksa tabel dan izin RLS.");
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
      }
      setDataLoading(false);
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
  const [channel, setChannel] = useState("All content");
  const nav = [
    ["Overview", LayoutDashboard], ["Video library", FolderOpen],
    ["Publish queue", ListVideo], ["Calendar", CalendarDays],
    ["Social accounts", Link2],
  ] as const;

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-icon"><Clapperboard size={20}/></div><div><b>vid.project</b><small>SHORT VIDEO STUDIO</small></div></div>
        <div className="workspace"><div className="workspace-avatar">VP</div><div><b>My workspace</b><small>Personal workspace</small></div><ChevronDown size={15}/></div>
        <p className="nav-caption">WORKSPACE</p>
        <nav>{nav.map(([label, Icon]) => <button key={label} className={active === label ? "nav-link active" : "nav-link"} onClick={() => setActive(label)}><Icon size={17}/>{label}{label === "Publish queue" && <span className="nav-badge">0</span>}</button>)}</nav>
        <p className="nav-caption channel-caption">CONTENT CHANNELS</p>
        <button className={channel === "VIDEO AI" ? "channel-link selected" : "channel-link"} onClick={() => setChannel(channel === "VIDEO AI" ? "All content" : "VIDEO AI")}><i className="dot ai"/>VIDEO AI</button>
        <button className={channel === "VIDEO CLIPPERS" ? "channel-link selected" : "channel-link"} onClick={() => setChannel(channel === "VIDEO CLIPPERS" ? "All content" : "VIDEO CLIPPERS")}><i className="dot clips"/>VIDEO CLIPPERS</button>
        <div className="sidebar-bottom"><button className="nav-link"><Settings2 size={17}/>Settings</button><div className="user-mini"><div className="user-avatar">{userEmail.charAt(0).toUpperCase()}</div><div><b>{userEmail}</b><small>Signed in account</small></div><MoreHorizontal size={17}/></div></div>
      </aside>

      <section className="main">
        <header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{active}</b></div><div className="top-right"><span className="preview-state"><i/>Setup preview</span><button aria-label="Help" className="icon-btn"><CircleHelp size={18}/></button><form action={signOut}><button type="submit" className="outline-btn">Sign out</button></form><div className="user-avatar" title={userEmail}>{userEmail.charAt(0).toUpperCase()}</div></div></header>
        <div className="content">
          <div className="welcome"><div><p className="eyebrow">YOUR PUBLISHING WORKSPACE</p><h1>{active === "Overview" ? "Your content command center" : active}</h1><p className="subheading">Manage short-form content across every channel, all in one place.</p></div><button className="primary-btn" onClick={() => setActive("Video library")}><Plus size={17}/>Add video</button></div>

          <div className="stats">
            <article className="stat"><div><span>Total videos</span><Video size={18}/></div><strong>{dataLoading ? "…" : stats.videos}</strong><small>Videos in your library</small></article>
            <article className="stat"><div><span>Scheduled</span><Clock3 size={18}/></div><strong>{dataLoading ? "…" : stats.scheduled}</strong><small>Waiting in publish queue</small></article>
            <article className="stat"><div><span>Published</span><CheckCircle2 size={18}/></div><strong>{dataLoading ? "…" : stats.published}</strong><small>Successfully published</small></article>
            <article className="stat"><div><span>Connected accounts</span><Gauge size={18}/></div><strong>{dataLoading ? "…" : stats.accounts} <em>/ ∞</em></strong><small>Dynamic multi-account support</small></article>
          </div>

          <div className="columns">
            <section className="panel"><div className="panel-heading"><div><h2>Social accounts</h2><p>Connect your publishing destinations.</p></div><button className="link-btn" onClick={() => setActive("Social accounts")}>Manage accounts →</button></div>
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
