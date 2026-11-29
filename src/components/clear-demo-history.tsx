import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
  AlertDialogCancel,
} from "./ui/alert-dialog";
import { clearDemoHistory } from "../lib/storage";

export function ClearDemoHistory({
  count,
  onCleared,
}: {
  count: number;
  onCleared: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const clear = () => {
    try {
      clearDemoHistory();
      onCleared();
      setOpen(false);
      setDone(true);
      setError("");
    } catch {
      setError("Не удалось завершить очистку истории. Повторите попытку.");
    }
  };
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
      <div>
        <p className="text-sm font-medium">Демонстрационная история</p>
        <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted-foreground">
          Удаляются демо-сканы и их события. Документы сверки, локальные отметки
          и профили автомобиля сохраняются.
        </p>
        {done && (
          <p role="status" className="mt-2 text-sm">
            Демонстрационная история очищена.
          </p>
        )}
      </div>
      <AlertDialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          setError("");
        }}
      >
        <AlertDialogTrigger
          render={<Button variant="destructive" disabled={count === 0} />}
        >
          <Trash2 />
          Очистить демо-историю
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Удалить демонстрационные сеансы?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Будут удалены все {count} демо-сеансов и события
              демо-сканирования, включая скрытые поиском. Восстановить их в
              приложении нельзя. Документы, локальные отметки и VIN-профили
              останутся.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={clear}>
              Удалить демо-историю
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
