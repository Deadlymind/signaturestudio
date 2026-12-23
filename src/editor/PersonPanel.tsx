"use client";

import { layoutOf } from "@/engine/looks";
import { t } from "@/i18n";
import { Line, PictureLine } from "./Line";
import { useEditing } from "./editing";

export function PersonPanel() {
  const { config } = useEditing();
  const layout = layoutOf(config.templateId);
  const missing = !layout.usesPhoto && !layout.usesLogo ? "The layout {name} shows neither photo nor logo." : !layout.usesPhoto ? "The layout {name} shows no photo." : !layout.usesLogo ? "The layout {name} shows no logo." : "";
  return (
    <>
      <div className="fields">
        <Line path="details.fullName" label="Full name" complete="name" />
        <div className="fields-two fields-first">
          <Line path="details.jobTitle" label="Job title" complete="organization-title" />
          <Line path="details.pronouns" label="Pronouns" />
        </div>
        <div className="fields-two">
          <Line path="details.company" label="Company" complete="organization" />
          <Line path="details.department" label="Department" />
        </div>
      </div>
      <h3>How to reach you</h3>
      <div className="fields">
        <Line path="details.email" label="Email" type="email" ltr complete="email" />
        <div className="fields-two">
          <Line path="details.phone" label="Phone" type="tel" ltr complete="tel" />
          <Line path="details.mobile" label="Mobile" type="tel" ltr />
        </div>
        <Line path="details.website" label="Website" type="url" ltr complete="url" />
        <Line path="details.address" label="Address" hint="Leads to a map." complete="street-address" />
      </div>
      <h3>Pictures</h3>
      {missing && (
        <p className="field-hint" translate="no">
          {t(missing, { name: t(layout.name) })}
        </p>
      )}
      <div className="fields">
        <PictureLine kind="photo" label="Address of the photo" example="https://…/photo.jpg" choose="Choose a photo" />
        <PictureLine kind="logo" label="Address of the logo" example="https://…/logo.png" choose="Choose a logo" />
        <Line path="details.logoLinkUrl" label="Where the logo leads" type="url" ltr example={config.details.website.trim() || "https://"} hint="Left empty, it leads to your website." />
      </div>
    </>
  );
}
