"use client";
import { useState } from "react";
export default function AccountForm({ returnTo }: { returnTo: string }) {
  const [mode, setMode] = useState<"login" | "register" | "recover">("login"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [code, setCode] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    try {
      const r = await fetch("/api/account", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...data, action: mode }),
        }),
        result = (await r.json()) as { error?: string; recoveryCode?: string };
      if (!r.ok) throw new Error(result.error);
      if (result.recoveryCode) setCode(result.recoveryCode);
      else window.location.assign(returnTo);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (code)
    return (
      <section className="student-card">
        <h2>Guarde sua chave de recuperação</h2>
        <p>
          Ela permite recuperar a conta sem serviço de e-mail. Guarde em um
          lugar seguro. Esta chave será exibida só agora; uma recuperação gera
          uma nova.
        </p>
        <code className="recovery-code">{code}</code>
        <button
          className="study-primary"
          onClick={() => window.location.assign(returnTo)}
        >
          Guardei. Continuar
        </button>
      </section>
    );
  return (
    <section className="student-card">
      <div className="study-tabs">
        {(["login", "register", "recover"] as const).map((v) => (
          <button
            key={v}
            aria-pressed={mode === v}
            onClick={() => {
              setMode(v);
              setError("");
            }}
          >
            {v === "login"
              ? "Entrar"
              : v === "register"
                ? "Criar conta"
                : "Recuperar"}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="student-form">
        {mode === "register" && (
          <label>
            Nome de exibição
            <input
              name="name"
              autoComplete="nickname"
              maxLength={24}
              required
            />
            <small>Nomes repetidos são permitidos.</small>
          </label>
        )}
        <label>
          E-mail
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
          />
        </label>
        {mode === "recover" && (
          <label>
            Chave de recuperação
            <input
              name="code"
              autoComplete="off"
              minLength={32}
              maxLength={32}
              required
            />
          </label>
        )}
        <label>
          {mode === "recover" ? "Nova senha" : "Senha"}
          <input
            name="password"
            type="password"
            autoComplete={
              mode === "login" ? "current-password" : "new-password"
            }
            minLength={10}
            maxLength={128}
            required
          />
          <small>Entre 10 e 128 caracteres. Pode usar uma frase.</small>
        </label>
        {mode === "register" && (
          <p>
            Seu nome, progresso e conquistas em exibição compõem seu perfil
            público. Seu e-mail fica privado e é usado como identificador de
            acesso; não enviamos mensagens nem exigimos verificação por e-mail.
          </p>
        )}
        <button className="study-primary" disabled={busy}>
          {busy
            ? "Conectando…"
            : mode === "login"
              ? "Entrar"
              : mode === "register"
                ? "Criar minha conta"
                : "Recuperar acesso"}
        </button>
        {error && (
          <p className="student-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </section>
  );
}
