import type { ApplicationContractField } from "../../shared/application-template-contract";
import { translate as i18nText } from "@/i18n";

export function ApplicationVersionContractSummary({ inputs, outputs }: { inputs: ApplicationContractField[]; outputs: ApplicationContractField[] }) {
  return (
    <div className="application-version-contract-summary">
      <ContractFieldGroup title={i18nText("templateApplication.inputs", {}, "application-platform")} emptyText={i18nText("templateApplication.noInputs", {}, "application-platform")} fields={inputs} input />
      <ContractFieldGroup title={i18nText("templateApplication.outputs", {}, "application-platform")} emptyText={i18nText("templateApplication.noOutputs", {}, "application-platform")} fields={outputs} />
    </div>
  );
}

function ContractFieldGroup({ title, emptyText, fields, input = false }: { title: string; emptyText: string; fields: ApplicationContractField[]; input?: boolean }) {
  return (
    <section className="application-version-contract-group">
      <div className="application-version-contract-heading"><strong>{title}</strong><span>{fields.length}</span></div>
      {fields.length === 0 ? <p>{emptyText}</p> : (
        <div className="application-version-contract-fields">
          {fields.map((field) => (
            <div className="application-version-contract-field" key={field.key}>
              <span><strong>{field.label}</strong><small>{field.key}</small></span>
              <div>
                <small className="application-version-contract-tag">{field.type}</small>
                {field.required ? <small className="application-version-contract-tag">{i18nText("templateApplication.required", {}, "application-platform")}</small> : null}
                {input && field.connectable ? <small className="application-version-contract-tag">{i18nText("templateApplication.connectable", {}, "application-platform")}</small> : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
