import React from 'react'
import { Badge } from '@/components/ui/badge'
import { EXECUTION_STATUS_COLOR, EXECUTION_STATUS_LABEL } from '@/lib/utils'
import type { ExecutionStatus } from '@/types'

interface ExecutionStatusBadgeProps {
  status: ExecutionStatus | string
  className?: string
}

export function ExecutionStatusBadge({ status, className }: ExecutionStatusBadgeProps) {
  const colorClass = EXECUTION_STATUS_COLOR[status] ?? EXECUTION_STATUS_COLOR.unknown
  const label = EXECUTION_STATUS_LABEL[status] ?? status

  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${colorClass} ${className ?? ''}`}
    >
      {label}
    </span>
  )
}
