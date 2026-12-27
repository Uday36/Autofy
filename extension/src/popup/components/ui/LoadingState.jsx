export default function LoadingState({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-8 text-center">
      <div className="mb-2 h-5 w-5 animate-spin rounded-full border-2 border-slate-200 border-t-indigo-600" />
      <p className="text-xs text-slate-500">{message}</p>
    </div>
  );
}
