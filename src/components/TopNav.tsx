import { AudioSettingsMenu } from './AudioSettingsMenu';

interface TopNavProps {
  onOpenConnect: () => void;
}

const NAV_ITEMS = [
  { id: 'hero', label: 'Intro', href: '#hero' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'skills', label: 'Skills', href: '#skills' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

export function TopNav({ onOpenConnect }: TopNavProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 h-16 border-b border-white/[0.08] bg-[#060608]/88">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 sm:gap-8 px-6 lg:px-10">
        {/* Zone 1: Single-element brand wordmark */}
        <a
          href="#hero"
          className="font-display text-xl font-semibold tracking-wider text-[#F2EFEA] uppercase transition-colors duration-150 hover:text-[#E11D38] whitespace-nowrap shrink-0"
        >
          DENMARK SCRIPTER
        </a>

        {/* Zone 2: 4 concise single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-8 text-sm font-medium text-[#9B9AA3]"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={item.href}
              className="py-1 transition-colors duration-150 hover:text-[#F2EFEA] whitespace-nowrap shrink-0"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Audio mixer dropdown + primary CTA action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <AudioSettingsMenu />
          <button
            type="button"
            data-audio-cta="true"
            onClick={onOpenConnect}
            className="min-h-[40px] rounded-md bg-[#E11D38] px-4 py-2 text-xs font-semibold tracking-wide text-[#F2EFEA] transition-colors duration-150 hover:bg-[#FF2E4C] whitespace-nowrap shrink-0"
          >
            Let&apos;s Connect
          </button>
        </div>
      </div>
    </header>
  );
}
