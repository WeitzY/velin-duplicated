'use client'

import { useState } from 'react'
import { MoreHorizontal, Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { FAQ } from '@/lib/types/configuration'
import { cn } from '@/lib/utils'
import { AnimatePresence, motion } from 'framer-motion'

interface FAQCardProps {
  faq: FAQ
  onEdit: (faq: FAQ) => void
  onDelete: (faq: FAQ) => void
  onToggleActive?: (faq: FAQ, isActive: boolean) => void
  isAdminOrOwner: boolean
}

export function FAQCard({ faq, onEdit, onDelete, onToggleActive, isAdminOrOwner }: FAQCardProps) {
  const [isExpanded, setIsExpanded] = useState(false)

  return (
    <div
      className={cn(
        "group relative flex flex-col rounded-2xl border bg-card transition-all duration-300 h-fit",
        "hover:shadow-lg hover:border-primary/20",
        !faq.is_active && "opacity-75 bg-muted/10"
      )}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-lg leading-tight text-foreground truncate pr-2">
                {faq.title || 'Untitled Question'}
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {onToggleActive && (
              <div onClick={(e) => e.stopPropagation()} className="z-10 flex items-center">
                <Switch
                  checked={!!faq.is_active}
                  onCheckedChange={(checked) => onToggleActive(faq, checked)}
                  className="data-[state=checked]:bg-primary mr-1"
                  aria-label="Toggle active status"
                />
              </div>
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
                  <DropdownMenuItem onClick={() => onEdit(faq)} className="rounded-lg cursor-pointer">
                    <Pencil className="mr-2 h-4 w-4" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => onDelete(faq)}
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
      </div>

      <div
        className="px-5 pb-2 cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between py-2 border-t border-border/40">
          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Answer</span>
          <Button variant="ghost" size="sm" className="h-6 w-6 p-0 rounded-full hover:bg-muted">
            {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-0">
              <div className="p-4 rounded-xl bg-muted/30 text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
                {faq.content || <span className="italic opacity-50">No answer provided.</span>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
