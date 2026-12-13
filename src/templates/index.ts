/* Chargeur des gabarits Handlebars (texte brut via Vite ?raw).
   Ces sources sont partagées par l'aperçu, le ZIP et la publication : une seule
   fonction de rendu (src/engine/render.ts) les assemble. */

import baseLayout from './layouts/base.hbs?raw';
import headerPartial from './partials/header.hbs?raw';
import footerPartial from './partials/footer.hbs?raw';

import heroSection from './sections/hero.hbs?raw';
import aboutSection from './sections/about.hbs?raw';
import servicesSection from './sections/services.hbs?raw';
import resourcesSection from './sections/resources.hbs?raw';
import whySection from './sections/why.hbs?raw';
import testimonialsSection from './sections/testimonials.hbs?raw';
import statsSection from './sections/stats.hbs?raw';
import ctaSection from './sections/cta.hbs?raw';
import contactInfoSection from './sections/contact-info.hbs?raw';
import contactFormSection from './sections/contact-form.hbs?raw';
import signupFormSection from './sections/signup-form.hbs?raw';
import protectedSlotSection from './sections/protected-slot.hbs?raw';
import legalConditionsSection from './sections/legal-conditions.hbs?raw';
import legalPrivacySection from './sections/legal-privacy.hbs?raw';

import styleCss from './assets/style.css?raw';
import siteJs from './assets/site.js?raw';

export const layoutSource = baseLayout;
export const partialSources: Record<string, string> = {
  header: headerPartial,
  footer: footerPartial,
};

export const sectionSources: Record<string, string> = {
  hero: heroSection,
  about: aboutSection,
  services: servicesSection,
  resources: resourcesSection,
  why: whySection,
  testimonials: testimonialsSection,
  stats: statsSection,
  cta: ctaSection,
  'contact-info': contactInfoSection,
  'contact-form': contactFormSection,
  'signup-form': signupFormSection,
  'protected-slot': protectedSlotSection,
  'legal-conditions': legalConditionsSection,
  'legal-privacy': legalPrivacySection,
};

export const siteStyleSource = styleCss;
export const siteScriptSource = siteJs;
