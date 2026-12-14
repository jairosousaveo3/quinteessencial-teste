import { CheckCircle2, PlayCircle, Circle, ChevronRight } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { contentTypeLabel, type ContentType } from "@/lib/content-types";

export function LessonRow({
  index,
  contentId,
  title,
  type,
  duration,
  done,
  started,
  to,
  params,
  search,
}: {
  index: number;
  contentId: string;
  title: string;
  type: ContentType;
  duration: string | null;
  done: boolean;
  started: boolean;
  to: any;
  params?: any;
  search?: any;
}) {
  return (
    <li>
      <Link
        to={to}
        params={params}
        search={search}
        className="flex items-center gap-3 rounded-lg p-2 hover:bg-surface-3 transition-colors"
      >
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-md ${
            done
              ? "bg-primary/20 text-primary"
              : started
                ? "bg-primary/10 text-primary"
                : "bg-surface-3 text-muted-foreground"
          }`}
        >
          {done ? (
            <CheckCircle2 size={14} />
          ) : started ? (
            <PlayCircle size={14} />
          ) : (
            <Circle size={14} />
          )}
        </span>
        <div className="min-w-0 flex-1 flex flex-col gap-1.5">
          <p className="truncate text-sm">
            <span className="mr-2 font-mono text-xs text-muted-foreground">
              {String(index + 1).padStart(2, "0")}
            </span>
            {title}
          </p>
          <div className="flex flex-col gap-1.5">
            <div className="h-0.5 w-full bg-surface-4 rounded-full overflow-hidden">
              <div 
                className={`h-full transition-all duration-500 ${done ? 'bg-primary' : started ? 'bg-primary/40' : 'bg-transparent'}`}
                style={{ width: `${done ? 100 : 0}%` }}
              />
            </div>
            <p className="truncate text-[10px] uppercase font-bold tracking-widest text-muted-foreground flex items-center gap-2">
              <span className="opacity-70">{contentTypeLabel(type)}</span>
              {duration && (
                <span className="opacity-50">· {duration}</span>
              )}
            </p>
          </div>
        </div>
        <ChevronRight size={14} className="shrink-0 text-muted-foreground" />
      </Link>
    </li>
  );
}
