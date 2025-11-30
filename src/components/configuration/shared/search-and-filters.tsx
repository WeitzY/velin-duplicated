'use client'

import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Search, Plus } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

interface SearchAndFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  selectedCategory?: string
  onCategoryChange?: (value: string) => void
  categories?: { value: string; label: string }[]
  itemCount: number
  onCreateClick: () => void
  createButtonText: string
  showCategoryFilter?: boolean
}

export function SearchAndFilters({
  searchQuery,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  categories,
  itemCount,
  onCreateClick,
  createButtonText,
  showCategoryFilter = false
}: SearchAndFiltersProps) {
  return (
    <>
      {/* Mobile Layout */}
      <div className="lg:hidden space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder={`Search ${createButtonText.toLowerCase()}...`}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10 h-11 rounded-xl"
          />
        </div>

        {showCategoryFilter && categories && onCategoryChange && selectedCategory !== undefined && (
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Label htmlFor="mobile-category" className="text-sm font-medium whitespace-nowrap sm:hidden">
                Department
              </Label>
              <Select value={selectedCategory} onValueChange={onCategoryChange}>
                <SelectTrigger id="mobile-category" className="w-full h-11 rounded-xl">
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-3">
          <Button 
            onClick={onCreateClick} 
            className="h-11 rounded-xl bg-primary hover:bg-primary/90 px-4 flex-1"
          >
            <Plus className="h-4 w-4 mr-2" />
            <span className="hidden sm:inline">{createButtonText}</span>
            <span className="sm:hidden">Add</span>
          </Button>
          <span className="text-sm font-bold text-foreground/80 whitespace-nowrap">
            {itemCount} {createButtonText}s
          </span>
        </div>
      </div>

      {/* Desktop Layout */}
      <div className="hidden lg:flex flex-row gap-4 items-end">
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              placeholder={`Search ${createButtonText.toLowerCase()}...`}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 h-11 rounded-xl"
            />
          </div>
        </div>
        <div className="flex items-center gap-4">
          {showCategoryFilter && categories && onCategoryChange && selectedCategory !== undefined && (
            <>
              <Label htmlFor="category" className="text-sm font-medium whitespace-nowrap">
                Department:
              </Label>
              <Select value={selectedCategory} onValueChange={onCategoryChange}>
                <SelectTrigger id="category" className="w-[180px] h-11 rounded-xl">
                  <SelectValue placeholder="Select department" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.value} value={category.value}>
                      {category.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          <span className="text-s font-bold text-foreground/80">
            {itemCount} {createButtonText}s
          </span>
          <Button 
            onClick={onCreateClick} 
            className="h-11 rounded-xl bg-primary hover:bg-primary/90 px-6"
          >
            <Plus className="h-4 w-4 mr-2" />
            {createButtonText}
          </Button>
        </div>
      </div>
    </>
  )
}

