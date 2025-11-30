'use client'

import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { getDynamicDepartmentColor } from '@/lib/utils/colors'
import type { Item } from '@/lib/types/configuration'
import { cn } from '@/lib/utils'

interface ItemCardProps {
  item: Item
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
  onToggleActive?: (item: Item, isActive: boolean) => void
  isAdminOrOwner: boolean
}

export function ItemCard({ item, onEdit, onDelete, onToggleActive, isAdminOrOwner }: ItemCardProps) {

  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between rounded-2xl border bg-card p-5 transition-all duration-300",
        "hover:shadow-lg hover:border-primary/20 hover:-translate-y-1",
        !item.is_active && "opacity-75 bg-muted/10"
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h3 className="font-semibold text-lg leading-tight text-foreground">
              {item.item}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Badge
                variant="secondary"
                className={cn(
                  "px-2 py-0.5 text-xs font-medium capitalize shadow-none",
                  getDynamicDepartmentColor(item.department || 'general')
                )}
              >
                {item.department?.replace(/_/g, ' ') || 'General'}
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {onToggleActive && (
            <Switch
              checked={!!item.is_active}
              onCheckedChange={(checked) => onToggleActive(item, checked)}
              className="data-[state=checked]:bg-primary mr-1"
              aria-label="Toggle active status"
            />
          )}

          {isAdminOrOwner && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:text-foreground">
                  <MoreHorizontal className="h-4 w-4" />
                  <span className="sr-only">Actions</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[160px] rounded-xl p-1">
                <DropdownMenuItem onClick={() => onEdit(item)} className="rounded-lg cursor-pointer">
                  <Pencil className="mr-2 h-4 w-4" />
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onDelete(item)}
                  className="text-destructive focus:text-destructive rounded-lg cursor-pointer"
                >
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      <div className="mt-4 flex-1">
        <p className="text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">
          {item.description || <span className="italic opacity-50">No description provided.</span>}
        </p>
      </div>
    </div>
  )
}
