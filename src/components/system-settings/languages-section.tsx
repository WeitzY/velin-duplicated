'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Loader2, Edit3, Languages, Globe } from 'lucide-react'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { toast } from 'sonner'
import type { Database } from '@/lib/supabase/types'
import { cn } from '@/lib/utils'

type Hotel = Database['public']['Tables']['hotels']['Row']

interface LanguagesSectionProps {
  hotel: Hotel
  isUpdating: boolean
  onUpdate: (updates: { languages: string[]; default_language: string }) => Promise<Hotel | null>
  canManage?: boolean
}

const AVAILABLE_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Spanish' },
  { code: 'fr', name: 'French' },
  { code: 'de', name: 'German' },
  { code: 'it', name: 'Italian' },
  { code: 'pt', name: 'Portuguese' },
  { code: 'ru', name: 'Russian' },
  { code: 'he', name: 'Hebrew' },
]

const MAX_LANGUAGES = 3

export function LanguagesSection({ hotel, isUpdating, onUpdate, canManage = true }: LanguagesSectionProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editingLanguages, setEditingLanguages] = useState<string[]>([])
  const [defaultLanguage, setDefaultLanguage] = useState('')

  const startEditing = () => {
    setIsEditing(true)
    setEditingLanguages([...hotel.languages || []])
    setDefaultLanguage(hotel.default_language || 'en')
  }

  const cancelEdit = () => {
    setIsEditing(false)
    setEditingLanguages([])
    setDefaultLanguage('')
  }

  const saveChanges = async () => {
    try {
      await onUpdate({
        languages: editingLanguages,
        default_language: defaultLanguage
      })
      setIsEditing(false)
    } catch (error) {
      console.error('Error saving languages:', error)
    }
  }

  const toggleLanguage = (languageCode: string) => {
    if (editingLanguages.includes(languageCode)) {
      // Don't allow removing the default language
      if (languageCode === defaultLanguage) {
        toast.error("Cannot remove the default language - please select a different default language first")
        return
      }
      setEditingLanguages(editingLanguages.filter(l => l !== languageCode))
    } else {
      // Check if we've reached the maximum number of languages
      if (editingLanguages.length >= MAX_LANGUAGES) {
        toast.error(`Maximum ${MAX_LANGUAGES} languages allowed - please remove a language before adding another`)
        return
      }
      setEditingLanguages([...editingLanguages, languageCode])
    }
  }

  return (
    <Card className="rounded-2xl border-0 shadow-sm bg-transparent backdrop-blur">
      <CardHeader className="px-0 sm:px-0 pb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Languages className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-xl font-semibold">Languages</CardTitle>
            </div>
          </div>
          {!isEditing && canManage ? (
            <Button 
              onClick={startEditing} 
              variant="outline"
              size="sm"
              className="h-10 rounded-xl gap-2 font-medium bg-background/50 hover:bg-background border-border/50"
            >
              <Edit3 className="h-4 w-4" />
              Edit
            </Button>
          ) : isEditing ? (
            <div className="flex gap-2">
              <Button onClick={cancelEdit} variant="outline" size="sm" className="h-10 rounded-xl">
                Cancel
              </Button>
              <Button onClick={saveChanges} disabled={isUpdating} size="sm" className="h-10 rounded-xl bg-primary hover:bg-primary/90">
                {isUpdating && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Save Changes
              </Button>
            </div>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className="px-0 sm:px-0 space-y-4">
        {!isEditing ? (
          <div className="p-6 rounded-2xl bg-card/50 border border-border/50">
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {hotel.languages?.map((langCode) => {
                  const isDefault = langCode === hotel.default_language
                  return (
                    <Badge
                      key={langCode}
                      variant="outline"
                      className={cn(
                        "text-sm px-3 py-1.5 font-normal bg-background/50 border-border/50",
                        isDefault && "bg-primary/10 text-primary border-primary/20 font-medium"
                      )}
                    >
                      {AVAILABLE_LANGUAGES.find(lang => lang.code === langCode)?.name || langCode}
                      {isDefault && <span className="ml-1.5 text-[10px] opacity-70 uppercase tracking-wide font-bold">(Default)</span>}
                    </Badge>
                  )
                }) || <p className="text-sm text-muted-foreground">No languages configured</p>}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6 p-6 rounded-2xl bg-card/50 border border-border/50">
            <div className="space-y-3">
              <Label htmlFor="default-language" className="text-sm font-medium text-foreground flex items-center gap-2">
                <Globe className="h-4 w-4 text-muted-foreground" />
                Default Language
              </Label>
              <Select value={defaultLanguage} onValueChange={setDefaultLanguage}>
                <SelectTrigger className="h-11 rounded-xl bg-background/50 border-border/50">
                  <SelectValue placeholder="Select default language" />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_LANGUAGES.filter(lang => editingLanguages.includes(lang.code)).map((lang) => (
                    <SelectItem key={lang.code} value={lang.code}>
                      {lang.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-3 pt-2">
              <Label className="text-sm font-medium text-foreground">
                Supported Languages ({editingLanguages.length} out of {MAX_LANGUAGES} selected)
              </Label>
              <div className="grid grid-cols-2 gap-3">
                {AVAILABLE_LANGUAGES.map((lang) => (
                  <label key={lang.code} className="flex items-center space-x-3 cursor-pointer hover:bg-muted/50 p-3 rounded-xl border border-border/40 transition-colors">
                    <input
                      type="checkbox"
                      checked={editingLanguages.includes(lang.code)}
                      onChange={() => toggleLanguage(lang.code)}
                      className="rounded border-gray-300 h-4 w-4 text-primary focus:ring-primary"
                    />
                    <span className="text-sm font-medium">{lang.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
