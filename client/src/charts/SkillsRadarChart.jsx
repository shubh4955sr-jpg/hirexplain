import { PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer } from "recharts";

export function SkillsRadarChart({ sectionScores }) {
  const data = [
    { metric: "Role Fit", value: sectionScores.skills },
    { metric: "Impact", value: sectionScores.projects },
    { metric: "Experience", value: sectionScores.experience },
    { metric: "Education", value: sectionScores.education },
    { metric: "Quality", value: sectionScores.resumeQuality },
  ];

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <RadarChart data={data}>
          <PolarGrid stroke="rgba(148,163,184,0.18)" />
          <PolarAngleAxis dataKey="metric" tick={{ fill: "#dbeafe", fontSize: 12 }} />
          <Radar dataKey="value" stroke="#5eead4" fill="#60a5fa" fillOpacity={0.4} />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
