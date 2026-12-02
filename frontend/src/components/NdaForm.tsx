"use client";

import { useId } from "react";
import { FIELD_DESCRIPTIONS } from "@/lib/nda/coverPage";
import type { NdaFormData, Party } from "@/lib/nda/types";
import { inputClass } from "./styles";

interface NdaFormProps {
  data: NdaFormData;
  onChange: (data: NdaFormData) => void;
}


const legendClass = "text-sm font-medium text-slate-800";

function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-rose-600">
      {" "}
      *
    </span>
  );
}

/** Props wired onto a form control so its label, hint and required state are announced. */
interface ControlProps {
  id: string;
  required?: boolean;
  "aria-describedby"?: string;
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: (control: ControlProps) => React.ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className="space-y-1">
      <label htmlFor={id} className={legendClass}>
        {label}
        {required && <RequiredMark />}
      </label>
      {hint && (
        <p id={hintId} className="text-xs text-slate-500">
          {hint}
        </p>
      )}
      {children({ id, required, "aria-describedby": hint ? hintId : undefined })}
    </div>
  );
}

function Section({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-4 rounded-lg border border-slate-200 bg-white p-4 sm:p-5">
      <legend className="px-1 text-sm font-semibold text-brand-navy">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

/** A radio group choosing between a fixed number of years and an open-ended alternative. */
function TermChoice<T extends string>({
  legend,
  hint,
  value,
  years,
  yearsOption,
  yearsLabel,
  otherOption,
  otherLabel,
  onChange,
}: {
  legend: string;
  hint: string;
  value: T;
  years: number;
  yearsOption: T;
  yearsLabel: string;
  otherOption: T;
  otherLabel: string;
  onChange: (value: T, years: number) => void;
}) {
  const name = useId();
  const yearsSelected = value === yearsOption;
  return (
    <fieldset className="space-y-2 text-sm text-slate-800">
      <legend className={legendClass}>
        {legend}
        <RequiredMark />
        <span className="block text-xs font-normal text-slate-500">{hint}</span>
      </legend>
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name={name}
            checked={yearsSelected}
            onChange={() => onChange(yearsOption, years)}
          />
          <span className="sr-only">Fixed number of years</span>
        </label>
        <input
          type="number"
          min={1}
          step={1}
          required={yearsSelected}
          aria-label={`${legend}, number of years`}
          className={`${inputClass} w-20`}
          value={Number.isNaN(years) ? "" : years}
          disabled={!yearsSelected}
          onChange={(e) => onChange(yearsOption, e.target.valueAsNumber)}
        />
        <span aria-hidden="true">{yearsLabel}</span>
      </div>
      <label className="flex items-center gap-2">
        <input
          type="radio"
          name={name}
          checked={!yearsSelected}
          onChange={() => onChange(otherOption, years)}
        />
        <span>{otherLabel}</span>
      </label>
    </fieldset>
  );
}

function PartyFields({
  label,
  party,
  onChange,
}: {
  label: string;
  party: Party;
  onChange: (party: Party) => void;
}) {
  const set = (key: keyof Party) => (e: React.ChangeEvent<HTMLInputElement>) =>
    onChange({ ...party, [key]: e.target.value });

  return (
    <Section legend={label}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Company" required>
          {(control) => <input {...control} className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`} value={party.company} onChange={set("company")} />}
        </Field>
        <Field label="Signer name" required>
          {(control) => <input {...control} className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`} value={party.name} onChange={set("name")} />}
        </Field>
        <Field label="Signer title">
          {(control) => <input {...control} className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`} value={party.title} onChange={set("title")} />}
        </Field>
        <Field label="Notice address" hint={FIELD_DESCRIPTIONS.noticeAddress}>
          {(control) => (
            <input {...control} className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`} value={party.noticeAddress} onChange={set("noticeAddress")} />
          )}
        </Field>
      </div>
    </Section>
  );
}

export function NdaForm({ data, onChange }: NdaFormProps) {
  const update = (patch: Partial<NdaFormData>) => onChange({ ...data, ...patch });
  const text =
    (key: "purpose" | "effectiveDate" | "governingLaw" | "jurisdiction" | "modifications") =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      update({ [key]: e.target.value });

  return (
    <form className="space-y-5" noValidate onSubmit={(e) => e.preventDefault()}>
      <Section legend="Agreement">
        <Field label="Purpose" hint={FIELD_DESCRIPTIONS.purpose} required>
          {(control) => (
            <textarea {...control} rows={3} className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`} value={data.purpose} onChange={text("purpose")} />
          )}
        </Field>
        <Field label="Effective date" required>
          {(control) => (
            <input
              {...control}
              type="date"
              className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
              value={data.effectiveDate}
              onChange={text("effectiveDate")}
            />
          )}
        </Field>
        <TermChoice
          legend="MNDA term"
          hint={FIELD_DESCRIPTIONS.mndaTerm}
          value={data.mndaTermType}
          years={data.mndaTermYears}
          yearsOption="expires"
          yearsLabel="year(s) from the Effective Date"
          otherOption="untilTerminated"
          otherLabel="Continues until terminated"
          onChange={(mndaTermType, mndaTermYears) => update({ mndaTermType, mndaTermYears })}
        />
        <TermChoice
          legend="Term of confidentiality"
          hint={FIELD_DESCRIPTIONS.confidentiality}
          value={data.confidentialityType}
          years={data.confidentialityYears}
          yearsOption="years"
          yearsLabel="year(s) from the Effective Date (trade secrets protected while they remain trade secrets)"
          otherOption="perpetuity"
          otherLabel="In perpetuity"
          onChange={(confidentialityType, confidentialityYears) =>
            update({ confidentialityType, confidentialityYears })
          }
        />
      </Section>

      <Section legend="Governing law & jurisdiction">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Governing law (state)" required>
            {(control) => (
              <input
                {...control}
                className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
                placeholder="e.g. Delaware"
                value={data.governingLaw}
                onChange={text("governingLaw")}
              />
            )}
          </Field>
          <Field label="Jurisdiction" required>
            {(control) => (
              <input
                {...control}
                className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
                placeholder="e.g. courts located in New Castle, DE"
                value={data.jurisdiction}
                onChange={text("jurisdiction")}
              />
            )}
          </Field>
        </div>
        <Field label="MNDA modifications" hint="Optional changes to the Standard Terms">
          {(control) => (
            <textarea
              {...control}
              rows={3}
              className={`${inputClass} disabled:bg-slate-100 disabled:text-slate-400`}
              value={data.modifications}
              onChange={text("modifications")}
            />
          )}
        </Field>
      </Section>

      <PartyFields label="Party 1" party={data.party1} onChange={(party1) => update({ party1 })} />
      <PartyFields label="Party 2" party={data.party2} onChange={(party2) => update({ party2 })} />
    </form>
  );
}
