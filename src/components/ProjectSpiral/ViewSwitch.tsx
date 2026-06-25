export type ViewMode = "spiral" | "list";

type ViewSwitchProps = {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
};

export function ViewSwitch({ mode, onChange }: ViewSwitchProps) {
  return (
    <div className="view-switch" role="group" aria-label="Projects view mode">
      <button
        type="button"
        className={`view-switch__btn${mode === "spiral" ? " is-active" : ""}`}
        aria-pressed={mode === "spiral"}
        onClick={() => onChange("spiral")}
      >
        spiral
      </button>
      <span className="view-switch__dot" aria-hidden="true" />
      <button
        type="button"
        className={`view-switch__btn${mode === "list" ? " is-active" : ""}`}
        aria-pressed={mode === "list"}
        onClick={() => onChange("list")}
      >
        list
      </button>
    </div>
  );
}
