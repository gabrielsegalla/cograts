"use client";

import {
  Activity,
  BadgeCheck,
  Bike,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock3,
  Dumbbell,
  Eye,
  FileCheck2,
  Flame,
  Footprints,
  HelpCircle,
  Home,
  Info,
  LogOut,
  Mail,
  Medal,
  Menu,
  MoreHorizontal,
  PersonStanding,
  Phone,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trophy,
  Upload,
  UserRound,
  Users,
  Volleyball,
  X,
  XCircle,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import type { PendingPayment, UserProfile } from "./profile-types";

type View = "inicio" | "ranking" | "registrar" | "perfil" | "admin";
type ParticipantMode = "competidor" | "curioso";
type ReviewState = "pending" | "approved" | "rejected";

type Athlete = {
  id: string;
  name: string;
  initials: string;
  color: string;
  points: number;
  minutes: number;
  streak: number;
  activities: number;
  sport: string;
  city: string;
};

type Review = {
  id: number;
  athlete: string;
  initials: string;
  color: string;
  sport: string;
  duration: number;
  submitted: string;
  note: string;
  state: ReviewState;
};

const athletes: Athlete[] = [
  { id: "lucas", name: "Lucas Almeida", initials: "LA", color: "#ff9f43", points: 47, minutes: 1540, streak: 12, activities: 24, sport: "Corrida", city: "São Paulo, SP" },
  { id: "camila", name: "Camila Rocha", initials: "CR", color: "#6c5ce7", points: 44, minutes: 1425, streak: 9, activities: 22, sport: "CrossFit", city: "Curitiba, PR" },
  { id: "rafael", name: "Rafael Lima", initials: "RL", color: "#00b894", points: 42, minutes: 1380, streak: 8, activities: 21, sport: "Ciclismo", city: "Belo Horizonte, MG" },
  { id: "bia", name: "Beatriz Nunes", initials: "BN", color: "#e84393", points: 39, minutes: 1290, streak: 7, activities: 20, sport: "Musculação", city: "Rio de Janeiro, RJ" },
  { id: "diego", name: "Diego Santos", initials: "DS", color: "#0984e3", points: 37, minutes: 1210, streak: 6, activities: 19, sport: "Futebol", city: "Recife, PE" },
  { id: "ana", name: "Ana Carvalho", initials: "AC", color: "#fdcb6e", points: 35, minutes: 1160, streak: 8, activities: 18, sport: "Natação", city: "Florianópolis, SC" },
  { id: "pedro", name: "Pedro Martins", initials: "PM", color: "#74b9ff", points: 32, minutes: 1060, streak: 5, activities: 17, sport: "Vôlei", city: "Brasília, DF" },
  { id: "marina", name: "Marina Costa", initials: "MC", color: "#a66cff", points: 29, minutes: 970, streak: 6, activities: 16, sport: "Musculação", city: "São Paulo, SP" },
];

const initialReviews: Review[] = [
  { id: 1, athlete: "João Freitas", initials: "JF", color: "#ff7675", sport: "Corrida", duration: 47, submitted: "Hoje, 09:42", note: "Corrida no Parque Ibirapuera", state: "pending" },
  { id: 2, athlete: "Camila Rocha", initials: "CR", color: "#6c5ce7", sport: "CrossFit", duration: 65, submitted: "Hoje, 08:16", note: "WOD + mobilidade", state: "pending" },
  { id: 3, athlete: "Pedro Martins", initials: "PM", color: "#74b9ff", sport: "Vôlei", duration: 92, submitted: "Ontem, 21:03", note: "Treino com o time", state: "pending" },
];

const activityOptions = ["Musculação", "Corrida", "Caminhada", "Ciclismo", "Natação", "CrossFit", "Futebol", "Vôlei", "Outra"];

const sportIcon = (sport: string) => {
  if (sport === "Corrida" || sport === "Caminhada") return <Footprints size={18} />;
  if (sport === "Ciclismo") return <Bike size={18} />;
  if (sport === "Futebol" || sport === "Vôlei") return <Volleyball size={18} />;
  if (sport === "Musculação" || sport === "CrossFit") return <Dumbbell size={18} />;
  return <Activity size={18} />;
};

const pointsForMinutes = (minutes: number) => {
  if (minutes < 30) return 0;
  if (minutes < 60) return 1;
  if (minutes < 90) return 2;
  return 3;
};

function Avatar({ initials, color, size = "md", photoUrl }: { initials: string; color: string; size?: "sm" | "md" | "lg" | "xl"; photoUrl?: string | null }) {
  return <span className={`avatar avatar-${size}`} style={{ "--avatar": color } as React.CSSProperties}>{photoUrl ? <img src={photoUrl} alt="" /> : initials}</span>;
}

function Logo({ onClick }: { onClick?: () => void }) {
  return (
    <button className="brand" aria-label="Ir para o início" onClick={onClick}>
      <span className="brand-mark"><img src="/cograts-logo-v2.png" alt="" /></span>
      <span className="brand-name">Cog<span>Rats</span></span>
    </button>
  );
}

function ProgressRing({ value, total, label }: { value: number; total: number; label: string }) {
  const percent = Math.min(100, Math.round((value / total) * 100));
  return (
    <div className="progress-ring" style={{ "--progress": `${percent * 3.6}deg` } as React.CSSProperties}>
      <div><strong>{value}</strong><span>{label}</span></div>
    </div>
  );
}

export function CogRatsApp({ displayName, isSignedIn, initialMode = "competidor", photoUrl = null, isAdmin = false, currentProfile, onModeChange, onLogout }: { displayName: string; isSignedIn: boolean; initialMode?: ParticipantMode; photoUrl?: string | null; isAdmin?: boolean; currentProfile: UserProfile; onModeChange?: (mode: ParticipantMode) => Promise<void>; onLogout: () => void }) {
  const [view, setView] = useState<View>("inicio");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [entryOpen, setEntryOpen] = useState(false);
  const [mode, setMode] = useState<ParticipantMode>(initialMode);
  const [toast, setToast] = useState("");
  const [reviews, setReviews] = useState(initialReviews);
  const [selectedAthlete, setSelectedAthlete] = useState<Athlete | null>(null);
  const [search, setSearch] = useState("");
  const [activityType, setActivityType] = useState("Musculação");
  const [duration, setDuration] = useState("");
  const [note, setNote] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [formError, setFormError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const visibleAthletes = useMemo(() => athletes.filter((athlete) => athlete.name.toLowerCase().includes(search.toLowerCase()) || athlete.sport.toLowerCase().includes(search.toLowerCase())), [search]);
  const newPoints = pointsForMinutes(Number(duration) || 0);

  const navigate = (next: View) => {
    if (next === "perfil") setSelectedAthlete(null);
    setView(next);
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openProfile = (athlete: Athlete) => {
    setSelectedAthlete(athlete);
    setView("perfil");
    setMobileMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const submitActivity = (event: FormEvent) => {
    event.preventDefault();
    if (!duration || Number(duration) <= 0) return setFormError("Informe a duração da atividade.");
    if (!photoName) return setFormError("Adicione uma foto para comprovar a atividade.");
    const nextReview: Review = {
      id: Date.now(),
      athlete: currentProfile.name,
      initials: initialsFromName(currentProfile.name),
      color: "#a66cff",
      sport: activityType,
      duration: Number(duration),
      submitted: "Agora",
      note: note || "Atividade registrada pelo app",
      state: "pending",
    };
    setReviews((current) => [nextReview, ...current]);
    setDuration("");
    setNote("");
    setPhotoName("");
    setPhotoPreview("");
    setFormError("");
    setToast(`Atividade enviada! ${newPoints} ${newPoints === 1 ? "ponto será analisado" : "pontos serão analisados"}.`);
    navigate("inicio");
  };

  const updateReview = (id: number, state: ReviewState) => {
    setReviews((current) => current.map((item) => item.id === id ? { ...item, state } : item));
    setToast(state === "approved" ? "Atividade aprovada e ranking atualizado." : "Atividade recusada. O atleta será notificado.");
  };

  const chooseMode = async (next: ParticipantMode) => {
    try {
      if (onModeChange && next !== mode) await onModeChange(next);
      setMode(next);
      setEntryOpen(false);
      setToast(next === "competidor" ? "Perfil competidor selecionado. Conclua o Pix para entrar no ranking." : "Modo curioso ativado: você está fora do ranking e da premiação.");
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : "Não foi possível alterar o perfil.");
    }
  };

  const navItems: { id: View; label: string; icon: React.ReactNode }[] = [
    { id: "inicio", label: "Início", icon: <Home size={19} /> },
    { id: "ranking", label: "Ranking", icon: <Trophy size={19} /> },
    { id: "registrar", label: "Registrar", icon: <Plus size={19} /> },
    { id: "perfil", label: "Meu perfil", icon: <UserRound size={19} /> },
  ];

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`}>
        <Logo onClick={() => navigate("inicio")} />
        <button className="sidebar-close" onClick={() => setMobileMenu(false)} aria-label="Fechar menu"><X /></button>
        <nav className="side-nav" aria-label="Navegação principal">
          <span className="nav-caption">COMPETIÇÃO</span>
          {navItems.map((item) => (
            <button key={item.id} onClick={() => navigate(item.id)} className={view === item.id ? "active" : ""}>
              {item.icon}<span>{item.label}</span>{item.id === "registrar" && <span className="nav-dot" />}
            </button>
          ))}
          {isAdmin && <><span className="nav-caption admin-caption">GESTÃO</span>
            <button onClick={() => navigate("admin")} className={view === "admin" ? "active" : ""}>
              <ShieldCheck size={19} /><span>Revisão admin</span><span className="nav-count">{reviews.filter((item) => item.state === "pending").length}</span>
            </button></>}
        </nav>
        <div className="sidebar-promo">
          <div className="promo-eye"><Eye size={17} /></div>
          <strong>Só quer acompanhar?</strong>
          <p>Participe sem pagar e registre sua evolução no modo curioso.</p>
          <button onClick={() => setEntryOpen(true)}>Conhecer modo</button>
        </div>
        <button className="sidebar-logout" onClick={onLogout}><LogOut size={18} /> Sair da conta</button>
        <button className="sidebar-help"><HelpCircle size={18} /> Central de ajuda</button>
      </aside>

      {mobileMenu && <button className="menu-scrim" onClick={() => setMobileMenu(false)} aria-label="Fechar menu" />}

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu-button" onClick={() => setMobileMenu(true)} aria-label="Abrir menu"><Menu /></button>
          <div className="mobile-logo"><Logo onClick={() => navigate("inicio")} /></div>
          <button className={`member-pill ${mode}`} onClick={() => setEntryOpen(true)}>
            {mode === "competidor" ? <BadgeCheck size={16} /> : <Eye size={16} />}
            <span>{mode === "competidor" ? "Competidor" : "Curioso"}</span><ChevronDown size={14} />
          </button>
          <div className="top-actions">
            <button className="icon-button" aria-label="Configurações"><Settings size={19} /></button>
            <button className="account-button" onClick={() => navigate("perfil")}>
              <Avatar initials={initialsFromName(currentProfile.name)} color="#a66cff" size="sm" photoUrl={photoUrl} />
              <span><strong>{displayName}</strong><small>{isSignedIn ? "Conta verificada" : "Demonstração"}</small></span>
              <ChevronDown size={15} />
            </button>
          </div>
        </header>

        <div className="content-wrap">
          {view === "inicio" && <HomeView displayName={displayName} mode={mode} reviews={reviews} navigate={navigate} openProfile={openProfile} openEntry={() => setEntryOpen(true)} />}
          {view === "ranking" && <RankingView athletes={visibleAthletes} search={search} setSearch={setSearch} openProfile={openProfile} />}
          {view === "registrar" && (
            <RegisterView activityType={activityType} setActivityType={setActivityType} duration={duration} setDuration={setDuration} note={note} setNote={setNote} photoName={photoName} photoPreview={photoPreview} setPhotoName={setPhotoName} setPhotoPreview={setPhotoPreview} fileRef={fileRef} formError={formError} submitActivity={submitActivity} newPoints={newPoints} />
          )}
          {view === "perfil" && <ProfileView athlete={selectedAthlete} profile={currentProfile} mode={mode} setEntryOpen={setEntryOpen} />}
          {view === "admin" && isAdmin && <AdminView reviews={reviews} updateReview={updateReview} />}
        </div>
      </main>

      <nav className="mobile-nav" aria-label="Navegação móvel">
        {navItems.map((item) => (
          <button key={item.id} onClick={() => navigate(item.id)} className={view === item.id ? "active" : ""}>
            <span className={item.id === "registrar" ? "mobile-add" : ""}>{item.icon}</span><small>{item.label}</small>
          </button>
        ))}
      </nav>

      {entryOpen && <EntryModal mode={mode} chooseMode={chooseMode} close={() => setEntryOpen(false)} />}
      {toast && <div className="toast" role="status"><Check size={18} />{toast}</div>}
    </div>
  );
}

function HomeView({ displayName, mode, reviews, navigate, openProfile, openEntry }: { displayName: string; mode: ParticipantMode; reviews: Review[]; navigate: (view: View) => void; openProfile: (athlete: Athlete) => void; openEntry: () => void }) {
  const latestPending = reviews.find((item) => item.athlete.startsWith(displayName) && item.state === "pending");
  return (
    <div className="home-view">
      <section className="hero-grid">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> PRÉ-TEMPORADA · COMEÇA 1 SET 2026</div>
          <h1>Consistência vence.<br /><span>Todo dia conta.</span></h1>
          <p>Registre seus treinos, some até 3 pontos por dia e avance no ranking com qualquer atividade física.</p>
          <div className="hero-actions">
            <button className="primary-button" onClick={() => navigate("registrar")}><Camera size={18} /> Registrar atividade</button>
            <button className="ghost-button" onClick={() => navigate("ranking")}>Ver ranking <ChevronRight size={17} /></button>
          </div>
        </div>
        <div className="prize-card">
          <div className="prize-top"><span><Trophy size={17} /> PRÊMIO ACUMULADO</span><small>48 competidores</small></div>
          <strong>R$ 2.400<span>,00</span></strong>
          <div className="prize-podium">
            <div><span className="medal-dot gold">1</span><small>1º lugar</small><b>R$ 1.680</b></div>
            <div><span className="medal-dot silver">2</span><small>2º lugar</small><b>R$ 480</b></div>
            <div><span className="medal-dot bronze">3</span><small>3º lugar</small><b>R$ 240</b></div>
          </div>
          <div className="countdown"><Clock3 size={15} /><span><b>12 dias</b> para o fim da competição</span></div>
        </div>
      </section>

      {mode === "curioso" && <div className="curious-banner"><Eye size={20} /><div><strong>Você está no modo curioso</strong><span>Seus treinos ficam no perfil, mas não geram posição nem prêmio.</span></div><button onClick={openEntry}>Virar competidor até 31/08</button></div>}

      <section className="dashboard-grid">
        <div className="dashboard-main">
          <div className="section-heading"><div><span>SEU DIA</span><h2>Olá, {displayName}! <span className="wave">✦</span></h2></div><div className="date-chip"><CalendarDays size={16} /> Qua, 19 ago</div></div>
          <article className="daily-card">
            <div className="daily-head">
              <div><strong>Meta de hoje</strong><span>Some o tempo de todas as atividades</span></div>
              <div className="daily-score"><b>0</b><span>/ 3 pts</span></div>
            </div>
            <div className="time-track">
              <div className="time-fill" style={{ width: "3%" }} />
              <span className="time-pin" style={{ left: "33.33%" }}><i>30</i><b>1 pt</b></span>
              <span className="time-pin" style={{ left: "66.66%" }}><i>60</i><b>2 pts</b></span>
              <span className="time-pin active" style={{ left: "100%" }}><i>90+</i><b>3 pts</b></span>
            </div>
            <div className="time-caption"><span>0 min hoje</span><span>90 min para pontuação máxima</span></div>
            <button onClick={() => navigate("registrar")}><Plus size={16} /> Adicionar treino</button>
          </article>
          {latestPending && <div className="pending-strip"><Clock3 size={18} /><div><strong>{latestPending.sport} · {latestPending.duration} min</strong><span>Em análise pelo administrador</span></div><span className="status pending">Pendente</span></div>}

          <div className="section-heading compact"><div><span>DESTAQUES</span><h2>Na frente da corrida</h2></div><button onClick={() => navigate("ranking")}>Ranking completo <ChevronRight size={15} /></button></div>
          <div className="podium-list">
            {athletes.slice(0, 3).map((athlete, index) => (
              <button key={athlete.id} className={`podium-row place-${index + 1}`} onClick={() => openProfile(athlete)}>
                <span className="rank-number">{index + 1}</span><Avatar initials={athlete.initials} color={athlete.color} /><span className="athlete-meta"><strong>{athlete.name}</strong><small>{athlete.sport} · {athlete.streak} dias seguidos</small></span><span className="mini-bar"><i style={{ width: `${athlete.points * 2}%` }} /></span><span className="points"><b>{athlete.points}</b><small>pontos</small></span>
              </button>
            ))}
          </div>
        </div>

        <aside className="dashboard-rail">
          <article className="my-position-card">
            <div className="rail-title"><span>SUA POSIÇÃO</span><MoreHorizontal size={18} /></div>
            <div className="position-main"><ProgressRing value={29} total={60} label="PONTOS" /><div><span>Você está em</span><strong>8º lugar</strong><small><Flame size={13} /> 6 dias de sequência</small></div></div>
            <div className="position-delta"><span><i />Faltam <b>3 pontos</b> para o 7º lugar</span></div>
            <button onClick={() => navigate("perfil")}>Ver meu perfil <ChevronRight size={15} /></button>
          </article>
          <article className="rules-card">
            <div className="rail-title"><span>REGRA DE PONTOS</span><Info size={16} /></div>
            <h3>Tempo total do dia</h3>
            <div className="rule-steps">
              <div><span>0–29</span><small>min</small><b>0 pt</b></div>
              <div><span>30–59</span><small>min</small><b>1 pt</b></div>
              <div><span>60–89</span><small>min</small><b>2 pts</b></div>
              <div className="max"><span>90+</span><small>min</small><b>3 pts</b></div>
            </div>
            <p><Sparkles size={14} /> O tempo excedente entra nas estatísticas, mas o limite continua em 3 pontos.</p>
          </article>
        </aside>
      </section>
    </div>
  );
}

function RankingView({ athletes, search, setSearch, openProfile }: { athletes: Athlete[]; search: string; setSearch: (value: string) => void; openProfile: (athlete: Athlete) => void }) {
  return (
    <div className="page-view ranking-view">
      <div className="page-title-row"><div><span className="page-kicker">COPA DO MOVIMENTO</span><h1>Ranking geral</h1><p>Somente competidores com inscrição paga aparecem aqui.</p></div><div className="ranking-prize"><Trophy size={20} /><span>Premiação total<strong>R$ 2.400</strong></span></div></div>
      <div className="prize-split"><div><span className="medal-dot gold">1</span><p><small>Primeiro lugar · 70%</small><strong>R$ 1.680</strong></p></div><div><span className="medal-dot silver">2</span><p><small>Segundo lugar · 20%</small><strong>R$ 480</strong></p></div><div><span className="medal-dot bronze">3</span><p><small>Terceiro lugar · 10%</small><strong>R$ 240</strong></p></div></div>
      <div className="list-toolbar"><div className="search-box"><Search size={17} /><input aria-label="Buscar atleta" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar atleta ou modalidade" /></div><button className="filter-button"><CalendarDays size={16} /> Agosto 2026 <ChevronDown size={14} /></button></div>
      <div className="ranking-table">
        <div className="table-head"><span>POS.</span><span>ATLETA</span><span>MODALIDADE</span><span>SEQUÊNCIA</span><span>TEMPO TOTAL</span><span>PONTOS</span></div>
        {athletes.map((athlete, index) => (
          <button className="table-row" onClick={() => openProfile(athlete)} key={athlete.id}>
            <span className={`rank-cell rank-${index + 1}`}>{index < 3 ? <Medal size={20} /> : index + 1}</span>
            <span className="athlete-cell"><Avatar initials={athlete.initials} color={athlete.color} /><span><strong>{athlete.name}</strong><small>{athlete.city}</small></span></span>
            <span className="sport-cell">{sportIcon(athlete.sport)} {athlete.sport}</span>
            <span className="streak-cell"><Flame size={16} /> {athlete.streak} dias</span>
            <span className="minutes-cell">{(athlete.minutes / 60).toFixed(1).replace(".", ",")}h</span>
            <span className="total-cell"><strong>{athlete.points}</strong><small>pts</small><ChevronRight size={16} /></span>
          </button>
        ))}
        {!athletes.length && <div className="empty-state"><Search size={24} /><strong>Nenhum atleta encontrado</strong><span>Tente buscar por outro nome ou modalidade.</span></div>}
      </div>
      <p className="ranking-footnote"><ShieldCheck size={15} /> Pontos exibidos após revisão das atividades pelo administrador.</p>
    </div>
  );
}

function RegisterView({ activityType, setActivityType, duration, setDuration, note, setNote, photoName, photoPreview, setPhotoName, setPhotoPreview, fileRef, formError, submitActivity, newPoints }: { activityType: string; setActivityType: (value: string) => void; duration: string; setDuration: (value: string) => void; note: string; setNote: (value: string) => void; photoName: string; photoPreview: string; setPhotoName: (value: string) => void; setPhotoPreview: (value: string) => void; fileRef: React.RefObject<HTMLInputElement | null>; formError: string; submitActivity: (event: FormEvent) => void; newPoints: number }) {
  const onFile = (file?: File) => {
    if (!file) return;
    setPhotoName(file.name);
    setPhotoPreview(URL.createObjectURL(file));
  };
  return (
    <div className="page-view register-view">
      <div className="page-title-row"><div><span className="page-kicker">COMPROVE SEU MOVIMENTO</span><h1>Registrar atividade</h1><p>Some o tempo de todos os treinos feitos no mesmo dia.</p></div><div className="secure-chip"><ShieldCheck size={16} /> Revisão humana</div></div>
      <div className="register-grid">
        <form className="activity-form" onSubmit={submitActivity}>
          <div className="form-section"><div className="form-step">1</div><div className="form-section-copy"><h2>Qual foi a atividade?</h2><p>Escolha a modalidade principal.</p></div></div>
          <div className="activity-selector">
            {activityOptions.map((option) => <button type="button" key={option} className={activityType === option ? "selected" : ""} onClick={() => setActivityType(option)}>{sportIcon(option)}<span>{option}</span></button>)}
          </div>
          <div className="form-section second"><div className="form-step">2</div><div className="form-section-copy"><h2>Quanto tempo durou?</h2><p>Informe somente o tempo de atividade física.</p></div></div>
          <div className="duration-field"><Clock3 size={20} /><input type="number" min="1" max="720" value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="00" aria-label="Duração em minutos" /><span>minutos</span></div>
          <div className="points-preview"><span>Este registro pode gerar</span><strong>{newPoints} {newPoints === 1 ? "ponto" : "pontos"}</strong><small>{Number(duration) > 90 ? `${Number(duration) - 90} min excedentes entrarão nas suas estatísticas.` : "A pontuação será confirmada após a revisão."}</small></div>
          <div className="form-section second"><div className="form-step">3</div><div className="form-section-copy"><h2>Adicione uma foto</h2><p>Ela será usada apenas para validar sua atividade.</p></div></div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(event) => onFile(event.target.files?.[0])} />
          <button type="button" className={`upload-zone ${photoName ? "has-photo" : ""}`} onClick={() => fileRef.current?.click()}>
            {photoPreview ? <img src={photoPreview} alt="Prévia da atividade" /> : <span className="upload-icon"><Upload size={22} /></span>}
            <span className="upload-copy"><strong>{photoName || "Clique para enviar a foto"}</strong><small>{photoName ? "Clique para trocar a imagem" : "JPG, PNG ou HEIC · até 10 MB"}</small></span>
            {photoName && <FileCheck2 size={22} />}
          </button>
          <label className="note-field"><span>Observação <small>(opcional)</small></span><textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={180} placeholder="Ex.: corrida no parque, treino de pernas..." /><small>{note.length}/180</small></label>
          {formError && <div className="form-error"><Info size={16} />{formError}</div>}
          <button type="submit" className="submit-activity"><Camera size={18} /> Enviar para revisão</button>
        </form>
        <aside className="register-aside">
          <div className="rule-visual"><span>COMO SEUS PONTOS SÃO CALCULADOS</span><h3>Frequência acima de excesso.</h3><p>O tempo de todas as atividades do dia é somado. Você ganha até 3 pontos, não importa quantos treinos fizer.</p><div className="vertical-rules"><div><b>0</b><span><strong>0–29 min</strong><small>Aquecendo</small></span></div><div><b>1</b><span><strong>30–59 min</strong><small>Meta inicial</small></span></div><div><b>2</b><span><strong>60–89 min</strong><small>Ótimo ritmo</small></span></div><div className="highlight"><b>3</b><span><strong>90+ min</strong><small>Limite diário</small></span></div></div></div>
          <div className="privacy-note"><ShieldCheck size={21} /><div><strong>Foto protegida</strong><p>Sua comprovação é visível apenas para você e para administradores da competição.</p></div></div>
        </aside>
      </div>
    </div>
  );
}

function ProfileView({ athlete, profile, mode, setEntryOpen }: { athlete: Athlete | null; profile: UserProfile; mode: ParticipantMode; setEntryOpen: (value: boolean) => void }) {
  const isMe = athlete === null;
  const currentAthlete: Athlete = athlete ?? {
    id: profile.id,
    name: profile.name,
    initials: initialsFromName(profile.name),
    color: "#a66cff",
    points: 0,
    minutes: 0,
    streak: 0,
    activities: 0,
    sport: mode === "competidor" ? "Competidor" : "Curioso",
    city: "CogRats",
  };
  const joinedAt = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric" }).format(new Date(profile.createdAt));
  return (
    <div className="page-view profile-view">
      <div className="profile-cover"><div className="cover-grid" /><span>COGRATS · TEMPORADA 01</span></div>
      <section className="profile-header">
        <Avatar initials={currentAthlete.initials} color={currentAthlete.color} size="xl" photoUrl={isMe ? profile.photoUrl : null} />
        <div className="profile-identity"><div><h1>{currentAthlete.name}</h1>{isMe && <BadgeCheck size={19} />}</div><p>{currentAthlete.city} · membro desde {joinedAt}</p><span>{isMe ? mode === "competidor" ? <BadgeCheck size={18} /> : <Eye size={18} /> : sportIcon(currentAthlete.sport)} {currentAthlete.sport}</span></div>
        {isMe ? <button className="outline-button" onClick={() => setEntryOpen(true)}>{mode === "competidor" ? <BadgeCheck size={16} /> : <Eye size={16} />}{mode === "competidor" ? "Inscrição confirmada" : "Modo curioso"}</button> : <button className="outline-button"><UserRound size={16} /> Ver perfil</button>}
      </section>
      {isMe && <section className="profile-data-card"><div><span>DADOS CADASTRAIS</span><h2>Minhas informações</h2><p>Os dados usados para sua conta e participação no desafio.</p></div><dl><div><dt><Mail size={15} /> E-mail</dt><dd>{profile.email}</dd></div><div><dt><Phone size={15} /> Telefone</dt><dd>{formatRegisteredPhone(profile.phone)}</dd></div><div><dt><UserRound size={15} /> Idade</dt><dd>{profile.age} anos</dd></div><div><dt><BadgeCheck size={15} /> Perfil</dt><dd>{mode === "competidor" ? "Competidor" : "Curioso"}</dd></div></dl></section>}
      <div className="profile-grid">
        <div className="profile-main">
          <div className="profile-stats"><div><span>Posição</span><strong>{isMe ? mode === "competidor" ? "—" : "—" : `${athletes.findIndex((item) => item.id === currentAthlete.id) + 1}º`}</strong><small>{mode === "curioso" && isMe ? "fora do ranking" : "no ranking"}</small></div><div><span>Pontos</span><strong>{currentAthlete.points}</strong><small>confirmados</small></div><div><span>Tempo</span><strong>{Math.floor(currentAthlete.minutes / 60)}h</strong><small>{currentAthlete.minutes % 60} min</small></div><div><span>Sequência</span><strong>{currentAthlete.streak}</strong><small>dias seguidos</small></div></div>
          <div className="profile-section-title"><div><span>HISTÓRICO</span><h2>Atividades recentes</h2></div><button>Ver todas <ChevronRight size={15} /></button></div>
          <div className="activity-feed">
            {isMe ? <div className="empty-state"><Activity size={25} /><strong>Nenhuma atividade registrada ainda.</strong><span>Seus treinos aprovados aparecerão aqui.</span></div> : [{ sport: currentAthlete.sport, duration: 72, when: "Hoje, 07:18", pts: 2 }, { sport: "Caminhada", duration: 35, when: "Ontem, 18:42", pts: 1 }, { sport: currentAthlete.sport, duration: 94, when: "Segunda, 06:55", pts: 3 }].map((item, index) => (
              <div className="feed-item" key={index}><span className="feed-photo">{sportIcon(item.sport)}</span><div><strong>{item.sport}</strong><small>{item.when}</small></div><span className="feed-duration"><Clock3 size={14} /> {item.duration} min</span><span className="status approved"><Check size={13} /> Aprovada</span><b>+{item.pts} pts</b></div>
            ))}
          </div>
        </div>
        <aside className="profile-aside"><div className="month-card"><div className="rail-title"><span>AGOSTO</span><CalendarDays size={17} /></div><div className="calendar-head"><button><ChevronLeft size={16} /></button><strong>Agosto 2026</strong><button><ChevronRight size={16} /></button></div><div className="week-labels">{["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}</div><div className="calendar-grid">{Array.from({ length: 35 }, (_, index) => index < 6 || index > 24 ? <span key={index} /> : <span key={index} className={[7,8,10,11,13,14,15,17,18,19,20,21,23].includes(index) ? "trained" : index === 24 ? "today" : ""}>{index - 5}</span>)}</div><div className="calendar-legend"><span><i className="trained" />Treinou</span><span><i />Descanso</span></div></div><div className="best-card"><Flame size={24} /><div><span>MELHOR SEQUÊNCIA</span><strong>12 dias</strong><small>Recorde pessoal</small></div></div></aside>
      </div>
    </div>
  );
}

function initialsFromName(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return `${parts[0]?.[0] ?? "C"}${parts.length > 1 ? parts.at(-1)?.[0] ?? "" : ""}`.toUpperCase();
}

function formatRegisteredPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return phone;
}

function AdminView({ reviews, updateReview }: { reviews: Review[]; updateReview: (id: number, state: ReviewState) => void }) {
  const pending = reviews.filter((item) => item.state === "pending");
  return (
    <div className="page-view admin-view">
      <div className="page-title-row"><div><span className="page-kicker">PAINEL DE MODERAÇÃO</span><h1>Revisão de atividades</h1><p>Valide as evidências antes dos pontos entrarem no ranking.</p></div><div className="admin-badge"><ShieldCheck size={18} /> Acesso admin</div></div>
      <PaymentApprovalQueue />
      <div className="admin-stats"><div><span className="stat-icon purple"><Clock3 /></span><p><small>Pendentes</small><strong>{pending.length}</strong></p></div><div><span className="stat-icon green"><Check /></span><p><small>Aprovadas hoje</small><strong>{reviews.filter((item) => item.state === "approved").length + 18}</strong></p></div><div><span className="stat-icon orange"><Activity /></span><p><small>Tempo médio</small><strong>64 min</strong></p></div><div><span className="stat-icon blue"><Users /></span><p><small>Competidores</small><strong>48</strong></p></div></div>
      <div className="review-toolbar"><div><h2>Fila de análise</h2><span>{pending.length} registros aguardando</span></div><button><Clock3 size={16} /> Mais antigos primeiro <ChevronDown size={14} /></button></div>
      <div className="review-list">
        {reviews.map((item) => (
          <article className={`review-card review-${item.state}`} key={item.id}>
            <div className="proof-image"><span>{sportIcon(item.sport)}</span><small>COMPROVANTE</small></div>
            <div className="review-content"><div className="review-person"><Avatar initials={item.initials} color={item.color} /><div><strong>{item.athlete}</strong><small>{item.submitted}</small></div></div><div className="review-details"><span>{sportIcon(item.sport)}<small>Atividade</small><strong>{item.sport}</strong></span><span><Clock3 size={18} /><small>Duração</small><strong>{item.duration} minutos</strong></span><span><Trophy size={18} /><small>Pontuação</small><strong>+{pointsForMinutes(item.duration)} pts</strong></span></div><p>“{item.note}”</p></div>
            {item.state === "pending" ? <div className="review-actions"><button className="reject-button" onClick={() => updateReview(item.id, "rejected")}><XCircle size={17} /> Recusar</button><button className="approve-button" onClick={() => updateReview(item.id, "approved")}><Check size={17} /> Aprovar</button></div> : <div className={`review-result ${item.state}`}>{item.state === "approved" ? <Check size={18} /> : <X size={18} />}{item.state === "approved" ? "Aprovada" : "Recusada"}</div>}
          </article>
        ))}
        {!pending.length && <div className="empty-state success"><Check size={26} /><strong>Fila zerada!</strong><span>Todas as atividades foram revisadas.</span></div>}
      </div>
    </div>
  );
}

function PaymentApprovalQueue() {
  const [payments, setPayments] = useState<PendingPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/admin/payments")
      .then(async (response) => ({ response, data: await response.json() as { payments?: PendingPayment[]; error?: string } }))
      .then(({ response, data }) => {
        if (!active) return;
        setLoading(false);
        if (!response.ok) return setError(data.error ?? "Não foi possível carregar os pagamentos.");
        setPayments(data.payments ?? []);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
        setError("Não foi possível carregar os pagamentos.");
      });
    return () => { active = false; };
  }, []);

  const decide = async (userId: string, decision: "approved" | "rejected") => {
    setReviewing(userId);
    setError("");
    const response = await fetch("/api/admin/payments", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId, decision }) });
    const data = await response.json() as { error?: string };
    setReviewing("");
    if (!response.ok) return setError(data.error ?? "Não foi possível revisar o pagamento.");
    setPayments((current) => current.filter((payment) => payment.id !== userId));
  };

  return (
    <section className="payment-review-panel">
      <div className="payment-review-heading"><div><span>PAGAMENTOS PIX</span><h2>Aprovação de competidores</h2></div><span className="payment-review-count"><CircleDollarSign size={15} /> {payments.length} pendente{payments.length === 1 ? "" : "s"}</span></div>
      {loading ? <div className="payment-review-empty"><Clock3 size={18} /><span>Carregando pagamentos...</span></div> : payments.length ? <div className="payment-review-list">{payments.map((payment) => (
        <article key={payment.id}>
          <span className="payment-user-photo">{payment.photoUrl ? <img src={payment.photoUrl} alt="" /> : payment.name.slice(0, 2).toUpperCase()}</span>
          <div className="payment-user-copy"><strong>{payment.name}</strong><span>{payment.phone} · {payment.age} anos</span><small>Informado em {payment.paymentSubmittedAt ? new Date(payment.paymentSubmittedAt).toLocaleString("pt-BR") : "agora"}</small></div>
          <div className="payment-amount"><small>VALOR</small><strong>R$ 50,00</strong></div>
          <div className="payment-review-actions"><button onClick={() => decide(payment.id, "rejected")} disabled={reviewing === payment.id}><XCircle size={16} /> Recusar</button><button onClick={() => decide(payment.id, "approved")} disabled={reviewing === payment.id}>{reviewing === payment.id ? <Clock3 size={16} /> : <Check size={16} />} Aprovar</button></div>
        </article>
      ))}</div> : <div className="payment-review-empty success"><CheckCircle2 size={19} /><span>Nenhum pagamento aguardando aprovação.</span></div>}
      {error && <div className="payment-review-error"><Info size={15} />{error}</div>}
    </section>
  );
}

function EntryModal({ mode, chooseMode, close }: { mode: ParticipantMode; chooseMode: (mode: ParticipantMode) => void; close: () => void }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="entry-title">
      <div className="entry-modal"><button className="modal-close" onClick={close} aria-label="Fechar"><X /></button><span className="modal-icon"><PersonStanding size={25} /></span><h2 id="entry-title">Como você quer participar?</h2><p>Você pode mudar de modalidade até o início da competição.</p><div className="entry-options">
        <button className={mode === "competidor" ? "selected" : ""} onClick={() => chooseMode("competidor")}><span className="option-icon"><Trophy /></span><span className="option-copy"><strong>Quero competir</strong><small>Entre no ranking e concorra à premiação.</small><b><CircleDollarSign size={15} /> Inscrição única de R$ 50 via Pix</b></span>{mode === "competidor" && <Check className="option-check" size={17} />}</button>
        <button className={mode === "curioso" ? "selected" : ""} onClick={() => chooseMode("curioso")}><span className="option-icon curious"><Eye /></span><span className="option-copy"><strong>Modo curioso</strong><small>Registre treinos e acompanhe sua evolução.</small><b className="free"><Sparkles size={15} /> Gratuito · fora do ranking e do prêmio</b></span>{mode === "curioso" && <Check className="option-check" size={17} />}</button>
      </div><div className="pix-note"><ShieldCheck size={17} /><span>O pagamento Pix será confirmado automaticamente e o valor ficará reservado para a premiação.</span></div></div>
    </div>
  );
}
