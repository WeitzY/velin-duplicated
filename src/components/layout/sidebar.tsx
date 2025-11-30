'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
    LayoutDashboard,
    Settings,
    Users,
    HelpCircle,
    LogOut,
    Package,
    Menu,
    User,
    LucideIcon
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { useAuth } from '@/hooks/useAuth'
import { useHotelManagement } from '@/hooks/useHotelManagement'
import { useTheme } from '@/components/ui/theme-provider'
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

interface SidebarProps {
    className?: string
}

type NavItem = {
    name: string
    href: string
    icon: LucideIcon
    exact?: boolean
}

type NavGroup = {
    group: string
    items: NavItem[]
}

type NavigationItem = NavItem | NavGroup

export function Sidebar({ className }: SidebarProps) {
    const pathname = usePathname()
    const { user, signOut, staffProfile } = useAuth()
    const { hotel } = useHotelManagement()
    const { theme, setTheme } = useTheme()
    const [isMobileOpen, setIsMobileOpen] = useState(false)
    const router = useRouter()

    const handleSignOut = async () => {
        await signOut()
        router.push('/login')
    }

    const navigation: NavigationItem[] = [
        {
            name: 'Dashboard',
            href: '/dashboard',
            icon: LayoutDashboard,
            exact: true
        },
        {
            group: 'AI Configuration',
            items: [
                {
                    name: 'Items',
                    href: '/configuration/items',
                    icon: Package
                },
                {
                    name: 'FAQs',
                    href: '/configuration/faqs',
                    icon: HelpCircle
                }
            ]
        },
        {
            group: 'Admin Panel',
            items: [
                {
                    name: 'Staff',
                    href: '/admin/staff',
                    icon: Users
                },
                {
                    name: 'Settings',
                    href: '/admin/settings',
                    icon: Settings
                }
            ]
        }
    ]

    const SidebarContent = () => (
        <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
            {/* Header - Compact */}
            <div className="flex h-12 items-center px-3 border-b border-sidebar-border/50">
                <Link 
                    href="/dashboard" 
                    className="text-base font-semibold tracking-tight hover:text-sidebar-accent-foreground transition-colors truncate"
                >
                    {hotel?.name || 'Hotel Dashboard'}
                </Link>
            </div>

            {/* Navigation - Tighter spacing */}
            <div className="flex-1 overflow-y-auto py-3">
                <nav className="grid gap-0.5 px-2">
                    {navigation.map((item, index) => {
                        if ('group' in item) {
                            return (
                                <div key={index} className="mt-4 first:mt-0">
                                    <p className="mb-1.5 px-2 text-sm font-semibold text-muted-foreground/80">
                                        {item.group}
                                    </p>
                                    {item.items.map((subItem) => {
                                        const isActive = pathname.startsWith(subItem.href)
                                        return (
                                            <Link
                                                key={subItem.href}
                                                href={subItem.href}
                                                onClick={() => setIsMobileOpen(false)}
                                                className={cn(
                                                    "flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-all duration-150",
                                                    isActive
                                                        ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                                                        : "hover:bg-sidebar-accent/50 text-foreground"
                                                )}
                                            >
                                                <subItem.icon className="h-4 w-4 flex-shrink-0" />
                                                {subItem.name}
                                            </Link>
                                        )
                                    })}
                                </div>
                            )
                        }

                        const isActive = item.exact
                            ? pathname === item.href
                            : pathname.startsWith(item.href)

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setIsMobileOpen(false)}
                                className={cn(
                                    "flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-all duration-150",
                                    isActive
                                        ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                                        : "hover:bg-sidebar-accent/50 text-foreground"
                                )}
                            >
                                <item.icon className="h-4 w-4 flex-shrink-0" />
                                {item.name}
                            </Link>
                        )
                    })}
                </nav>
            </div>

            {/* Footer - Compact */}
            <div className="border-t border-sidebar-border/50 p-2">
                <div className="space-y-1.5">
                    {/* Dark Mode Switch - Compact */}
                    <div className="flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-sidebar-accent/30 transition-colors">
                        <span className="text-xs font-medium text-muted-foreground">Dark Mode</span>
                        <Switch
                            checked={theme === 'dark'}
                            onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
                            className="scale-75"
                        />
                    </div>

                    {/* User Profile - Compact */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <button className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-sidebar-accent/50 transition-colors group">
                                <Avatar className="h-7 w-7 rounded-md">
                                    <AvatarImage src={user?.user_metadata?.avatar_url} />
                                    <AvatarFallback className="rounded-md bg-primary/10 text-primary text-xs font-semibold">
                                        {staffProfile?.name?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col overflow-hidden text-left flex-1 min-w-0">
                                    <span className="truncate text-xs font-medium">
                                        {staffProfile?.name || user?.user_metadata?.full_name || 'User'}
                                    </span>
                                    <span className="truncate text-[10px] text-muted-foreground/80">
                                        {user?.email}
                                    </span>
                                </div>
                            </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent 
                            align="end" 
                            side="top" 
                            className="w-52 rounded-lg"
                            sideOffset={8}
                        >
                            <DropdownMenuItem 
                                onClick={() => router.push('/profile')}
                                className="rounded-md cursor-pointer text-sm"
                            >
                                <User className="h-3.5 w-3.5 mr-2" />
                                Profile
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem 
                                onClick={handleSignOut}
                                className="rounded-md cursor-pointer text-sm text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/20"
                            >
                                <LogOut className="h-3.5 w-3.5 mr-2" />
                                Logout
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
        </div>
    )

    return (
        <>
            {/* Mobile Trigger */}
            <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
                <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" className="lg:hidden fixed left-4 top-4 z-40">
                        <Menu className="h-6 w-6" />
                    </Button>
                </SheetTrigger>
                <SheetContent side="left" className="p-0 w-72">
                    <SheetHeader className="sr-only">
                        <SheetTitle>Navigation Menu</SheetTitle>
                    </SheetHeader>
                    <SidebarContent />
                </SheetContent>
            </Sheet>

            {/* Desktop Sidebar - Reduced width from 256px (w-64) to 220px (w-[220px]) */}
            <div className={cn("hidden lg:flex h-screen w-[220px] flex-col fixed left-0 top-0 border-r border-sidebar-border/50 bg-sidebar z-30", className)}>
                <SidebarContent />
            </div>
        </>
    )
}
