"use client";

import { QRCodeSVG } from "qrcode.react";
import { Camera, Check, CheckCircle2, ChevronRight, CircleDollarSign, Clock3, Copy, Eye, LoaderCircle, LockKeyhole, ShieldCheck, Sparkles, Trophy, Upload, UserRound, X } from "lucide-react";
import { FormEvent, useEffect, useRef, useState } from "react";
import type { UserProfile } from "./profile-types";
import { CogRatsApp } from "./CogRatsApp";

type AuthUser = { displayName: string; email: string };
type PixData = { payload: string; configured: boolean; amount: number };

export function OnboardingFlow({ user, initialProfile }: { user: AuthUser | null; initialProfile: UserProfile | null }) {
  const [profile, setProfile] = useState(initialProfile);
  const [adminOverride, setAdminOverride] = useState(false);

  if (!user) return <LoginScreen />;
  if (!profile) return <RegistrationScreen user={user} onRegistered={setProfile} />;
  if (!profile.participantMode) return <ModeScreen profile={profile} onSelected={setProfile} />;
  if (profile.participantMode === "competitor" && profile.paymentStatus !== "approved" && !adminOverride) {
    if (profile.paymentStatus === "pending") return <ApprovalWaitingScreen profile={profile} onProfile={setProfile} onAdminAccess={() => setAdminOverride(true)} />;
    return <PixScreen profile={profile} onProfile={setProfile} />;
  }

  const firstName = profile.name.split(" ")[0] || profile.name;
  return (
    <CogRatsApp
      displayName={firstName}
      isSignedIn
      initialMode={profile.participantMode === "competitor" ? "competidor" : "curioso"}
      photoUrl={profile.photoUrl}
      isAdmin={profile.role === "admin"}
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

function LoginScreen() {
  return (
    <main className="auth-layout">
      <section className="auth-visual">
        <img src="/register-hero.png" alt="Rato CogRats correndo com a camisa Cognyte" />
        <div className="auth-visual-overlay"><span>DESAFIO COMEÇA EM</span><strong>1º de setembro</strong><p>Use a pré-temporada para conhecer a plataforma e escolher como participar.</p></div>
      </section>
      <section className="auth-panel">
        <BrandLockup />
        <div className="auth-form-copy"><span className="onboarding-kicker">BEM-VINDO AO DESAFIO</span><h1>Entre para começar.</h1><p>Seu acesso é protegido pelo ChatGPT. Seus dados de participante ficam salvos com segurança no CogRats.</p></div>
        <a className="siwc-button" href="/signin-with-chatgpt?return_to=%2F"><LockKeyhole size={18} /> Entrar com ChatGPT <ChevronRight size={17} /></a>
        <div className="auth-benefits"><span><ShieldCheck size={16} /> Acesso protegido</span><span><Sparkles size={16} /> Pré-temporada liberada</span></div>
        <p className="auth-terms">Ao entrar, você concorda com as regras da competição e com a validação administrativa das atividades e do pagamento.</p>
      </section>
    </main>
  );
}

function RegistrationScreen({ user, onRegistered }: { user: AuthUser; onRegistered: (profile: UserProfile) => void }) {
  const [name, setName] = useState(user.displayName);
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
    form.set("phone", phone);
    form.set("age", age);
    if (photo) form.set("photo", photo);
    const response = await fetch("/api/profile", { method: "POST", body: form });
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
        <div className="onboarding-progress"><span className="active"><b>1</b>Cadastro</span><i /><span><b>2</b>Perfil</span><i /><span><b>3</b>Confirmação</span></div>
        <div className="auth-form-copy"><span className="onboarding-kicker">CRIE SEU PERFIL</span><h1>Conte um pouco sobre você.</h1><p>Esses dados serão usados na competição e na validação do seu cadastro.</p></div>
        <form className="registration-form" onSubmit={submit}>
          <div className="photo-field">
            <input ref={inputRef} hidden type="file" accept="image/jpeg,image/png,image/webp,image/heic" onChange={(event) => choosePhoto(event.target.files?.[0])} />
            <button type="button" onClick={() => inputRef.current?.click()}>{preview ? <img src={preview} alt="Prévia da foto de perfil" /> : <UserRound size={28} />}<span><Camera size={13} /></span></button>
            <div><strong>Foto de perfil <small>(opcional)</small></strong><p>JPG, PNG, WEBP ou HEIC · até 5 MB</p><button type="button" onClick={() => inputRef.current?.click()}><Upload size={13} /> Escolher foto</button></div>
          </div>
          <label><span>Nome completo</span><input required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="Seu nome completo" /></label>
          <div className="registration-row"><label><span>Telefone com DDD</span><input required inputMode="tel" value={phone} onChange={(event) => setPhone(formatPhone(event.target.value))} placeholder="(11) 99999-9999" /></label><label className="age-field"><span>Idade</span><input required inputMode="numeric" type="number" min="18" max="100" value={age} onChange={(event) => setAge(event.target.value)} placeholder="18+" /></label></div>
          <label><span>E-mail de acesso</span><input disabled value={user.email} /><small className="field-note"><LockKeyhole size={11} /> Vinculado ao seu login ChatGPT</small></label>
          {error && <div className="onboarding-error"><X size={15} />{error}</div>}
          <button className="onboarding-primary" disabled={saving}>{saving ? <LoaderCircle className="spin" size={18} /> : <ChevronRight size={18} />} {saving ? "Salvando..." : "Continuar para escolher o perfil"}</button>
        </form>
      </section>
    </main>
  );
}

function ModeScreen({ profile, onSelected }: { profile: UserProfile; onSelected: (profile: UserProfile) => void }) {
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
      <header><BrandLockup /><a href="/signout-with-chatgpt?return_to=%2F">Sair</a></header>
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

function PixScreen({ profile, onProfile }: { profile: UserProfile; onProfile: (profile: UserProfile) => void }) {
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
    <main className="payment-screen"><header><BrandLockup /><span>Inscrição de {profile.name}</span></header><section className="payment-card">
      <div className="onboarding-progress centered"><span className="done"><b><Check size={13} /></b>Cadastro</span><i /><span className="done"><b><Check size={13} /></b>Perfil</span><i /><span className="active"><b>3</b>Pix</span></div>
      <span className="payment-icon"><CircleDollarSign /></span><h1>Finalize sua inscrição.</h1><p>Faça um Pix de <strong>R$ 50,00</strong>. Depois, avise que pagou e aguarde a aprovação do administrador.</p>
      {pix ? <><div className="qr-frame"><QRCodeSVG value={pix.payload} size={190} level="M" bgColor="#ffffff" fgColor="#160e27" /><span>R$ 50,00</span></div><div className="pix-code"><span>{pix.payload}</span><button onClick={copy}>{copied ? <Check size={16} /> : <Copy size={16} />}{copied ? "Copiado" : "Copiar código"}</button></div>{!pix.configured && <div className="demo-pix-warning">QR de demonstração: o administrador ainda precisa configurar a chave Pix real.</div>}</> : <div className="qr-loading"><LoaderCircle className="spin" /><span>Gerando QR Code...</span></div>}
      {profile.paymentStatus === "rejected" && <div className="onboarding-error"><X size={15} />O pagamento anterior não foi identificado. Confira os dados e envie novamente.</div>}
      {error && <div className="onboarding-error"><X size={15} />{error}</div>}
      <button className="onboarding-primary payment-confirm" onClick={confirm} disabled={!pix || saving}>{saving ? <LoaderCircle className="spin" size={18} /> : <CheckCircle2 size={18} />}{saving ? "Enviando..." : pix?.configured ? "Já fiz o Pix" : "Marcar pagamento de teste"}</button>
      <small className="payment-security"><ShieldCheck size={14} /> O valor será destinado integralmente à premiação: 70%, 20% e 10%.</small>
    </section></main>
  );
}

function ApprovalWaitingScreen({ profile, onProfile, onAdminAccess }: { profile: UserProfile; onProfile: (profile: UserProfile) => void; onAdminAccess: () => void }) {
  useEffect(() => {
    const timer = window.setInterval(async () => {
      const response = await fetch("/api/profile");
      if (!response.ok) return;
      const data = await response.json() as { profile: UserProfile | null };
      if (data.profile) onProfile(data.profile);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [onProfile]);

  return <main className="payment-screen waiting-screen"><header><BrandLockup /><a href="/signout-with-chatgpt?return_to=%2F">Sair</a></header><section className="payment-card waiting-card"><span className="waiting-animation"><Clock3 /></span><span className="onboarding-kicker">PAGAMENTO EM ANÁLISE</span><h1>Agora é com a gente.</h1><p>Recebemos sua confirmação. O administrador vai conferir o Pix e liberar sua participação no ranking.</p><div className="approval-timeline"><span className="done"><b><Check /></b><small>Cadastro</small></span><i /><span className="done"><b><Check /></b><small>Pix enviado</small></span><i /><span className="current"><b><LoaderCircle className="spin" /></b><small>Aprovação</small></span></div><div className="waiting-note"><ShieldCheck size={18} /><span>Você receberá acesso automaticamente assim que o pagamento for aprovado.</span></div>{profile.role === "admin" && <button className="admin-access-link" onClick={onAdminAccess}>Abrir painel administrativo <ChevronRight size={16} /></button>}</section></main>;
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
