import { signIn } from "@/auth";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;
  const value = params.callbackUrl ?? "/?view=profile";
  const returnTo =
    value.startsWith("/") && !value.startsWith("//") ? value : "/";
  const enabled = !!(
    process.env.AUTH_SECRET &&
    process.env.AUTH_GITHUB_ID &&
    process.env.AUTH_GITHUB_SECRET
  );
  return (
    <main style={{ maxWidth: 520, margin: "10vh auto", padding: 24 }}>
      <div className="profile-guest-card">
        <h1>Entre na arena.</h1>
        <p>
          {enabled
            ? "Conecte sua conta para levar seu perfil a outros dispositivos."
            : "O login ainda não foi configurado nesta instalação. Você pode jogar como convidado, inclusive nos duelos."}
        </p>
        {enabled && (
          <form
            action={async () => {
              "use server";
              await signIn("github", { redirectTo: returnTo });
            }}
          >
            <button className="button primary">Continuar com GitHub</button>
          </form>
        )}
        <a className="button white" href="/?view=profile">
          Jogar como convidado
        </a>
      </div>
    </main>
  );
}
