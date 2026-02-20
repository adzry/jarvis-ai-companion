export default function TypingIndicator() {
  return (
    <div className="flex items-start gap-3 px-4 py-1 animate-fade-up">
      <div className="w-7 h-7 rounded-lg bg-[#1A56DB] flex items-center justify-center flex-shrink-0">
        <span className="text-white font-bold text-xs">J</span>
      </div>
      <div className="bubble-jarvis px-4 py-3 flex items-center gap-1.5">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}
