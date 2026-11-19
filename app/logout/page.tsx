"use client";
import { useState } from "react";
export default function Logout() {
  const [error, setError] = useState("");
  return (
    <main className="student-login">
      <h1>Sair da conta</h1>
      <p>Seu progresso continuará salvo para o próximo acesso.</p>
      <button
        className="study-primary"
        onClick={async () => {
          try {
            const r = await fetch("/api/account", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "logout" }),
            });
            if (!r.ok) throw new Error();
            window.location.assign("/");
          } catch {
            setError("Não foi possível sair. Tente novamente.");
          }
        }}
      >
        Sair
      </button>
      <a href="/?view=profile">Voltar ao perfil</a>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}
