import { cn } from "@/lib/utils";

const groups = [
  {
    label: "Realm apps",
    links: [
      { href: "https://accounts.irvanma.eu.org", label: "Accounts" },
      { href: "https://bin.irvanma.eu.org", label: "Pastebin" },
      { href: "https://notes.irvanma.eu.org", label: "Notes" },
    ],
  },
  {
    label: "About",
    links: [
      { href: "https://irvanma.eu.org", label: "Blog" },
      { href: "https://irvanma.eu.org/privacy", label: "Privacy" },
      { href: "https://irvanma.eu.org/terms", label: "Terms" },
    ],
  },
];

/** The same in every Realm app; change it in all of them. */
export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer
      style={{ viewTransitionName: "site-footer" }}
      className={cn("border-t text-sm text-muted-foreground", className)}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-x-10 gap-y-3 px-5 py-6 sm:flex-row sm:flex-wrap sm:items-center lg:px-8">
        <p className="sm:mr-auto">© Irvan Malik Azantha</p>
        {groups.map(({ label, links }) => (
          <nav key={label} aria-label={label}>
            <ul className="flex flex-wrap gap-x-5 gap-y-1">
              {links.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="inline-block rounded-sm py-1 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}
