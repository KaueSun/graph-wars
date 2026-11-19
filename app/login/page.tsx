import { signIn } from "@/auth";
import AccountForm from "@/components/AccountForm";
import { safeReturnTo } from "@/lib/profile";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const params = await searchParams;
  const value = params.callbackUrl ?? "/?view=profile";
  const returnTo = safeReturnTo(value);
  const enabled = !!(
    process.env.AUTH_SECRET &&
    process.env.AUTH_GITHUB_ID &&
    process.env.AUTH_GITHUB_SECRET
  );
  return (
    <main className="student-login">
      <h1>Uma conta. Toda a sua jornada.</h1>
      <p>
        Entre para guardar a carreira, conquistar insígnias e conectar-se a
        colegas.
      </p>
      <AccountForm returnTo={returnTo} />
      <div className="profile-guest-card">
        <h2>Outras formas de jogar</h2>
        <p>
          {enabled
            ? "GitHub continua disponível. A conta GitHub e a conta por e-mail têm progressos separados."
            : "Você também pode praticar sem criar conta, inclusive com outros jogadores."}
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
