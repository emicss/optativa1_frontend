import { titles, captions } from "../../data/navigation.js";
export default function PageHeading({ section, actions }) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">
          {section === "inicio"
            ? "AWS LAMBDA · API GATEWAY · RDS · DYNAMODB"
            : "SISTEMA CLOUD HÍBRIDO DE FACTURACIÓN"}
        </span>
        <h1>
          {titles[section]}
          <span>.</span>
        </h1>
        <p className="muted">{captions[section]}</p>
      </div>
      {actions}
    </div>
  );
}
