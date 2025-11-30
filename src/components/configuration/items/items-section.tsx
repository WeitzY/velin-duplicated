'use client'

import { useState, useCallback, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Plus, SlidersHorizontal } from 'lucide-react'
import type { Item } from '@/lib/types/configuration'
import { AVAILABLE_DEPARTMENTS } from '@/lib/constants/departments'
import { useHotelManagement } from '@/hooks/useHotelManagement'
import { PaginationControls } from '@/components/ui/pagination-controls'
import { ItemEditModal } from './Item-edit-modal'
import { ItemCard } from './item-card'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useAuth } from '@/hooks/useAuth'
import { usePagination } from '@/lib/utils/pagination'
import { InfoTooltip } from '@/components/ui/info-tooltip'
import { SectionHeader } from '@/components/ui/section-header'
import { EmptyState } from '@/components/ui/empty-state'
import { DepartmentFilter } from '@/components/dashboard/filters/department-filter'

interface ItemsSectionProps {
  items: Item[]
  onEdit: (item: Item) => void
  onDelete: (item: Item) => void
  onCreate: (item: Item) => void
  onToggleActive?: (item: Item, isActive: boolean) => void
}

export function ItemsSection({ items, onEdit, onDelete, onCreate, onToggleActive }: ItemsSectionProps) {
  const { hotel } = useHotelManagement()
  const { isAdminOrOwner } = useAuth()
  const [filteredItems, setFilteredItems] = useState<Item[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [editingItem, setEditingItem] = useState<Item | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [deletingItem, setDeletingItem] = useState<Item | null>(null)

  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const isTablet = useMediaQuery('(min-width: 768px)')

  const numColumns = isDesktop ? 3 : isTablet ? 2 : 1
  const ITEMS_PER_PAGE = 9 // Adjusted for grid layout (3x3)

  // Create itemCategories from hotel's configured departments
  const itemCategories = [
    { value: 'all', label: 'All Departments' },
    ...(hotel?.departments?.map(dept => {
      const departmentInfo = AVAILABLE_DEPARTMENTS.find(d => d.code === dept)
      return {
        value: dept,
        label: departmentInfo ? departmentInfo.name : dept.charAt(0).toUpperCase() + dept.slice(1).replace('_', ' ')
      }
    }) || [])
  ]

  const filterItems = useCallback(() => {
    let filtered = items

    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.item.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.description || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.department || '').toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(item => item.department === selectedCategory)
    }

    setFilteredItems(filtered)
  }, [items, searchQuery, selectedCategory])

  useEffect(() => {
    filterItems()
  }, [filterItems])

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, selectedCategory])

  useEffect(() => {
    const totalPages = filteredItems.length === 0 ? 0 : Math.ceil(filteredItems.length / ITEMS_PER_PAGE)
    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1)
    } else if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages)
    }
  }, [filteredItems.length, currentPage])

  const { items: paginatedItems, totalPages } = usePagination(filteredItems, currentPage, ITEMS_PER_PAGE)

  const startCreating = () => {
    const firstDepartment = hotel?.departments?.[0] || 'front_desk'
    setEditingItem({
      id: '',
      item: '',
      description: '',
      department: firstDepartment,
      is_active: true,
      updated_at: null,
      embedding: null
    })
    setIsCreating(true)
  }

  const handleSave = (item: Item) => {
    if (isCreating) {
      onCreate(item)
    } else {
      onEdit(item)
    }

    setEditingItem(null)
    setIsCreating(false)
  }

  const handleEdit = (item: Item) => {
    setEditingItem(item)
    setIsCreating(false)
  }

  const handleDelete = async (item: Item) => {
    await onDelete(item)
    setDeletingItem(null)
  }

  return (
    <>
      <div className="flex flex-col gap-8">
        {/* Controls Header */}
        <SectionHeader
          searchPlaceholder="Search items..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          filterComponent={
            <DepartmentFilter
              value={selectedCategory}
              onChange={setSelectedCategory}
              options={itemCategories.filter(cat => cat.value !== 'all')}
              icon={<SlidersHorizontal className="h-4 w-4 text-muted-foreground" />}
              placeholderText="Departments"
              emptyStateText="No departments"
              className="w-full md:w-48"
            />
          }
          infoTooltip={
            <InfoTooltip
              content="Items are things that guests can request from the staff to get in their room (e.g. towels). When a guest requests an item, it will be added to the dashboard and the right team will be notified."
              ariaLabel="Items info"
            />
          }
          actionButton={
            <Button
              onClick={startCreating}
              className="h-10 sm:h-11 w-full sm:w-auto rounded-xl bg-primary font-semibold hover:bg-primary/90 px-4 sm:px-6 shadow-lg shadow-primary/20 transition-all hover:scale-105 active:scale-95 text-xs sm:text-sm"
            >
              <Plus className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
              Add Item
            </Button>
          }
        />

        {/* Grid View */}
        {filteredItems.length === 0 ? (
          <EmptyState
            title="No items found"
            description={
              searchQuery || selectedCategory !== 'all'
                ? 'Try adjusting your search or filter criteria'
                : 'Get started by adding your first item or service'
            }
            actionLabel="Add First Item"
            onAction={!searchQuery && selectedCategory === 'all' ? startCreating : undefined}
            showAction={!searchQuery && selectedCategory === 'all'}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
              {Array.from({ length: numColumns }).map((_, colIndex) => (
                <div key={colIndex} className="flex flex-col gap-6">
                  {paginatedItems
                    .filter((_, index) => index % numColumns === colIndex)
                    .map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        onEdit={handleEdit}
                        onDelete={setDeletingItem}
                        onToggleActive={onToggleActive}
                        isAdminOrOwner={isAdminOrOwner}
                      />
                    ))}
                </div>
              ))}
            </div>

            <div className="flex justify-center mt-8">
              <PaginationControls
                currentPage={filteredItems.length === 0 ? 1 : currentPage}
                totalPages={totalPages || 1}
                totalItems={filteredItems.length}
                onPageChange={setCurrentPage}
                pageSize={ITEMS_PER_PAGE}
              />
            </div>
          </>
        )}
      </div>

      {/* Edit Modal */}
      <ItemEditModal
        item={editingItem || {
          id: '',
          item: '',
          description: '',
          department: 'housekeeping',
          is_active: true,
          updated_at: null,
          embedding: null
        }}
        isCreating={isCreating}
        onSave={handleSave}
        onCancel={() => {
          setEditingItem(null)
          setIsCreating(false)
        }}
        open={editingItem !== null}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deletingItem !== null} onOpenChange={(open) => !open && setDeletingItem(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Item</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deletingItem?.item}&quot;? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10 rounded-lg">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingItem && handleDelete(deletingItem)}
              className="h-10 rounded-lg bg-red-600 hover:bg-red-700 focus:ring-red-600"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
