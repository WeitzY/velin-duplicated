'use client'

import { Loader2 } from 'lucide-react'
import { useFAQs } from '@/hooks/useFAQs'
import { FAQsSection } from '@/components/configuration/faqs/faqs-section'
import type { FAQ } from '@/lib/types/configuration'

export default function FAQsPage() {
    const {
        faqs,
        isLoading,
        createFaq,
        updateFaq,
        deleteFaq,
        toggleFaqActive
    } = useFAQs()

    const handleSaveFaq = (faq: FAQ) => {
        if (!faq.id) {
            createFaq(faq)
        } else {
            updateFaq(faq)
        }
    }

    if (isLoading) {
        return (
            <div className="flex min-h-[calc(100vh-12rem)] items-center justify-center">
                <div className="flex flex-col items-center gap-3 text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm font-medium">Loading FAQs...</p>
                </div>
            </div>
        )
    }

    return (
        <div className="w-full space-y-4 sm:space-y-6">
            {/* Page Header */}
            <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">FAQs</h1>
                <p className="text-muted-foreground mt-1 text-sm sm:text-base">
                    Create frequently asked questions for the AI assistant
                </p>
            </div>

            <FAQsSection
                faqs={faqs}
                onEdit={handleSaveFaq}
                onDelete={deleteFaq}
                onCreate={handleSaveFaq}
                onToggleActive={toggleFaqActive}
            />
        </div>
    )
}
