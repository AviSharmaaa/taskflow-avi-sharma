import { X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import type { TaskStatus, User } from "@/types";
import { STATUSES, STATUS_META } from "./constants";

const ALL = "__all__";
const UNASSIGNED = "__unassigned__";

export interface TaskFiltersValue {
  status: TaskStatus | null;
  assignee: string | null;
}

interface Props {
  value: TaskFiltersValue;
  onChange: (value: TaskFiltersValue) => void;
  users: User[];
}

export function TaskFilters({ value, onChange, users }: Props) {
  const statusValue = value.status ?? ALL;
  const assigneeValue = value.assignee ?? ALL;
  const hasFilter = value.status || value.assignee;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={statusValue}
        onValueChange={(v) =>
          onChange({
            ...value,
            status: v === ALL ? null : (v as TaskStatus),
          })
        }
      >
        <SelectTrigger
          size="sm"
          className="w-36"
          aria-label="Filter tasks by status"
        >
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All statuses</SelectItem>
          {STATUSES.map((s) => (
            <SelectItem key={s} value={s}>
              {STATUS_META[s].label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={assigneeValue}
        onValueChange={(v) =>
          onChange({ ...value, assignee: v === ALL ? null : v })
        }
      >
        <SelectTrigger
          size="sm"
          className="w-40"
          aria-label="Filter tasks by assignee"
        >
          <SelectValue placeholder="Assignee" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>All assignees</SelectItem>
          <SelectItem value={UNASSIGNED}>Unassigned</SelectItem>
          {users.map((u) => (
            <SelectItem key={u.id} value={u.id}>
              {u.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {hasFilter && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange({ status: null, assignee: null })}
        >
          <X className="size-3.5" />
          Clear
        </Button>
      )}
    </div>
  );
}

export { UNASSIGNED as UNASSIGNED_FILTER };
