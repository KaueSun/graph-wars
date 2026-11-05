/** The arena's own vector scenery stays sharp at every size and works offline. */
export default function NexusScene({ compact = false }: { compact?: boolean }) {
  const nodes = [
    [135, 210],
    [255, 110],
    [315, 290],
    [450, 185],
    [530, 65],
    [600, 315],
    [720, 180],
  ];
  const links = [
    [0, 1],
    [0, 2],
    [1, 2],
    [1, 3],
    [1, 4],
    [2, 3],
    [2, 5],
    [3, 4],
    [3, 5],
    [3, 6],
    [4, 6],
    [5, 6],
  ];
  return (
    <svg
      className={`nexus-scene ${compact ? "compact" : ""}`}
      viewBox="0 0 860 440"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="nexusBeam" x1="0" x2="1">
          <stop stopColor="#b69aff" />
          <stop offset="1" stopColor="#67e7dd" />
        </linearGradient>
        <radialGradient id="nexusFog">
          <stop stopColor="#7954da" stopOpacity=".35" />
          <stop offset="1" stopColor="#7954da" stopOpacity="0" />
        </radialGradient>
        <filter id="nexusBloom" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <pattern
          id="nexusGrid"
          width="42"
          height="42"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M42 0H0V42"
            fill="none"
            stroke="#a69adf"
            strokeOpacity=".09"
          />
        </pattern>
      </defs>
      <ellipse cx="450" cy="310" rx="340" ry="155" fill="url(#nexusFog)" />
      <g transform="translate(0 115) scale(1 .6)">
        <rect x="55" y="20" width="740" height="450" fill="url(#nexusGrid)" />
        <ellipse cx="430" cy="250" rx="350" ry="210" className="nexus-orbit" />
        <ellipse
          cx="430"
          cy="250"
          rx="290"
          ry="170"
          className="nexus-orbit inner"
        />
      </g>
      {links.map(([a, b], i) => {
        const [x1, y1] = nodes[a],
          [x2, y2] = nodes[b];
        const active = [0, 3, 9].includes(i);
        return (
          <g key={i}>
            <line
              x1={x1}
              y1={y1 + 45}
              x2={x2}
              y2={y2 + 45}
              stroke="#302c4a"
              strokeWidth="2"
            />
            {active && (
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#a886ff"
                strokeWidth="10"
                opacity=".25"
                filter="url(#nexusBloom)"
              />
            )}
            <line
              className={active ? "nexus-live-beam" : ""}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={active ? "url(#nexusBeam)" : "#453d68"}
              strokeWidth={active ? 3 : 1.3}
            />
          </g>
        );
      })}
      {nodes.map(([x, y], i) => (
        <g key={i} className={`nexus-station station-${i}`}>
          <path
            d={`M${x - 23} ${y + 27}L${x} ${y + 40}L${x + 23} ${y + 27}V${y + 40}L${x} ${y + 54}L${x - 23} ${y + 40}Z`}
            fill="#1a182e"
            stroke="#423862"
          />
          <ellipse
            cx={x}
            cy={y + 30}
            rx="35"
            ry="19"
            fill="#090c16"
            opacity=".7"
          />
          <path
            d={`M${x - 29} ${y + 14}L${x} ${y - 3}L${x + 29} ${y + 14}L${x} ${y + 31}Z`}
            fill={i === 3 ? "#7751bd" : "#25203c"}
            stroke={i === 3 ? "#ad80ff" : "#5f4b86"}
          />
          <line
            x1={x}
            y1={y + 10}
            x2={x}
            y2={y - 8}
            stroke={i === 6 ? "#b9ef69" : "#b89be7"}
            strokeWidth="2"
          />
          <circle
            cx={x}
            cy={y - 15}
            r={i === 3 ? 23 : 15}
            fill={i === 3 ? "#ab79ff" : i === 6 ? "#c7f58a" : "#534574"}
            opacity=".15"
            filter="url(#nexusBloom)"
          />
          <circle
            cx={x}
            cy={y - 15}
            r={i === 3 ? 14 : 8}
            fill={i === 3 ? "#cfacff" : i === 6 ? "#c1f477" : "#9281b7"}
            stroke={i === 3 ? "#ead9ff" : "#c0afe8"}
            strokeWidth="1"
          />
          <circle
            cx={x - 2}
            cy={y - 17}
            r={i === 3 ? 5 : 3}
            fill="#fff"
            opacity=".8"
          />
          <text x={x} y={y + 79} className="nexus-letter">
            {String.fromCharCode(65 + i)}
          </text>
        </g>
      ))}
      <g className="nexus-target">
        <circle cx="450" cy="170" r="55" />
        <path d="M390 170h12m96 0h12m-60-60v12m0 96v12" />
        <circle cx="450" cy="170" r="72" strokeDasharray="2 12" />
      </g>
      <g className="nexus-coordinates">
        <text x="605" y="385">
          NEXUS // 07.12
        </text>
        <text x="95" y="355">
          CONNECT TO CONQUER
        </text>
        <path d="M94 365h62m-62 0v-16M760 92h-62m62 0v16" />
      </g>
    </svg>
  );
}
