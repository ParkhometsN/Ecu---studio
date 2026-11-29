import { KeyRound } from "lucide-react";
import { Alert, AlertTitle, AlertDescription } from "./ui/alert";
import { engineGuidance } from "../lib/engine-guidance";

export function EngineGuidance({ rpm }: { rpm: number | null }) {
  const guidance = engineGuidance(rpm);
  return (
    <Alert>
      <KeyRound />
      <AlertTitle>{guidance.title}</AlertTitle>
      <AlertDescription>{guidance.detail}</AlertDescription>
    </Alert>
  );
}
