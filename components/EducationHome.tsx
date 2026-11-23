import {
  ArrowRight,
  BookOpen,
  FlaskConical,
  GraduationCap,
  Network,
  PencilLine,
  Swords,
  TrendingUp,
} from "lucide-react";

const destinations = [
  {
    id: "learn",
    title: "Aprender",
    subtitle: "Aulas e trilhas",
    description: "Comece nos fundamentos e avance no seu ritmo.",
    icon: BookOpen,
  },
  {
    id: "exams",
    title: "Praticar",
    subtitle: "Exercícios e provas",
    description: "Treine com dicas e correção explicada.",
    icon: PencilLine,
  },
  {
    id: "simulator",
    title: "Laboratório",
    subtitle: "Grafos e algoritmos",
    description: "Explore algoritmos, uma etapa de cada vez.",
    icon: FlaskConical,
  },
  {
    id: "mentor",
    title: "Monitoria",
    subtitle: "Turmas e atividades",
    description: "Crie atividades ou participe de uma turma.",
    icon: GraduationCap,
  },
] as const;
type Tool = (typeof destinations)[number]["id"] | "progress";

export default function EducationHome({
  onStudy,
  onBattles,
}: {
  onStudy: (tool: Tool) => void;
  onBattles: () => void;
}) {
  return (
    <div className="education-home">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="home-eyebrow">
          <span />
          SUA JORNADA COMEÇA AQUI
        </div>
        <h1 id="home-title">
          Aprenda Teoria dos <span>Grafos do zero.</span>
        </h1>
        <p>
          Domine conceitos, resolva problemas e acompanhe sua evolução. Uma
          conexão de cada vez.
        </p>
        <div className="home-actions">
          <button className="button primary" onClick={() => onStudy("learn")}>
            <BookOpen size={18} />
            Começar a aprender
            <ArrowRight size={18} />
          </button>
          <button className="button white" onClick={() => onStudy("progress")}>
            <TrendingUp size={18} />
            Meu progresso
          </button>
        </div>
        <span className="home-welcome">
          <Network size={16} />
          Experimente as aulas e pratique sem cadastro.
        </span>
      </section>
      <section className="home-destinations" aria-label="Escolha como estudar">
        {destinations.map(
          ({ id, title, subtitle, description, icon: Icon }) => (
            <button
              key={id}
              className="home-destination"
              onClick={() => onStudy(id)}
              aria-label={`${title}: ${subtitle}`}
            >
              <span className="home-destination-icon">
                <Icon size={25} />
              </span>
              <span className="home-destination-copy">
                <strong>{title}</strong>
                <span>{subtitle}</span>
                <small>{description}</small>
              </span>
              <ArrowRight className="home-destination-arrow" size={20} />
            </button>
          ),
        )}
      </section>
      <button className="home-battles" onClick={onBattles}>
        <span className="home-destination-icon">
          <Swords size={25} />
        </span>
        <span>
          <strong>Desafios e Batalhas</strong>
          <span>
            Pratique o que aprendeu em desafios solo ou competindo com outros
            estudantes.
          </span>
        </span>
        <ArrowRight size={20} />
      </button>
    </div>
  );
}
