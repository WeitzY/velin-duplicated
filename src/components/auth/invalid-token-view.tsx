'use client'

import { Button } from '@/components/ui/button'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface InvalidTokenViewProps {
  isNewUser: boolean
}

export function InvalidTokenView({ isNewUser }: InvalidTokenViewProps) {
  return (
    <div className="w-full max-w-md mx-auto animate-fade-in">
      <div className="text-center mb-6">
        <h1 className="font-bold text-xl mb-2 relative inline-block">
          Invalid or Expired Link
          <span className="absolute bottom-0 left-0 w-full h-0.5 bg-gradient-to-r from-destructive to-transparent opacity-60"></span>
        </h1>
        <p className="text-muted-foreground text-sm">
          {isNewUser ? 'This invitation link has expired' : 'This password reset link has expired'}
        </p>
      </div>

      <div className="bg-card/80 backdrop-blur-sm border border-border/50 rounded-2xl p-8 shadow-xl animate-slide-up">
        <div className="mb-6 text-destructive text-center">
          <p>
            {isNewUser 
              ? 'This invitation link is invalid or has expired. Invitation links are valid for 24 hours. Please contact your administrator for a new invitation.'
              : 'This password reset link is invalid or has expired. Links are valid for 60 minutes.'}
          </p>
        </div>

        <div className="space-y-3">
          {!isNewUser && (
            <Link href="/reset" className="block">
              <Button className="w-full" variant="default">
                Request new reset link
              </Button>
            </Link>
          )}
          <Link href="/login" className="block">
            <Button variant="ghost" className="w-full">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to login
            </Button>
          </Link>
        </div>
      </div>

      <style jsx>{`
        @keyframes fade-in {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slide-up {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fade-in {
          animation: fade-in 0.6s ease-out;
        }

        .animate-slide-up {
          animation: slide-up 0.8s ease-out 0.2s both;
        }
      `}</style>
    </div>
  )
}

