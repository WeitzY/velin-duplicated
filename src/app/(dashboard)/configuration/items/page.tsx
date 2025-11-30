'use client'

import { Loader2 } from 'lucide-react'
import { useItems } from '@/hooks/useItems'
import { ItemsSection } from '@/components/configuration/items/items-section'
import type { Item } from '@/lib/types/configuration'

export default function ItemsPage() {
    const {
        items,
        isLoading,
        createItem,
        updateItem,
        deleteItem,
        toggleItemActive
    } = useItems()

    const handleSaveItem = (item: Item) => {
        if (!item.id) {
            createItem(item)
        } else {
            updateItem(item)
        }
    }

    if (isLoading) {
        return (
            <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center">
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm font-medium">Loading items...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="w-full space-y-4 sm:space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Items</h1>
                <p className="text-muted-foreground mt-1 text-sm sm:text-base">
                    Manage items and services that guests can request
                </p>
            </div>

            <ItemsSection
                items={items}
                onEdit={handleSaveItem}
                onDelete={deleteItem}
                onCreate={handleSaveItem}
                onToggleActive={toggleItemActive}
            />
        </div>
    )
}
