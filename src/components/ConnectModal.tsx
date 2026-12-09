import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Copy, Send, X } from 'lucide-react';

interface ConnectModalProps {
  open: boolean;
  initialSubject?: string;
  onClose: () => void;
}

const SCOPES = [
  'Video Editing',
  'Graphic Design',
  'AI Tools',
  'Web Development',
  'Creative Direction',
];

export function ConnectModal({ open, initialSubject, onClose }: ConnectModalProps) {
  const [scope, setScope] = useState(SCOPES[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setSubmitted(false);
      setError(null);
      if (initialSubject) {
        setMessage(`Interested in collaborating on a project similar to ${initialSubject}. `);
      }
    }
  }, [open, initialSubject]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !email.includes('@') || message.trim().length < 8) {
      setError('Please enter your name, a valid email address, and a brief project note.');
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText('somanewar645@gmail.com');
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="connect-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040406]/90 p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl border border-[#E11D38]/40 bg-[#0D0D12] p-6 sm:p-8 shadow-[0_0_56px_rgba(225,29,56,0.2)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="font-mono text-xs text-[#E11D38]">Direct Signal · Open for Commissions</p>
                <h2
                  id="connect-modal-title"
                  className="font-display text-3xl font-bold tracking-wide text-[#F2EFEA] uppercase"
                >
                  Let&apos;s Connect
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close contact dialog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/[0.12] bg-[#15151D] text-[#F2EFEA] transition-colors hover:border-[#E11D38] hover:text-[#E11D38]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {submitted ? (
              <div className="mt-7 space-y-5 rounded-xl border border-white/[0.08] bg-[#15151D] p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#E11D38]/20 text-[#E11D38]">
                  <Check className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-display text-xl font-semibold text-[#F2EFEA] uppercase">
                    Signal Received — Thank You, {name}.
                  </h3>
                  <p className="text-sm leading-relaxed text-[#B9B6C0]">
                    Your brief for <span className="text-[#F2EFEA]">{scope}</span> is ready. Expect
                    a response within 24–48 hours.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] rounded-md bg-[#E11D38] px-5 py-2 text-xs font-semibold text-[#F2EFEA] transition-colors hover:bg-[#FF2E4C]"
                >
                  Back to Portfolio
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[#9B9AA3]">Discipline</span>
                  <div className="flex flex-wrap gap-2">
                    {SCOPES.map((item) => {
                      const active = scope === item;
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setScope(item)}
                          className={`min-h-[38px] rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            active
                              ? 'border-[#E11D38] bg-[#E11D38]/18 text-[#F2EFEA]'
                              : 'border-white/[0.1] bg-[#15151D] text-[#9B9AA3] hover:border-white/[0.24] hover:text-[#F2EFEA]'
                          }`}
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block space-y-1.5 text-xs text-[#9B9AA3]">
                    <span>Your Name</span>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-lg border border-white/[0.1] bg-[#15151D] px-3.5 py-2.5 text-sm text-[#F2EFEA] placeholder:text-[#6B6A73] focus:border-[#E11D38] focus:outline-none"
                    />
                  </label>
                  <label className="block space-y-1.5 text-xs text-[#9B9AA3]">
                    <span>Email Address</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@studio.com"
                      className="w-full rounded-lg border border-white/[0.1] bg-[#15151D] px-3.5 py-2.5 text-sm text-[#F2EFEA] placeholder:text-[#6B6A73] focus:border-[#E11D38] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block space-y-1.5 text-xs text-[#9B9AA3]">
                  <span>Project Vision</span>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell me about the video, visual identity, or web experience you want to create..."
                    className="w-full resize-none rounded-lg border border-white/[0.1] bg-[#15151D] px-3.5 py-2.5 text-sm text-[#F2EFEA] placeholder:text-[#6B6A73] focus:border-[#E11D38] focus:outline-none"
                  />
                </label>

                {error && (
                  <p role="alert" className="text-xs font-medium text-[#FF5C72]">
                    {error}
                  </p>
                )}

                <div className="flex flex-col justify-between gap-3 border-t border-white/[0.08] pt-5 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex min-h-[38px] items-center gap-2 text-xs text-[#9B9AA3] transition-colors hover:text-[#F2EFEA] whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#E11D38]" aria-hidden="true" />
                        Copied somanewar645@gmail.com
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        somanewar645@gmail.com
                      </>
                    )}
                  </button>

                  <button
                    type="submit"
                    className="crimson-glow-btn inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#E11D38] px-5 py-2 text-xs font-semibold tracking-wide text-[#F2EFEA] uppercase transition-colors hover:bg-[#FF2E4C] whitespace-nowrap"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Send Message
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
