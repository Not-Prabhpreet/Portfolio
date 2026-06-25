import ProjectsSection from "./ProjectSpiral/ProjectsSection";
import PlaygroundWall from "./PlaygroundWall/PlaygroundWall";
import "./WebGLHost.css";

/**
 * The two heavy WebGL worlds stay mounted for the whole session and are only
 * shown/activated for their route — so navigating never re-inits the context.
 */
export function WebGLHost({ activePath }: { activePath: string }) {
  const projects = activePath === "/projects";
  const beyond = activePath === "/beyond";
  return (
    <>
      <div className="webgl-layer" style={{ display: projects ? "block" : "none" }}>
        <ProjectsSection paused={!projects} />
      </div>
      <div className="webgl-layer" style={{ display: beyond ? "block" : "none" }}>
        <PlaygroundWall paused={!beyond} />
      </div>
    </>
  );
}
