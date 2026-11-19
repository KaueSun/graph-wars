"use client";
import CommunityPanel from "./CommunityPanel";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCheck,
  Loader2,
  LogIn,
  LogOut,
  ShieldCheck,
  UserRound,
  Zap,
} from "lucide-react";
import {
  validateDisplayName,
  type AccountProfile,
  type GuestProfile,
} from "@/lib/profile";

type Props = {
  account: AccountProfile | null;
  loading: boolean;
  error: string | null;
  guest: GuestProfile | null;
  startGuest: (name?: string) => Promise<GuestProfile>;
  onGuestPlay: () => void;
  saveName: (name: string) => Promise<AccountProfile>;
  reload: () => Promise<void>;
  signInPath: string;
  signOutPath: string;
  totalXP: number;
  wins: number;
  onSaved: (name: string) => void;
};

export default function ProfilePage({
  account,
  guest,
  startGuest,
  onGuestPlay,
  loading,
  error,
  saveName,
  reload,
  signInPath,
  signOutPath,
  totalXP,
  wins,
  onSaved,
}: Props) {
  const [name, setName] = useState(
    account?.displayName || guest?.displayName || "Convidado",
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(
    null,
  );
  useEffect(() => {
    setName(account?.displayName || guest?.displayName || "Convidado");
  }, [account?.displayName, guest?.displayName]);
  async function guestAction(play: boolean) {
    setSaving(true);
    setMessage(null);
    try {
      const profile = await startGuest(validateDisplayName(name));
      onSaved(profile.displayName);
      if (play) onGuestPlay();
      else setMessage({ ok: true, text: "Nome de convidado atualizado." });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      setSaving(false);
    }
  }
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);
    let validName: string;
    try {
      validName = validateDisplayName(name);
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
      return;
    }
    setSaving(true);
    try {
      const profile = await saveName(validName);
      onSaved(profile.displayName);
      setMessage({
        ok: true,
        text: "Nome atualizado. Suas próximas conexões já têm a sua assinatura.",
      });
    } catch (e) {
      setMessage({
        ok: false,
        text:
          e instanceof Error ? e.message : "Falha ao salvar. Tente novamente.",
      });
    } finally {
      setSaving(false);
    }
  }
  if (loading)
    return (
      <section className="content-panel profile-loading" aria-live="polite">
        <Loader2 className="spin" size={26} />
        <p>Carregando sua conta…</p>
      </section>
    );
  if (error)
    return (
      <section className="content-panel profile-loading">
        <ShieldCheck size={34} />
        <h2>Seu perfil está indisponível por um momento.</h2>
        <p role="alert">{error}</p>
        <button className="button primary" onClick={() => void reload()}>
          Tentar novamente
          <ArrowRight size={16} />
        </button>
      </section>
    );
  if (!account)
    return (
      <section className="content-panel profile-guest">
        <span className="profile-large-avatar">
          <UserRound size={37} />
        </span>
        <span className="profile-kicker">
          SUA ESTRATÉGIA NÃO PRECISA DE CADASTRO
        </span>
        <h2>{guest ? "Seu perfil de convidado." : "Jogue do seu jeito."}</h2>
        <p>
          Jogue sozinho ou dispute com outras pessoas como convidado. O login é
          opcional e permite manter seu perfil entre dispositivos.
        </p>
        <label className="profile-field guest-name-field">
          <span>Nome de exibição</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={24}
            disabled={saving}
          />
          <small>Nomes iguais são permitidos.</small>
        </label>
        <div className="guest-profile-actions">
          <button
            className="button primary"
            onClick={() => void guestAction(true)}
            disabled={saving}
          >
            {saving ? (
              <Loader2 className="spin" size={16} />
            ) : (
              <UserRound size={16} />
            )}
            Jogar como convidado
            <ArrowRight size={16} />
          </button>
          {guest && (
            <button
              className="button white"
              onClick={() => void guestAction(false)}
              disabled={saving || name.trim() === guest.displayName}
            >
              Salvar nome
              <Check size={15} />
            </button>
          )}
        </div>
        <a className="button white guest-oauth" href={signInPath} target="_top">
          <LogIn size={17} />
          Entrar ou criar conta
        </a>
        <div className="profile-trust">
          <ShieldCheck size={17} />
          <span>
            Convidados e contas têm identidades próprias, mesmo usando o mesmo
            nome.
          </span>
        </div>
        {message && (
          <div
            className={`feedback ${message.ok ? "success" : "error"}`}
            role={message.ok ? "status" : "alert"}
          >
            {message.text}
          </div>
        )}
        <p className="profile-guest-note">
          O perfil de convidado fica neste navegador e sua sessão dura até 30
          dias.
        </p>
      </section>
    );
  return (
    <section className="profile-layout">
      <aside className="profile-summary">
        <span className="profile-large-avatar">
          {account.displayName.slice(0, 2).toUpperCase()}
        </span>
        <span className="profile-kicker">SEU LUGAR NA ARENA</span>
        <h2>{account.displayName}</h2>
        <span className="profile-level">
          <Zap size={14} />
          Nível {Math.floor(totalXP / 3000) + 1} · Explorador
        </span>
        <div className="profile-summary-stats">
          <div>
            <strong>{totalXP.toLocaleString("pt-BR")}</strong>
            <span>XP neste navegador</span>
          </div>
          <div>
            <strong>{wins}</strong>
            <span>Desafios concluídos</span>
          </div>
        </div>
        <span className="account-connected">
          <ShieldCheck size={15} />
          Conectado com {account.provider}
        </span>
      </aside>
      <div className="profile-details">
        <CommunityPanel />
        <section className="profile-form-card">
          <div className="panel-heading">
            <div>
              <h2>
                <UserRound size={20} />
                Informações do perfil
              </h2>
              <p>É assim que você aparece no Graph Wars.</p>
            </div>
            <span className="local-tag">SEU PERFIL</span>
          </div>
          <form onSubmit={submit}>
            <label className="profile-field">
              <span>Nome de exibição</span>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setMessage(null);
                }}
                maxLength={24}
                autoComplete="nickname"
                required
                aria-describedby="name-help"
                disabled={saving}
              />
              <small id="name-help">
                De 1 a 24 caracteres. Nomes iguais são permitidos.
              </small>
            </label>
            <div className="profile-form-footer">
              <p>O nome não altera a identidade da sua conta.</p>
              <button
                className="button primary"
                type="submit"
                disabled={saving || name.trim() === account.displayName}
              >
                {saving ? (
                  <Loader2 size={16} className="spin" />
                ) : (
                  <Check size={16} />
                )}{" "}
                {saving ? "Salvando…" : "Salvar alterações"}
              </button>
            </div>
            {message && (
              <div
                className={`feedback ${message.ok ? "success" : "error"}`}
                role={message.ok ? "status" : "alert"}
              >
                {message.ok ? (
                  <CheckCheck size={17} />
                ) : (
                  <ShieldCheck size={17} />
                )}
                <span>{message.text}</span>
              </div>
            )}
          </form>
        </section>
        <section className="profile-account-card">
          <div className="panel-heading">
            <div>
              <h2>
                <ShieldCheck size={20} />
                Conta e acesso
              </h2>
              <p>Sua conta guarda a carreira, as conquistas e as amizades.</p>
            </div>
          </div>
          <dl className="account-facts">
            <div>
              <dt>Provedor</dt>
              <dd>
                {account.provider}{" "}
                <span>
                  {account.provider === "GitHub" ? "OAuth" : "Senha protegida"}
                </span>
              </dd>
            </div>
            <div>
              <dt>E-mail da conta</dt>
              <dd>{account.email}</dd>
            </div>
            <div>
              <dt>Perfil criado em</dt>
              <dd>{new Date(account.createdAt).toLocaleDateString("pt-BR")}</dd>
            </div>
          </dl>
          <div className="profile-signout">
            <p>
              A carreira é sincronizada na conta. Os recordes da arena solo
              ficam neste navegador.
            </p>
            <a
              className="button white"
              href={account.provider === "E-mail" ? "/logout" : signOutPath}
              target="_top"
            >
              <LogOut size={15} />
              Sair da conta
            </a>
          </div>
        </section>
      </div>
    </section>
  );
}
