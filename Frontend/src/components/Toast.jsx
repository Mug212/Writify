export default function Toast({ message, type = 'info' }) {
  const styles = {
    info: 'bg-blue-500',
    success: 'bg-emerald-500',
    error: 'bg-red-500',
  };

  return (
    <div className={`fixed right-5 top-5 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${styles[type] || styles.info}`}>
      {message}
    </div>
  );
}
