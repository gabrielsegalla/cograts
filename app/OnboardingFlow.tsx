"use client";

import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, CalendarDays, Camera, Check, CheckCircle2, ChevronRight, CircleDollarSign, Clock3, Copy, Dumbbell, Eye, Footprints, LoaderCircle, LockKeyhole, Medal, ShieldCheck, Sparkles, Trophy, Upload, UserPlus, UserRound, UsersRound, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import type { UserProfile } from "./profile-types";
import { CogRatsApp } from "./CogRatsApp";

type PixData = { payload: string; configured: boolean; amount: number };

export function OnboardingFlow({ initialProfile }: { initialProfile: UserProfile | null }) {
  const [profile, setProfile] = useState(initialProfile);
  const [authenticated, setAuthenticated] = useState(Boolean(initialProfile));
  const [adminOverride, setAdminOverride] = useState(false);
  const [publicStage, setPublicStage] = useState<"landing" | "login" | "register">("landing");

  const completeAuthentication = (nextProfile: UserProfile) => {
    setProfile(nextProfile);
    setAuthenticated(true);
  };
  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    window.location.href = "/";
  };

  if (!authenticated || !profile) {
    if (publicStage === "landing") return <LandingPage onStart={() => setPublicStage("login")} />;
    if (publicStage === "register") return <RegistrationScreen onRegistered={completeAuthentication} onBack={() => setPublicStage("login")} />;
    return <LoginScreen onAuthenticated={completeAuthentication} onBack={() => setPublicStage("landing")} onRegister={() => setPublicStage("register")} />;
  }
  if (!profile.participantMode) return <ModeScreen profile={profile} onSelected={setProfile} onLogout={logout} />;
  if (profile.participantMode === "competitor" && profile.paymentStatus !== "approved" && !adminOverride) {
    if (profile.paymentStatus === "pending") return <ApprovalWaitingScreen profile={profile} onProfile={setProfile} onAdminAccess={() => setAdminOverride(true)} onLogout={logout} />;
    return <PixScreen profile={profile} onProfile={setProfile} onLogout={logout} />;
  }

  const firstName = profile.name.split(" ")[0] || profile.name;
  return (
    <CogRatsApp
      displayName={firstName}
      isSignedIn
      initialMode={profile.participantMode === "competitor" ? "competidor" : "curioso"}
      photoUrl={profile.photoUrl}
      isAdmin={profile.role === "admin"}
      currentProfile={profile}
      onLogout={logout}
      onModeChange={async (nextMode) => {
        const updated = await selectMode(nextMode === "competidor" ? "competitor" : "curious");
        setProfile(updated);
        setAdminOverride(false);
      }}
    />
  );
}

function BrandLockup() {
  return <div className="onboarding-brand"><span><img src="/cograts-logo-v2.png" alt="" /></span><strong>Cog<i>Rats</i></strong></div>;
}

function LandingPage({ onStart }: { onStart: () => void }) {
  const scoring = [
    ["0–29 min", "0 ponto"],
    ["30–59 min", "1 ponto"],
    ["60–89 min", "2 pontos"],
    ["90+ min", "3 pontos"],
  ];

  return (
    <main className="landing-page">
      <header className="landing-nav">
        <BrandLockup />
        <nav aria-label="Navegação da página inicial"><a href="#como-funciona">Como funciona</a><a href="#regras">Regras</a><a href="#premiacao">Premiação</a></nav>
        <button onClick={onStart}>Entrar <ArrowRight size={15} /></button>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <span className="landing-pill"><Sparkles size={14} /> Desafio começa em 1º de setembro</span>
          <h1>Consistência vence.<br /><em>Todo dia conta.</em></h1>
          <p>Uma competição para todas as modalidades. Registre suas atividades, some até 3 pontos por dia e dispute uma premiação formada pelas inscrições.</p>
          <div className="landing-actions"><button className="landing-primary" onClick={onStart}>Quero participar <ChevronRight size={17} /></button><a href="#regras">Ver as regras</a></div>
          <div className="landing-trust"><span><ShieldCheck size={15} /> Atividades revisadas</span><span><UsersRound size={15} /> Competidor ou curioso</span></div>
        </div>
        <div className="landing-hero-art"><img src="/register-hero.png" alt="Rato CogRats correndo com a camisa Cognyte" /><span><b>3</b><small>pontos<br />por dia</small></span></div>
      </section>

      <section className="landing-highlights" aria-label="Resumo do desafio">
        <div><Clock3 /><span><strong>90 minutos</strong><small>para atingir o máximo diário</small></span></div>
        <div><CircleDollarSign /><span><strong>R$ 50</strong><small>inscrição do competidor</small></span></div>
        <div><Trophy /><span><strong>70 · 20 · 10%</strong><small>divisão da premiação</small></span></div>
      </section>

      <section className="landing-section" id="como-funciona">
        <div className="landing-section-heading"><span>PASSO A PASSO</span><h2>Simples para participar.<br />Difícil é ficar parado.</h2><p>Você entra, escolhe como quer participar e transforma sua frequência em pontos.</p></div>
        <div className="landing-steps">
          <article><b>01</b><span><UserRound /></span><h3>Crie seu perfil</h3><p>Informe nome, telefone, idade e, se quiser, uma foto.</p></article>
          <article><b>02</b><span><UsersRound /></span><h3>Escolha seu modo</h3><p>Competidor disputa o prêmio. Curioso testa grátis e fica fora do ranking.</p></article>
          <article><b>03</b><span><CircleDollarSign /></span><h3>Confirme a inscrição</h3><p>Competidores fazem o Pix de R$ 50 e aguardam a validação do administrador.</p></article>
          <article><b>04</b><span><Dumbbell /></span><h3>Registre atividades</h3><p>Envie tempo, modalidade e foto. Os pontos passam por revisão.</p></article>
        </div>
      </section>

      <section className="landing-rules" id="regras">
        <div className="landing-rules-copy"><span>REGRA PRINCIPAL</span><h2>Frequência acima de excessos.</h2><p>Todo o tempo de atividade física válida feito no mesmo dia é somado, mesmo que venha de vários treinos ou modalidades.</p><ul><li><Check /> O limite é de 3 pontos por dia.</li><li><Check /> Treinos além de 90 minutos continuam nas estatísticas.</li><li><Check /> O tempo excedente não gera pontos adicionais.</li><li><Check /> Cada registro será revisado pelo administrador.</li></ul></div>
        <div className="landing-score-card"><div className="score-card-head"><span><Footprints /> PONTUAÇÃO DIÁRIA</span><small>tempo total acumulado</small></div>{scoring.map(([time, points], index) => <div className={index === 3 ? "score-row max" : "score-row"} key={time}><span>{time}</span><i /><strong>{points}</strong></div>)}<p><Clock3 size={14} /> Fez 2, 3 ou 4 horas? O histórico registra tudo, mas o dia permanece com 3 pontos.</p></div>
      </section>

      <section className="landing-prize" id="premiacao">
        <div className="landing-prize-copy"><span>PREMIAÇÃO COLETIVA</span><h2>Cada inscrição aumenta o prêmio.</h2><p>O valor arrecadado com os competidores será dividido integralmente entre os três primeiros colocados.</p><div className="curious-callout"><Eye /><span><strong>Quer só experimentar?</strong><small>O modo curioso é gratuito, não aparece no ranking e não concorre aos prêmios. Até 31 de agosto, pode virar competidor.</small></span></div></div>
        <div className="landing-podium"><article className="second"><Medal /><small>2º LUGAR</small><strong>20%</strong></article><article className="first"><Trophy /><small>1º LUGAR</small><strong>70%</strong></article><article className="third"><Medal /><small>3º LUGAR</small><strong>10%</strong></article></div>
      </section>

      <section className="landing-modalities"><span><Dumbbell /> musculação</span><span>corrida</span><span>caminhada</span><span>vôlei</span><span>futebol</span><span>ciclismo</span><span>natação</span><span>CrossFit</span><span>e muito mais</span></section>

      <section className="landing-final-cta"><CalendarDays /><span><small>PRÉ-TEMPORADA LIBERADA</small><h2>Comece a testar hoje.</h2><p>Monte seu perfil agora e decida até 1º de setembro como quer participar.</p></span><button className="landing-primary" onClick={onStart}>Criar meu perfil <ChevronRight size={17} /></button></section>
      <footer className="landing-footer"><BrandLockup /><span>CogRats · Todo dia conta.</span></footer>
    </main>
  );
}

function LoginScreen({ onAuthenticated, onBack, onRegister }: { onAuthenticated: (profile: UserProfile) => void; onBack: () => void; onRegister: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    const result = await response.json() as { profile?: UserProfile; error?: string };
    setSaving(false);
    if (!response.ok || !result.profile) return setError(result.error ?? "Não foi possível entrar.");
    onAuthenticated(result.profile);
  };

  return (
    <main className="auth-layout">
      <section className="auth-visual">
        <img src="/register-hero.png" alt="Rato CogRats correndo com a camisa Cognyte" />
        <div className="auth-visual-overlay"><span>DESAFIO COMEÇA EM</span><strong>1º de setembro</strong><p>Use a pré-temporada para conhecer a plataforma e escolher como participar.</p></div>
      </section>
      <section className="auth-panel">
        <BrandLockup />
        <button className="auth-back" onClick={onBack}>← Voltar para as regras</button>
        <div className="auth-form-copy"><span className="onboarding-kicker">BEM-VINDO AO DESAFIO</span><h1>Entre para começar.</h1><p>Use o e-mail e a senha escolhidos no cadastro.</p></div>
        <form className="login-form" onSubmit={submit}>
          <label><span>E-mail</span><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@email.com" /></label>
          <label><span>Senha</span><input required type="password" autoComplete="current-password" minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Sua senha" /></label>
          {error && <div className="onboarding-error"><X size={15} />{error}</div>}
          <button className="siwc-button" disabled={saving}>{saving ? <LoaderCircle className="spin" size={18} /> : <LockKeyhole size={18} />}{saving ? "Entrando..." : "Entrar"}<ChevronRight size={17} /></button>
        </form>
        <button className="create-account-link" onClick={onRegister}><UserPlus size={16} /> Ainda não tenho conta</button>
        <div className="auth-benefits"><span><ShieldCheck size={16} /> Senha protegida</span><span><Sparkles size={16} /> Pré-temporada liberada</span></div>
        <p className="auth-terms">Ao entrar, você concorda com as regras da competição e com a validação administrativa das atividades e do pagamento.</p>
      </section>
    </main>
  );
}

function RegistrationScreen({ onRegistered, onBack }: { onRegistered: (profile: UserProfile) => void; onBack: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [age, setAge] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    const form = new FormData();
    form.set("name", name);
    form.set("email", email);
    form.set("password", password);
    form.set("phone", phone);
    form.set("age", age);
    if (photo) form.set("photo", photo);
    const response = await fetch("/api/auth/register", { method: "POST", body: form });
    const result = await response.json() as { profile?: UserProfile; error?: string };
    setSaving(false);
    if (!response.ok || !result.profile) return setError(result.error ?? "Não foi possível concluir o cadastro.");
    onRegistered(result.profile);
  };

  const choosePhoto = (file?: File) => {
    if (!file) return;
    setPhoto(file);
    setPreview(URL.createObjectURL(file));
  };

  return (
    <main className="auth-layout registration-layout">
      <section className="auth-visual">
        <img src="/register-hero.png" alt="Rato CogRats correndo com a camisa Cognyte" />
        <div className="registration-visual-copy"><span>PRÉ-TEMPORADA</span><h2>Todo dia conta.</h2><p>Cadastre-se agora, conheça o app e decida até 1º de setembro se quer competir.</p></div>
      </section>
      <section className="auth-panel registration-panel">
        <BrandLockup />
        <button className="auth-back registration-back" onClick={onBack}>← Já tenho uma conta</button>
        <div className="onboarding-progress"><span className="active"><b>1</b>Cadastro</span><i /><span><b>2</b>Perfil</span><i /><span><b>3</b>Confirmação</span></div>
        <div className="auth-form-copy"><span className="onboarding-kicker">CRIE SEU PERFIL</span><h1>Conte um pouco sobre você.</h1><p>Esses dados serão usados na competição e na validação do seu cadastro.</p></div>
        <form className="registration-form" onSubmit={submit}>
          <div className="photo-field">
            <input ref={inputRef} hidden type="file" accept="image/jpeg,image/png,image/webp,image/heic" onChange={(event) => choosePhoto(event.target.files?.[0])} />
            <button type="button" onClick={() => inputRef.current?.click()}>{preview ? <img src={preview} alt="Prévia da foto de perfil" /> : <UserRound size={28} />}<span><Camera size={13} /></span></button>
            <div><strong>Foto de perfil <small>(opcional)</small></strong><p>JPG, PNG, WEBP ou HEIC · até 5 MB</p><button type="button" onClick={() => inputRef.current?.click()}><Upload size={13} /> Escolher foto</button></div>
          </div>
          <label><span>Nome completo</span><input required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Seu nome completo" /></label>
          <label><span>E-mail para login</span><input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@email.com" /></label>
          <label><span>Crie uma senha</span><input required type="password" autoComplete="new-password" minLength={8} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Mínimo de 8 caracteres" /><small className="password-note"><LockKeyhole size={11} /> Sua senha é armazenada de forma protegida</small></label>
          <div className="registration-row"><label><span>Telefone com DDD</span><input required inputMode="tel" value={phone} onChange={(event) => setPhone(formatPhone(event.target.value))} placeholder="(11) 99999-9999" /></label><label className="age-field"><span>Idade</span><input required inputMode="numeric" type="number" min="18" max="100" value={age} onChange={(event) => setAge(event.target.value)} placeholder="18+" /></label></div>
          {error && <div className="onboarding-error"><X size={15} />{error}</div>}
          <button className="onboarding-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={18} /> : <ChevronRight size={18} />} {saving ? "Salvando..." : "Continuar para escolher o perfil"}</button>
        </form>
      </section>
    </main>
  );
}

function ModeScreen({ profile, onSelected, onLogout }: { profile: UserProfile; onSelected: (profile: UserProfile) => void; onLogout: () => void }) {
  const [selected, setSelected] = useState<"competitor" | "curious" | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    if (!selected) return setError("Escolha uma modalidade para continuar.");
    setSaving(true);
    setError("");
    try { onSelected(await selectMode(selected)); } catch (reason) { setError(reason instanceof Error ? reason.message : "Não foi possível salvar sua escolha."); setSaving(false); }
  };

  return (
    <main className="choice-screen">
      <header><BrandLockup /><button className="header-logout" onClick={onLogout}>Sair</button></header>
      <section className="choice-content">
        <div className="onboarding-progress centered"><span className="done"><b><Check size={13} /></b>Cadastro</span><i /><span className="active"><b>2</b>Perfil</span><i /><span><b>3</b>Confirmação</span></div>
        <span className="onboarding-kicker">OLÁ, {profile.name.split(" ")[0].toUpperCase()}</span><h1>Como você quer participar?</h1><p className="choice-lead">Você pode testar a plataforma agora. O modo curioso poderá virar competidor até o desafio começar, em 1º de setembro.</p>
        <div className="profile-options">
          <button className={selected === "competitor" ? "selected" : ""} onClick={() => setSelected("competitor")}><span className="profile-option-icon competitor"><Trophy /></span><span className="profile-option-copy"><small>VALE PRÊMIO</small><strong>Competidor</strong><p>Entre no ranking e concorra à premiação total da competição.</p><ul><li><Check size={14} /> Participa do ranking</li><li><Check size={14} /> Concorre aos prêmios</li><li><Check size={14} /> Inscrição de R$ 50 via Pix</li></ul></span>{selected === "competitor" && <span className="selected-check"><Check /></span>}</button>
          <button className={selected === "curious" ? "selected" : ""} onClick={() => setSelected("curious")}><span className="profile-option-icon curious"><Eye /></span><span className="profile-option-copy"><small>EXPERIMENTE GRÁTIS</small><strong>Curioso</strong><p>Registre treinos e conheça o app, sem entrar na disputa.</p><ul><li><Check size={14} /> Acompanha sua evolução</li><li><Check size={14} /> Registra atividades</li><li><X size={14} /> Fora do ranking e dos prêmios</li></ul></span>{selected === "curious" && <span className="selected-check"><Check /></span>}</button>
        </div>
        <div className="upgrade-note"><Clock3 size={18} /><div><strong>Escolheu curioso?</strong><span>Você poderá mudar para competidor até 31 de agosto, às 23h59.</span></div></div>
        {error && <div className="onboarding-error"><X size={15} />{error}</div>}
        <button className="onboarding-primary choice-submit" onClick={submit} disabled={saving}>{saving ? <LoaderCircle className="spin" size={18} /> : <ChevronRight size={18} />}{saving ? "Salvando..." : "Confirmar escolha"}</button>
      </section>
    </main>
  );
}

function PixScreen({ profile, onProfile, onLogout }: { profile: UserProfile; onProfile: (profile: UserProfile) => void; onLogout: () => void }) {
  const [pix, setPix] = useState<PixData | null>(null);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { fetch("/api/pix").then((response) => response.json()).then(setPix).catch(() => setError("Não foi possível carregar o Pix.")); }, []);

  const confirm = async () => {
    setSaving(true);
    const response = await fetch("/api/profile/payment", { method: "POST" });
    const result = await response.json() as { profile?: UserProfile; error?: string };
    setSaving(false);
    if (!response.ok || !result.profile) return setError(result.error ?? "Não foi possível enviar o pagamento para análise.");
    onProfile(result.profile);
  };

  const copy = async () => {
    if (!pix) return;
    await navigator.clipboard.writeText(pix.payload);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="payment-screen"><header><BrandLockup /><span>Inscrição de {profile.name}</span><button className="header-logout" onClick={onLogout}>Sair</button></header><section className="payment-card">
      <div className="onboarding-progress centered"><span className="done"><b><Check size={13} /></b>Cadastro</span><i /><span className="done"><b><Check size={13} /></b>Perfil</span><i /><span className="active"><b>3</b>Pix</span></div>
      <span className="payment-icon"><CircleDollarSign /></span><h1>Finalize sua inscrição.</h1><p>Faça um Pix de <strong>R$ 50,00</strong>. Depois, avise que pagou e aguarde a aprovação do administrador.</p>
      {pix ? <><div className="qr-frame"><QRCodeSVG value={pix.payload} size={190} level="M" bgColor="#ffffff" fgColor="#160e27" /><span>R$ 50,00</span></div><div className="pix-recipient"><span>Chave Pix (e-mail)</span><strong>grodriguessegalla@gmail.com</strong></div><div className="pix-code"><span>{pix.payload}</span><button onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copiado" : "Copiar código"}</button></div></> : <div className="qr-loading"><LoaderCircle className="spin" /><span>Gerando QR Code...</span></div>}
      {profile.paymentStatus === "rejected" && <div className="onboarding-error"><X size={15} />O pagamento anterior não foi identificado. Confira os dados e envie novamente.</div>}
      {error && <div className="onboarding-error"><X size={15} />{error}</div>}
      <button className="onboarding-primary payment-confirm" onClick={confirm} disabled={!pix || saving}>{saving ? <LoaderCircle className="spin" size={18} /> : <CheckCircle2 size={18} />}{saving ? "Enviando..." : "Já fiz o Pix"}</button>
      <small className="payment-security"><ShieldCheck size={14} /> O valor será destinado integralmente à premiação: 70%, 20% e 10%.</small>
    </section></main>
  );
}

function ApprovalWaitingScreen({ profile, onProfile, onAdminAccess, onLogout }: { profile: UserProfile; onProfile: (profile: UserProfile) => void; onAdminAccess: () => void; onLogout: () => void }) {
  useEffect(() => {
    const timer = window.setInterval(async () => {
      const response = await fetch("/api/profile");
      if (!response.ok) return;
      const data = await response.json() as { profile: UserProfile | null };
      if (data.profile) onProfile(data.profile);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [onProfile]);

  return <main className="payment-screen waiting-screen"><header><BrandLockup /><button className="header-logout" onClick={onLogout}>Sair</button></header><section className="payment-card waiting-card"><span className="waiting-animation"><Clock3 /></span><span className="onboarding-kicker">PAGAMENTO EM ANÁLISE</span><h1>Agora é com a gente.</h1><p>Recebemos sua confirmação. O administrador vai conferir o Pix e liberar sua participação no ranking.</p><div className="approval-timeline"><span className="done"><b><Check /></b><small>Cadastro</small></span><i /><span className="done"><b><Check /></b><small>Pix enviado</small></span><i /><span className="current"><b><LoaderCircle className="spin" /></b><small>Aprovação</small></span></div><div className="waiting-note"><ShieldCheck size={18} /><span>Você receberá acesso automaticamente assim que o pagamento for aprovado.</span></div>{profile.role === "admin" && <button className="admin-access-link" onClick={onAdminAccess}>Abrir painel administrativo <ChevronRight size={16} /></button>}</section></main>;
}

async function selectMode(mode: "competitor" | "curious") {
  const response = await fetch("/api/profile/mode", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode }) });
  const result = await response.json() as { profile?: UserProfile; error?: string };
  if (!response.ok || !result.profile) throw new Error(result.error ?? "Não foi possível salvar sua escolha.");
  return result.profile;
}

function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}
