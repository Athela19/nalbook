import type { ReactNode } from "react";

export type SimpleTableColumn<Row> = {
  key: string;
  header: string;
  align?: "left" | "right";
  render: (row: Row) => ReactNode;
};

const variants = {
  plain: {
    head: "border-b border-zinc-200 text-xs uppercase tracking-wide text-zinc-500",
    th: "py-2 pr-3 font-semibold",
    td: "py-2 pr-3",
    body: "divide-y divide-zinc-100",
  },
  panel: {
    head: "border-b border-zinc-200 bg-zinc-50 text-xs uppercase tracking-wide text-zinc-500",
    th: "px-4 py-3 font-semibold",
    td: "px-4 py-3",
    body: "divide-y divide-zinc-100",
  },
} as const;

export function SimpleTable<Row extends { id: string }>({
  rows,
  columns,
  ariaLabel,
  variant = "panel",
  rowClassName = "",
}: {
  rows: Row[];
  columns: SimpleTableColumn<Row>[];
  ariaLabel: string;
  variant?: keyof typeof variants;
  rowClassName?: string;
}) {
  const style = variants[variant];

  return (
    <div className="overflow-x-auto">
      <table aria-label={ariaLabel} className="w-full text-left text-sm">
        <thead className={style.head}>
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={`${style.th} ${
                  column.align === "right" ? "text-right" : "text-left"
                }`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={style.body}>
          {rows.map((row) => (
            <tr key={row.id} className={rowClassName}>
              {columns.map((column) => (
                <td
                  key={column.key}
                  className={`${style.td} ${
                    column.align === "right" ? "text-right" : "text-left"
                  }`}
                >
                  {column.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
