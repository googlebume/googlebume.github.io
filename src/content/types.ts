export type ProjectId = 'marichka' | 'perekonai' | 'birdmember' | 'avg' | 'vidblysk';
export type Lang = 'en' | 'uk';
export interface Link { label: string; href: string }
/** A number and its basis. `note` says how we know the number. With `from`, the page shows `from → value` */
export interface Fact { from?: string; value: string; text: string; note: string }
export interface Project {
  id: ProjectId; name: string;
  /** What the product is, in at most nine words */ kind: string;
  /** The large sentence of the opening, at most eight words */ claim: string;
  main: Fact;
  /** Lines that change with the scroll, and the legend of the sculpture */ phases?: string[]; legend?: string;
  value: string; /** One line about the role */ part: string; /** What Serhii built: the area, then the result in plain words */ did: { what: string; text: string }[]; facts: Fact[]; stack: string[]; credit?: string; link?: Link;
}
export interface Content {
  lang: Lang;
  meta: { title: string; description: string; other: string; otherShort: string; otherHref: string; otherLang: Lang; skip: string };
  nav: { path: string; tools: string; work: string; contact: string; label: string; sound: string };
  hero: { name: string; role: string; years: string; lead: string; result: { value: string; text: string }; write: string; cv: string; photoAlt: string };
  brief: { title: string; items: { term: string; text: string }[] };
  labels: { part: string; numbers: string; engineers: string; stack: string; before: string; after: string };
  projects: Project[];
  numbers: { title: string; intro: string; next: string; items: Fact[] };
  more: { title: string; items: { name: string; text: string; link?: Link }[] };
  method: { title: string; text: string[] };
  path: { title: string; items: { when: string; what: string; text: string }[] };
  tools: { title: string };
  contact: { title: string; text: string; emailLabel: string; phoneLabel: string; copy: string; copied: string; gmail: string; /** The text that waits in a new letter */ draft: { subject: string; body: string }; links: Link[] };
}
