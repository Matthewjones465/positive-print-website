"use client";

// Everything we need to know about a logo: the file, its colours and where it
// goes. Used by the quick questions and by every enquiry form, and it
// remembers the answers, so nobody is asked twice.

import { useState } from "react";
import {
  COLOURS_NOT_SURE,
  JOB_PLACES,
  LOGO_CHOICES,
  LOGO_EXTENSIONS,
  asksForColours,
  logoProblem,
} from "@/lib/enquiry";
import { changeLogo, setLogoFile, useLogoFile, useQuote } from "@/lib/quote-list";

export default function LogoFields({
  askPlace,
  problemField,
  problemId,
}: {
  askPlace: boolean;
  problemField?: string;
  problemId: string;
}) {
  const { logo } = useQuote();
  const file = useLogoFile();
  const [fileProblem, setFileProblem] = useState<string | null>(null);
  const bad = (field: string) =>
    problemField === field ? { "aria-invalid": true, "aria-describedby": problemId } : {};

  function pickFile(next: File | undefined) {
    if (!next) return;
    const wrong = logoProblem(next);
    setFileProblem(wrong);
    setLogoFile(wrong ? null : next);
  }

  return (
    <div className="logo-fields">
      <fieldset className="logo-choices">
        <legend className="f-label">Your logo</legend>
        {LOGO_CHOICES.map((c) => (
          <label key={c.id} className={`logo-choice${logo.choice === c.id ? " is-picked" : ""}`}>
            <input
              type="radio"
              name="logoChoice"
              value={c.id}
              checked={logo.choice === c.id}
              onChange={() => {
                setFileProblem(null);
                changeLogo({ choice: c.id });
              }}
              {...bad("logoChoice")}
            />
            {c.label}
          </label>
        ))}
      </fieldset>

      {logo.choice === "file" && (
        <div className="field">
          <label className="f-label" htmlFor="lf-logo">
            {file ? "Your logo file (tap to change)" : "Choose your logo file, up to 3 MB"}
          </label>
          <input
            type="file"
            id="lf-logo"
            name="logo"
            accept={LOGO_EXTENSIONS.map((x) => `.${x}`).join(",")}
            onChange={(e) => pickFile(e.target.files?.[0])}
            {...bad("logo")}
          />
          {file && <p className="logo-file">Ready to send: {file.name}</p>}
          {fileProblem && <p className="form-problem" role="alert">{fileProblem}</p>}
        </div>
      )}

      {asksForColours(logo.choice) && (
        <div className="field">
          <label className="f-label" htmlFor="lf-colours">Colours in your logo</label>
          <input
            type="text"
            id="lf-colours"
            name="logoColours"
            maxLength={160}
            placeholder="For example navy and gold, or Pantone codes"
            value={logo.colours}
            onChange={(e) => changeLogo({ colours: e.target.value })}
            {...bad("logoColours")}
          />
          {!logo.colours && (
            <button
              type="button"
              className="text-button"
              onClick={() => changeLogo({ colours: COLOURS_NOT_SURE })}
            >
              I&apos;m not sure
            </button>
          )}
        </div>
      )}

      {askPlace && logo.choice !== "" && logo.choice !== "none" && (
        <div className="field">
          <label className="f-label" htmlFor="lf-place">Where does the logo go?</label>
          <select
            id="lf-place"
            name="logoPlace"
            value={logo.place}
            onChange={(e) => changeLogo({ place: e.target.value })}
            {...bad("logoPlace")}
          >
            <option value="">Choose a place</option>
            {JOB_PLACES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </div>
      )}
    </div>
  );
}
