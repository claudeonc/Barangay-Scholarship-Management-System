export const LoadingSpinner = ({ text = 'Loading...' }) => {
  return (
    <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 border-4 border-accent/30 border-t-accent rounded-full animate-spin" />
      <span className="text-gray-500 font-medium animate-pulse">{text}</span>
    </div>
  );
};

export default LoadingSpinner;
