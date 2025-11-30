interface DetailRow {
  label: string
  value?: string
}

interface RequestDetailsListProps {
  details: DetailRow[]
}

export function RequestDetailsList({ details }: RequestDetailsListProps) {
  return (
    <dl className="space-y-3 text-sm">
      {details
        .filter((row) => row.value)
        .map((row, index) => (
          <div key={`${row.label}-${index}`} className="flex items-start justify-between gap-3">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="font-medium text-right text-foreground">{row.value}</dd>
          </div>
        ))}
    </dl>
  )
}

