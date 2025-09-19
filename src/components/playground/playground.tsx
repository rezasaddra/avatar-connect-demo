import { Background } from './background';
import { Session } from './session';

export function Playground({ showAvatar = true }: { showAvatar?: boolean }) {
  if (!showAvatar) return null;
  return (
    <form className="grid w-full items-start gap-4">
      <Session />
      <Background />
    </form>
  );
  // ...existing code...
}
