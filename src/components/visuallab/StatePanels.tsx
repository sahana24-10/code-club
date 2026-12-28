import type { VarView } from "../../data/visualizations";

export function VariableTable({ variables }: { variables: VarView[] }) {
  return (
    <section className="vl-card" aria-labelledby="vl-vars-title">
      <h2 id="vl-vars-title">Variables</h2>
      {variables.length === 0 ? (
        <p className="vl-empty">Nothing stored yet.</p>
      ) : (
        <table className="vl-table">
          <thead>
            <tr>
              <th scope="col">Name</th>
              <th scope="col">Value</th>
              <th scope="col">Type</th>
            </tr>
          </thead>
          <tbody>
            {variables.map((v) => (
              <tr key={v.name} className={v.flag}>
                <th scope="row">{v.name}</th>
                <td key={v.value} className="vl-cell">{v.value}</td>
                <td>{v.kind === "str" ? "str" : "int"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export function OutputTerminal({ output }: { output: string[] }) {
  return (
    <section className="vl-card dark" aria-labelledby="vl-out-title">
      <h2 id="vl-out-title">Output</h2>
      <div className="vl-terminal" aria-live="polite">
        {output.length === 0 ? (
          <p className="vl-terminal-empty">Nothing printed yet.</p>
        ) : (
          output.map((line, i) => (
            <p key={i} className={i === output.length - 1 ? "latest" : undefined}>
              <span aria-hidden="true">&gt; </span>
              {line}
            </p>
          ))
        )}
      </div>
    </section>
  );
}
