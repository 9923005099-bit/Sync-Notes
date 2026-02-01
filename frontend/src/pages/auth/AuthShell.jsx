import { motion } from 'framer-motion';

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-full bg-[rgb(var(--bg))]">
      <div className="mx-auto flex min-h-full max-w-[1100px] items-stretch gap-6 px-6 py-10">
        <div className="hidden flex-1 flex-col justify-between rounded-3xl bg-gradient-to-br from-indigo-600 to-blue-500 p-10 text-white md:flex">
          <div>
            <div className="text-2xl font-extrabold tracking-tight">SyncNotes</div>
            <div className="mt-2 text-sm text-white/80">
              AI Meeting Secretary & Task Automator
            </div>
          </div>

          <div className="space-y-4">
            <div className="text-lg font-semibold">Turn talk into action.</div>
            <ul className="space-y-2 text-sm text-white/85">
              <li>• Instant meeting summaries</li>
              <li>• Actionable tasks + deadlines</li>
              <li>• Chatbot that understands your workspace</li>
            </ul>
            <div className="text-xs text-white/70">
              Demo-ready, production-shaped UI.
            </div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="flex w-full max-w-xl flex-1 flex-col justify-center"
        >
          <div className="card p-8">
            <div className="mb-6">
              <div className="text-xl font-extrabold tracking-tight text-slate-900">
                {title}
              </div>
              {subtitle && (
                <div className="mt-1 text-sm text-slate-500">{subtitle}</div>
              )}
            </div>
            {children}
          </div>
        </motion.div>
      </div>
    </div>
  );
}
