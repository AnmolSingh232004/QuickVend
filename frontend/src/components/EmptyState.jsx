import Icon from './Icons';

export default function EmptyState({ icon = 'box', title, message, action }) {
  return (
    <div className="card flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-900/30 dark:text-indigo-400">
        <Icon name={icon} size={26} />
      </div>
      <h2 className="text-lg font-bold">{title}</h2>
      {message && <p className="mt-1.5 max-w-sm text-sm text-slate-600 dark:text-slate-400">{message}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
