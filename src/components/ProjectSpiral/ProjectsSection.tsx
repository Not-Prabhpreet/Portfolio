import { useState } from "react";
import ProjectSpiral from "./ProjectSpiral";
import { ProjectList } from "./ProjectList";
import { ProjectDetail } from "./ProjectDetail";
import { ViewSwitch, type ViewMode } from "./ViewSwitch";
import type { Project } from "./projects";
import "./ProjectsSection.css";

export default function ProjectsSection({ paused = false }: { paused?: boolean }) {
  const [mode, setMode] = useState<ViewMode>("spiral"); // spiral is default
  const [selected, setSelected] = useState<Project | null>(null);

  return (
    <section className="projects-section">
      <ViewSwitch mode={mode} onChange={setMode} />
      <ProjectSpiral
        active={mode === "spiral"}
        paused={paused}
        onSelect={setSelected}
      />
      <ProjectList visible={mode === "list"} onSelect={setSelected} />
      {selected && (
        <ProjectDetail project={selected} onClose={() => setSelected(null)} />
      )}
    </section>
  );
}
