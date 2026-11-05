import { Clock3, Target, Zap } from "lucide-react";
export default function GameHUD({
  seconds,
  cost,
  label,
  unit,
}: {
  seconds: number;
  cost: number;
  label: string;
  unit: string;
}) {
  return (
    <div className="mobile-battle-hud">
      <div>
        <Clock3 size={13} />
        <span>
          TEMPO
          <strong>
            {String(Math.floor(seconds / 60)).padStart(2, "0")}:
            {String(seconds % 60).padStart(2, "0")}
          </strong>
        </span>
      </div>
      <div>
        <Zap size={14} />
        <span>
          {label}
          <strong>
            {cost}
            <small>{unit}</small>
          </strong>
        </span>
      </div>
      <div>
        <Target size={14} />
        <span>
          STATUS<strong>EM CAMPO</strong>
        </span>
      </div>
    </div>
  );
}
