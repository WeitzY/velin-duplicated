'use client'

import { useState, useCallback, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { FAQEditModal } from '@/components/configuration/faqs/faq-edit-modal'
import type { FAQ } from '@/lib/types/configuration'
import { PaginationControls } from '@/components/ui/pagination-controls'
import { useAuth } from '@/hooks/useAuth'
import { usePagination } from '@/lib/utils/pagination'
import { InfoTooltip } from '@/components/ui/info-tooltip'
import { SectionHeader } from '@/components/ui/section-header'
import { EmptyState } from '@/components/ui/empty-state'
import { FAQCard } from './faq-card'
import { useMediaQuery } from '@/hooks/useMediaQuery'

interface FAQsSectionProps {
  faqs: FAQ[]
  onEdit: (faq: FAQ) => void
  onDelete: (faq: FAQ) => void
  onCreate: (faq: FAQ) => void
  onToggleActive?: (faq: FAQ, isActive: boolean) => void
}

export function FAQsSection({ faqs, onEdit, onDelete, onCreate, onToggleActive }: FAQsSectionProps) {
  const { isAdminOrOwner } = useAuth()
  const [filteredFaqs, setFilteredFaqs] = useState<FAQ[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [editingFaq, setEditingFaq] = useState<FAQ | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)

  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isTablet = useMediaQuery('(min-width: 768px)')

  const numColumns = isDesktop ? 3 : isTablet ? 2 : 1
  const FAQS_PER_PAGE = 9 // Adjusted for grid layout

  const filterFaqs = useCallback(() => {
    let filtered = faqs

    if (searchQuery) {
      filtered = filtered.filter(faq =>
        (faq.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        faq.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (faq.category || '').toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    setFilteredFaqs(filtered)
  }, [faqs, searchQuery])

  useEffect(() => {
    filterFaqs()
  }, [filterFaqs])

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery])

  useEffect(() => {
    const totalPages = filteredFaqs.length === 0 ? 0 : Math.ceil(filteredFaqs.length / FAQS_PER_PAGE)
    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1)
    } else if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [filteredFaqs.length, currentPage])

  const { items: paginatedFaqs, totalPages } = usePagination(filteredFaqs, currentPage, FAQS_PER_PAGE)

  const startCreating = () => {
    setEditingFaq({
      id: '',
      title: '',
      content: '',
      language: 'en',
      category: 'general',
      hotel_id: '',
      updated_at: '',
      is_active: true,
      metadata: null,
      token_count: null,
      embedding: null
    })
    setIsCreating(true)
  }

  const handleSave = (faq: FAQ) => {
    if (isCreating) {
      onCreate(faq)
    } else {
      onEdit(faq)
    }

    setEditingFaq(null)
    setIsCreating(false)
  }

  const handleEdit = (faq: FAQ) => {
    setEditingFaq(faq)
    setIsCreating(false)
  }

  const handleDelete = (faq: FAQ) => {
    if (confirm(`Delete "${faq.title}"?`)) {
      onDelete(faq)
    }
  }

  return (
    <>
      <div className="flex flex-col gap-8">
        {/* Controls Header */}
        <SectionHeader
          searchPlaceholder="Search FAQs..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          infoTooltip={
            <InfoTooltip
              content="FAQs give quick answers to guests. Keep them clear and concise so the AI can help answering common questions."
              ariaLabel="FAQs info"
            />
          }
          actionButton={
            <Button
              onClick={startCreating}
              className="h-10 sm:h-11 w-full sm:w-auto rounded-xl bg-primary font-semibold hover:bg-primary/90 px-4 sm:px-6 shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
              Add FAQ
            </Button>
          }
        />

        {/* FAQs Grid */}
        {filteredFaqs.length === 0 ? (
          <EmptyState
            title="No FAQs found"
            description={
              searchQuery ? 'Try adjusting your search or filter criteria' : 'Get started by adding your first FAQ'
            }
            actionLabel="Add First FAQ"
            onAction={!searchQuery ? startCreating : undefined}
            showAction={!searchQuery}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
              {Array.from({ length: numColumns }).map((_, colIndex) => (
                <div key={colIndex} className="flex flex-col gap-6">
                  {paginatedFaqs
                    .filter((_, index) => index % numColumns === colIndex)
                    .map((faq) => (
                      <FAQCard
                        key={faq.id}
                        faq={faq}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onToggleActive={onToggleActive}
                        isAdminOrOwner={isAdminOrOwner}
                      />
                    ))}
                </div>
              ))}
            </div>
            <div className="flex justify-center mt-8">
              <PaginationControls
                currentPage={filteredFaqs.length === 0 ? 1 : currentPage}
                totalPages={totalPages || 1}
                totalItems={filteredFaqs.length}
                onPageChange={setCurrentPage}
                pageSize={FAQS_PER_PAGE}
              />
            </div>
          </>
        )}
      </div>

      {/* Edit Modal */}
      <FAQEditModal
        faq={editingFaq || {
          id: '',
          title: '',
          content: '',
          language: 'en',
          category: 'general',
          hotel_id: '',
          updated_at: '',
          is_active: true,
          metadata: null,
          token_count: null,
          embedding: null
        }}
        isCreating={isCreating}
        onSave={handleSave}
        onCancel={() => {
          setEditingFaq(null)
          setIsCreating(false)
        }}
        open={editingFaq !== null}
      />
    </>
  )
}
