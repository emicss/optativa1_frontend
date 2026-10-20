import Icon from "../ui/Icon.jsx";
import { titles, captions } from "../../data/navigation.js";
export default function PageHeading({ section, onCreate }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{titles[section]}</h1>
        <p className="muted">{captions[section]}</p>
      </div>
      {section === "facturas" && (
        <button className="button primary" onClick={onCreate}>
          <Icon name="plus" size={18} />
          Nueva factura
        </button>
      )}
    </div>
  );
}
