/**
 * Site-wide facts shown in the footer and nav. Everything marked
 * TODO(leadership) is a placeholder until leadership confirms it.
 */

export type SocialKind = "instagram";

export type SocialLink = { kind: SocialKind; label: string; href: string };

export const site = {
  name: "SBC South Youth",
  url: "https://sbcsouthyouth.com",
  tagline: "High school and college age, together every Friday night at Seattle Bethany Church South.",

  /** The building Friday youth is in. */
  campus: "Seattle Bethany Church South",
  address: {
    street: "23855 SE 216th St",
    city: "Maple Valley",
    region: "WA",
    postalCode: "98038",
  },

  // TODO(leadership): the youth inbox, once email routing is set up.
  email: "hello@example.org",

  /** The church the youth group is part of. */
  church: { name: "Seattle Bethany Church", href: "https://sbchurch.net/" },

  socials: [
    { kind: "instagram", label: "Instagram", href: "https://www.instagram.com/sbc_south_youth/" },
  ] satisfies SocialLink[],
};

export function formatAddress(address = site.address): string {
  return `${address.street}, ${address.city}, ${address.region} ${address.postalCode}`;
}

/** The fastest way to reach a leader. */
export const instagram = site.socials[0].href;

/**
 * Whether people can write to us here. It's off until the youth inbox has
 * real email, so everything points to Instagram. `true` brings back the
 * form on Contact, the links to it, and its part of the Privacy page.
 */
export const contactForm: boolean = false;

/** The church's own statement of faith, which our What we believe page comes from. */
export const beliefsUrl = "https://sbchurch.net/what-we-believe";
